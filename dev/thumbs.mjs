// Small copies of the cover images for the home page, which shows them at tile and thumbnail size.
// Reads every `image:` in the project and article front matter and writes, next to nothing else,
//   public/images/home/<name>.webp     1280 px wide, for the colour tiles
//   public/images/home/<name>-s.webp    640 px wide, for the cover that pops out of a list row
// Run after adding or changing a cover:  node dev/thumbs.mjs
// The home falls back to the original image when a small copy is missing (see src/lib/home-data.ts).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'public/images/home');
fs.mkdirSync(out, { recursive: true });

const covers = new Set();
for (const dir of ['src/content/projects', 'src/content/articles']) {
  for (const file of fs.readdirSync(path.join(root, dir))) {
    const m = fs.readFileSync(path.join(root, dir, file), 'utf8').match(/^image:\s*["']?([^"'\n]+)["']?\s*$/m);
    if (m) covers.add(m[1].trim());
  }
}

for (const cover of covers) {
  const src = path.join(root, 'public', cover);
  if (!fs.existsSync(src)) { console.warn('missing', cover); continue; }
  const name = path.basename(cover).replace(/\.[^.]+$/, '');
  for (const [suffix, width] of [['', 1280], ['-s', 640]]) {
    const dest = path.join(out, `${name}${suffix}.webp`);
    await sharp(src).resize({ width, withoutEnlargement: true }).webp({ quality: 80 }).toFile(dest);
    console.log(path.relative(root, dest), Math.round(fs.statSync(dest).size / 1024) + ' KB');
  }
}
