/**
 * Processor.gs
 * Finds candidate rows waiting for an email and sends it.
 *
 * Runs automatically every minute (time-driven trigger installed by
 * setup()), and can also be run by hand from the editor. To stay well inside
 * Google's daily trigger-time limit, a run only reads the sheet when there
 * is work: an HR edit or a new application sets a "work waiting" flag, and
 * a full check also runs at least every FULL_CHECK_MINUTES as a safety net.
 *
 * A row is sent only when ALL of these are true:
 *   - processing_state is Pending
 *   - send_email is ticked
 *   - its status has an email in STATUS_ACTIONS
 *   - the undo window has passed since status_changed_at
 *   - the same template was not already sent to this candidate
 */

/**
 * What each status does.
 *   template: email to send
 *   none:     no email for this status (row is marked "No email")
 *   later:    handled in a later part; row stays Pending
 */
const STATUS_ACTIONS = {
  'Applied': { template: 'application_received' },
  'Round 1 – Scheduled': { template: 'round1_invite', interviewRound: 1 },
  'Round 1 – Selected': { none: true },
  'Round 2 – Scheduled': { template: 'round2_invite', interviewRound: 2 },
  'Round 2 – Selected': { none: true },
  'Round 3 – Scheduled': { template: 'round3_invite', interviewRound: 3 },
  'Selected – Offer': { offer: true },
  'Rejected': { template: 'rejection', cancelInterview: true },
  'On hold': { template: 'on_hold' },
  'Withdrawn': { template: 'withdrawal_confirmation', cancelInterview: true },
};

/** Undo window in minutes (Script Property UNDO_MINUTES, else the default). */
function undoMinutes_() {
  const v = parseInt(PropertiesService.getScriptProperties().getProperty('UNDO_MINUTES'), 10);
  return isNaN(v) || v < 0 ? CONFIG.AUTOMATION.UNDO_MINUTES_DEFAULT : v;
}

/** Marks that rows are waiting, so the next timer run reads the sheet. */
function markWork_() {
  PropertiesService.getScriptProperties().setProperty('WORK_WAITING', '1');
}

/** True when the timer should read the sheet this run. */
function shouldProcess_() {
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('WORK_WAITING')) return true;
  const last = parseInt(props.getProperty('LAST_FULL_CHECK') || '0', 10);
  return Date.now() - last >= CONFIG.AUTOMATION.FULL_CHECK_MINUTES * 60 * 1000;
}

