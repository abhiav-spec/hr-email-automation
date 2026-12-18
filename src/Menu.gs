/**
 * Menu.gs
 * Adds an "HR Automation" menu to the sheet when it opens.
 */

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('HR Automation')
    .addItem('Run setup', 'setup')
    .addItem('Show form link', 'showFormLink')
    .addToUi();
}

function showFormLink() {
  const id = PropertiesService.getScriptProperties().getProperty(CONFIG.FORM.PROPERTY_KEY);
  const ui = SpreadsheetApp.getUi();
  if (!id) {
    ui.alert('No form yet. Run "HR Automation > Run setup" first.');
    return;
  }
  ui.alert('Application form link:\n' + FormApp.openById(id).getPublishedUrl());
}
