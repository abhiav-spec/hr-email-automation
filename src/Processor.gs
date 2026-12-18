/**
 * Processor.gs
 * Finds candidate rows waiting for an email and sends it.
 *
 * Runs automatically every 10 minutes (time-driven trigger installed by
 * setup()), and can also be run by hand from the editor.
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
  'Round 1 – Scheduled': { later: 'Part 5: needs Meet link' },
  'Round 1 – Selected': { none: true },
  'Round 2 – Scheduled': { later: 'Part 5: needs Meet link' },
  'Round 2 – Selected': { none: true },
  'Round 3 – Scheduled': { later: 'Part 5: needs Meet link' },
  'Selected – Offer': { later: 'Part 7: needs offer approval' },
  'Rejected': { template: 'rejection' },
  'On hold': { template: 'on_hold' },
  'Withdrawn': { template: 'withdrawal_confirmation' },
};

/** Undo window in minutes (Script Property UNDO_MINUTES, else the default). */
function undoMinutes_() {
  const v = parseInt(PropertiesService.getScriptProperties().getProperty('UNDO_MINUTES'), 10);
  return isNaN(v) || v < 0 ? CONFIG.AUTOMATION.UNDO_MINUTES_DEFAULT : v;
}

function processPending() {
  const started = Date.now();
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) {
    Logger.log('Another run is in progress; skipping.');
    return;
  }
  try {
    const sheet = getSheet_(CONFIG.SHEETS.CANDIDATES);
    const rows = getRowObjects_(sheet);
    const waitMs = undoMinutes_() * 60 * 1000;
    const counts = { sent: 0, failed: 0, waiting: 0, later: 0, noEmail: 0, skipped: 0 };

    for (let i = 0; i < rows.length; i++) {
      if (Date.now() - started > CONFIG.AUTOMATION.MAX_RUN_MS) {
        Logger.log('Stopping early to stay under the time limit; the rest waits for the next run.');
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
      if (changedAt && Date.now() - changedAt < waitMs) { counts.waiting++; continue; }

      const templateKey = action.template;
      if (alreadySent_(row.candidate_id, templateKey)) {
        updateRowByHeaders_(sheet, row._row, { processing_state: CONFIG.STATE.SENT });
        counts.skipped++;
        continue;
      }

      try {
        const to = sendCandidateEmail_(row, templateKey);
        logSend_({ candidateId: row.candidate_id, templateKey: templateKey, to: to, result: 'Sent' });
        updateRowByHeaders_(sheet, row._row, {
          processing_state: CONFIG.STATE.SENT,
          last_email: templateKey,
          last_email_at: new Date(),
        });
        counts.sent++;
      } catch (err) {
        const message = String(err && err.message ? err.message : err);
        const state = message.indexOf('Missing value') === 0 ? CONFIG.STATE.FLAGGED : CONFIG.STATE.FAILED;
        logSend_({ candidateId: row.candidate_id, templateKey: templateKey, to: row.email,
          result: state, error: message });
        updateRowByHeaders_(sheet, row._row, {
          processing_state: state,
          last_email: templateKey + ': ' + message,
        });
        counts.failed++;
      }
    }

    Logger.log('processPending: sent ' + counts.sent + ', failed or flagged ' + counts.failed +
      ', waiting (undo window) ' + counts.waiting + ', later parts ' + counts.later +
      ', no email ' + counts.noEmail + ', skipped ' + counts.skipped);
  } finally {
    lock.releaseLock();
  }
}
