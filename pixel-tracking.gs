// CONFIG
const PIXEL_TRACKING_LIST_SHEET_NAME = "List pixel trackers";
const PIXEL_TRACKING_SHEET_NAME = "Pixel tracking";

function getPixelCounters_(name, trackerId) {
  const badgeUrl = `https://visitor-badge.laobi.icu/badge?page_id=${encodeURIComponent(trackerId)}&style=flat-square`;

  const response = UrlFetchApp.fetch(badgeUrl, { muteHttpExceptions: false });

  if (response.getResponseCode() !== 200) {
    console.error("Fetch failed:", response.getResponseCode());
    return;
  }

  const svg = response.getContentText();

  // The badge SVG contains the count as the last numeric text node
  // Typical shields.io/flat-square format: <text ...>1,234</text>
  const matches = svg.match(/<text[^>]*>(\d[\d,]*)<\/text>/g);
  if (!matches || matches.length === 0) {
    console.error("Could not parse count from SVG:", svg.substring(0, 300));
    return;
  }

  // Take the last match (label is first, value is last)
  const lastMatch = matches[matches.length - 1];
  const rawCount = lastMatch.match(/>([^<]+)</)[1].replace(/,/g, "");
  const count = parseInt(rawCount, 10);

  if (isNaN(count)) {
    console.error("Parsed value is not a number:", rawCount);
    return;
  }

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(PIXEL_TRACKING_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(PIXEL_TRACKING_SHEET_NAME);
    sheet.appendRow(["name", "tracker id", "timestamp", "views"]);
  }

  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  const date = `${year}-${month}-${day}`;

  sheet.appendRow([name, trackerId, date, count]);

  console.log(`Recorded ${count} views at ${date}`);
}

function getPixelList_() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(PIXEL_TRACKING_LIST_SHEET_NAME);
  const range = sheet.getRange("A2:B");
  const values = range.getValues();
  return values.map((row) => {
    return {
      name: row[0],
      pixelId: row[1]
    };
  });
}

function mainGithubPixelTracking() {
  const list = getPixelList_();
  for (let item of list) {
    getPixelCounters_(item.name, item.pixelId);
  }
}
