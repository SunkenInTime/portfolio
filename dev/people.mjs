// Fetches the profile picture for everyone in src/data/people.json who does not have one yet:
// public/images/people/<handle>.jpg. Run after adding a person:  node dev/people.mjs
// The key in people.json is the X handle in lower case; a link to x.com/<handle> in an article or project
// then shows that person's card (src/lib/people.js). The picture comes from vxtwitter, a third-party
// mirror of public X profiles, since X itself serves nothing without a login.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const people = JSON.parse(fs.readFileSync(path.join(root, 'src/data/people.json'), 'utf8'));
const dir = path.join(root, 'public/images/people');
fs.mkdirSync(dir, { recursive: true });

for (const handle of Object.keys(people)) {
  const dest = path.join(dir, `${handle}.jpg`);
  if (fs.existsSync(dest) && !process.argv.includes('--all')) { console.log(handle, 'has one'); continue; }
  try {
    const profile = await (await fetch(`https://api.vxtwitter.com/${handle}`, { signal: AbortSignal.timeout(10000) })).json();
    if (!profile.profile_image_url) throw new Error('no picture');
    const img = await fetch(profile.profile_image_url.replace('_normal.', '_400x400.'), { signal: AbortSignal.timeout(10000) });
    if (!img.ok) throw new Error(`picture ${img.status}`);
    await sharp(Buffer.from(await img.arrayBuffer())).resize(160, 160).jpeg({ quality: 85 }).toFile(dest);
    console.log(handle, 'saved');
  } catch (e) {
    console.log(handle, 'skipped:', e.message, '(the card shows their initial instead)');
  }
}
