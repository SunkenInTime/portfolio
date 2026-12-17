/*
  A tree of tries. One idea fans out into fifty rough directions, and most of them die on the way.
  The reader taps the one they like; it fans out again into fifty versions of itself, four times over,
  each round a little more finished: an outline, a colour, a face, something on top.
  Then the view pulls back to the whole tree, with everything that was thrown away still on it,
  one coloured path through the middle, and the one thing that path made.
  In the markdown:  <figure data-toy="paths"></figure>
*/
const NS = 'http://www.w3.org/2000/svg';
const GENS = 4, CANDS = 5, STUBS = 45;
const COLORS = ['pink', 'blue', 'green', 'orange', 'purple', 'yellow', 'teal', 'red'];
const SAYS = [
  'Fifty rough directions, and most die on the way. Tap one that has something.',
  'Fifty more, all of them that one. Tap the one you like.',
  'Again. Now it can look back at you.',
  'Once more. Almost there.',
];
const KIND = ['Outline', 'Colour', 'Face', 'Finish'];

const f = (n) => n.toFixed(1);
const some = (list, n) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); };

/* ---- the thing being made. Drawn around 0,0, about 22 units from the middle to its edge. ---- */
const EYES = {
  two: '<circle class="w" cx="-7" cy="-3" r="4.8"/><circle class="w" cx="7" cy="-3" r="4.8"/><circle class="k" cx="-6" cy="-2.5" r="2.3"/><circle class="k" cx="8" cy="-2.5" r="2.3"/>',
  one: '<circle class="w" cx="0" cy="-4" r="8"/><circle class="k" cx="1" cy="-3.5" r="3.6"/>',
  tall: '<ellipse class="w" cx="-6" cy="-4" rx="3.8" ry="6.2"/><ellipse class="w" cx="6" cy="-4" rx="3.8" ry="6.2"/><circle class="k" cx="-5.5" cy="-2.5" r="2.1"/><circle class="k" cx="6.5" cy="-2.5" r="2.1"/>',
  three: '<circle class="w" cx="-9" cy="-2" r="3.7"/><circle class="w" cx="0" cy="-7" r="3.7"/><circle class="w" cx="9" cy="-2" r="3.7"/><circle class="k" cx="-8.6" cy="-1.6" r="1.8"/><circle class="k" cx=".4" cy="-6.6" r="1.8"/><circle class="k" cx="9.4" cy="-1.6" r="1.8"/>',
  sleepy: '<path class="ks" d="M-11,-3q3.5,3.5 7,0M4,-3q3.5,3.5 7,0"/>',
  wide: '<circle class="k" cx="-9" cy="-3" r="2.6"/><circle class="k" cx="9" cy="-3" r="2.6"/>',
};
const MOUTHS = {
  smile: '<path class="ks" d="M-5,6q5,5 10,0"/>',
  o: '<ellipse class="k" cx="0" cy="8" rx="2.6" ry="3.2"/>',
  flat: '<path class="ks" d="M-4,8h8"/>',
  grin: '<path class="k" d="M-6,5h12q-6,9 -12,0Z"/>',
  tooth: '<path class="ks" d="M-5,6q5,5 10,0"/><rect class="w" x="-1.4" y="7.6" width="2.8" height="3.2" rx=".6"/>',
};
// what goes on top sits behind the body, so only what sticks out of it shows
const TOPS = {
  ears: '<path class="b" d="M-16,-8L-18,-31L-3,-18Z"/><path class="b" d="M16,-8L18,-31L3,-18Z"/>',
  bunny: '<ellipse class="b" cx="-8" cy="-25" rx="5" ry="13" transform="rotate(-12 -8 -25)"/><ellipse class="b" cx="8" cy="-25" rx="5" ry="13" transform="rotate(12 8 -25)"/>',
  antennae: '<path class="bs" d="M-6,-14L-11,-33M6,-14L11,-33"/><circle class="b" cx="-11" cy="-34" r="3.8"/><circle class="b" cx="11" cy="-34" r="3.8"/>',
  horns: '<path class="w" d="M-15,-10Q-22,-22 -13,-31Q-12,-20 -5,-17Z"/><path class="w" d="M15,-10Q22,-22 13,-31Q12,-20 5,-17Z"/>',
  tuft: '<path class="b" d="M-8,-15L-10,-31L-3,-24L1,-35L5,-24L11,-30L8,-15Z"/>',
  limbs: '<path class="bs" d="M-17,3L-29,9M17,3L29,9"/><ellipse class="b" cx="-8" cy="23" rx="6.5" ry="4.5"/><ellipse class="b" cx="8" cy="23" rx="6.5" ry="4.5"/>',
  tail: '<path class="bs" d="M15,10Q33,12 29,-2Q27,-9 21,-5"/>',
};
const outline = (g) => g.radii.map((r, i) => { const a = g.spin + i / g.k * Math.PI * 2; return [Math.cos(a) * r * 22 * g.wide, Math.sin(a) * r * 22 / g.wide]; });
/** A closed curve through the points: the same outline, no longer rough. */
function smooth(p) {
  const n = p.length; let d = `M${f(p[0][0])},${f(p[0][1])}`;
  for (let i = 0; i < n; i++) {
    const a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n], e = p[(i + 2) % n];
    d += `C${f(b[0] + (c[0] - a[0]) / 6)},${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)},${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])},${f(c[1])}`;
  }
  return d + 'Z';
}
/** How far along it is: 0 a rough outline, 1 filled in a colour, 2 with a face, 3 with something on top. */
function thing(g, stage) {
  const p = outline(g);
  if (stage === 0) return `<polygon class="r" points="${p.map((q) => `${f(q[0])},${f(q[1])}`).join(' ')}"/>`;
  return (stage > 2 ? TOPS[g.top] : '') + `<path class="b" d="${smooth(p)}"/>` + (stage > 1 ? EYES[g.eyes] + MOUTHS[g.mouth] : '');
}
/** Five versions of what was picked last, each different in the one thing this round is about. */
function versions(from, round) {
  const coin = () => Math.random() < .5;
  if (round === 0) return some([3, 4, 5, 6, 7], CANDS).map((k) => ({
    k, wide: .9 + Math.random() * .24,
    spin: k === 3 ? (coin() ? -1 : 1) * Math.PI / 2 : k === 4 ? (coin() ? Math.PI / 4 : 0) : Math.random() * 6.28,
    radii: Array.from({ length: k }, () => (k === 3 ? 1.14 : k === 4 ? 1.04 : .76) + Math.random() * (k < 5 ? .12 : .24)),
  }));
  if (round === 1) return some(COLORS, CANDS).map((c) => ({ ...from, c }));
  if (round === 2) { const m = some(Object.keys(MOUTHS), CANDS); return some(Object.keys(EYES), CANDS).map((eyes, i) => ({ ...from, eyes, mouth: m[i] })); }
  return some(Object.keys(TOPS), CANDS).map((top) => ({ ...from, top }));
}

