#!/usr/bin/env node
import { cpSync, mkdirSync, existsSync, readFileSync, writeFileSync, copyFileSync, readdirSync } from 'node:fs';
import { basename } from 'node:path';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const bi = args.indexOf('--brand');
const brand = bi >= 0 ? args[bi + 1] : null;
if (bi >= 0) args.splice(bi, 2);
const slug = args[0];
if (!slug || slug === '--help') {
  console.log('Usage: npm run new-video -- <lowercase-project-slug> [--brand VISION|MWACA|ACA|NACAT|AEC|BIMRS|EuroTrain]');
  process.exit(slug ? 0 : 1);
}
let brandDir = null;
if (brand) {
  const brandsRoot = join(root, 'brands');
  const match = readdirSync(brandsRoot, { withFileTypes: true })
    .find(e => e.isDirectory() && e.name.toLowerCase() === brand.toLowerCase());
  if (!match) throw new Error(`Unknown brand "${brand}". Use one of the folders in brands/.`);
  brandDir = join(brandsRoot, match.name);
}
if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error('Use a lowercase kebab-case slug, not a path.');
const dest = join(root, 'video-projects', slug);
if (existsSync(dest)) throw new Error(`Project already exists: ${slug}. Choose a new name.`);
const gsap = join(root, 'node_modules/gsap/dist/gsap.min.js');
if (!existsSync(gsap)) throw new Error('Run npm ci in the kit root first.');
cpSync(join(root, 'examples/starter'), dest, { recursive: true, errorOnExist: true });
mkdirSync(join(dest, 'assets'), { recursive: true });
mkdirSync(join(dest, 'compositions'), { recursive: true });
mkdirSync(join(dest, 'renders'), { recursive: true });
copyFileSync(gsap, join(dest, 'assets/gsap.min.js'));
const meta = JSON.parse(readFileSync(join(dest, 'meta.json'), 'utf8'));
meta.name = slug;
writeFileSync(join(dest, 'meta.json'), JSON.stringify(meta, null, 2) + '\n');
if (brandDir) {
  const name = basename(brandDir);
  // Copy supplied logos and fonts into the project so compositions use local files.
  for (const sub of ['logos', 'fonts']) {
    const from = join(brandDir, sub);
    if (existsSync(from)) cpSync(from, join(dest, 'assets', 'brand', sub), { recursive: true,
      filter: src => !src.endsWith('README.md') });
  }
  const design = join(dest, 'DESIGN.md');
  const header = `Brand: ${name}\n\nBrand identity: read \`brands/${name}/BRAND.md\` before every step; it overrides this file's defaults.\nBrand logos and fonts are copied to \`assets/brand/\`.\n\n`;
  writeFileSync(design, header + (existsSync(design) ? readFileSync(design, 'utf8') : ''));
}
console.log(`Created video-projects/${slug}${brandDir ? ` for ${basename(brandDir)}` : ''}. Run HyperFrames from that folder.`);
