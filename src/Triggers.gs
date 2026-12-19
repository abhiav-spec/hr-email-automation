/**
 * Triggers.gs
 * Watches HR's edits in the Candidates tab.
 * When status or interview date changes, the row is stamped and queued
 * (processing_state = Pending). Nothing is sent here: processPending sends
 * it after the undo window, so HR can correct a mistake.
 *
 * Trigger: installable "On edit" for the spreadsheet (installed by setup()).
 * Note: edits made by scripts or the Sheets API do not fire this trigger;
 * only edits a person makes in the sheet do.
 */

function onEditInstalled(e) {
  if (!e || !e.range) return;
  const range = e.range;
  const sheet = range.getSheet();
  if (sheet.getName() !== CONFIG.SHEETS.CANDIDATES) return;

  const firstRow = range.getRow();
  const lastRow = firstRow + range.getNumRows() - 1;
  if (lastRow < 2) return; // header row only

  const headerMap = getHeaderMap_(sheet, ['status_changed_at', 'processing_state']);
  const firstCol = range.getColumn();
  const lastCol = firstCol + range.getNumColumns() - 1;
  const touchedWatched = CONFIG.AUTOMATION.WATCHED_HEADERS.some(function (h) {
    const c = headerMap[h];
    return c && c >= firstCol && c <= lastCol;
  });
  if (!touchedWatched) return;

  const now = new Date();
  let queued = false;
  const startRow = Math.max(firstRow, 2);
  for (let r = startRow; r <= lastRow; r++) {
    // Skip empty rows (for example a status pasted below the data).
    const id = sheet.getRange(r, headerMap['candidate_id'] || 1).getValue();
    if (!id) continue;
    sheet.getRange(r, headerMap['status_changed_at']).setValue(now);
    sheet.getRange(r, headerMap['processing_state']).setValue(CONFIG.STATE.PENDING);
    queued = true;
  }
  if (queued) markWork_(); // the next timer run (within a minute) picks it up
}
