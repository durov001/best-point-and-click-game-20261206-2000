// CLEAVE — hand-in entrypoint.
//
// This program is the entry's courier: it gathers the playable game and its
// screenshots out of this repository, lays them out in the output directory
// the platform grades, and asks the kit's dossier builder to describe them.
// It writes nothing of its own invention — the dossier is whatever the kit
// computes from the copied files, and if the kit refuses the entry, this
// program stops loudly instead of handing in a half-made dossier.
//
// Run it from anywhere; the repository is found from this file's own
// location, not from the working directory. The output directory comes from
// MAKEFUN_OUTPUT_DIR, or defaults to /output in the grading sandbox.

import { cpSync, mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildDossier } from './vendor/makefun-game.ts';

// The bounty gate's own limits, as the dossier builder understands them:
// at most four screenshots of at most 256 KiB each, a game tree of at most
// 993 entries and 48 MiB, paths of at most 1000 bytes, and a text budget of
// 1 MiB for the dossier's source listing. Nothing here truncates in
// practice — the game is a handful of small files — but the caps are the
// gate's, so a dossier that passes here passes there.
const DOSSIER_CAPS = {
  text_max_bytes: 1024 * 1024,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

function outputDir(): string {
  const fromEnv = (process.env.MAKEFUN_OUTPUT_DIR ?? '').trim();
  const chosen = fromEnv === '' ? '/output' : fromEnv;
  const absolute = resolve(chosen);
  // Never let a bad variable wipe the repository or the filesystem root.
  if (absolute === REPO_ROOT || absolute === '/' || absolute === dirname(REPO_ROOT)) {
    fail(`refusing to use ${JSON.stringify(chosen)} as the output directory`);
  }
  return absolute;
}

function requireDir(label: string, path: string): void {
  let info;
  try {
    info = statSync(path);
  } catch {
    fail(`${label} is missing: ${path}`);
  }
  if (!info.isDirectory()) fail(`${label} is not a directory: ${path}`);
}

function main(): void {
  const out = outputDir();
  const gameSource = join(REPO_ROOT, 'game');
  const shotsSource = join(REPO_ROOT, 'screenshots');
  requireDir('game/', gameSource);
  requireDir('screenshots/', shotsSource);

  // The output directory is wholly ours: clear it, then lay out the entry.
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  cpSync(gameSource, join(out, 'game'), { recursive: true });
  cpSync(shotsSource, join(out, 'screenshots'), { recursive: true });

  // Build the dossier from the copied tree. If the kit refuses the entry
  // — a missing index.html, an oversized screenshot, a cap blown — the
  // throw below ends the run here, and no dossier.json is written at all.
  let dossier: Uint8Array;
  try {
    dossier = buildDossier(out, DOSSIER_CAPS);
  } catch (err) {
    fail(`dossier refused: ${err instanceof Error ? err.message : String(err)}`);
  }
  writeFileSync(join(out, 'dossier.json'), dossier);

  console.log(`main.ts: wrote ${out} (dossier.json ${dossier.length} bytes)`);
}

main();
