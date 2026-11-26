// The Family Ledger — household budget site (Node 22, standard library only).
//
// This is the entrypoint the grader runs. The site itself is the plain
// static files in the app/ folder next to this file: index.html plus its
// own modules, stylesheet and seed data. There is no build step and
// nothing is fetched over the network, so handing the entry in is just
// copying files: app/ and (when present) screenshots/ go into the output
// directory, and a dossier.json is written there for the judge. The
// dossier is produced by the vendored make.fun library — leave
// vendor/makefun-frontend.ts exactly as it came from the kit, because the
// scorer rebuilds the dossier with its own copy and the two must agree.
//
// To try it outside the grader's container:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

// Directory holding this file, and where the finished entry goes.
const rootDir = dirname(fileURLToPath(import.meta.url));
const destDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const siteDir = join(rootDir, 'app');
const shotsDir = join(rootDir, 'screenshots');

// A missing app/ would hand in an empty entry, so stop loudly instead.
if (!existsSync(siteDir)) {
  console.error('error: app/ not found beside main.ts: ' + siteDir);
  process.exit(1);
}

// Recursively count files under a directory (files only, not folders),
// so the run summary can say how much was actually handed in.
function tallyFiles(folder) {
  let total = 0;
  for (const item of readdirSync(folder, { withFileTypes: true })) {
    total += item.isDirectory() ? tallyFiles(join(folder, item.name)) : 1;
  }
  return total;
}

mkdirSync(destDir, { recursive: true });
cpSync(siteDir, join(destDir, 'app'), { recursive: true });
let handedIn = tallyFiles(siteDir);

// Screenshots are produced by a separate builder step and may not exist
// yet when this runs. An absent screenshots/ folder is fine: create the
// empty output folder so the dossier layout is stable, and copy the
// shots only when they are there. (The vendored buildDossier itself
// still refuses an entry with no screenshots at all — it needs a cover
// — so a screenshots-less run stops there, after the copy step has
// already succeeded; that is the library's rule, not a missing folder.)
mkdirSync(join(destDir, 'screenshots'), { recursive: true });
let shots = 0;
if (existsSync(shotsDir)) {
  cpSync(shotsDir, join(destDir, 'screenshots'), { recursive: true });
  shots = tallyFiles(shotsDir);
  handedIn += shots;
}

// Scorer caps (reference/gate.json): text_max_bytes is the only one that
// changes the byte counts; the rest refuse entries the scorer would
// refuse anyway — at most 4 screenshots, each at most 256 KiB; at most
// 993 files and directories in app/, at most 16 MiB of app files (app/
// counts beside /output's own 1000-entry cap, its screenshots/ and
// dossier.json).
const dossierText = buildDossier(destDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
});
writeFileSync(join(destDir, 'dossier.json'), dossierText);
console.log(
  'The Family Ledger: copied ' + handedIn + ' files (' + shots +
  ' screenshot' + (shots === 1 ? '' : 's') + ') to ' + destDir +
  '; dossier.json ' + Buffer.byteLength(dossierText, 'utf8') + ' bytes',
);
