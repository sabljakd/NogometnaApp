// Upisuje oznaku verzije prije svakog builda. Broj je broj commitova na
// GitHubu do objavljenog commita, pa raste sam sa svakom promjenom.

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const REPO = 'https://github.com/sabljakd/NogometnaApp';
const API = 'https://api.github.com/repos/sabljakd/NogometnaApp';

// Veliki broj se diže ručno, kad stranica postane bitno drugačija:
//   1 - veljača 2025: aplikacija za jedan tim
//   2 - travanj 2026: svatko može otvoriti svoj tim, javni alati
//   3 - prosinac 2026: novi izgled, ELO, nove stranice tima, engleski
// Mali broj raste sam i ne kreće ispočetka.
const MAJOR = 3;

const run = (command) =>
  execSync(command, { cwd: path.join(__dirname, '..'), stdio: ['ignore', 'pipe', 'ignore'], timeout: 30000 })
    .toString()
    .trim();
const attempt = (action) => {
  try {
    return action();
  } catch (e) {
    return null;
  }
};

const commit = process.env.VERCEL_GIT_COMMIT_SHA || attempt(() => run('git rev-parse HEAD'));

const countFromGit = () => {
  // Vercel preuzme samo zadnjih nekoliko commitova; dohvati povijest bez datoteka.
  if (run('git rev-parse --is-shallow-repository') === 'true') {
    run(`git fetch --quiet --unshallow --filter=tree:0 ${REPO} ${commit}`);
  }
  return Number(run(`git rev-list --count ${commit}`));
};

const countFromApi = () => {
  const headers = run(`curl -sSfI --max-time 15 "${API}/commits?sha=${commit}&per_page=1"`);
  return Number(headers.match(/[?&]page=(\d+)>; rel="last"/)[1]);
};

const count = commit && /^[0-9a-f]{40}$/.test(commit) ? attempt(countFromGit) || attempt(countFromApi) : null;
const shortCommit = commit ? commit.slice(0, 7) : 'dev';
// Ako broj nije dostupan, ostaje samo oznaka commita, a ne pogrešan broj.
const label = count ? `v${MAJOR}.${count} · ${shortCommit}` : shortCommit;
const buildDate = new Date().toISOString().split('T')[0];

const content = `// AUTO-GENERATED — prepisuje ga scripts/set-version.js prije svakog builda.
// Ne editiraj ručno.
export const APP_VERSION = '${label}';
export const BUILD_DATE = '${buildDate}';
`;

fs.writeFileSync(path.join(__dirname, '..', 'src', 'version.js'), content, 'utf8');
console.log(`📦 ${label} · ${buildDate}`);
