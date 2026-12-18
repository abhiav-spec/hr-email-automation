/**
 * Offer.gs
 * Handles status "Selected – Offer" in two approved stages:
 *   1. offer email to the candidate, after offer_approved is ticked
 *   2. new-joiner announcement to every active department, after
 *      announce_approved is ticked
 * The row stays Pending until both are done, so the timer keeps checking.
 */

/**
 * Processes one "Selected – Offer" row.
 * Returns 'sent' (something was sent this run), 'waiting' (needs an
 * approval), or 'done' (both stages complete).
 */
function processOfferRow_(sheet, row) {
  let sentSomething = false;

  // Stage 1: offer email.
  if (!alreadySent_(row.candidate_id, 'offer')) {
    if (row.offer_approved !== true) {
      updateRowByHeaders_(sheet, row._row, { last_email: 'Waiting for HR manager: tick offer_approved' });
      return 'waiting';
    }
    const to = sendCandidateEmail_(row, 'offer');
    logSend_({ candidateId: row.candidate_id, templateKey: 'offer', to: to, result: 'Sent' });
    updateRowByHeaders_(sheet, row._row, { last_email: 'offer', last_email_at: new Date() });
    sentSomething = true;
  }

  // Stage 2: department announcement.
  if (row.announce_approved !== true) {
    updateRowByHeaders_(sheet, row._row, {
      last_email: sentSomething ? 'offer (announcement waiting for announce_approved)'
        : 'Waiting for HR manager: tick announce_approved',
    });
    return sentSomething ? 'sent' : 'waiting';
  }

  const lists = activeDepartmentLists_();
  if (!lists.length) throw new Error('Missing value for: Departments tab has no active mailing list');

  const rendered = renderTemplate_('joiner_announcement', row);
  lists.forEach(function (list) {
    // One announcement per department list, never twice.
    if (alreadySent_(row.candidate_id, 'joiner_announcement', list)) return;
    const to = sendEmail_(list, rendered);
    logSend_({ candidateId: row.candidate_id, templateKey: 'joiner_announcement', to: to,
      result: 'Sent', eventId: list });
    sentSomething = true;
  });

  updateRowByHeaders_(sheet, row._row, {
    processing_state: CONFIG.STATE.SENT,
    last_email: 'offer + joiner_announcement (' + lists.length + ' departments)',
    last_email_at: new Date(),
  });
  return sentSomething ? 'sent' : 'done';
}

/** Mailing-list addresses of all active departments. */
function activeDepartmentLists_() {
  return getRowObjects_(getSheet_(CONFIG.SHEETS.DEPARTMENTS))
    .filter(function (d) { return d.active === true && String(d.mailing_list_email).trim(); })
    .map(function (d) { return String(d.mailing_list_email).trim(); });
}
