
const GITHUB_PROFILE = 'samber';
const SHEET_LIST = 'List GitHub repositories';

function getRepoList() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_LIST);
  const range = sheet.getRange("A2:B");
  const values = range.getValues();
  return values.filter((row) => row[0] && row[1]).map((row) => `${row[0]}/${row[1]}`)
}

const GITHUB_TOKENS = [
  // https://github.com/settings/personal-access-tokens/
  // Required PAT permissions:
  //   - repo          → read traffic data (views, clones) — requires push access on target repos
  //   - read:user     → fetch user profile details (email, company, bio…)
  "github_pat_xxxxxxxx",
];

function ghRequestWithRetry(path, headers) {
  headers = headers || {};

  let lastResult = null;

  for (let token of GITHUB_TOKENS) {
    try {
      const [status, result] = ghRequest_(path, token, headers);
      if (status == 404 || status == 403) {
        lastResult = result;
        continue;
      }
      return result;
    } catch (err) {
      Logger.log(err);
      Utilities.sleep(100); // fucking rate limits
    }
  }

  return lastResult;
  //throw Error(`Could not fetch GitHub data: ${path}`);
}

function ghRequest_(path, token, headers) {
  headers = Object.assign({}, {
    Authorization: 'Bearer ' + token,
    Accept: 'application/vnd.github.v3.star+json',
  }, headers);

  const url = 'https://api.github.com' + path;
  
  const response = UrlFetchApp.fetch(url, {
    headers: headers,
    muteHttpExceptions: true,
    followRedirects: true,
  });
  
  return [response.getResponseCode(), JSON.parse(response.getContentText())];
}

function ghGraphqlRequestWithRetry(body, headers) {
  headers = headers || {};

  for (let token of GITHUB_TOKENS) {
    try {
      const [status, result] = ghGraphqlRequest_(body, token, headers);
      if (status == 404 || status == 403) {
        continue;
      }
      return result;
    } catch (err) {
      Logger.log(err);
      Utilities.sleep(100); // protect ourselves against rate limits
    }
  }

  throw Error('Could not fetch GitHub data');
}

function ghGraphqlRequest_(body, token, headers) {
  headers = Object.assign({}, {
    Authorization: 'Bearer ' + token,
  }, headers);

  const res = UrlFetchApp.fetch('https://api.github.com/graphql', {
    method: 'post',
    contentType: 'application/json',
    headers: headers,
    payload: JSON.stringify(body),
    muteHttpExceptions: true,
    followRedirects: true,
  });

  return [res.getResponseCode(), JSON.parse(res.getContentText())]
}

function ghBrowserRequestWithRetry(url) {
  for (let i = 0; i < 3; i++) {
    const [code, result] = ghBrowserRequest_(url);
    if (code === 200) {
      return result
    }

    Logger.log(`HTTP ${code} on ${url} — sleeping 2s then retrying`);
    Utilities.sleep(2000);
  }

  return null;
}

function ghBrowserRequest_(url) {
  Logger.log(url)
  const res = UrlFetchApp.fetch(`https://github.com${url}`, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; AppsScript github-dependents)',
      'Accept': 'text/html',
    },
    muteHttpExceptions: true,
    followRedirects: true,
  });

  return [res.getResponseCode(), res.getContentText()];
}
