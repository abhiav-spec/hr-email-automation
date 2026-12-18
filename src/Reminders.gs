/**
 * Reminders.gs
 * Sends each candidate one reminder about 24 hours before their interview.
 * Runs every hour (time-driven trigger installed by setup()).
 *
 * A reminder is sent when:
 *   - status is "Round N – Scheduled" and the invite was already sent (state Sent)
 *   - send_email is ticked and a Meet link exists
 *   - the interview starts 22 to 25 hours from now
 *   - no reminder was sent for this exact interview (event + start time)
 * The 3-hour window means an hourly run can never miss an interview,
 * and the log check means it is never sent twice.
 */

function sendReminders() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) return;
  try {
    const sheet = getSheet_(CONFIG.SHEETS.CANDIDATES);
    getHeaderMap_(sheet, CONFIG.REQUIRED_CANDIDATE_HEADERS);
    const now = Date.now();
    const from = now + CONFIG.AUTOMATION.REMINDER_FROM_HOURS * 3600 * 1000;
    const to = now + CONFIG.AUTOMATION.REMINDER_TO_HOURS * 3600 * 1000;
    let sent = 0;

    getRowObjects_(sheet).forEach(function (row) {
      if (!/^Round \d – Scheduled$/.test(String(row.status))) return;
      if (row.processing_state !== CONFIG.STATE.SENT) return;
      if (row.send_email !== true || !row.meet_link) return;
      if (!(row.interview_datetime instanceof Date)) return;
      const start = row.interview_datetime.getTime();
      if (start < from || start > to) return;

      const marker = row.calendar_event_id + '|' + row.interview_datetime.toISOString();
      if (alreadySent_(row.candidate_id, 'interview_reminder', marker)) return;

      try {
        const sentTo = sendCandidateEmail_(row, 'interview_reminder');
        logSend_({ candidateId: row.candidate_id, templateKey: 'interview_reminder', to: sentTo,
          result: 'Sent', eventId: marker });
        sent++;
      } catch (err) {
        logSend_({ candidateId: row.candidate_id, templateKey: 'interview_reminder', to: row.email,
          result: CONFIG.STATE.FAILED, error: String(err && err.message ? err.message : err),
          eventId: marker });
      }
    });
    Logger.log('sendReminders: sent ' + sent);
  } catch (fatal) {
    try {
      notifyAdmin_('Interview reminders stopped', 'Reason: ' + (fatal && fatal.message ? fatal.message : fatal));
    } catch (ignore) {}
    throw fatal;
  } finally {
    lock.releaseLock();
  }
}
