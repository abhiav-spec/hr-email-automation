/**
 * Setup.gs
 * One-time setup. Run "HR Automation > Run setup" from the sheet menu
 * (or run setup() in the editor), signed in as the account that should
 * own the automation. Safe to run again: it never creates a second form
 * or a second trigger.
 */

function setup() {
  const ss = getSpreadsheet_();
  ss.setSpreadsheetTimeZone(CONFIG.TIME_ZONE);

  // Check that all four tabs exist before doing anything else.
  Object.keys(CONFIG.SHEETS).forEach(function (k) {
    getSheet_(CONFIG.SHEETS[k]);
  });

  const form = getOrCreateForm_(ss);
  installTrigger_('onFormSubmitInstalled', function (builder) {
    return builder.forSpreadsheet(ss).onFormSubmit();
  });
  // Part 4: watch HR edits, and send waiting emails on a timer.
  installTrigger_('onEditInstalled', function (builder) {
    return builder.forSpreadsheet(ss).onEdit();
  });
  // The timer is always re-created, so a change to TIMER_MINUTES takes
  // effect the next time setup() runs.
  removeTriggers_('processPending');
  installTrigger_('processPending', function (builder) {
    return builder.timeBased().everyMinutes(CONFIG.AUTOMATION.TIMER_MINUTES);
  });
  // Part 7: interview reminders, checked every hour.
  installTrigger_('sendReminders', function (builder) {
    return builder.timeBased().everyHours(1);
  });
  // Part 8: daily summary for HR at about 6 PM IST.
  installTrigger_('dailySummary', function (builder) {
    return builder.timeBased().atHour(18).everyDays(1).inTimezone(CONFIG.TIME_ZONE);
  });

  markWork_(); // first timer run checks every row

  const msg = 'Setup complete.\n\n' +
    'Form (share this link with candidates):\n' + form.getPublishedUrl() + '\n\n' +
    'Form editor:\n' + form.getEditUrl();
  Logger.log(msg);
  try {
    if (SpreadsheetApp.getActiveSpreadsheet()) SpreadsheetApp.getUi().alert(msg);
  } catch (err) {
    // No UI when run from the editor without the sheet open; the log has the links.
  }
}

/** Returns the saved form, or creates it and links its responses to this sheet. */
function getOrCreateForm_(ss) {
  const props = PropertiesService.getScriptProperties();
  const savedId = props.getProperty(CONFIG.FORM.PROPERTY_KEY);
  if (savedId) {
    try {
      return FormApp.openById(savedId);
    } catch (err) {
      // Saved form was deleted; create a new one below.
    }
  }

  // A copied sheet brings a copy of its form with it. Reuse that form
  // (refreshing its title and texts) instead of creating a second one.
  const linkedUrl = ss.getFormUrl();
  if (linkedUrl) {
    const linked = FormApp.openByUrl(linkedUrl);
    refreshFormTexts_(linked);
    props.setProperty(CONFIG.FORM.PROPERTY_KEY, linked.getId());
    return linked;
  }

  const f = CONFIG.FORM;
  const q = CONFIG.QUESTIONS;
  const form = FormApp.create(f.TITLE)
    .setDescription(f.DESCRIPTION)
    .setCollectEmail(false)
    .setAllowResponseEdits(false)
    .setLimitOneResponsePerUser(false)
    .setConfirmationMessage(
      'Thank you for applying. You will receive a confirmation email shortly.');

  form.addTextItem().setTitle(q.NAME).setRequired(true);

  form.addTextItem().setTitle(q.EMAIL).setRequired(true)
    .setValidation(FormApp.createTextValidation()
      .requireTextIsEmail()
      .setHelpText('Please enter a valid email address.')
      .build());

  form.addTextItem().setTitle(q.PHONE).setRequired(true)
    .setValidation(FormApp.createTextValidation()
      .requireTextMatchesPattern('^[+0-9 ]{10,15}$')
      .setHelpText('Please enter a valid phone number (10 to 15 digits).')
      .build());

  form.addListItem().setTitle(q.ROLE).setRequired(true)
    .setChoiceValues(f.ROLES);

  form.addTextItem().setTitle(q.CV).setRequired(true)
    .setHelpText('A Google Drive, OneDrive or Dropbox link that anyone with the link can view.')
    .setValidation(FormApp.createTextValidation()
      .requireTextIsUrl()
      .setHelpText('Please enter a valid link starting with https://')
      .build());

  form.addCheckboxItem().setTitle(q.CONSENT).setRequired(true)
    .setChoiceValues([f.CONSENT_TEXT]);

  // Send responses to this spreadsheet (Google adds a "Form responses" tab).
  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());

  props.setProperty(CONFIG.FORM.PROPERTY_KEY, form.getId());
  return form;
}

/** Applies the current CONFIG title, description, roles and consent text to an existing form. */
function refreshFormTexts_(form) {
  const f = CONFIG.FORM;
  const q = CONFIG.QUESTIONS;
  form.setTitle(f.TITLE).setDescription(f.DESCRIPTION);
  form.getItems().forEach(function (item) {
    if (item.getTitle() === q.ROLE && item.getType() === FormApp.ItemType.LIST) {
      item.asListItem().setChoiceValues(f.ROLES);
    }
    if (item.getTitle() === q.CONSENT && item.getType() === FormApp.ItemType.CHECKBOX) {
      item.asCheckboxItem().setChoiceValues([f.CONSENT_TEXT]);
    }
  });
}

/** Deletes every trigger for a handler. */
function removeTriggers_(handlerName) {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === handlerName) ScriptApp.deleteTrigger(t);
  });
}

/** Creates a trigger for a handler only if one does not already exist. */
function installTrigger_(handlerName, configure) {
  const exists = ScriptApp.getProjectTriggers().some(function (t) {
    return t.getHandlerFunction() === handlerName;
  });
  if (!exists) {
    configure(ScriptApp.newTrigger(handlerName)).create();
  }
}
