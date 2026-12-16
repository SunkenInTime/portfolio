/*
  How the home arrives.

  First visit in a tab: the objects stand in a tower, the penguin is fired in like a cannonball, smashes it,
  and everything flies to its place. After that, in the same tab: the objects just pop on, quickly.
  Two more full entrances are kept and can be asked for by name, or added to ORDER to take turns with it:
    record   a giant record spins up and flings every object off it in a spiral, then shrinks into the now-playing card
    sticker  the whole screen is one pink sticker that says hi; it peels off and the page is underneath
  Small screens, a page opened part-way down, coming from another page of the site or Back to this one,
  and people who ask for less motion get no entrance at all.

  The inline script in Home.astro puts `enter` on <html> before first paint so nothing shows early;
  whichever entrance runs takes it off again. To force one: ?entrance=cannonball, record, sticker, quick or off
  (?entrance=full is the one a first visit would get).
*/
const SPRING = 'cubic-bezier(.34, 1.56, .64, 1)';
const SEEN = 'entered', TURN = 'entrance-turn';

function kit() {
  const q = (s) => [...document.querySelectorAll(s)];
  const o = { peng: q('.peng')[0], chips: q('.say a'), music: q('.music')[0], lead: q('.tile.lead')[0], pair: q('.pair .tile'), latest: q('.latest')[0], text: q('.side h1, .say, .sec, .rows, .foot') };
  // centre and size of an element where it finally sits
  const c = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; };
  // A keyframe list that stops short of the end runs on to wherever the element naturally is.
  // A lone keyframe is the start: without an offset the browser would treat it as the end and play it backwards.
  const A = (el, frames, opts) => {
    if (frames.length === 1 && frames[0].offset === undefined) frames = [{ ...frames[0], offset: 0 }];
    return el.animate(frames, { fill: 'backwards', easing: SPRING, ...opts });
  };
  // a prop that exists only for the entrance, over the page
  const props = [];
  const add = (html, css = '') => {
    const t = document.createElement('div'); t.setAttribute('aria-hidden', 'true');
    t.style.cssText = 'position:fixed;left:0;top:0;z-index:90;pointer-events:none;' + css; t.innerHTML = html;
    document.body.appendChild(t); props.push(t); return t;
  };
  const clear = () => props.forEach((p) => p.remove());
  const fade = (delay) => o.text.forEach((t) => A(t, [{ opacity: 0 }], { duration: 500, delay, easing: 'ease' }));
  return { o, c, A, add, clear, fade, W: innerWidth, H: innerHeight };
}
const after = (ms) => new Promise((r) => setTimeout(r, ms));

/** The objects pop on one after another. Half a second, start to finish. Resolves when it is over. */
export function quickEntrance() {
  const { o, A, fade } = kit();
  fade(0);
  [o.peng, ...o.chips, o.music, o.lead, ...o.pair, o.latest].filter(Boolean).forEach((el, i) => {
    A(el, [{ scale: el === o.peng || o.chips.includes(el) ? 0 : .8, opacity: 0 }], { duration: 420, delay: 40 + i * 35 });
  });
  return after(800);
}

