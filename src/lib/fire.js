/*
  A fire in the two bottom corners of an article, cropped by the edges of the page.
  It is drawn the way the rest of the site's objects are: flat tongues in three colours, no glow and no blur,
  redrawn ten times a second so it moves like cut paper. It starts small and grows as the article is read.
  Scrolling pushes it around, and which way matters. Scrolling down drags it up the page: the faster, the
  higher it climbs. Scrolling up presses it down: it goes low and wide and its tips are blown over.
  A sudden burst of speed gets a smear frame, the kind animation uses for a hand waved too fast to draw:
  for a beat every tongue is drawn several times at once, where it was, where it is going and the places
  between, so each one fans out into a spray of tips before it snaps to where it ends up.
  The article's cover catches too: point at it and it burns like paper (burn.js), and goes out when you leave.
  Where that cannot be drawn, flames come up along its edges instead.
  Front matter `effect: fire` turns it on (see components/Extras.astro).
*/
import { burnPaper } from './burn.js';

const NS = 'http://www.w3.org/2000/svg';
const LAYERS = [
  { fill: '#ff3b30', tall: 1, wide: 1 },      // outside
  { fill: '#ff9500', tall: .72, wide: .7 },
  { fill: '#ffd60a', tall: .44, wide: .42 },  // heart
];
// where each tongue stands across a corner's fire (0 toward the text, 1 the page's edge), how tall it is and how wide its foot
const TONGUES = [
  { x: .06, h: .3, w: .09 }, { x: .2, h: .5, w: .12 }, { x: .36, h: .72, w: .14 }, { x: .5, h: .56, w: .12 },
  { x: .64, h: .9, w: .16 }, { x: .8, h: .68, w: .14 }, { x: .94, h: 1, w: .17 }, { x: 1.06, h: .8, w: .15 },
];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const f = (n) => n.toFixed(1);
// a number between -1 and 1 that wanders with the step count, different for every tongue
const wander = (step, i, speed = 1) => Math.sin(step * .9 * speed + i * 2.3) * .6 + Math.sin(step * 1.7 * speed + i * 5.1) * .4;

/**
 * One tongue: a teardrop with a pointed tip that leans by `sway`, standing on the line y = `base`.
 * `spike` (0 to 1) thins its top to a long point.
 */
function tongue(cx, foot, height, sway, spike, base = 0) {
  const belly = .45 - .2 * spike, neck = .6 - .25 * spike, pinch = 1 - .7 * spike, y = (part) => f(base - height * part);
  return `M${f(cx - foot)},${f(base)}C${f(cx - foot * 1.15)},${y(belly)} ${f(cx - foot * .1 * pinch + sway * .35)},${y(neck)} ${f(cx + sway)},${y(1)}`
    + `C${f(cx + foot * .4 * pinch + sway * .3)},${y(neck + .02)} ${f(cx + foot * 1.2)},${y(belly - .05)} ${f(cx + foot)},${f(base)}Z`;
}

/**
 * The stand-in for burn.js where there is no WebGL.
 * The cover catches fire while the pointer is on it: tongues stand along its top edge, climb its two sides
 * and lick up over its bottom edge, growing for about a second and dying down when the pointer leaves.
 * @param {HTMLElement} cover the box that holds the picture
 */
