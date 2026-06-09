const SHEET_GA_LIST = "List GA";
const SHEET_GA_STATS = "GA stats";

function ga4Request_(url, token, body) {
  const res = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    headers: {
      Authorization: 'Bearer ' + token
    },
    payload: JSON.stringify(body),
    muteHttpExceptions: true
  });

  return JSON.parse(res.getContentText());
}

function getLast7DaysDates_() {
  var today = new Date();
  today.setDate(today.getDate() - 1);
  var startDate = new Date(today);
  startDate.setDate(today.getDate() - 6); // 6 days ago, inclusive of today makes 7 days
  
  const formattedStartDate = Utilities.formatDate(startDate, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  const formattedEndDate = Utilities.formatDate(today, Session.getScriptTimeZone(), 'yyyy-MM-dd');

  return {startDate: formattedStartDate, endDate: formattedEndDate};
}

function fetchGA4Data_(website, propertyId) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_GA_STATS);

  // Set date range
  const dates = getLast7DaysDates_();

  // Build the request payload
  const request1 = {
    "dateRanges": [
      {
        "startDate": dates.startDate,
        "endDate": dates.endDate
      }
    ],
    "metrics": [
      {
        "name": "active7DayUsers"
      },
      {
        "name": "active28DayUsers"
      },
      {
        "name": "newUsers"
      },
      {
        "name": "totalUsers"
      },
      {
        "name": "sessions"
      },
    ],
    "limit": 1000
  };
  const request2 = {
    "dateRanges": [
      {
        "startDate": dates.startDate,
        "endDate": dates.endDate
      }
    ],
    "metrics": [
      {
        "name": "bounceRate"
      },
      {
        "name": "averageSessionDuration"
      },
      {
        "name": "screenPageViews"
      },
      {
        "name": "screenPageViewsPerSession"
      },
      {
        "name": "screenPageViewsPerUser"
      },
      {
        "name": "sessionsPerUser"
      },
    ],
    "limit": 1000
  };

  // Call the Analytics Data API
  const url = 'https://analyticsdata.googleapis.com/v1beta/properties/' + encodeURIComponent(propertyId) + ':runReport';
  const token = ScriptApp.getOAuthToken();

  // requests to GA are splitted in 2, because too big
  const json1 = ga4Request_(url, token, request1);
  const json2 = ga4Request_(url, token, request2);

  Logger.log(website, propertyId)
  // Logger.log(json1);
  // Logger.log(json2);

  sheet.appendRow([
    website,
    propertyId,
    dates.startDate,
    dates.endDate,
    getValueOr0_(json1, 0),
    getValueOr0_(json1, 1),
    getValueOr0_(json1, 2),
    getValueOr0_(json1, 3),
    getValueOr0_(json1, 4),
    getValueOr0_(json2, 0),
    getValueOr0_(json2, 1),
    getValueOr0_(json2, 2),
    getValueOr0_(json2, 3),
    getValueOr0_(json2, 4),
    getValueOr0_(json2, 5),
  ]);
}

function getValueOr0_(json, nth) {
  if (json.rows == null || json.rows.length == 0) {
    return 0;
  }

  if (json.rows[0].metricValues == null || json.rows[0].metricValues.length < nth + 1) {
    return 0;
  }

  return json.rows[0].metricValues[nth].value;
}

function getGAList_() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_GA_LIST);
  const range = sheet.getRange("A2:B");
  const values = range.getValues();
  return values.filter((row) => row[0] && row[1]).map((row) => {
    return {
      website: row[0],
      propertyId: row[1]
    };
  });
}

function mainGA() {
  const list = getGAList_();
  for (let item of list) {
    fetchGA4Data_(item.website, item.propertyId);
  }
}