/** Everything is flung off a giant record, which then becomes the one in the card. Resolves when it is over. */
export function flungOffTheRecord() {
  const { o, c, A, fade, W, H } = kit();
  const small = o.music && o.music.querySelector('.record');
  if (!small) return quickEntrance();
  const TOTAL = 2300, SPIN_UP = .16, LET_GO = .74, HOME = .96; // moments in the record's life, as fractions of TOTAL
  const cx = W / 2, cy = H / 2, size = Math.min(480, W * .6, H * .6);
  const sm = c(small), card = o.music.getBoundingClientRect();

  // A window over the whole page with the big record in it. At the end the window closes down onto the
  // card, so the big record is cropped by the card's edges exactly as the real one is, and the swap is invisible.
  const stage = document.createElement('div');
  stage.setAttribute('aria-hidden', 'true');
  stage.style.cssText = 'position:fixed;inset:0;z-index:90;pointer-events:none';
  const rec = document.createElement('div');
  rec.style.cssText = `position:absolute;left:${cx - size / 2}px;top:${cy - size / 2}px;width:${size}px;height:${size}px;display:grid;place-items:center`;
  const copy = small.cloneNode(true);
  copy.style.cssText = 'position:static;width:100%;overflow:visible';
  // the copy must not share ids with the record it was copied from
  copy.querySelectorAll('[id]').forEach((n) => { const id = n.id + '-big'; copy.querySelectorAll(`[href="#${n.id}"]`).forEach((u) => u.setAttribute('href', '#' + id)); n.id = id; });
  rec.appendChild(copy); stage.appendChild(rec); document.body.appendChild(stage);

  // only the label turns, as on the real one, and it stops the same way up as the real one sits
  const label = copy.querySelector('.spin');
  if (label) { label.style.animation = 'none'; A(label, [{ rotate: '0deg' }, { rotate: '1440deg' }], { duration: TOTAL * HOME, easing: 'cubic-bezier(.15, .55, .25, 1)', fill: 'both' }); }

  // every keyframe names every property: one left out would be blended across the whole run
  const home = `${sm.x - cx}px ${sm.y - cy}px`, shrunk = sm.w / size, stay = '0px 0px';
  A(rec, [
    { scale: 0, translate: stay, easing: SPRING },
    { scale: 1, translate: stay, offset: SPIN_UP, easing: 'linear' },
    { scale: 1, translate: stay, offset: LET_GO, easing: 'cubic-bezier(.3, 1.2, .4, 1)' },
    { scale: shrunk, translate: home, offset: HOME },
    { scale: shrunk, translate: home },
  ], { duration: TOTAL, fill: 'both', easing: 'linear' });
  const open = 'inset(0px 0px 0px 0px round 0px)';
  const onCard = `inset(${card.top}px ${W - card.right}px ${H - card.bottom}px ${card.left}px round ${getComputedStyle(o.music).borderRadius})`;
  const done = A(stage, [
    { clipPath: open }, { clipPath: open, offset: LET_GO, easing: 'cubic-bezier(.3, 1, .4, 1)' }, { clipPath: onCard, offset: HOME }, { clipPath: onCard },
  ], { duration: TOTAL, fill: 'both', easing: 'linear' });
  // the card grows in underneath while the record flies to it; its own record stays hidden until the swap
  A(o.music, [{ opacity: 0, scale: .8 }, { opacity: 0, scale: .8, offset: LET_GO, easing: SPRING }, { opacity: 1, scale: 1, offset: HOME - .04 }], { duration: TOTAL, easing: 'linear' });
  A(small, [{ opacity: 0 }, { opacity: 0, offset: .999 }, { opacity: 1 }], { duration: TOTAL, easing: 'linear' });
  const over = done.finished.then(() => stage.remove(), () => stage.remove());

  // a spiral out from the centre: a third of the way at 150 degrees behind, two thirds at 60 behind, then home
  const turn = (x, y, deg) => { const a = deg * Math.PI / 180; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; };
  [o.lead, ...o.pair, o.latest, o.peng, ...o.chips].filter(Boolean).forEach((el, i) => {
    const p = c(el), vx = p.x - cx, vy = p.y - cy;
    const [ax, ay] = turn(vx * .3, vy * .3, -150), [bx, by] = turn(vx * .7, vy * .7, -60);
    A(el, [
      { translate: `${-vx}px ${-vy}px`, scale: .04, rotate: '-300deg', opacity: 0 },
      { translate: `${ax - vx}px ${ay - vy}px`, scale: .3, rotate: '-170deg', opacity: 1, offset: .33 },
      { translate: `${bx - vx}px ${by - vy}px`, scale: .7, rotate: '-55deg', offset: .68 },
    ], { duration: 950, delay: 380 + i * 130, easing: 'cubic-bezier(.3, .6, .35, 1.25)' });
  });
  fade(1500);
  return over;
}

