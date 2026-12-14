#!/usr/bin/env node
// H+A B-roll helper: reach a brand's B-roll library on Zoho WorkDrive without ever printing its link.
//
// The share link lives only in the local .env file as <BRAND>_BROLL_URL (for example VISION_BROLL_URL).
// .env is gitignored, so the link never reaches GitHub. Never paste the link into chat, files or commits.
//
//   npm run broll -- check   <BRAND>                          is the link set for this brand?
//   npm run broll -- list    <BRAND>                          index every folder and file in the library
//   npm run broll -- log     <BRAND>                          download the saved footage log + used-shots list
//   npm run broll -- frame   <BRAND> <clip> <seconds> <out.jpg>   grab one frame without downloading the clip
//   npm run broll -- get     <BRAND> <clip> <dest-folder>     download one clip at full quality
//
// <clip> is a path from the listing (e.g. "/Expo General/Saturday/C9244.MP4") or a unique file name ("C9244.MP4").
// Cache (listing, session, log) goes to video-projects/_broll/<BRAND>/, which is gitignored.
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { Readable } from 'stream';
import { pipeline } from 'stream/promises';
import { fileURLToPath } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const workdrive = path.join(here, 'workdrive.mjs');

function readEnv() {
  const file = path.join(root, '.env');
  const env = {};
  if (!fs.existsSync(file)) return env;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '').trim();
  }
  return env;
}

function brandKey(brand) { return brand.toUpperCase().replace(/[^A-Z0-9]/g, '') + '_BROLL_URL'; }

function shareUrl(brand) {
  const key = brandKey(brand);
  const url = readEnv()[key];
  if (!url) {
    console.error(`No B-roll link for ${brand}. Add a line ${key}=<link from Sheri> to the .env file (notepad .env).`);
    process.exit(3);
  }
  return url;
}

function cacheDir(brand) {
  const d = path.join(root, 'video-projects', '_broll', brand.toUpperCase());
  fs.mkdirSync(d, { recursive: true });
  return d;
}

function runWorkdrive(args) {
  const r = spawnSync(process.execPath, [workdrive, ...args], { stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8' });
  // workdrive.mjs only prints counts and file names, never the link; strip it anyway as a safeguard.
  const clean = t => (t || '').split(args[1]).join('<share link>');
  if (r.stdout) process.stdout.write(clean(r.stdout));
  if (r.stderr) process.stderr.write(clean(r.stderr));
  if (r.status !== 0) process.exit(r.status || 1);
}

function listing(brand, refresh = false) {
  const out = path.join(cacheDir(brand), 'listing.json');
  if (refresh || !fs.existsSync(out)) runWorkdrive(['list', shareUrl(brand), out]);
  return JSON.parse(fs.readFileSync(out, 'utf8'));
}

function session(brand) {
  const out = path.join(cacheDir(brand), 'session.json');
  const fresh = fs.existsSync(out) && Date.now() - fs.statSync(out).mtimeMs < 20 * 60 * 1000;
  if (!fresh) runWorkdrive(['session', shareUrl(brand), out]);
  return JSON.parse(fs.readFileSync(out, 'utf8'));
}

function findClip(rows, clip) {
  const files = rows.filter(r => !r.folder);
  let hit = files.filter(r => r.path === clip || r.path === '/' + clip.replace(/^\/+/, ''));
  if (!hit.length) hit = files.filter(r => path.posix.basename(r.path).toLowerCase() === path.basename(clip).toLowerCase());
  if (hit.length !== 1) {
    console.error(hit.length ? `"${clip}" matches ${hit.length} files; use the full path:\n` + hit.map(h => '  ' + h.path).join('\n')
                             : `"${clip}" is not in the library listing. Run: npm run broll -- list <BRAND>`);
    process.exit(4);
  }
  return hit[0];
}

async function download(brand, url, dest) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const s = session(brand);
    const res = await fetch(url, { headers: { Cookie: s.cookie, Referer: s.referer } });
    if ((res.status === 400 || res.status === 401) && attempt === 0) { fs.rmSync(path.join(cacheDir(brand), 'session.json'), { force: true }); continue; }
    if (!res.ok) { console.error(`download failed: HTTP ${res.status}`); process.exit(5); }
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    await pipeline(Readable.fromWeb(res.body), fs.createWriteStream(dest));
    return;
  }
}

const [cmd, brand, ...rest] = process.argv.slice(2);
if (!cmd || !brand) {
  console.error('usage: npm run broll -- <check|list|log|frame|get> <BRAND> ...  (see scripts/broll/broll.mjs)');
  process.exit(1);
}

if (cmd === 'check') {
  const ok = !!readEnv()[brandKey(brand)];
  console.log(ok ? `${brand}: B-roll link is set.` : `${brand}: no B-roll link. Add ${brandKey(brand)}=<link from Sheri> to .env`);
  process.exit(ok ? 0 : 3);
} else if (cmd === 'list') {
  const rows = listing(brand, true);
  console.log(`${rows.filter(r => !r.folder).length} files indexed -> video-projects/_broll/${brand.toUpperCase()}/listing.json`);
} else if (cmd === 'log') {
  const rows = listing(brand);
  const logs = rows.filter(r => !r.folder && /\/_Footage-Review\/[^/]+\.(json|md)$/i.test(r.path));
  if (!logs.length) { console.log('No _Footage-Review log in this library yet; clips must be reviewed from contact frames.'); process.exit(0); }
  for (const f of logs) {
    const dest = path.join(cacheDir(brand), 'log', path.posix.basename(f.path));
    await download(brand, f.download, dest);
    console.log('saved ' + path.relative(root, dest));
  }
} else if (cmd === 'frame') {
  const [clip, seconds, out] = rest;
  if (!clip || !seconds || !out) { console.error('usage: frame <BRAND> <clip> <seconds> <out.jpg>'); process.exit(1); }
  const f = findClip(listing(brand), clip);
  const s = session(brand);
  const headers = `Cookie: ${s.cookie}\r\nReferer: ${s.referer}\r\n`;
  const r = spawnSync('ffmpeg', ['-nostdin', '-loglevel', 'error', '-y', '-headers', headers, '-ss', String(seconds),
    '-i', f.download, '-frames:v', '1', '-vf', 'scale=-2:540', out], { stdio: 'inherit' });
  if (r.status !== 0) { console.error('frame grab failed; the session may have expired. Try again.'); fs.rmSync(path.join(cacheDir(brand), 'session.json'), { force: true }); process.exit(6); }
  console.log(`frame ${f.path} @ ${seconds}s -> ${out}`);
} else if (cmd === 'get') {
  const [clip, destDir] = rest;
  if (!clip || !destDir) { console.error('usage: get <BRAND> <clip> <dest-folder>'); process.exit(1); }
  const f = findClip(listing(brand), clip);
  const dest = path.join(destDir, path.posix.basename(f.path));
  if (fs.existsSync(dest) && fs.statSync(dest).size === f.size) { console.log('already downloaded: ' + dest); process.exit(0); }
  console.log(`downloading ${f.path} (${(f.size / 1e6).toFixed(0)} MB)...`);
  await download(brand, f.download, dest);
  console.log('saved ' + dest);
} else {
  console.error('unknown command ' + cmd);
  process.exit(1);
}
