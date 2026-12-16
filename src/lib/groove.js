/*
  The cut groove: the now-playing record, pressed from the album cover.

  The record stays a record, but its groove draws the cover: one spiral that gets thicker where the cover
  is darker, on vinyl in the cover's own loudest colour. A cover with no colour presses black vinyl, or
  white when the cover is mostly light. Runs in the browser from one same-origin image URL, with no library.
*/
const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const canvas = (n) => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };

/* ---------- colour: sRGB <-> OKLab, hue in degrees ---------- */
const LIN = new Float32Array(256);
for (let i = 0; i < 256; i++) { const c = i / 255; LIN[i] = c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); }
function toLab(r, g, b) {
  r = LIN[r]; g = LIN[g]; b = LIN[b];
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s];
}
function toLinear(L, a, b) {
  const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
}
const ab = (C, h) => [C * Math.cos(h * TAU / 360), C * Math.sin(h * TAU / 360)];
const fits = (L, C, h) => toLinear(L, ...ab(C, h)).every((v) => v >= -.0005 && v <= 1.0005);
/** The most chroma sRGB can hold at this lightness and hue. */
const maxC = (L, h) => { let lo = 0, hi = .4; for (let i = 0; i < 12; i++) { const mid = (lo + hi) / 2; if (fits(L, mid, h)) lo = mid; else hi = mid; } return lo; };
const hex = (L, C, h) => '#' + toLinear(L, ...ab(Math.min(C, maxC(L, h)), h)).map((v) => { v = clamp(v); v = v <= .0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - .055; return Math.round(v * 255).toString(16).padStart(2, '0'); }).join('');
const hueGap = (a, b) => Math.abs(((a - b + 540) % 360) - 180);

/** "Full strength" for a hue is its cusp: the lightness where sRGB can hold the most chroma. The page's object colours sit there. */
const cusps = new Map();
function cusp(h) {
  h = Math.round(h) % 360;
  if (!cusps.has(h)) { let best = [.7, 0]; for (let L = .5; L <= .93; L += .01) { const C = maxC(L, h); if (C > best[1]) best = [L, C]; } cusps.set(h, best); }
  return cusps.get(h);
}
/** One hue as the flat tones a record is drawn in: a tint for the lit rim, the colour, a shade, a deep side, an ink. */
function family(h) {
  const [L] = cusp(h);
  const full = (l) => { l = clamp(l, .12, .97); return hex(l, maxC(l, h) * .88, h); }; // a touch inside the gamut edge; the edge itself is neon
  return { tint: full(L + (1 - L) * .36), base: full(L), shade: full(L - .08), deep: full(L - .2), ink: hex(.3, .11, h) };
}
const BLACK = { face: '#161616', rim: '#5c5c5c', side: '#000000', hole: '#000000' };
const WHITE = { face: '#f1f1f1', rim: '#ffffff', side: '#a9a9a9', hole: '#4d4d4d' };

/* ---------- reading a cover ---------- */
function load(url) {
  return new Promise((res, rej) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => res(im); im.onerror = () => rej(new Error('no art')); im.src = url; });
}
/** A small square copy that is an average of the cover, not a sample of it: halve until close, then one smooth step. */
function shrink(src, n) {
  const sw = src.naturalWidth, sh = src.naturalHeight, s = Math.min(sw, sh);
  if (!s) throw new Error('empty art');
  let cur = src, sx = (sw - s) / 2, sy = (sh - s) / 2, w = s;
  while (w / 2 >= n * 1.5) { const c = canvas(Math.round(w / 2)); c.getContext('2d').drawImage(cur, sx, sy, w, w, 0, 0, c.width, c.width); cur = c; sx = sy = 0; w = c.width; }
  const c = canvas(n), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(cur, sx, sy, w, w, 0, 0, n, n);
  return c;
}
const S = 40; // the cover is read as a 40 x 40 grid
/** The cover's lightness grid, its loudest hue, and a way to place any lightness between the cover's own black and white. */
function read(img) {
  const px = shrink(img, S).getContext('2d', { willReadFrequently: true }).getImageData(0, 0, S, S).data, N = S * S;
  const Ls = new Float32Array(N), hist = new Float32Array(36), hues = [];
  let meanL = 0;
  for (let i = 0; i < N; i++) {
    const [L, a, b] = toLab(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]), C = Math.hypot(a, b);
    Ls[i] = L; meanL += L / N;
    if (C < .05 || L < .16) continue; // grey, or too dark to have a colour
    const h = (Math.atan2(b, a) * 360 / TAU + 360) % 360; hues.push(h);
    hist[Math.floor(h / 10) % 36] += C * C * C; // chroma cubed: a small loud area outvotes a large dull one
  }
  // the loudest hue, and how much of the cover is near it
  let best = 0, weight = 0;
  for (let b = 0; b < 36; b++) { const v = hist[(b + 35) % 36] + hist[b] + hist[(b + 1) % 36]; if (v > weight) { weight = v; best = b; } }
  let loud = null;
  if (weight) {
    let x = 0, y = 0;
    for (const d of [-1, 0, 1]) { const b = (best + d + 36) % 36, a = (b * 10 + 5) * TAU / 360; x += Math.cos(a) * hist[b]; y += Math.sin(a) * hist[b]; }
    const h = (Math.atan2(y, x) * 360 / TAU + 360) % 360, share = hues.filter((v) => hueGap(v, h) <= 35).length / N;
    if (share >= .1) loud = h; // a hue on less than a tenth of the cover does not get the vinyl
  }
  const sorted = Float32Array.from(Ls).sort(), lo = sorted[Math.floor(N * .04)], hi = sorted[Math.floor(N * .96)];
  const span = Math.max(hi - lo, .22), from = clamp((hi + lo) / 2 - span / 2, 0, 1 - span);
  return { Ls, meanL, loud, level: (L) => clamp((L - from) / span) };
}

