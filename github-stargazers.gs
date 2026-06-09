
const SHEET_STARGAZER = "Github stargazers";

function* iterStargazers_(repo, firstPage) {
  let page = firstPage;

  while (true) {
    const url = "/repos/" + repo + "/stargazers?per_page=100&page=" + page.toFixed(0);
    Logger.log(url);
    const data = ghRequestWithRetry(url);

    if (!data || data.length === 0) break;

    for (const item of data) {
      if (!item.user) {
        throw Error("malformed payload");
      }

      const user = item.user;

      yield {
        login: user.login,
        id: user.id,
        starred_at: item.starred_at
      };
    }

    page++;
  }
}

function getUserDetails_(login) {
  const data = ghRequestWithRetry(`/users/${login}`) || {};

  return {
    name: data.name,
    email: data.email,
    company: data.company,
    location: data.location,
    bio: data.bio,
    twitter: data.twitter_username,
    blog: data.blog,
    followers: data.followers,
    following: data.following,
    public_repos: data.public_repos,
    public_gists: data.public_gists
  };
}

function mainGithubStargazers() {
  const repos = getRepoList();
  const now = new Date().toISOString().replace(/\.\d+Z$/, "Z");

  // Create or clear a sheet
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_STARGAZER);
  // sheet.clear();

  // Read existing logins into a Set for fast lookup
  const existingLogins = sheet.getRange("A2:Q").getValues();

  const countPerRepo = existingLogins.reduce((prev, curr) => {
    const repo = curr[0];
    if (!prev[repo]) {
      prev[repo] = 0
    }
    prev[repo]++
    return prev;
  }, {})
  const stargazersPerRepo = existingLogins.reduce((prev, curr) => {
    const repo = curr[0];
    const login = curr[2];
    if (!prev[repo]) {
      prev[repo] = {}
    }
    if (!prev[repo][login]) {
      prev[repo][login] = true;
    }
    return prev;
  }, {})

  // const header = [
  //   "repository", "user_id", "login", "name", "email", "company", "location",
  //   "bio", "twitter", "blog", "followers", "following", "public_repos",
  //   "public_gists", "starred_at", "scrapped_at", "updated_at"
  // ];
  // sheet.appendRow(header);

  let imported = 0;

  for (let repo of repos) {
    let count = 0;
    if (countPerRepo[repo]) {
      count = countPerRepo[repo];
    }

    let firstPage = Math.trunc((Math.trunc(count) / 100) + 1);

    // Read one page earlier, because some people might have removed stars.
    // Anyway, this is cheap since we dedup.
    if (firstPage > 1) {
      firstPage--;
    }

    for (const entry of iterStargazers_(repo, firstPage)) {
      if (stargazersPerRepo[repo] && stargazersPerRepo[repo][entry.login]) {
        continue;
      }

      const details = getUserDetails_(entry.login);

      const row = [
        repo,
        entry.id,
        entry.login,
        details.name,
        details.email,
        details.company,
        details.location,
        details.bio,
        details.twitter,
        details.blog,
        details.followers,
        details.following,
        details.public_repos,
        details.public_gists,
        entry.starred_at,
        now,
        now
      ];

      sheet.appendRow(row);

      Logger.log("Done: " + entry.login);
      Utilities.sleep(100); // polite delay

      if (imported >= 1000) {
        return;
      }

      imported++
    }
  }
}

function mainPeriodicGithubStargazersSyncOldestRows() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_STARGAZER);

  const data = sheet.getDataRange().getValues();
  if (data.length < 2) {
    Logger.log("No data rows.");
    return;
  }

  const header = data[0];
  const rows = data.slice(1);

  const colUpdatedAt = header.indexOf("updated_at");
  const colLogin = header.indexOf("login");

  if (colUpdatedAt === -1 || colLogin === -1) {
    throw new Error("Sheet missing required columns.");
  }

  // Parse, sort oldest first
  const parsed = rows.map((row, i) => ({
    rowIndex: i + 2,                         // sheet row index
    login: row[colLogin],
    original: row,
    updatedAt: new Date(row[colUpdatedAt])
  }));

  parsed.sort((a, b) => a.updatedAt - b.updatedAt);

  const batch = parsed.slice(0, 500);
  const now = new Date().toISOString().replace(/\.\d+Z$/, "Z");

  for (const entry of batch) {
    const details = getUserDetails_(entry.login);

    // Build full updated row from sheet's header structure
    const updatedRow = header.map((col, i) => {
      switch (col) {
        case "repository": return entry.original[0];
        case "user_id": return entry.original[1];
        case "login": return entry.login;
        case "name": return details.name;
        case "email": return details.email;
        case "company": return details.company;
        case "location": return details.location;
        case "bio": return details.bio;
        case "twitter": return details.twitter;
        case "blog": return details.blog;
        case "followers": return details.followers;
        case "following": return details.following;
        case "public_repos": return details.public_repos;
        case "public_gists": return details.public_gists;
        case "starred_at": return entry.original[i];
        case "scrapped_at": return entry.original[i];
        case "updated_at": return now;
        default: return entry.original[i];
      }
    });

    sheet.getRange(entry.rowIndex, 1, 1, updatedRow.length).setValues([updatedRow]);

    Logger.log("Updated: " + entry.login);
    Utilities.sleep(100);
  }

  Logger.log("Update complete.");
}
