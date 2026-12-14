#!/usr/bin/env node
// Zoho WorkDrive external-share helper: list, get ffmpeg/curl auth, upload.
//
// H+A copy for the Herk Edit Kit. Playwright comes with the kit (`npm ci`), and the browser is
// the Google Chrome already installed on the computer. Team members normally call this through
// scripts/broll/broll.mjs, which reads the private share link from .env so it never appears on screen.
//
//   node workdrive.mjs list    <share-url> <out.json> [--depth N]
//   node workdrive.mjs session <share-url> <out.json>       # cookie header + csrf for curl/ffmpeg
//   node workdrive.mjs upload  <share-url> <folder-id> <file> [<file> ...]
//
// list    -> [{id, path, folder, size, download}] for every file/folder under the share.
//            `download` URLs need the session cookie (see `session`); they support HTTP range
//            requests, so ffprobe/ffmpeg can seek inside a clip without downloading all of it.
// session -> {cookie, referer, csrf, root, ffmpegHeaders, created}. Cookies are guest-session
//            cookies tied to the share; refresh with `session` again if requests start failing (400/401).
// upload  -> uploads into a folder of the share (the link must allow uploads). Same name = new
//            version of that file. External links usually cannot delete or move files.
//
// The page is loaded in headless Chromium because the share's API needs the guest session
// the WorkDrive web app sets up. Network hosts needed: workdrive.zohoexternal.com,
// files.zohoexternal.com, files-accl.zohoexternal.com, static.zohocdn.com (plus *.zohostatic.com).
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';

let chromium;
try {
  // ESM imports ignore NODE_PATH, so resolve through require from each NODE_PATH entry
  const dirs = (process.env.NODE_PATH || '').split(path.delimiter).filter(Boolean);
  let mod = null;
  for (const d of [...dirs.map(d => path.join(d, '_')), import.meta.url]) {
    try { mod = createRequire(d)('playwright'); break; } catch {}
  }
  if (!mod) throw new Error('not found');
  ({ chromium } = mod);
} catch { console.error('playwright not found: run `npm i playwright@1.48.2` in a tools dir and set NODE_PATH=<dir>/node_modules'); process.exit(2); }

function findChromium() {
  // cloud sandboxes ship browsers in /opt/pw-browsers; locally Playwright finds its own install
  const roots = ['/opt/pw-browsers'];
  for (const r of roots) {
    if (!fs.existsSync(r)) continue;
    for (const d of fs.readdirSync(r).filter(d => d.startsWith('chromium_headless_shell-')).sort().reverse()) {
      const p = path.join(r, d, 'chrome-linux', 'headless_shell');
      if (fs.existsSync(p)) return p;
    }
  }
  return undefined;
}

async function launch() {
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
  const base = { args: ['--no-sandbox'], proxy: proxy ? { server: proxy } : undefined };
  const exe = findChromium();
  if (exe) return chromium.launch({ ...base, executablePath: exe });
  // On team computers: use installed Google Chrome first, then any Playwright-installed Chromium.
  try { return await chromium.launch({ ...base, channel: 'chrome' }); } catch {}
  try { return await chromium.launch(base); } catch {
    throw new Error('No browser found. Install Google Chrome, or run: npx playwright install chromium');
  }
}

async function open(share) {
  const browser = await launch();
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  let csrf = null, root = null;
  page.on('request', r => {
    const h = r.headers(); if (h['x-zcsrf-token']) csrf = h['x-zcsrf-token'];
    const m = r.url().match(/public\/api\/v1\/files\/([a-z0-9]+)\/files/); if (m && !root) root = m[1];
  });
  await page.goto(share, { waitUntil: 'networkidle', timeout: 90000 });
  for (let i = 0; i < 20 && !(csrf && root); i++) await page.waitForTimeout(500);
  if (!csrf || !root) { await browser.close(); throw new Error('share did not load its file list: check the link and that static.zohocdn.com is reachable'); }
  return { browser, ctx, page, csrf, root };
}

const [cmd, share, ...rest] = process.argv.slice(2);
if (!cmd || !share) { console.error('usage: see header'); process.exit(1); }
const s = await open(share);
try {
  if (cmd === 'list') {
    const out = rest[0]; const di = rest.indexOf('--depth'); const depth = di >= 0 ? +rest[di + 1] : 6;
    const rows = await s.page.evaluate(async ({ csrf, root, depth }) => {
      const rows = [];
      async function walk(id, p, d) {
        for (let off = 0; ; off += 50) {
          const r = await fetch(`/public/api/v1/files/${id}/files?sort=name&page%5Blimit%5D=50&page%5Boffset%5D=${off}`,
            { headers: { 'x-zcsrf-token': csrf, accept: 'application/vnd.api+json' } });
          const items = (await r.json()).data || [];
          for (const f of items) {
            const a = f.attributes; const folder = !!(a.is_folder || a.type === 'folder');
            rows.push({ id: f.id, path: p + '/' + a.name, folder, size: +(a.storage_info?.size_in_bytes || 0),
                        modified: a.modified_time_in_millisecond || 0, download: folder ? '' : (a.download_url || '') });
            if (folder && d < depth) await walk(f.id, p + '/' + a.name, d + 1);
          }
          if (items.length < 50) break;
        }
      }
      await walk(root, '', 0);
      return rows;
    }, { csrf: s.csrf, root: s.root, depth });
    fs.writeFileSync(out, JSON.stringify(rows, null, 1));
    const files = rows.filter(r => !r.folder);
    console.log(`root ${s.root}: ${rows.length - files.length} folders, ${files.length} files, ${(files.reduce((a, r) => a + r.size, 0) / 1e9).toFixed(1)} GB -> ${out}`);
  } else if (cmd === 'session') {
    const cookies = await s.ctx.cookies();
    const cookie = cookies.map(c => `${c.name}=${c.value}`).join('; ');
    const referer = 'https://workdrive.zohoexternal.com/';
    const out = { cookie, referer, csrf: s.csrf, root: s.root, created: new Date().toISOString(),
                  ffmpegHeaders: `Cookie: ${cookie}\r\nReferer: ${referer}\r\n` };
    fs.writeFileSync(rest[0], JSON.stringify(out, null, 1));
    console.log(`session -> ${rest[0]}`);
  } else if (cmd === 'upload') {
    const [parent, ...files] = rest;
    for (const file of files) {
      const b64 = fs.readFileSync(file).toString('base64');
      const name = path.basename(file);
      const res = await s.page.evaluate(async ({ csrf, parent, name, b64 }) => {
        const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
        const fd = new FormData();
        fd.append('filename', name); fd.append('parent_id', parent); fd.append('override-name-exist', 'true');
        fd.append('content', new Blob([bytes]), name);
        const r = await fetch('/public/api/v1/upload', { method: 'POST', body: fd, headers: { 'x-zcsrf-token': csrf } });
        return { status: r.status, body: (await r.text()).slice(0, 300) };
      }, { csrf: s.csrf, parent, name, b64 });
      console.log(`${res.status === 200 ? 'uploaded' : 'FAILED ' + res.status} ${name}${res.status === 200 ? '' : ' ' + res.body}`);
      if (res.status !== 200) process.exitCode = 1;
    }
  } else { console.error('unknown command ' + cmd); process.exitCode = 1; }
} finally { await s.browser.close(); }
