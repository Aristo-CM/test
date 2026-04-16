/**
 * Optional backend for GitHub Pages data collection.
 * 1. Create a new Google Sheet with columns: timestamp | variant | event | plan | label | billing | raw_json
 * 2. Extensions → Apps Script → paste this file, set SHEET_ID and SHEET_NAME
 * 3. Deploy → New deployment → Web app:
 *    - Execute as: Me
 *    - Who has access: Anyone (or Anyone with Google account, depending on your needs)
 * 4. Copy the Web app URL into app.js → DATA_ENDPOINT
 *
 * Note: First deployment may require authorizing the script.
 */

var SHEET_ID = 'YOUR_SPREADSHEET_ID';
var SHEET_NAME = 'Sheet1';

function doPost(e) {
  try {
    var body = e.postData && e.postData.contents ? e.postData.contents : '{}';
    var data = JSON.parse(body);
    var sheet = SpreadsheetApp.openById(SHEET_ID).getSheetByName(SHEET_NAME);
    sheet.appendRow([
      data.ts || new Date().toISOString(),
      data.variant || '',
      data.event || '',
      (data.plan != null ? data.plan : ''),
      (data.label != null ? data.label : ''),
      (data.billing != null ? data.billing : ''),
      body
    ]);
    return jsonResponse({ ok: true });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

function doOptions() {
  return ContentService.createTextOutput('')
    .setMimeType(ContentService.MimeType.TEXT);
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
