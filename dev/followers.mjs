// Refreshes the follower counts the home shows beside each profile link: src/data/followers.json.
// Run by hand (`node dev/followers.mjs`) and before every build (the `prebuild` script).
// Each count comes from a public page or API with no login. None of them is a promise, so a source that
// fails, times out, or returns something that is not a positive whole number keeps the last saved count,
// and this script never fails the build.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const file = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/data/followers.json');
const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

const get = async (url, as = 'text', headers = {}) => {
  const r = await fetch(url, { headers: { 'user-agent': UA, 'accept-language': 'en-US,en', ...headers }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`${r.status}`);
  return as === 'json' ? r.json() : r.text();
};
// "636 subscribers", "1.2K subscribers", "3.4M subscribers"
const spoken = (s) => { const m = s.match(/([\d.,]+)\s*([KM]?)/i); if (!m) return NaN; return Math.round(parseFloat(m[1].replace(/,/g, '')) * ({ k: 1e3, m: 1e6 }[m[2].toLowerCase()] || 1)); };

const sources = {
  github: async () => (await get('https://api.github.com/users/sunkenintime', 'json', { accept: 'application/vnd.github+json' })).followers,
  // YouTube serves the channel page in more than one shape, so look for the header's own count in two pages.
  // Only a count written as the channel header writes it is taken: the page also names other channels' counts.
  youtube: async () => {
    for (const page of ['', '/about']) {
      const html = await get('https://www.youtube.com/channel/UCUm2xcKONr1xH-AgiWsa4XA' + page, 'text', { cookie: 'CONSENT=YES+1; SOCS=CAI' }).catch(() => '');
      const m = html.match(/"content":"([\d.,]+[KM]?) subscribers?"/i) || html.match(/"([\d.,]+[KM]?) subscribers?"/i);
      if (m) return spoken(m[1]);
    }
    return NaN;
  },
  tiktok: async () => { const m = (await get('https://www.tiktok.com/@daradoescode')).match(/"followerCount":(\d+)/); return m ? Number(m[1]) : NaN; },
  // Instagram only answers link-preview crawlers without a login; its page description starts "1,145 Followers, ..."
  instagram: async () => { const m = (await get('https://www.instagram.com/daradoescode/', 'text', { 'user-agent': 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)' })).match(/([\d.,]+[KM]?) Followers/i); return m ? spoken(m[1]) : NaN; },
  // X has no public count without a login; vxtwitter is a third-party mirror that exposes the profile's public numbers
  x: async () => (await get('https://api.vxtwitter.com/daradoescode', 'json')).followers_count,
};

const next = { ...saved };
let changed = false;
await Promise.all(Object.entries(sources).map(async ([name, read]) => {
  try {
    const n = await read();
    if (!Number.isInteger(n) || n <= 0) throw new Error(`got ${n}`);
    if (n !== saved[name]) { next[name] = n; changed = true; }
    console.log(`${name}: ${n}${n !== saved[name] ? ` (was ${saved[name]})` : ''}`);
  } catch (e) {
    console.log(`${name}: kept ${saved[name]} (${e.message})`);
  }
}));

if (changed) {
  next.updated = new Date().toISOString().slice(0, 10);
  // written beside the file and moved over it, so a write that fails half-way cannot leave a file the build cannot read
  try { fs.writeFileSync(file + '.tmp', JSON.stringify(next, null, 2) + '\n'); fs.renameSync(file + '.tmp', file); } catch (e) { console.log('could not save the new counts, keeping the old file:', e.message); }
}
