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
    TITLE: 'Atavishalla – Job Application',
    DESCRIPTION:
      'Thank you for your interest in joining Atavishalla. ' +
      'Please fill in your details and share a link to your CV. ' +
      'Our HR team will review your application and contact you by email.',
    ROLES: ['Software Developer', 'HR Executive', 'Other'],
    CONSENT_TEXT:
      'I agree that Atavishalla may store and use the details I have shared ' +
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
    SENDER_NAME: 'Atavishalla HR',
    COMPANY_NAME: 'Atavishalla',
    // Test mode: every email goes to the TEST_EMAIL Script Property (or the
    // script owner's address) and gets "[TEST]" in the subject.
    // Change only through the Script Property TEST_MODE = false.
    TEST_MODE_DEFAULT: true,
    TEST_SUBJECT_PREFIX: '[TEST] ',
  },

  // Values written by the script
  STATUS: {
    APPLIED: 'Applied',
  },
  STATE: {
    PENDING: 'Pending',
    SENT: 'Sent',
    FAILED: 'Failed',
    FLAGGED: 'Flagged',
  },
};
