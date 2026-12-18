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

/**
 * How many times sending this template to this candidate has failed
 * since the row was last queued (so an old failure that HR has since
 * fixed does not count against a new attempt).
 */
function failedAttempts_(candidateId, templateKey, since) {
  const sinceMs = since instanceof Date ? since.getTime() : 0;
  const rows = getRowObjects_(getSheet_(CONFIG.SHEETS.LOG));
  return rows.filter(function (r) {
    const t = r.timestamp instanceof Date ? r.timestamp.getTime() : 0;
    return r.candidate_id === candidateId &&
      r.template_key === templateKey &&
      (r.result === 'Failed' || r.result === 'Retry') &&
      t >= sinceMs;
  }).length;
}

/**
 * True if this template was already sent successfully to this candidate.
 * For interview invites pass a marker (event ID + start time) so a
 * rescheduled interview gets a new invite, but the same one is never sent twice.
 */
function alreadySent_(candidateId, templateKey, marker) {
  const rows = getRowObjects_(getSheet_(CONFIG.SHEETS.LOG));
  return rows.some(function (r) {
    return r.candidate_id === candidateId &&
      r.template_key === templateKey &&
      r.result === 'Sent' &&
      (marker === undefined || r.event_id === marker);
  });
}