function processPending() {
  if (!shouldProcess_()) return; // nothing changed: finish in a fraction of a second
  const started = Date.now();
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) {
    Logger.log('Another run is in progress; skipping.');
    return;
  }
  try {
    const sheet = getSheet_(CONFIG.SHEETS.CANDIDATES);
    // A renamed or deleted header would otherwise make every row look empty
    // and silently stop all emails. Fail loudly instead (alert below).
    getHeaderMap_(sheet, CONFIG.REQUIRED_CANDIDATE_HEADERS);
    getHeaderMap_(getSheet_(CONFIG.SHEETS.LOG),
      ['timestamp', 'candidate_id', 'template_key', 'to', 'result', 'error', 'event_id']);
    // Clear the flag before reading, so an edit made during this run sets
    // it again and is picked up next minute.
    const props = PropertiesService.getScriptProperties();
    props.deleteProperty('WORK_WAITING');
    props.setProperty('LAST_FULL_CHECK', String(Date.now()));
    let keepWaiting = false;

    const rows = getRowObjects_(sheet);
    const waitMs = undoMinutes_() * 60 * 1000;
    const counts = { sent: 0, failed: 0, waiting: 0, waitingApproval: 0, later: 0, noEmail: 0, skipped: 0 };

    for (let i = 0; i < rows.length; i++) {
      if (Date.now() - started > CONFIG.AUTOMATION.MAX_RUN_MS) {
        Logger.log('Stopping early to stay under the time limit; the rest waits for the next run.');
        keepWaiting = true;
        break;
      }
      const row = rows[i];
      if (row.processing_state !== CONFIG.STATE.PENDING) continue;

      const action = STATUS_ACTIONS[row.status];
      if (!action) { counts.skipped++; continue; }
      if (action.later) { counts.later++; continue; }

      if (action.none) {
        updateRowByHeaders_(sheet, row._row, { processing_state: CONFIG.STATE.NO_EMAIL });
        counts.noEmail++;
        continue;
      }

      if (row.send_email !== true) { counts.skipped++; continue; }

      // Undo window: wait until the change is old enough.
      const changedAt = row.status_changed_at instanceof Date ? row.status_changed_at.getTime() : 0;
      if (changedAt && Date.now() - changedAt < waitMs) { counts.waiting++; keepWaiting = true; continue; }

      // Part 7: offer and announcement, each behind an HR manager approval.
      if (action.offer) {
        try {
          const result = processOfferRow_(sheet, row);
          if (result === 'sent') counts.sent++;
          else if (result === 'waiting') counts.waitingApproval++;
        } catch (err) {
          const message = String(err && err.message ? err.message : err);
          if (message.indexOf(QUOTA_ERROR_PREFIX) === 0) { counts.waiting++; keepWaiting = true; break; }
          const flagged = message.indexOf('Missing value') === 0;
          logSend_({ candidateId: row.candidate_id, templateKey: 'offer', to: row.email,
            result: flagged ? CONFIG.STATE.FLAGGED : CONFIG.STATE.FAILED, error: message });
          updateRowByHeaders_(sheet, row._row, {
            processing_state: flagged ? CONFIG.STATE.FLAGGED : CONFIG.STATE.FAILED,
            last_email: 'offer: ' + message,
          });
          counts.failed++;
        }
        continue;
      }

      const templateKey = action.template;

      try {
        // Part 5: interviews get a Calendar event with a Meet link first.
        let marker;
        if (action.interviewRound) {
          checkInterviewFields_(row);
          const ev = upsertInterviewEvent_(row, action.interviewRound);
          updateRowByHeaders_(sheet, row._row, {
            meet_link: ev.meetLink,
            calendar_event_id: ev.id,
          });
          row.meet_link = ev.meetLink;
          row.calendar_event_id = ev.id;
          marker = ev.id + '|' + ev.startIso;
        }
        // Part 5: rejected or withdrawn candidates lose any upcoming interview.
        if (action.cancelInterview && cancelUpcomingInterview_(row)) {
          logSend_({ candidateId: row.candidate_id, templateKey: 'calendar_cancel',
            result: 'Cancelled', eventId: row.calendar_event_id });
        }

        if (alreadySent_(row.candidate_id, templateKey, marker)) {
          // Candidate already has it; still make sure the interviewer got theirs.
          if (action.interviewRound) sendInterviewerBrief_(row, marker);
          updateRowByHeaders_(sheet, row._row, { processing_state: CONFIG.STATE.SENT });
          counts.skipped++;
          continue;
        }

        const to = sendCandidateEmail_(row, templateKey);
        logSend_({ candidateId: row.candidate_id, templateKey: templateKey, to: to, result: 'Sent',
          eventId: marker || '' });
        // The interviewer gets their own email with candidate details.
        if (action.interviewRound) sendInterviewerBrief_(row, marker);
        updateRowByHeaders_(sheet, row._row, {
          processing_state: CONFIG.STATE.SENT,
          last_email: templateKey,
          last_email_at: new Date(),
        });
        counts.sent++;
      } catch (err) {
        const message = String(err && err.message ? err.message : err);

        // Daily limit reached: keep the row Pending and stop this run.
        if (message.indexOf(QUOTA_ERROR_PREFIX) === 0) {
          Logger.log(message);
          counts.waiting++;
          keepWaiting = true;
          break;
        }

        let state;
        let result;
        if (message.indexOf('Missing value') === 0) {
          // HR must fix the data; retrying would not help.
          state = CONFIG.STATE.FLAGGED;
          result = CONFIG.STATE.FLAGGED;
        } else if (failedAttempts_(row.candidate_id, templateKey, row.status_changed_at) < 1) {
          // First failure: keep Pending so the next run tries once more.
          state = CONFIG.STATE.PENDING;
          result = 'Retry';
          keepWaiting = true;
        } else {
          state = CONFIG.STATE.FAILED;
          result = CONFIG.STATE.FAILED;
        }
        logSend_({ candidateId: row.candidate_id, templateKey: templateKey, to: row.email,
          result: result, error: message });
        updateRowByHeaders_(sheet, row._row, {
          processing_state: state,
          last_email: templateKey + ': ' + (result === 'Retry' ? 'will retry once: ' : '') + message,
        });
        counts.failed++;
      }
    }

    if (keepWaiting) markWork_();
    Logger.log('processPending: sent ' + counts.sent + ', failed or flagged ' + counts.failed +
      ', waiting ' + counts.waiting + ', waiting approval ' + counts.waitingApproval +
      ', later parts ' + counts.later +
      ', no email ' + counts.noEmail + ', skipped ' + counts.skipped);
  } catch (fatal) {
    // Something stopped the whole run (for example a renamed header or tab).
    const msg = String(fatal && fatal.message ? fatal.message : fatal);
    Logger.log('processPending stopped: ' + msg);
    try {
      notifyAdmin_('Email automation stopped', 'The automatic email run could not finish.\n\nReason: ' + msg +
        '\n\nNo emails are being sent until this is fixed.');
    } catch (ignore) {
      // If even the alert fails, the error below still shows in Executions.
    }
    throw fatal;
  } finally {
    lock.releaseLock();
  }
}

/**
 * Sends the interviewer their own email (template interviewer_brief):
 * candidate details, CV, round, time and Meet link. Sent once per
 * interview (same marker as the candidate invite), so a reschedule sends
 * a fresh one. A failure here is logged and reported to the admin but
 * never blocks the candidate's email.
 */
function sendInterviewerBrief_(row, marker) {
  const key = 'interviewer_brief';
  const to = String(row.interviewer_email || '').trim();
  if (!to || alreadySent_(row.candidate_id, key, marker)) return;
  try {
    const rendered = renderTemplateWithDefaults_(key, row, {
      Phone: 'Not provided',
      CVLink: 'Not provided',
    });
    const sentTo = sendEmail_(to, rendered);
    logSend_({ candidateId: row.candidate_id, templateKey: key, to: sentTo, result: 'Sent',
      eventId: marker || '' });
  } catch (err) {
    const message = String(err && err.message ? err.message : err);
    logSend_({ candidateId: row.candidate_id, templateKey: key, to: to, result: CONFIG.STATE.FAILED,
      error: message, eventId: marker || '' });
    try {
      notifyAdmin_('Interviewer email failed',
        'The interviewer email for ' + row.candidate_id + ' (' + to + ') could not be sent.\n\nReason: ' +
        message + '\n\nThe candidate invite was sent. Please forward the interview details to the interviewer.');
    } catch (ignore) {}
  }
}