/** The whole screen is one sticker. It peels away from the bottom-right corner, its paper backing curling ahead of it. */
export function pageIsASticker() {
  const { A, add, clear, W, H } = kit();
  const HOLD = 700, PEEL = 1350, curlW = 190, from = W + H + 40, to = -curlW - 80;
  // the part still stuck down is the corner above a diagonal line; the curl is a band along that line
  const face = (d) => `polygon(0px 0px, ${d}px 0px, 0px ${d}px)`;
  const band = (a, b) => `polygon(${a}px 0px, ${b}px 0px, 0px ${b}px, 0px ${a}px)`;
  const full = 'width:100vw;height:100vh;';
  const shade = add('', full + 'background:#00000066;');
  const sticker = add(`<div style="font:900 ${H * .5}px/1 Allo,sans-serif;letter-spacing:-.04em;color:#fff;translate:0 -4%">hi.</div>`, full + 'background:#ff375f;display:grid;place-items:center;');
  const curl = add('', full + 'background:#ffc2cf;');
  const T = { duration: PEEL, delay: HOLD, easing: 'cubic-bezier(.65, 0, .25, 1)', fill: 'both' };
  A(sticker, [{ clipPath: face(from) }, { clipPath: face(to) }], T);
  A(curl, [{ clipPath: band(from - curlW, from) }, { clipPath: band(to - curlW, to) }], T);
  const done = A(shade, [{ clipPath: band(from, from + 22) }, { clipPath: band(to, to + 22) }], T);
  return done.finished.then(clear, clear);
}

/** The objects stand in a tower. The penguin is fired in from the left, hits it, and everything flies home. */
export function penguinCannonball() {
  const { o, c, A, add, clear, fade, W, H } = kit();
  if (!o.peng) return quickEntrance();
  const LAUNCH = 760, HIT = 1200, HOME = 820;
  fade(HIT + 550);
  const tx = W * .6, ground = H * .88;
  // bottom of the tower first
  const layers = [[o.lead], [o.latest], [o.music], o.pair, [o.chips[0]], [o.chips[1]], [o.chips[2]]].map((l) => l.filter(Boolean)).filter((l) => l.length);
  let top = ground, n = 0;
  layers.forEach((layer) => {
    const sizes = layer.map((el) => { const p = c(el), s = p.w > 300 ? Math.min(.4, 300 / p.w) : 1; return { el, p, s, w: p.w * s, h: p.h * s }; });
    const rowH = Math.max(...sizes.map((z) => z.h)), rowW = sizes.reduce((a, z) => a + z.w, 0) + (sizes.length - 1) * 6;
    let x = tx - rowW / 2;
    sizes.forEach(({ el, p, s, w, h }) => {
      const i = n++, lean = [-3, 4, -2, 5, -5, 3, -4, 6][i % 8], spin = (i % 2 ? 1 : -1) * 360;
      const slot = `${x + w / 2 + (i % 2 ? 9 : -9) - p.x}px ${top - h / 2 - p.y}px`;
      const delay = i * 55, total = HIT - delay + HOME, hit = (HIT - delay) / total;
      A(el, [
        { translate: slot, scale: 0, rotate: `${lean}deg`, opacity: 0, easing: SPRING },
        { translate: slot, scale: s, rotate: `${lean}deg`, opacity: 1, offset: 320 / total },
        { translate: slot, scale: s, rotate: `${lean}deg`, offset: hit, easing: 'linear' },
        // one whole turn on the way home: jump to the same lean plus 360, which looks identical, and unwind from there
        { translate: slot, scale: s, rotate: `${lean + spin}deg`, offset: hit + .0004, easing: 'cubic-bezier(.12, .85, .3, 1.07)' },
      ], { duration: total, delay, easing: 'linear' });
      x += w + 6;
    });
    top -= rowH + 4;
  });
  const P = c(o.peng), at = (x, y) => `${x - P.x}px ${y - P.y}px`, total = HIT + HOME;
  const sx = -220, sy = H * .5, hx = tx - 170, hy = ground - (ground - top) * .55;
  A(o.peng, [
    { translate: at(sx, sy), rotate: '0deg', scale: 1.7 },
    { translate: at(sx, sy), rotate: '0deg', scale: 1.7, offset: LAUNCH / total, easing: 'cubic-bezier(.3, .2, .7, .9)' },
    { translate: at((sx + hx) / 2, (sy + hy) / 2 - 170), rotate: '200deg', scale: 1.7, offset: (LAUNCH + (HIT - LAUNCH) / 2) / total, easing: 'cubic-bezier(.3, .1, .8, .9)' },
    { translate: at(hx, hy), rotate: '385deg', scale: 1.7, offset: HIT / total, easing: 'cubic-bezier(.1, .7, .4, 1)' },
    { translate: at((hx + P.x) / 2 - 60, (hy + P.y) / 2 - 240), rotate: '250deg', scale: 1.3, offset: (HIT + 400) / total, easing: 'cubic-bezier(.4, 0, .5, 1.3)' },
  ], { duration: total, easing: 'linear' });
  // the hit: a flat star, there and gone
  let pts = '';
  for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12, r = k % 2 ? 46 : 100; pts += `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)} `; }
  const pow = add(`<svg width="260" height="260" viewBox="-110 -110 220 220" style="overflow:visible"><polygon points="${pts}" fill="#ffd60a" stroke="#ff9500" stroke-width="8" stroke-linejoin="round"/></svg>`, `left:${hx - 40}px;top:${hy - 130}px;`);
  A(pow, [{ scale: 0, rotate: '-20deg' }, { scale: 1.5, rotate: '10deg', offset: .45 }, { scale: 0, rotate: '30deg' }], { duration: 420, delay: HIT - 40, fill: 'both', easing: 'ease-out' });
  return after(total + 50).then(clear);
}

