// Fetches a small picture for every artist in src/data/shoutouts.json that names a Deezer artist id and has no
// picture yet: public/images/shoutouts/<name>.jpg. Run after adding one:  node dev/shoutouts.mjs
// A shout-out is a word or phrase in an article that brings out a card of things Dara wants to point at:
// write <span data-shout="edm">EDM</span> in the markdown (src/lib/cards.js draws it). An artist with no
// picture shows its first letter. A card's own `cover` picture is put in that folder by hand.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const shouts = JSON.parse(fs.readFileSync(path.join(root, 'src/data/shoutouts.json'), 'utf8'));
const dir = path.join(root, 'public/images/shoutouts');
fs.mkdirSync(dir, { recursive: true });
/** The file name for an artist's picture; src/components/Extras.astro uses the same rule. */
const slug = (name) => name.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

for (const item of Object.values(shouts).flatMap((s) => s.items || [])) {
  const dest = path.join(dir, `${slug(item.name)}.jpg`);
  if (!item.deezer) { console.log(item.name, 'has no Deezer id: it shows its first letter'); continue; }
  if (fs.existsSync(dest) && !process.argv.includes('--all')) { console.log(item.name, 'has one'); continue; }
  try {
    const artist = await (await fetch(`https://api.deezer.com/artist/${item.deezer}`, { signal: AbortSignal.timeout(10000) })).json();
    if (!artist.picture_big) throw new Error('no picture');
    const img = await fetch(artist.picture_big, { signal: AbortSignal.timeout(10000) });
    if (!img.ok) throw new Error(`picture ${img.status}`);
    await sharp(Buffer.from(await img.arrayBuffer())).resize(120, 120).jpeg({ quality: 84 }).toFile(dest);
    console.log(item.name, 'saved, as Deezer\'s', JSON.stringify(artist.name));
  } catch (e) {
    console.log(item.name, 'skipped:', e.message);
  }
}
