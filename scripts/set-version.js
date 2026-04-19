// =============================================================
// set-version.js
// -------------------------------------------------------------
// Generira src/version.js prije svakog builda / starta.
// Verzija dolazi iz package.json, commit iz git-a (ili Vercel env).
// Pokrenuto automatski kroz "prestart" i "prebuild" u package.json.
// =============================================================

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const pkg = require(path.join(__dirname, '..', 'package.json'));

// Commit: prvo probaj Vercel env, pa lokalni git, pa fallback "dev"
let commit = 'dev';
try {
  if (process.env.VERCEL_GIT_COMMIT_SHA) {
    commit = process.env.VERCEL_GIT_COMMIT_SHA;
  } else {
    commit = execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
  }
} catch (e) {
  commit = 'dev';
}

const shortCommit = commit.slice(0, 7);
const buildDate = new Date().toISOString().split('T')[0];

const content = `// AUTO-GENERATED — prepisuje ga scripts/set-version.js prije svakog builda.
// Ne editiraj ručno.
export const APP_VERSION = '${pkg.version}';
export const APP_COMMIT = '${shortCommit}';
export const BUILD_DATE = '${buildDate}';
`;

const outPath = path.join(__dirname, '..', 'src', 'version.js');
fs.writeFileSync(outPath, content, 'utf8');

console.log(`📦 v${pkg.version} · ${shortCommit} · ${buildDate}`);