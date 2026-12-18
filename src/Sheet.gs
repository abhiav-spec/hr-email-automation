/**
 * Sheet.gs
 * Helpers for reading and writing the Google Sheet.
 * Columns are always found by header name, never by position,
 * so moving or adding columns does not break the script.
 */

/**
 * Returns the HR spreadsheet.
 * Works both when the script is bound to the sheet (Extensions > Apps Script)
 * and when it is a standalone project: then the sheet ID must be saved in
 * Project Settings > Script Properties as SPREADSHEET_ID.
 */
function getSpreadsheet_() {
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) return active;
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (!id) {
    throw new Error('No spreadsheet found. Add a Script Property SPREADSHEET_ID ' +
      '(Project Settings > Script Properties) with the ID of the HR sheet.');
  }
  return SpreadsheetApp.openById(id);
}

/** Returns a tab by name, or throws a clear error if it is missing. */
function getSheet_(name) {
  const sheet = getSpreadsheet_().getSheetByName(name);
  if (!sheet) {
    throw new Error('Tab "' + name + '" not found. Do not rename the tabs.');
  }
  return sheet;
}

/**
 * Returns a map of header name -> column number (1-based) for a tab.
 * Throws if any of the required headers is missing.
 */
function getHeaderMap_(sheet, requiredHeaders) {
  const lastCol = sheet.getLastColumn();
  const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  const map = {};
  headers.forEach(function (h, i) {
    const key = String(h).trim();
    if (key) map[key] = i + 1;
  });
  (requiredHeaders || []).forEach(function (h) {
    if (!map[h]) {
      throw new Error('Header "' + h + '" is missing in tab "' + sheet.getName() +
        '". Do not rename or delete header cells.');
    }
  });
  return map;
}

/**
 * Appends one row to a tab using an object of {header: value}.
 * Headers not in the object are left empty.
 */
function appendRowByHeaders_(sheet, rowObject) {
  const headerMap = getHeaderMap_(sheet, Object.keys(rowObject));
  const width = sheet.getLastColumn();
  const row = new Array(width).fill('');
  Object.keys(rowObject).forEach(function (h) {
    row[headerMap[h] - 1] = rowObject[h];
  });
  // Not sheet.getLastRow(): empty checkboxes count as "used" rows, so the
  // new row would land far below the data (bug found in manual testing).
  const target = lastDataRow_(sheet) + 1;
  if (target > sheet.getMaxRows()) sheet.insertRowsAfter(sheet.getMaxRows(), 50);
  sheet.getRange(target, 1, 1, width).setValues([row]);
  return target;
}

/**
 * Last row that has a value in column A (the key column: candidate_id or
 * timestamp). Rows below that only hold empty checkboxes or formatting.
 */
function lastDataRow_(sheet) {
  const last = sheet.getLastRow();
  if (last < 2) return 1;
  const colA = sheet.getRange(1, 1, last, 1).getValues();
  for (let r = colA.length - 1; r >= 1; r--) {
    if (String(colA[r][0]).trim() !== '') return r + 1;
  }
  return 1;
}

/**
 * Reads all data rows of a tab as objects {header: value}.
 * Each object also has _row: its row number in the sheet.
 */
function getRowObjects_(sheet) {
  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();
  if (lastRow < 2) return [];
  const values = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  const headers = values[0].map(function (h) { return String(h).trim(); });
  const rows = [];
  for (let r = 1; r < values.length; r++) {
    const obj = { _row: r + 1 };
    headers.forEach(function (h, c) { if (h) obj[h] = values[r][c]; });
    rows.push(obj);
  }
  return rows;
}

/** Updates some cells of one row, by header name. */
function updateRowByHeaders_(sheet, rowNumber, changes) {
  const headerMap = getHeaderMap_(sheet, Object.keys(changes));
  Object.keys(changes).forEach(function (h) {
    sheet.getRange(rowNumber, headerMap[h]).setValue(changes[h]);
  });
}

/** Returns all values in a column (by header), excluding the header row. */
function getColumnValues_(sheet, header) {
  const col = getHeaderMap_(sheet, [header])[header];
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  return sheet.getRange(2, col, lastRow - 1, 1).getValues().map(function (r) {
    return r[0];
  });
}

/**
 * Next candidate ID, e.g. ATV-003.
 * Looks at the highest existing number, so deleted rows never cause reuse
 * of an ID that is still in the sheet. Call inside a script lock.
 */
function nextCandidateId_(sheet) {
  const prefix = CONFIG.ID_PREFIX;
  let max = 0;
  getColumnValues_(sheet, 'candidate_id').forEach(function (v) {
    const s = String(v);
    if (s.indexOf(prefix) === 0) {
      const n = parseInt(s.slice(prefix.length), 10);
      if (!isNaN(n) && n > max) max = n;
    }
  });
  return prefix + String(max + 1).padStart(CONFIG.ID_DIGITS, '0');
}
