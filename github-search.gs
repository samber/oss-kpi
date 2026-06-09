const SHEET_SEARCH_STATS = 'Github search stats';

function ghDiscussionCount_(query) {
  const body = {
    query: `query($q:String!){ search(query:$q, type:DISCUSSION){ discussionCount } }`,
    variables: { q: query },
  };
  return ghGraphqlRequestWithRetry(body).data.search.discussionCount;
}

function ghSearchCounts_(query) {
  const enc = s => encodeURIComponent(s);

  const rest = [
    // Code counter is partially broken: https://github.com/github/rest-api-description/issues/2956
    ['code',         `/search/code?q=${enc(query)}&per_page=1`],
    ['repositories', `/search/repositories?q=${enc(query)}&per_page=1`],
    ['issues',       `/search/issues?q=${enc(query + ' is:issue')}&per_page=1`],
    ['pull_requests',`/search/issues?q=${enc(query + ' is:pr')}&per_page=1`],
    ['issues_open',       `/search/issues?q=${enc(query + ' is:issue is:open')}&per_page=1`],
    ['pull_requests_open',`/search/issues?q=${enc(query + ' is:pr is:open')}&per_page=1`],
    ['issues_closed',       `/search/issues?q=${enc(query + ' is:issue is:closed')}&per_page=1`],
    ['pull_requests_closed',`/search/issues?q=${enc(query + ' is:pr is:closed')}&per_page=1`],
    ['users',        `/search/users?q=${enc(query)}&per_page=1`],
    ['commits',      `/search/commits?q=${enc(query)}&per_page=1`],
    ['topics',       `/search/topics?q=${enc(query)}&per_page=1`],
  ];

  const output = rest.reduce((acc, [name, path], i) => {
    Utilities.sleep(500); // very low rate limit in search queries

    Logger.log(`Req: ${path}`);

    acc[name] = (ghRequestWithRetry(path, { 'X-GitHub-Api-Version': '2022-11-28' }) || {}).total_count;

    return acc;
  }, {});

  output.discussions = ghDiscussionCount_(query);
  return output;
}

function mainGithubSearch() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  const date = `${year}-${month}-${day}`;

  const queries = [GITHUB_PROFILE].concat(getRepoList());
  //const queries = [GITHUB_PROFILE];

  const output = queries.map((q) => {
    const result = ghSearchCounts_(q);

    Utilities.sleep(5000); // very low rate limit in search queries

    Logger.log(`Fetched stats for "${q}"`)

    return [
      q,
      date,
      // WARNING: you should not trust this column - GH is migrating its search engine and api reply with false counters
      // See: https://github.com/github/rest-api-description/issues/2956
      result.code,
      result.repositories,
      result.issues,
      result.issues_open,
      result.issues_closed,
      result.pull_requests,
      result.pull_requests_open,
      result.pull_requests_closed,
      result.discussions,
      result.users,
      result.commits,
      result.topics,
    ]
  });

  appendRowsToSheet(SHEET_SEARCH_STATS, output);

  Logger.log("✅ Done");
}
