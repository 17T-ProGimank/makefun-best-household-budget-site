// The Family Ledger — round 2 entrypoint.
//
// Copies the static site (app/) and its screenshots (screenshots/) from this
// repository into the output directory and writes the dossier.json the
// make.fun scorer rebuilds with vendor/makefun-frontend.ts.
//
//   MAKEFUN_OUTPUT_DIR=out node main.ts
//
// With no MAKEFUN_OUTPUT_DIR set the output goes to /output. Node 22,
// standard library only.

import { buildDossier } from './vendor/makefun-frontend.ts';
import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

function copyTree(source: string, target: string, label: string): number {
  if (!existsSync(source) || !statSync(source).isDirectory()) fail(`${label} is missing: ${source}`);
  mkdirSync(target, { recursive: true });
  cpSync(source, target, { recursive: true });
  return countEntries(target);
}

function countEntries(dir: string): number {
  // Counts every file under dir (directories excluded; the dossier counts
  // both, but this is only the one-line summary).
  let n = 0;
  const walk = (d: string): void => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      if (e.isDirectory()) walk(join(d, e.name));
      else n += 1;
    }
  };
  walk(dir);
  return n;
}

const appDir = join(repoRoot, 'app');
if (!existsSync(appDir) || !statSync(appDir).isDirectory()) {
  fail(`app/ is missing in ${repoRoot}: nothing to hand in`);
}

mkdirSync(outputDir, { recursive: true });
const appFiles = copyTree(appDir, join(outputDir, 'app'), 'app/');
const shotDir = join(repoRoot, 'screenshots');
const shotFiles = existsSync(shotDir) ? copyTree(shotDir, join(outputDir, 'screenshots'), 'screenshots/') : 0;

const dossier = buildDossier(outputDir, DOSSIER_CAPS);
writeFileSync(join(outputDir, 'dossier.json'), dossier);

console.log(
  `The Family Ledger round 2: ${appFiles} app files + ${shotFiles} screenshots -> ${outputDir} (dossier.json ${dossier.length} bytes)`,
);