function burn(cover) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'burn'); svg.setAttribute('aria-hidden', 'true');
  const paths = LAYERS.map((l) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('fill', l.fill); svg.appendChild(p); return p; });
  cover.appendChild(svg);
  let amount = 0, over = false, step = 0, timer = null, spots = [], w = 0, h = 0;
  const lay = () => {
    w = cover.clientWidth; h = cover.clientHeight; spots = [];
    const rnd = (n) => { const x = Math.sin(n * 91.7) * 43758.5453; return x - Math.floor(x); };
    // along the top; up each side, smaller and leaning away from the picture; along the bottom, standing in front of it
    const across = Math.max(6, Math.round(w / 62));
    for (let i = 0; i <= across; i++) spots.push({ x: w * i / across, y: 4, tall: 34 + 52 * rnd(i + 1), foot: 15 + 9 * rnd(i + 9), lean: 0 });
    const up = Math.max(3, Math.round(h / 80));
    for (let i = 1; i <= up; i++) for (const side of [0, 1]) spots.push({ x: side ? w - 3 : 3, y: h * i / up, tall: 26 + 34 * rnd(i * 2 + side + 30), foot: 11 + 6 * rnd(i + side + 40), lean: side ? 10 : -10 });
    for (let i = 0; i <= across; i++) spots.push({ x: w * (i + .5) / across, y: h + 3, tall: 22 + 40 * rnd(i + 60), foot: 13 + 8 * rnd(i + 70), lean: 0 });
  };
  const draw = () => {
    LAYERS.forEach((layer, k) => {
      let d = '';
      if (amount > .02) spots.forEach((s, i) => {
        const flick = .78 + .22 * wander(step, i + k * 3);
        d += tongue(s.x, s.foot * layer.wide * (.5 + .5 * amount), s.tall * layer.tall * amount * flick, s.lean + 7 * wander(step + 4, i * 2 + k), 0, s.y);
      });
      paths[k].setAttribute('d', d);
    });
  };
  const tick = () => {
    step++;
    amount += ((over ? 1 : 0) - amount) * (over ? .22 : .35); // catches over about a second, goes out faster
    draw();
    if (!over && amount < .02) { clearInterval(timer); timer = null; amount = 0; draw(); }
  };
  cover.addEventListener('pointerenter', (e) => { if (e.pointerType === 'touch') return; over = true; lay(); if (!timer) timer = setInterval(tick, 100); });
  cover.addEventListener('pointerleave', () => { over = false; });
}

