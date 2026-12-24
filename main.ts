// Emberfall Vale entry builder: copies game/ and screenshots/ into the output
// directory and writes dossier.json with the vendored make.fun library.
// Node 22 standard library only; erasable TypeScript, run as `node main.ts`.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here: string = dirname(fileURLToPath(import.meta.url));
const out: string = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

// The output directory is a grader mount point: never remove the directory
// itself, only clear the entries inside it.
mkdirSync(out, { recursive: true });
for (const entry of readdirSync(out)) {
  rmSync(join(out, entry), { recursive: true, force: true });
}

for (const part of ['game', 'screenshots']) {
  const src: string = join(here, part);
  if (!existsSync(src)) throw new Error(`missing ${part}/ beside main.ts`);
  cpSync(src, join(out, part), { recursive: true });
}

const dossier: Uint8Array = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(out, 'dossier.json'), dossier);
console.log(`emberfall-vale: wrote game/, screenshots/ and dossier.json (${dossier.length} bytes) to ${out}`);
