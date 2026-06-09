
function appendRowsToSheet(sheetName, rows) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);

  // Get the last row with content
  const lastRow = sheet.getLastRow();
  
  // Get the range for the new data
  const range = sheet.getRange(lastRow + 1, 1, rows.length, rows[0].length);
  
  // Set the values in the range
  range.setValues(rows);
}
