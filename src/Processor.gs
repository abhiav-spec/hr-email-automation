/**
 * Processor.gs
 * Finds candidate rows that are waiting for an email and sends it.
 *
 * Part 3: handles status "Applied" (application received email).
 * Run processPending() by hand from the editor. Part 4 adds the timer,
 * the 10-minute undo window and the other statuses.
 */

/** Status -> template key. Extended in later parts. */
const STATUS_TEMPLATES = {
  'Applied': 'application_received',
};

function processPending() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) {
    Logger.log('Another run is in progress; skipping.');
    return;
  }
  try {
    const sheet = getSheet_(CONFIG.SHEETS.CANDIDATES);
    const rows = getRowObjects_(sheet);
    let sent = 0, failed = 0, skipped = 0;

    rows.forEach(function (row) {
      if (row.processing_state !== CONFIG.STATE.PENDING) return;
      if (row.send_email !== true) { skipped++; return; }
      const templateKey = STATUS_TEMPLATES[row.status];
      if (!templateKey) { skipped++; return; }

      if (alreadySent_(row.candidate_id, templateKey)) {
        updateRowByHeaders_(sheet, row._row, { processing_state: CONFIG.STATE.SENT });
        skipped++;
        return;
      }

      try {
        const to = sendCandidateEmail_(row, templateKey);
        const now = new Date();
        logSend_({ candidateId: row.candidate_id, templateKey: templateKey, to: to, result: 'Sent' });
        updateRowByHeaders_(sheet, row._row, {
          processing_state: CONFIG.STATE.SENT,
          last_email: templateKey,
          last_email_at: now,
        });
        sent++;
      } catch (err) {
        const message = String(err && err.message ? err.message : err);
        // Missing data is HR's to fix (Flagged); anything else is a send failure.
        const state = message.indexOf('Missing value') === 0 ? CONFIG.STATE.FLAGGED : CONFIG.STATE.FAILED;
        logSend_({ candidateId: row.candidate_id, templateKey: templateKey, to: row.email,
          result: state, error: message });
        updateRowByHeaders_(sheet, row._row, {
          processing_state: state,
          last_email: templateKey + ': ' + message,
        });
        failed++;
      }
    });

    Logger.log('processPending: sent ' + sent + ', failed or flagged ' + failed + ', skipped ' + skipped);
  } finally {
    lock.releaseLock();
  }
}