/** One spiral whose width draws the cover, like a record cut from the picture. `light` cuts thick where the cover is light. */
function spiral(r, { px, ink, light, pitch = 6.4, r0 = 22, r1 = 143 }) {
  const c = canvas(px), g = c.getContext('2d'), k = px / 300;
  g.translate(px / 2, px / 2); g.scale(k, k); g.fillStyle = ink;
  const turns = (r1 - r0) / pitch, outer = [], inner = [];
  for (let t = 0; t <= turns * TAU;) {
    const rr = r0 + pitch * t / TAU, co = Math.cos(t), si = Math.sin(t);
    const u = clamp((co * rr + 150) / 300, 0, .999), v = clamp((si * rr + 150) / 300, 0, .999);
    const L = r.level(r.Ls[Math.floor(v * S) * S + Math.floor(u * S)]);
    const w = pitch * (.1 + .82 * (light ? L : 1 - L));
    outer.push([(rr + w / 2) * co, (rr + w / 2) * si]); inner.push([(rr - w / 2) * co, (rr - w / 2) * si]);
    t += 2.4 / rr;
  }
  g.beginPath();
  outer.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  for (let i = inner.length - 1; i >= 0; i--) g.lineTo(inner[i][0], inner[i][1]);
  g.closePath(); g.fill();
  return c;
}

/**
 * The inside of the record's <svg> for this cover: same drawing as the plain record (see index.astro),
 * with the picture in place of the rings. Only the small centre label is in `.spin`: a turning picture
 * would be upside down half the time.
 * @param {string} url same-origin image URL (the site passes Spotify's through /api/art)
 * @returns {Promise<string>} rejects when the image cannot be loaded or read
 */
export async function cutGroove(url) {
  const r = read(await load(url));
  const f = r.loud == null ? null : family(r.loud);
  const c = f ? { face: f.base, rim: f.tint, side: f.deep, hole: f.ink } : r.meanL > .62 ? WHITE : BLACK;
  const black = c === BLACK;
  const ink = f ? f.ink : black ? '#f1f1f1' : '#141414', label = f ? f.tint : ink, tick = f ? f.ink : black ? '#141414' : '#f1f1f1';
  const px = Math.round(156 * 2 * Math.min(2, devicePixelRatio || 1)); // twice the size it is shown at, so the hard edges stay smooth
  const picture = spiral(r, { px, ink, light: black }).toDataURL();
  let side = '';
  for (let i = 12; i >= 1; i--) side += `<circle r="150" cx="${(i * -1.1).toFixed(1)}" cy="${(i * 1.5).toFixed(1)}" fill="${c.side}"/>`;
  return `${side}<circle r="150" fill="${c.rim}"/><circle r="145" cx="-2.5" cy="3.4" fill="${c.face}"/>`
    + `<image href="${picture}" x="-150" y="-150" width="300" height="300"/>`
    + `<g class="spin"><circle r="17" fill="${label}"/><rect x="-3" y="-13" width="6" height="3" rx="1.5" fill="${tick}"/></g>`
    + `<circle r="9" fill="${c.hole}"/>`;
}
