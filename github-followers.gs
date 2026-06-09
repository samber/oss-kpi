
const SHEET_STATS_FOLLOWERS = 'Github Followers';

function mainGithubFollowers() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  const date = `${year}-${month}-${day}`;

  const profile = ghRequestWithRetry(`/users/${GITHUB_PROFILE}`);
  if (!profile) {
    throw Error(`Profile not found: ${GITHUB_PROFILE}`)
  }

  const stats = [];
  stats.push([
      date,
      profile.followers,
      profile.following,
      profile.public_repos,
      profile.public_gists,
  ]);

  appendRowsToSheet(SHEET_STATS_FOLLOWERS, stats);
}