/** A branch from one point to another that leaves and arrives level, cut short at `t` of the way. */
function branch(x0, y0, x1, y1, t = 1) {
  const h = (x1 - x0) / 2, mix = (a, b) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const p0 = [x0, y0], p1 = [x0 + h, y0], p2 = [x1 - h, y1], p3 = [x1, y1];
  const a = mix(p0, p1), b = mix(p1, p2), c = mix(p2, p3), d = mix(a, b), e = mix(b, c), end = mix(d, e);
  return { d: `M${f(x0)},${f(y0)}C${f(a[0])},${f(a[1])} ${f(d[0])},${f(d[1])} ${f(end[0])},${f(end[1])}`, end };
}

export default function paths(host) {
  host.classList.add('toy', 'paths');
  host.innerHTML = `
    <div class="toy-bar">
      <b class="left" data-out="left">0 tried</b>
      <button type="button" class="pill" data-do="again" data-c="blue">again</button>
    </div>
    <svg class="tree" role="group" aria-label="A tree of tries"><g class="world"></g><g class="made"></g></svg>
    <figcaption><b data-out="says"></b></figcaption>`;
  const svg = host.querySelector('svg'), world = svg.querySelector('.world'), made = svg.querySelector('.made');
  const left = host.querySelector('[data-out="left"]'), says = host.querySelector('[data-out="says"]');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // drawn once at the size it has on this screen; after that it only scales
  const W = Math.round(svg.getBoundingClientRect().width) || 640, H = W < 480 ? 320 : 340;
  const SPAN = W * .6, LEFT = W * .2, EDGE = 46, M = 38; // one round's reach, where its start sits in view, room at the ends, room above and below
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

  let round = 0, at = { x: 0, y: H / 2 }, picked = null, tried = 0, shown = 0, fan = null, timers = [], frame = 0, shift = 0;
  const later = (fn, ms) => timers.push(setTimeout(fn, still ? 0 : ms));
  function count(tail = '') {
    cancelAnimationFrame(frame); const from = shown, t0 = performance.now();
    const step = (now) => { const k = still ? 1 : Math.min(1, (now - t0) / 500); shown = Math.round(from + (tried - from) * k); left.textContent = `${shown} tried${tail}`; if (k < 1) frame = requestAnimationFrame(step); };
    step(t0);
  }
  /** While picking, the view sits on the round in hand, with the end of the last one still showing on the left. */
  const look = () => { shift = LEFT - at.x; world.style.setProperty('--z', '1'); world.style.transform = `translate(${f(shift)}px, 0px) scale(1)`; };

  function grow() {
    fan = document.createElementNS(NS, 'g'); fan.setAttribute('class', 'fan');
    let lines = '', things = ''; const spots = [];
    for (let i = 0; i < STUBS; i++) {
      const b = branch(at.x, at.y, at.x + SPAN * (.45 + Math.random() * .6), -20 + Math.random() * (H + 40), .2 + Math.random() * .6), d = f(Math.random() * .3);
      lines += `<path class="stub" pathLength="1" style="--d:${d}s" d="${b.d}"/><circle class="end" style="--d:${d}s" cx="${f(b.end[0])}" cy="${f(b.end[1])}" r="2"/>`;
    }
    fan.made = versions(picked, round);
    fan.made.forEach((v, i) => {
      const x = at.x + SPAN + Math.random() * 16 - 8, y = M + i * (H - 2 * M) / (CANDS - 1); spots.push({ x, y });
      lines += `<path class="way" pathLength="1" data-i="${i}" style="--d:${f(.1 + i * .05)}s" d="${branch(at.x, at.y, x, y).d}"/>`;
      things += `<g class="cand" data-i="${i}" transform="translate(${f(x)} ${f(y)})" role="button" tabindex="0" aria-label="${KIND[round]} ${i + 1} of ${CANDS}"${v.c ? ` data-c="${v.c}"` : ''} style="--d:${f(.5 + i * .06)}s"><g class="in"><circle class="hit" r="31"/><circle class="ring" r="34"/>${thing(v, round)}</g></g>`;
    });
    fan.innerHTML = lines + things; fan.spots = spots;
    world.prepend(fan); // under what came before it, so the thing it grows out of stays on top
    tried += STUBS + CANDS; count(); says.textContent = SAYS[round];
  }

  function pick(el, byKey) {
    if (host.dataset.state !== 'picking' || el.parentNode !== fan) return;
    host.dataset.state = 'growing';
    const i = +el.dataset.i; picked = fan.made[i];
    fan.querySelectorAll('.cand').forEach((c) => { c.setAttribute('tabindex', '-1'); c.removeAttribute('role'); c.setAttribute('aria-hidden', 'true'); c.classList.add(c === el ? 'kept' : 'dead'); });
    fan.querySelectorAll('.way').forEach((w) => w.classList.add(+w.dataset.i === i ? 'kept' : 'dead'));
    if (picked.c) svg.dataset.c = picked.c; // the path it came down takes its colour
    at = fan.spots[i]; round++;
    if (round === GENS) return later(() => finish(el), 380);
    later(() => { look(); grow(); host.dataset.state = 'picking'; if (byKey) fan.querySelector('.cand[data-i="2"]').focus({ preventScroll: true }); }, 380);
  }

  /** Pull back to the whole tree across the top, and bring what it made out underneath, big. */
  function finish(el) {
    host.dataset.state = 'made';
    const z = W / (at.x + EDGE * 2), top = 8, strip = H * z;
    const from = { x: at.x + shift, y: at.y }; // where it is on screen now
    // the path runs out at the right, so that is where it drops what it made
    const s = Math.min(2.7, (H - top - strip - 14) / 74), to = { x: W - s * 34 - Math.max(18, W * .07), y: top + strip + (H - top - strip) / 2 + 4 };
    const end = { x: (EDGE + at.x) * z, y: top + at.y * z }, drawn = thing(picked, 3);
    world.style.setProperty('--z', z.toFixed(3)); world.style.transform = `translate(${f(EDGE * z)}px, ${top}px) scale(${z.toFixed(3)})`;
    el.classList.add('gone');
    made.innerHTML = `<path class="tie" pathLength="1" d="M${f(end.x)},${f(end.y)}C${f(end.x + 10)},${f(end.y + (to.y - end.y) * .55)} ${f(to.x + 30)},${f(end.y + (to.y - end.y) * .5)} ${f(to.x)},${f(to.y)}"/>`
      + `<g class="sticker" data-c="${picked.c}" style="transform: translate(${f(from.x)}px, ${f(from.y)}px) scale(1) rotate(0deg)"><g class="back">${drawn}</g>${drawn}</g>`;
    const sticker = made.querySelector('.sticker'); sticker.getBoundingClientRect(); // so it starts from where it was picked
    sticker.style.transform = `translate(${f(to.x)}px, ${f(to.y)}px) scale(${s.toFixed(2)}) rotate(-6deg)`;
    count(', 1 kept'); says.textContent = 'wow that\'s definitely a choice';
  }

  function start() {
    timers.forEach(clearTimeout); timers = [];
    world.innerHTML = `<circle class="seed" cx="0" cy="${H / 2}" r="7"/>`; made.innerHTML = ''; delete svg.dataset.c;
    round = 0; at = { x: 0, y: H / 2 }; picked = null; tried = 0; shown = 0; host.dataset.state = 'picking';
    look(); grow();
  }

  svg.addEventListener('click', (e) => { const c = e.target.closest('.cand'); if (c) pick(c, false); });
  svg.addEventListener('keydown', (e) => { const c = e.target.closest('.cand'); if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(c, true); } });
  host.querySelector('[data-do="again"]').addEventListener('click', start);
  // the first fifty shoot out when the reader gets here, not while it is still below the fold
  look(); world.innerHTML = `<circle class="seed" cx="0" cy="${H / 2}" r="7"/>`; says.textContent = SAYS[0];
  new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); start(); } }, { threshold: .35 }).observe(host);
}
