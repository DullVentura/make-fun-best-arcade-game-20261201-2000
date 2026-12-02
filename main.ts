// Lumen Tide: a complete arcade game (Node 22, standard library only). The game is this
// directory's game/ folder, plain static files a desktop browser loads offline (game/index.html
// and its ES modules, no library and no network request), and this program hands it in: it
// copies game/ and screenshots/ from beside this file to /output and writes
// /output/dossier.json, the summary the judge reads, with the vendored make.fun library.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one over 256 KiB; more
// than 993 files in game/ or 48 MiB of game files, in all, or a path under game/ over 1000
// bytes: game/ counts beside /output's own 1000-entry cap, its screenshots/ and dossier.json).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(
    join(out, 'dossier.json'),
    buildDossier(out, caps),
  );
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; print every one, each path with the cap it is
  // over, and exit 1. The grader keeps a run's output from you, so a local run (above) is
  // where you read this before you submit.
  console.error(refusalReport(out, 'game', caps, err));
  process.exitCode = 1;
}

// ---- dossier refusals: the same block in every make.fun game and app kit's main.ts ----

/**
 * Every refusal buildDossier would make of `dir` under `caps`, one line each, where
 * buildDossier itself stops at the first: a cap (`dossier cap:`) with the path over it and
 * what was measured, a count or bytes, or another rule a file breaks (`dossier:`). `root` is
 * the directory the kit hands in, game or app. It reads only directory listings and each
 * screenshot's first 8 bytes.
 */
function dossierRefusals(dir: string, root: 'game' | 'app', caps: DossierCaps): string[] {
  const found: string[] = [];
  const n = (v: number): string => v.toLocaleString('en-US');
  const cap = (k: 'max_files' | 'max_bytes' | 'path_max_bytes'): number | undefined => (caps as unknown as Record<string, number | undefined>)[`${root}_${k}`];
  const isDirectory = (path: string): boolean => {
    try {
      return lstatSync(path).isDirectory();
    } catch {
      return false;
    }
  };
  const listing = (path: string, shown: string) => {
    try {
      return readdirSync(path, { withFileTypes: true });
    } catch {
      found.push(`dossier: ${shown} cannot be read`);
      return [];
    }
  };

  // The tree, walked as buildDossier walks it: every file, directory and link is an entry, and
  // the files' sizes are summed.
  const treeDir = join(dir, root);
  const maxEntries = cap('max_files') ?? Infinity;
  const maxTreeBytes = cap('max_bytes') ?? Infinity;
  const maxPathBytes = cap('path_max_bytes') ?? GAME_PATH_MAX_BYTES;
  if (!isDirectory(treeDir)) found.push(`dossier: ${root}/ is missing or not a directory (it is a directory of static files, its index.html at its root)`);
  else {
    const files: { path: string; bytes: number }[] = [];
    const directories: string[] = [];
    const longPaths: string[] = [];
    // The entries in each directory at the tree's root, at any depth: where a count over the cap comes from.
    const under = new Map<string, number>();
    let entries = 0;
    const stack = [''];
    while (stack.length > 0) {
      const rel = stack.pop()!;
      for (const e of listing(rel === '' ? treeDir : join(treeDir, rel), rel === '' ? `${root}/` : `${root}/${rel}/`)) {
        const path = rel === '' ? e.name : `${rel}/${e.name}`;
        const pathBytes = Buffer.byteLength(path);
        entries += 1;
        if (pathBytes > maxPathBytes) longPaths.push(path);
        const top = path.split('/')[0];
        under.set(top, (under.get(top) ?? 0) + 1);
        if (e.isDirectory()) {
          directories.push(path);
          stack.push(path);
        } else if (e.isFile()) {
          const fd = openSync(join(treeDir, path), 'r');
          try {
            const stat = lstatSync(join(treeDir, path));
            files.push({ path, bytes: stat.size });
          } finally {
            closeSync(fd);
          }
        }
      }
    }
    const totalBytes = files.reduce((sum, f) => sum + f.bytes, 0);
    if (entries > maxEntries) found.push(`dossier cap: ${root}/ holds ${n(entries)} entries, over the cap of ${n(maxEntries)}`);
    if (totalBytes > maxTreeBytes) found.push(`dossier cap: ${root}/ holds ${n(totalBytes)} bytes, over the cap of ${n(maxTreeBytes)}`);
    for (const path of longPaths) found.push(`dossier cap: ${root}/${path} is over the path cap of ${n(maxPathBytes)} bytes`);
    for (const [top, count] of [...under.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5)) {
      found.push(`dossier: ${root}/${top} holds ${n(count)} entries`);
    }
  }

  // Screenshots: the count and size caps, and each file's first bytes (PNG or JPEG).
  const shotsDir = join(dir, 'screenshots');
  const shotCap = caps.screenshots?.max ?? DOSSIER_MAX_IMAGES;
  const shotBytes = caps.screenshots?.max_bytes ?? 262144;
  if (isDirectory(shotsDir)) {
    const shots = listing(shotsDir, 'screenshots/').filter((e) => e.isFile() && !e.name.startsWith('.'));
    if (shots.length > shotCap) found.push(`dossier cap: screenshots/ holds ${shots.length} files, over the cap of ${shotCap}`);
    for (const shot of shots) {
      const path = join(shotsDir, shot.name);
      const size = lstatSync(path).size;
      if (size > shotBytes) found.push(`dossier cap: screenshots/${shot.name} is ${n(size)} bytes, over the cap of ${n(shotBytes)}`);
      const fd = openSync(path, 'r');
      try {
        const head = Buffer.alloc(8);
        readSync(fd, head, 0, 8, 0);
        const png = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
        const jpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
        if (!png && !jpeg) found.push(`dossier: screenshots/${shot.name} is neither a PNG nor a JPEG`);
      } finally {
        closeSync(fd);
      }
    }
  } else {
    found.push('dossier: screenshots/ is missing or not a directory');
  }

  // index.html: present, a regular file, and under its cap.
  const indexPath = join(treeDir, 'index.html');
  try {
    const stat = lstatSync(indexPath);
    if (!stat.isFile()) found.push('dossier: game/index.html is not a regular file');
    else if (stat.size > INDEX_HTML_MAX_BYTES) found.push(`dossier cap: game/index.html is ${n(stat.size)} bytes, over the cap of ${n(INDEX_HTML_MAX_BYTES)}`);
  } catch {
    found.push('dossier: game/index.html is missing');
  }

  // The dossier itself: buildDossier's text cap.
  const dossierBytes = (() => {
    try {
      return lstatSync(join(dir, 'dossier.json')).size;
    } catch {
      return 0;
    }
  })();
  if (dossierBytes > DOSSIER_MAX_BYTES) found.push(`dossier cap: dossier.json is ${n(dossierBytes)} bytes, over the cap of ${n(DOSSIER_MAX_BYTES)}`);
  return found;
}

function refusalReport(dir: string, root: 'game' | 'app', caps: DossierCaps, err: DossierError): string {
  const lines = dossierRefusals(dir, root, caps);
  lines.unshift(`dossier refused: ${err.message}`);
  return lines.join('\n');
}
