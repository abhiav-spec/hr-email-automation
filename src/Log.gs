/**
 * Log.gs
 * Writes every email attempt to the "Email log" tab and answers
 * "was this email already sent?" for duplicate protection.
 */

function logSend_(entry) {
  const sheet = getSheet_(CONFIG.SHEETS.LOG);
  appendRowByHeaders_(sheet, {
    timestamp: new Date(),
    candidate_id: entry.candidateId || '',
    template_key: entry.templateKey || '',
    to: entry.to || '',
    result: entry.result || '',
    error: entry.error || '',
    event_id: entry.eventId || '',
  });
}

/** True if this template was already sent successfully to this candidate. */
function alreadySent_(candidateId, templateKey) {
  const rows = getRowObjects_(getSheet_(CONFIG.SHEETS.LOG));
  return rows.some(function (r) {
    return r.candidate_id === candidateId &&
      r.template_key === templateKey &&
      r.result === 'Sent';
  });
}