/** @param {Element} reader the article; the fire reads how far through it the page is */
export function fire(reader) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // one fire in each corner. The left one is the right one mirrored, out of step so they do not move as a pair.
  const corners = ['right', 'left'].map((side, n) => {
    const box = document.createElement('div');
    box.className = `fire ${side}`; box.setAttribute('aria-hidden', 'true');
    const svg = document.createElementNS(NS, 'svg');
    const paths = LAYERS.map((l) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('fill', l.fill); svg.appendChild(p); return p; });
    box.appendChild(svg); document.body.appendChild(box);
    return { box, svg, paths, seed: n * 37, was: 0 };
  });

  let W = 0, H = 0, reach = 0;
  const measure = () => {
    const phone = innerWidth < 700;
    // as wide as the margin beside the text when there is one, and never more than a low hedge on a phone
    W = phone ? innerWidth * .36 : clamp((innerWidth - 720) / 2 - 16, 150, 380); // stops short of the text, so it is not read through flames
    H = phone ? 90 : clamp(innerHeight * .46, 180, 420);
    reach = phone ? 130 : innerHeight * .5; // how much higher than that scrolling can drive it
    corners.forEach(({ svg }) => { svg.setAttribute('viewBox', `0 ${-H} ${W} ${H}`); svg.setAttribute('width', W); svg.setAttribute('height', H); });
  };
  // how far through the article the bottom of the window is
  const progress = () => { const r = reader.getBoundingClientRect(); return clamp((innerHeight - r.top) / Math.max(1, r.height)); };

  // heat runs from -1 (the page is being scrolled up, hard) to 1 (down, hard); smear is near 1 on the frame a burst starts
  let step = 0, size = .3, heat = 0, smear = 0, lastY = scrollY, moved = 0, dir = 1;
  const top = () => H * size + reach * Math.max(0, heat);

  const draw = (corner) => {
    const up = Math.max(0, heat), down = Math.max(0, -heat); // which way the fire itself is being pushed
    // the height the reading has earned, plus what a downward scroll adds or an upward one takes away
    const tall = up ? top() : H * size * (1 - .55 * down);
    const spread = 1 + .55 * down;
    // a smear frame draws every tongue several times: from where it was a moment ago (0) to where it is going (1)
    const copies = smear > .3 ? (smear > .6 ? 4 : 3) : 1;
    const s = step + corner.seed;
    LAYERS.forEach((layer, k) => {
      let d = '';
      TONGUES.forEach((t, i) => {
        const flick = .82 + .18 * wander(s, i + k * 3) + Math.abs(heat) * .1 * wander(s, i, 2);
        const foot = t.w * W * layer.wide * spread;
        // pressed down, the tips are blown over toward the text; dragged up, they only tremble
        const sway = (6 + up * 12) * wander(s + 4, i * 2 + k) - down * (30 + 70 * t.h);
        for (let c = 0; c < copies; c++) {
          const at = copies === 1 ? 1 : c / (copies - 1);
          const h = (corner.was + (tall - corner.was) * at) * (1 + .25 * smear * at) * t.h * layer.tall * flick;
          // the copies spread like the fingers of a waved hand: to both sides going up, all one way when blown over
          const fan = copies === 1 ? 0 : smear * (up ? (at - .5) * 64 * (i % 2 ? 1 : -1) : -at * 120 * t.h);
          d += tongue(t.x * W + fan * .3, foot * (copies === 1 ? 1 : .78), h, sway + fan, up && copies > 1 ? .6 * at : 0);
        }
      });
      corner.paths[k].setAttribute('d', d);
    });
    if (copies === 1) corner.was = tall; // remembered, so the next smear has somewhere to start from
  };
  const ember = (corner) => {
    const e = document.createElement('i');
    const x = W * (.15 + Math.random() * .8), rise = 90 + Math.random() * 170 + reach * Math.max(0, heat) * .5, drift = (Math.random() - .6) * 90, big = 4 + Math.random() * 6;
    e.style.cssText = `left:${x}px;bottom:${top() * (.3 + Math.random() * .5)}px;width:${big}px;height:${big}px;background:${['#ffd60a', '#ff9500', '#ff3b30'][Math.floor(Math.random() * 3)]}`;
    corner.box.appendChild(e);
    e.animate([{ translate: '0 0', rotate: '0deg', scale: 1 }, { translate: `${drift}px ${-rise}px`, rotate: `${drift * 3}deg`, scale: 0 }], { duration: 900 + Math.random() * 700, easing: 'cubic-bezier(.2, .6, .4, 1)' })
      .finished.then(() => e.remove(), () => e.remove());
  };

  const cover = reader.querySelector('.cover');
  const picture = cover && cover.querySelector('img');
  if (cover && !still && !(picture && burnPaper(cover, picture))) burn(cover);

  measure();
  if (still) { size = .45; corners.forEach(draw); addEventListener('resize', () => { measure(); corners.forEach(draw); }); return; }

  addEventListener('scroll', () => { const dy = scrollY - lastY; lastY = scrollY; if (dy) { moved += Math.abs(dy); dir = dy > 0 ? 1 : -1; } }, { passive: true });
  addEventListener('resize', measure);
  const tick = () => {
    if (document.hidden) return;
    step++;
    size += (.26 + .74 * progress() - size) * .25;   // ease toward the size this point in the article earns
    // `moved` is how far the page went since the last step: at ten steps a second, 150 is a steady 1500 px/s.
    // An unhurried reading scroll barely registers; a flick of the wheel is most of the way to 1.
    const want = dir * (1 - Math.exp(-moved / 160));
    const rise = Math.abs(want) - (Math.sign(want) === Math.sign(heat) ? Math.abs(heat) : 0); // how much harder than a moment ago
    heat += (want - heat) * (rise > 0 ? .75 : .3);    // quick to catch, slower to die down
    smear = rise > .3 ? clamp(.5 + rise) : smear * .5; // a sudden burst is what earns a smear frame, and it lingers one more
    moved = 0;
    corners.forEach((corner) => {
      draw(corner);
      if (Math.random() < .05 + Math.abs(heat) * .7) ember(corner);
      if (smear > .6) ember(corner);
    });
  };
  corners.forEach(draw);
  const timer = setInterval(tick, 100);
  return () => { clearInterval(timer); corners.forEach((c) => c.box.remove()); };
}
