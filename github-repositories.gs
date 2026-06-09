
const SHEET_STATS = 'Github repositories';

function mainGithubRepositories() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  const date = `${year}-${month}-${day}`;

  const repos = getRepoList();

  const stats = [];

  for (let repo of repos) {
    const base = ghRequestWithRetry(`/repos/${repo}`) || {};
    const views = ghRequestWithRetry(`/repos/${repo}/traffic/views`) || {};
    const clones = ghRequestWithRetry(`/repos/${repo}/traffic/clones`) || {};
    // const contributors = ghRequestWithRetry(`${repo}/repos/stats/contributors?per_page=100`);
    const weeklyViews = (views.views || []).slice(-7);
    const weeklyClones = (clones.clones || []).slice(-7);
    console.log("base", base)
    console.log("views", views)
    console.log("clones", clones)
    console.log("repo", repo)
    stats.push([
      repo,
      date,
      base.subscribers_count,
      base.forks_count,
      base.stargazers_count,
      base.open_issues_count,
      views.count,
      views.uniques,
      clones.count,
      clones.uniques,
      weeklyViews.reduce((acc, cur) => acc + cur.count, 0),
      weeklyViews.reduce((acc, cur) => acc + cur.uniques, 0),
      weeklyClones.reduce((acc, cur) => acc + cur.count, 0),
      weeklyClones.reduce((acc, cur) => acc + cur.uniques, 0),
      // contributors.length,
      // "",
    ]);
  }

  appendRowsToSheet(SHEET_STATS, stats);
}
