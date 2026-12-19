/**
 * Config.gs
 * Central settings for the HR email automation.
 * Change values here (or in Script Properties later), never inside other files.
 */

const CONFIG = {
  // Tab names in the Google Sheet. The script finds tabs by these exact names.
  SHEETS: {
    CANDIDATES: 'Candidates',
    TEMPLATES: 'Email templates',
    DEPARTMENTS: 'Departments',
    LOG: 'Email log',
  },

  // Candidate ID format: ATV-001, ATV-002, ...
  ID_PREFIX: 'ATV-',
  ID_DIGITS: 3,

  TIME_ZONE: 'Asia/Kolkata',

  // Google Form settings (Part 2)
  FORM: {
    TITLE: 'Atavishaala – Job Application',
    DESCRIPTION:
      'Thank you for your interest in joining Atavishaala. ' +
      'Please fill in your details and share a link to your CV. ' +
      'Our HR team will review your application and contact you by email.',
    ROLES: ['Software Developer', 'HR Executive', 'Other'],
    CONSENT_TEXT:
      'I agree that Atavishaala may store and use the details I have shared ' +
      'for this hiring process.',
    // Script Property key where the form ID is saved after setup
    PROPERTY_KEY: 'FORM_ID',
  },

  // Exact question titles in the form. Intake.gs reads answers by these titles.
  QUESTIONS: {
    NAME: 'Full name',
    EMAIL: 'Email address',
    PHONE: 'Phone number',
    ROLE: 'Role applied for',
    CV: 'Link to your CV',
    CONSENT: 'Consent',
  },

  // Email settings (Part 3)
  EMAIL: {
    SENDER_NAME: 'Atavishaala HR',
    COMPANY_NAME: 'Atavishaala',
    // Test mode: every email goes to the TEST_EMAIL Script Property (or the
    // script owner's address) and gets "[TEST]" in the subject.
    // Change only through the Script Property TEST_MODE = false.
    TEST_MODE_DEFAULT: true,
    TEST_SUBJECT_PREFIX: '[TEST] ',
  },

  // Status automation (Part 4)
  AUTOMATION: {
    // Minutes a status change waits before its email is sent (undo window).
    // Override with Script Property UNDO_MINUTES (e.g. 2 while testing).
    UNDO_MINUTES_DEFAULT: 2,
    // How often the timer runs processPending (allowed: 1, 5, 10, 15, 30).
    // 5 minutes + a 2-minute undo window = emails 2 to 7 minutes after a change.
    TIMER_MINUTES: 1,
    // The timer does a full check at least this often, even when no HR edit
    // was seen (safety net for edits made by scripts or the Sheets API).
    FULL_CHECK_MINUTES: 15,
    // Editing any of these columns re-queues the row.
    // Approvals are watched too (Part 7), so an accidental tick can be undone.
    WATCHED_HEADERS: ['status', 'interview_datetime', 'offer_approved', 'announce_approved', 'send_email'],
    // Reminder window (Part 7): interviews starting between these many hours from now.
    REMINDER_FROM_HOURS: 22,
    REMINDER_TO_HOURS: 25,
    // Stop a run after this long so it never hits Google's 6-minute limit.
    MAX_RUN_MS: 5 * 60 * 1000,
  },

  // Every header the automation needs in the Candidates tab (Part 6).
  // processPending checks these first and raises an alert if any is missing.
  REQUIRED_CANDIDATE_HEADERS: [
    'candidate_id', 'name', 'email', 'role', 'status', 'interview_datetime',
    'interview_duration_min', 'interviewer_email', 'send_email', 'department',
    'joining_date', 'reporting_manager', 'offer_approved', 'announce_approved',
    'meet_link', 'calendar_event_id', 'status_changed_at', 'processing_state',
    'last_email', 'last_email_at',
  ],

  // Values written by the script
  STATUS: {
    APPLIED: 'Applied',
  },
  STATE: {
    PENDING: 'Pending',
    SENT: 'Sent',
    FAILED: 'Failed',
    FLAGGED: 'Flagged',
    NO_EMAIL: 'No email',
  },
};
