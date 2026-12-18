/**
 * Summary.gs
 * Sends HR one summary email every evening (6 PM IST, trigger installed
 * by setup()): what was sent today, what needs fixing, what is waiting
 * for approval, and interviews in the next 2 days.
 * Goes to the HR contact (Script Property HR_CONTACT_EMAIL, else the
 * script owner). In test mode it goes to the test address like every email.
 */

function dailySummary() {
  const tz = CONFIG.TIME_ZONE;
  const now = new Date();
  const todayKey = Utilities.formatDate(now, tz, 'yyyy-MM-dd');

  // 1. Today's email activity, from the Email log.
  const counts = {};
  getRowObjects_(getSheet_(CONFIG.SHEETS.LOG)).forEach(function (r) {
    if (!(r.timestamp instanceof Date)) return;
    if (Utilities.formatDate(r.timestamp, tz, 'yyyy-MM-dd') !== todayKey) return;
    counts[r.result] = (counts[r.result] || 0) + 1;
  });

  // 2. Candidate rows that need attention.
  const rows = getRowObjects_(getSheet_(CONFIG.SHEETS.CANDIDATES));
  const problems = rows.filter(function (r) {
    return r.processing_state === CONFIG.STATE.FLAGGED || r.processing_state === CONFIG.STATE.FAILED;
  });
  const waitingApproval = rows.filter(function (r) {
    return r.status === 'Selected – Offer' && r.processing_state === CONFIG.STATE.PENDING &&
      (r.offer_approved !== true || r.announce_approved !== true);
  });
  const in48h = now.getTime() + 48 * 3600 * 1000;
  const upcoming = rows.filter(function (r) {
    return /^Round \d – Scheduled$/.test(String(r.status)) &&
      r.interview_datetime instanceof Date &&
      r.interview_datetime.getTime() >= now.getTime() &&
      r.interview_datetime.getTime() <= in48h;
  }).sort(function (a, b) { return a.interview_datetime - b.interview_datetime; });

  // 3. Build the email.
  const esc = escapeHtml_;
  const when = function (d) { return Utilities.formatDate(d, tz, 'EEE d MMM, h:mm a'); };
  let html = '<h3 style="margin:0 0 8px">HR email automation – daily summary</h3>' +
    '<p style="color:#666;margin:0 0 16px">' + esc(Utilities.formatDate(now, tz, 'EEEE, d MMMM yyyy')) + '</p>';

  html += '<h4>Emails today</h4><ul>' +
    '<li>Sent: <b>' + (counts.Sent || 0) + '</b></li>' +
    '<li>Flagged (data missing): <b>' + (counts.Flagged || 0) + '</b></li>' +
    '<li>Failed: <b>' + (counts.Failed || 0) + '</b></li>' +
    '<li>Retried: <b>' + (counts.Retry || 0) + '</b></li>' +
    '<li>Meetings cancelled: <b>' + (counts.Cancelled || 0) + '</b></li></ul>';

  html += '<h4>Needs your attention (' + problems.length + ')</h4>';
  html += problems.length
    ? '<ul>' + problems.map(function (r) {
        return '<li><b>' + esc(String(r.candidate_id)) + '</b> ' + esc(String(r.name)) + ' – ' +
          esc(String(r.processing_state)) + ': ' + esc(String(r.last_email || '')) + '</li>';
      }).join('') + '</ul><p style="color:#666">Fix the data in the sheet, then set the status again to retry.</p>'
    : '<p>Nothing. All good.</p>';

  html += '<h4>Waiting for HR manager approval (' + waitingApproval.length + ')</h4>';
  html += waitingApproval.length
    ? '<ul>' + waitingApproval.map(function (r) {
        const need = r.offer_approved !== true ? 'offer_approved' : 'announce_approved';
        return '<li><b>' + esc(String(r.candidate_id)) + '</b> ' + esc(String(r.name)) +
          ' – tick <code>' + need + '</code></li>';
      }).join('') + '</ul>'
    : '<p>None.</p>';

  html += '<h4>Interviews in the next 2 days (' + upcoming.length + ')</h4>';
  html += upcoming.length
    ? '<ul>' + upcoming.map(function (r) {
        return '<li>' + esc(when(r.interview_datetime)) + ' – <b>' + esc(String(r.name)) + '</b>, ' +
          esc(String(r.status)) + (r.meet_link ? ' – <a href="' + esc(String(r.meet_link)) + '">Meet link</a>' : ' – <i>no Meet link yet</i>') +
          '</li>';
      }).join('') + '</ul>'
    : '<p>None.</p>';

  const subject = 'HR automation summary – ' + Utilities.formatDate(now, tz, 'd MMM yyyy') +
    (problems.length ? ' – ' + problems.length + ' need attention' : '');
  sendEmail_(hrContactEmail_(), { subject: subject, html: html, text: htmlToText_(html) });
  Logger.log('dailySummary sent: ' + subject);
}
