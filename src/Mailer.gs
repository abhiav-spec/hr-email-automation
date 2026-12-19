/**
 * Mailer.gs
 * Sends emails through MailApp (Gmail) or, when the Script Property
 * MAIL_PROVIDER = zoho, through the company's Zoho Mail account (ZohoMail.gs).
 * MailApp only needs permission to send mail, unlike GmailApp, which asks for
 * full mailbox access. Admin alerts always use MailApp, so they still arrive
 * if Zoho is the thing that broke.
 */

/** Errors starting with this text mean "stop for today, keep the row Pending". */
const QUOTA_ERROR_PREFIX = 'QUOTA: ';

/**
 * Emails the script owner about a problem that stops the automation.
 * Sent at most once per hour per problem, so a broken header does not
 * produce an email every 5 minutes. Goes to the Script Property ADMIN_EMAIL,
 * else the script owner.
 */
function notifyAdmin_(subject, details) {
  const cache = CacheService.getScriptCache();
  const key = 'alert_' + Utilities.base64Encode(subject).slice(0, 200);
  if (cache.get(key)) return;
  cache.put(key, '1', 60 * 60);
  MailApp.sendEmail({
    to: PropertiesService.getScriptProperties().getProperty('ADMIN_EMAIL') ||
      Session.getEffectiveUser().getEmail(),
    subject: '[HR Automation alert] ' + subject,
    body: details + '\n\nOpen the Apps Script project > Executions for the full error.',
    name: CONFIG.EMAIL.SENDER_NAME,
  });
}

/** True unless the Script Property TEST_MODE is set to "false". */
function isTestMode_() {
  const v = PropertiesService.getScriptProperties().getProperty('TEST_MODE');
  if (v === null) return CONFIG.EMAIL.TEST_MODE_DEFAULT;
  return String(v).toLowerCase() !== 'false';
}

/** Where emails go in test mode: Script Property TEST_EMAIL, else the script owner. */
function testRecipient_() {
  return PropertiesService.getScriptProperties().getProperty('TEST_EMAIL') ||
    Session.getEffectiveUser().getEmail();
}

/**
 * Sends one email. Returns the address it was actually sent to.
 * In test mode the real recipient is shown at the top of the body.
 */
function sendEmail_(to, rendered) {
  let recipient = to;
  let subject = rendered.subject;
  let html = rendered.html;
  let text = rendered.text;

  if (isTestMode_()) {
    recipient = testRecipient_();
    subject = CONFIG.EMAIL.TEST_SUBJECT_PREFIX + subject;
    const note = 'TEST MODE: in live use this email would go to ' + to;
    html = '<p style="color:#b00020"><b>' + escapeHtml_(note) + '</b></p>' + html;
    text = note + '\n\n' + text;
  }

  if (useZoho_()) {
    zohoSendEmail_(recipient, subject, html);
    return recipient;
  }

  const quota = MailApp.getRemainingDailyQuota();
  if (quota < 1) throw new Error(QUOTA_ERROR_PREFIX + 'daily email limit reached; will send on the next day.');

  MailApp.sendEmail({
    to: recipient,
    subject: subject,
    htmlBody: html,
    body: text,
    name: CONFIG.EMAIL.SENDER_NAME,
    replyTo: hrContactEmail_(),
  });
  return recipient;
}

/** Renders a template for a candidate and sends it to the candidate. */
function sendCandidateEmail_(candidate, templateKey) {
  const rendered = renderTemplate_(templateKey, candidate);
  return sendEmail_(candidate.email, rendered);
}
