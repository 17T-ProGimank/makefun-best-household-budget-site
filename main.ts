// main.ts — entrypoint for "The Family Ledger" (best-household-budget-site).
// Packs the static site under app/ plus the screenshots/ folder into the
// output directory and writes dossier.json for the make.fun scorer.
// Node 22, standard library only. No network access anywhere in this file.
import { cp, mkdir, readdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
} as const;

const here = path.dirname(fileURLToPath(import.meta.url));
const appDir = path.join(here, 'app');
const shotsDir = path.join(here, 'screenshots');

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

async function countFiles(dir: string): Promise<number> {
  let total = 0;
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    total += entry.isDirectory() ? await countFiles(full) : 1;
  }
  return total;
}

async function main(): Promise<void> {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
  const appStat = await stat(appDir).catch(() => null);
  if (!appStat || !appStat.isDirectory()) {
    fail(`app/ directory is missing at ${appDir} — nothing to package`);
  }
  await mkdir(outDir, { recursive: true });
  await cp(appDir, path.join(outDir, 'app'), { recursive: true });
  const shotsStat = await stat(shotsDir).catch(() => null);
  if (shotsStat?.isDirectory()) {
    await cp(shotsDir, path.join(outDir, 'screenshots'), { recursive: true });
  }
  const dossier = buildDossier(outDir, CAPS);
  await writeFile(path.join(outDir, 'dossier.json'), dossier);
  const appFiles = await countFiles(path.join(outDir, 'app'));
  const shotFiles = shotsStat?.isDirectory()
    ? await countFiles(path.join(outDir, 'screenshots'))
    : 0;
  console.log(
    `The Family Ledger: packaged ${appFiles} app files + ${shotFiles} screenshots into ${outDir} (dossier.json ${dossier.byteLength} bytes)`,
  );
}

main().catch((err: unknown) => {
  fail(err instanceof Error ? err.message : String(err));
});
