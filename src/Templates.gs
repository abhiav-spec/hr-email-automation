/**
 * Templates.gs
 * Loads email templates from the "Email templates" tab and fills in
 * placeholders such as {Name} with values from a candidate row.
 */

/** Returns the active template row for a key, or throws if missing. */
function getTemplate_(templateKey) {
  const rows = getRowObjects_(getSheet_(CONFIG.SHEETS.TEMPLATES));
  const t = rows.find(function (r) {
    return String(r.template_key).trim() === templateKey;
  });
  if (!t) throw new Error('Template "' + templateKey + '" not found in the Email templates tab.');
  if (t.active !== true) throw new Error('Template "' + templateKey + '" is not active.');
  if (!String(t.subject).trim() || !String(t.body_html).trim()) {
    throw new Error('Template "' + templateKey + '" has an empty subject or body.');
  }
  return t;
}

/**
 * Builds the placeholder values for a candidate row.
 * Empty values are left out, so a template that needs them fails clearly.
 */
function placeholderValues_(candidate) {
  const tz = CONFIG.TIME_ZONE;
  const when = candidate.interview_datetime instanceof Date ? candidate.interview_datetime : null;
  const joining = candidate.joining_date instanceof Date ? candidate.joining_date : null;
  const roundMatch = String(candidate.status || '').match(/Round (\d)/);

  const values = {
    Name: candidate.name,
    FirstName: String(candidate.name || '').split(' ')[0],
    Role: candidate.role,
    CandidateId: candidate.candidate_id,
    Round: roundMatch ? roundMatch[1] : '',
    InterviewDate: when ? Utilities.formatDate(when, tz, 'EEEE, d MMMM yyyy') : '',
    InterviewTime: when ? Utilities.formatDate(when, tz, 'h:mm a') + ' IST' : '',
    Duration: candidate.interview_duration_min ? candidate.interview_duration_min + ' minutes' : '',
    MeetLink: candidate.meet_link,
    JoiningDate: joining ? Utilities.formatDate(joining, tz, 'd MMMM yyyy') : '',
    Department: candidate.department,
    ReportingManager: candidate.reporting_manager,
    CandidateEmail: candidate.email,
    Phone: candidate.phone,
    CVLink: candidate.cv_link,
    HRContact: hrContactEmail_(),
    CompanyName: CONFIG.EMAIL.COMPANY_NAME,
  };
  Object.keys(values).forEach(function (k) {
    if (values[k] === '' || values[k] === null || values[k] === undefined) delete values[k];
  });
  return values;
}

/**
 * Replaces every {Placeholder} in text. Values are HTML-escaped when
 * asHtml is true. Throws if any placeholder has no value.
 */
function fillPlaceholders_(text, values, asHtml) {
  const missing = [];
  const out = String(text).replace(/\{(\w+)\}/g, function (match, key) {
    if (!(key in values)) {
      missing.push(key);
      return match;
    }
    return asHtml ? escapeHtml_(String(values[key])) : String(values[key]);
  });
  if (missing.length) {
    throw new Error('Missing value for: ' + missing.filter(unique_).join(', '));
  }
  return out;
}

/** Renders subject, HTML body and plain-text body for a template and row. */
function renderTemplate_(templateKey, candidate) {
  const t = getTemplate_(templateKey);
  const values = placeholderValues_(candidate);
  const subject = fillPlaceholders_(t.subject, values, false);
  const html = fillPlaceholders_(t.body_html, values, true);
  return { subject: subject, html: html, text: htmlToText_(html) };
}

/**
 * Renders a template with extra fallback values for fields that may be
 * empty (used for the interviewer email, where a missing phone number
 * should not stop the email).
 */
function renderTemplateWithDefaults_(templateKey, candidate, defaults) {
  const t = getTemplate_(templateKey);
  const values = Object.assign({}, defaults, placeholderValues_(candidate));
  const html = fillPlaceholders_(t.body_html, values, true);
  return { subject: fillPlaceholders_(t.subject, values, false), html: html, text: htmlToText_(html) };
}

function escapeHtml_(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** Simple HTML-to-text for the plain-text copy of an email. */
function htmlToText_(html) {
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<li>/gi, '- ')
    .replace(/<\/li>/gi, '\n')
    .replace(/<a [^>]*href="([^"]+)"[^>]*>([^<]*)<\/a>/gi, '$2 ($1)')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function unique_(v, i, a) { return a.indexOf(v) === i; }

/** HR contact shown in emails: Script Property HR_CONTACT_EMAIL, else the script owner. */
function hrContactEmail_() {
  return PropertiesService.getScriptProperties().getProperty('HR_CONTACT_EMAIL') ||
    Session.getEffectiveUser().getEmail();
}
