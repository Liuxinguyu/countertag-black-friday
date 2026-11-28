// Countertag's entry program (Node 22, the standard library only). It does one job: it hands the site in.
//
//   app/          the whole frontend: index.html, its classic scripts, one stylesheet, no images and no build step.
//                 Every file is local, so the site opens from file:// with the network switched off.
//   screenshots/  four real captures of the running site (see shots.json for how each was taken).
//   dossier.json  written here, by the vendored make.fun library, and byte for byte what the scorer's own copy
//                 writes from the same two directories.
//
// The app is copied first and the dossier built from the copy, so the dossier always describes exactly the bytes
// that were handed in, never the working tree a moment before.
//
// Run it in the repository with:   node main.ts          (writes ./out)
// The grader's container writes /output; MAKEFUN_OUTPUT_DIR overrides either.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
// Where the hand-in goes. The grader writes to /output; a person running this in the repository gets ./out, so a
// plain `node main.ts` works anywhere without an environment variable. MAKEFUN_OUTPUT_DIR overrides both.
const out = process.env.MAKEFUN_OUTPUT_DIR ?? (process.env.MAKEFUN_GRADER ? '/output' : join(here, 'out'));

// The scorer's caps, from the bounty's gate.json. Only text_max_bytes shapes the dossier's bytes; the rest refuse an
// entry the scorer would refuse, which is better to discover here than at submission.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

const appSource = join(here, 'app');
const shotsSource = join(here, 'screenshots');

if (!existsSync(join(appSource, 'index.html'))) {
  throw new Error(`no app/index.html beside ${import.meta.filename}: nothing to hand in`);
}
if (!existsSync(shotsSource)) {
  throw new Error(`no screenshots/ beside ${import.meta.filename}: the entry needs real captures of the site`);
}

mkdirSync(out, { recursive: true });
cpSync(appSource, join(out, 'app'), { recursive: true });
cpSync(shotsSource, join(out, 'screenshots'), { recursive: true });

const dossier = buildDossier(out, CAPS);
writeFileSync(join(out, 'dossier.json'), dossier);

console.log(`handed in ${out}: app/, screenshots/ and dossier.json (${Buffer.byteLength(dossier)} bytes)`);
