/**
 * Intake.gs
 * Runs when a candidate submits the Google Form.
 * Copies the answers into the Candidates tab with a new candidate ID
 * and status "Applied". No email is sent here; the email engine (Part 3+)
 * picks up rows marked Pending.
 *
 * Trigger: installable "On form submit" for this spreadsheet (see Setup.gs).
 */

function onFormSubmitInstalled(e) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) {
    // Another run is writing; throw so the execution shows as failed and can be checked.
    throw new Error('Could not get the script lock to add a new applicant.');
  }
  try {
    const answers = readAnswers_(e);
    const sheet = getSheet_(CONFIG.SHEETS.CANDIDATES);
    const id = nextCandidateId_(sheet);
    const duplicate = isDuplicateApplication_(sheet, answers.email, answers.role);
    const now = new Date();

    const rowNumber = appendRowByHeaders_(sheet, {
      candidate_id: id,
      name: answers.name,
      email: answers.email,
      phone: answers.phone,
      role: answers.role,
      cv_link: answers.cv,
      status: CONFIG.STATUS.APPLIED,
      // The "Application received" email needs no HR action, so it is pre-ticked.
      // Duplicates are not ticked, so they never get a second email.
      send_email: !duplicate,
      offer_approved: false,
      announce_approved: false,
      status_changed_at: now,
      processing_state: duplicate ? CONFIG.STATE.FLAGGED : CONFIG.STATE.PENDING,
      last_email: duplicate ? 'Duplicate application: check with HR' : '',
    });

    // Send "Application received" straight away. An application is not an
    // HR action, so it needs no undo window. If sending fails, the row stays
    // Pending and the timer tries again within a minute.
    if (!duplicate) {
      const candidate = {
        candidate_id: id, name: answers.name, email: answers.email,
        role: answers.role, status: CONFIG.STATUS.APPLIED,
      };
      try {
        const to = sendCandidateEmail_(candidate, 'application_received');
        logSend_({ candidateId: id, templateKey: 'application_received', to: to, result: 'Sent' });
        updateRowByHeaders_(sheet, rowNumber, {
          processing_state: CONFIG.STATE.SENT,
          last_email: 'application_received',
          last_email_at: new Date(),
        });
      } catch (err) {
        Logger.log('Instant application email failed, timer will retry: ' + err);
        markWork_();
      }
    }
  } finally {
    lock.releaseLock();
  }
}

/** Reads form answers from the event by question title. */
function readAnswers_(e) {
  const nv = (e && e.namedValues) || {};
  const q = CONFIG.QUESTIONS;
  const get = function (title) {
    const v = nv[title];
    return v && v.length ? String(v[0]).trim() : '';
  };
  const answers = {
    name: get(q.NAME),
    email: get(q.EMAIL).toLowerCase(),
    phone: get(q.PHONE),
    role: get(q.ROLE),
    cv: get(q.CV),
  };
  if (!answers.name || !answers.email) {
    throw new Error('Form answer is missing name or email. Check the question titles in Config.gs.');
  }
  return answers;
}

/** True if the same email already applied for the same role. */
function isDuplicateApplication_(sheet, email, role) {
  const emails = getColumnValues_(sheet, 'email');
  const roles = getColumnValues_(sheet, 'role');
  for (let i = 0; i < emails.length; i++) {
    if (String(emails[i]).trim().toLowerCase() === email &&
        String(roles[i]).trim() === role) {
      return true;
    }
  }
  return false;
}
