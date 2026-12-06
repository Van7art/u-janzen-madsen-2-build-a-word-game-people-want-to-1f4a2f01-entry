// Compound Forge — the hand-in program for this entry.
//
// The game itself lives in game/ beside this file: plain static files
// (index.html plus its scripts and stylesheet, no libraries, no network)
// that any static server can serve and desktop Chrome can open and play.
// This program copies game/ and screenshots/ into the output directory
// and writes output/dossier.json with buildDossier from the vendored
// make.fun library, which is the summary the judge reads.
//
// Run it locally with:
//   MAKEFUN_OUTPUT_DIR=out node main.ts
// The grader runs it with /output as the output directory instead.

import { closeSync, cpSync, existsSync, lstatSync, mkdirSync, openSync, readSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  buildDossier,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the gate scores against (this bounty's gate.json): the text
// budget for the dossier, at most 4 screenshots of 256 KiB each, and the
// game tree at most 993 files and directories, 48 MiB in all, with no
// path longer than 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outDir, { recursive: true });
// Start from a clean slate: cpSync merges into an existing directory, so
// a stale file left in the output by an earlier run (a screenshot since
// deleted from the repo, say) would otherwise be handed in as well.
for (const stale of ['game', 'screenshots', 'dossier.json']) {
  rmSync(join(outDir, stale), { recursive: true, force: true });
}
cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`main.ts: wrote dossier.json (${dossier.length} bytes) for Compound Forge`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at the first thing it refuses; list everything it
  // would refuse so a local run shows the whole problem at once.
  const problems = findProblems(outDir);
  console.error(`main.ts: no dossier.json written — buildDossier refuses this entry (${err.message})`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exitCode = 1;
}

// ---- what would make buildDossier refuse, checked independently ----

/** True when `path` exists and is a directory; false for anything else. */
function isDir(path: string): boolean {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

/** The first 8 bytes of a file, for the PNG/JPEG magic check. */
function firstBytes(path: string): Buffer {
  const head = Buffer.alloc(8);
  const fd = openSync(path, 'r');
  try {
    readSync(fd, head, 0, 8, 0);
  } finally {
    closeSync(fd);
  }
  return head;
}

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/**
 * Every reason buildDossier would refuse the output directory, as plain
 * lines: game/ shape (plain files only, entry and byte caps, index.html
 * present and small enough) and screenshots/ shape (3–4 PNG/JPEG files,
 * named sanely, each within its byte cap). Returns [] when nothing is wrong.
 */
function findProblems(out: string): string[] {
  const problems: string[] = [];
  const pretty = (n: number): string => n.toLocaleString('en-US');

  // game/: walk it depth-first, counting entries and bytes, noting long
  // paths and anything that is not a plain file or directory.
  const gameDir = join(out, 'game');
  if (!isDir(gameDir)) {
    problems.push('game/ is missing or is not a directory');
  } else {
    let entries = 0;
    let bytes = 0;
    let indexBytes: number | undefined;
    const walk = (dir: string, rel: string): void => {
      let listing;
      try {
        listing = readdirSync(dir, { withFileTypes: true });
      } catch {
        problems.push(`game/${rel} cannot be listed`);
        return;
      }
      for (const entry of listing) {
        const relPath = rel === '' ? entry.name : `${rel}/${entry.name}`;
        if (Buffer.byteLength(relPath) > GAME_PATH_MAX_BYTES) {
          problems.push(`game/${relPath} has a path of ${pretty(Buffer.byteLength(relPath))} bytes (max ${pretty(GAME_PATH_MAX_BYTES)})`);
        }
        entries += 1;
        const full = join(dir, entry.name);
        if (entry.isDirectory()) {
          walk(full, relPath);
        } else if (entry.isFile()) {
          const size = lstatSync(full).size;
          bytes += size;
          if (relPath === 'index.html') indexBytes = size;
        } else {
          problems.push(`game/${relPath} is a link or special file, not a plain file`);
        }
      }
    };
    walk(gameDir, '');
    if (entries > (caps.game_max_files ?? Infinity)) {
      problems.push(`game/ holds ${pretty(entries)} files and directories (max ${pretty(caps.game_max_files!)})`);
    }
    if (bytes > (caps.game_max_bytes ?? Infinity)) {
      problems.push(`game/ files total ${pretty(bytes)} bytes (max ${pretty(caps.game_max_bytes!)})`);
    }
    if (indexBytes === undefined) problems.push('game/index.html is missing');
    else if (indexBytes > INDEX_HTML_MAX_BYTES) {
      problems.push(`game/index.html is ${pretty(indexBytes)} bytes (max ${pretty(INDEX_HTML_MAX_BYTES)})`);
    }
  }

  // screenshots/: plain PNG/JPEG files, 3 or 4 of them, each small enough.
  const shotsDir = join(out, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isDir(shotsDir)) {
    problems.push('screenshots/ is missing or is not a directory');
  } else {
    const names = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (names.length === 0) problems.push('screenshots/ holds no image');
    if (names.length > maxShots) {
      problems.push(`screenshots/ holds ${names.length} images (max ${maxShots}): ${names.join(', ')}`);
    }
    for (const name of names) {
      const full = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`screenshots/${name} has a name outside letters, digits and . _ -`);
      }
      const size = lstatSync(full).size;
      if (size > maxShotBytes) {
        problems.push(`screenshots/${name} is ${pretty(size)} bytes (max ${pretty(maxShotBytes)})`);
      }
      const head = firstBytes(full);
      const isPng = head.equals(PNG_MAGIC);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) problems.push(`screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }
  return problems;
}