const FULL = { record: flungOffTheRecord, sticker: pageIsASticker, cannonball: penguinCannonball };
/** What a first visit gets. More than one name here and they take turns from one visit to the next. */
const ORDER = ['cannonball'];

/** Decide which entrance this visit gets, run it, and let the page show. Resolves when the entrance is over. */
export function startEntrance() {
  const root = document.documentElement;
  const asked = new URLSearchParams(location.search).get('entrance');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let seen = false, turn = 0;
  try { seen = sessionStorage.getItem(SEEN) === '1'; turn = Number(localStorage.getItem(TURN)) || 0; } catch { /* private mode */ }
  const roomy = innerWidth > 860 && innerHeight > 560 && scrollY < 8;
  const next = ORDER[turn % ORDER.length];
  const insite = () => root.classList.contains('insite'); // set by the inline script in Home.astro, sometimes a moment after this runs
  const which = asked === 'off' || ((still || insite()) && !asked) ? 'off'
    : asked in FULL || asked === 'quick' ? asked
    : asked === 'full' ? next
    : !roomy ? 'off' : seen ? 'quick' : next;
  const go = () => {
    window.__entranceStarted = true;
    if ((insite() || window.__entranceSkipped) && !asked) { root.classList.remove('enter'); return Promise.resolve(); }
    let over;
    try { over = which in FULL ? FULL[which]() : which === 'quick' ? quickEntrance() : undefined; } finally { root.classList.remove('enter'); }
    // an entrance that was asked for by name does not use up a turn
    if (which in FULL && !asked) { try { sessionStorage.setItem(SEEN, '1'); localStorage.setItem(TURN, String((turn + 1) % ORDER.length)); } catch { /* private mode */ } }
    return Promise.resolve(over).catch(() => {});
  };
  if (which === 'off') return go();
  // measure after the font is in, since it sets how wide the words in the sentence are; never wait long for it
  const fonts = document.fonts ? document.fonts.ready : Promise.resolve();
  return Promise.race([fonts, after(400)]).then(() => new Promise((r) => requestAnimationFrame(() => r(go()))));
}
