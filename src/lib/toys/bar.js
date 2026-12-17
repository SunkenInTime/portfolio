/*
  "And then the reference point moves." A row of work, and a bar across it: above the bar is what moves people.
  It plays by itself once it is in view, and for every tool the same three things happen where you can see them:
    1. the flood: cheap work sweeps across as a wave and rises right up to the bar;
    2. the few who keep pushing go up and take the bar with them, clean out of the picture;
    3. the picture pulls back to find them, and where the bar was is now a line down in the grey.
  Who is over the bar changes too: some who stood out last time stop, and are grey this time; someone new climbs.
  Pointing at it holds it still, and any stop on the timeline can be tapped.
  In the markdown:  <figure data-toy="bar"></figure>
*/
const TOOLS = ['Game engines', 'DAWs', 'Digital painting', 'UI frameworks', 'AI'];
const LOWER = ['game engines', 'DAWs', 'digital painting', 'UI frameworks', 'AI'];
const ARRIVE = ['Game engines arrive', 'DAWs arrive', 'Digital painting arrives', 'UI frameworks arrive', 'AI arrives'];
const COLS = 36, W = 720, H = 320, BASE = 312, FULL = 290, G = 1.6;
const LEAD = 1.8, ERA = 3.6, REST = 4.5, TOTAL = LEAD + ERA * TOOLS.length + REST; // seconds: before anything, each tool, the end
const COLORS = ['pink', 'blue', 'green', 'orange', 'purple', 'teal', 'yellow', 'red'];
// who is over the bar after each tool: two keep pushing the whole way, the rest turn over
const FEW = [[4, 11, 17, 24, 31], [4, 17, 24, 28, 31], [4, 7, 17, 24, 28], [7, 17, 20, 24, 28], [7, 13, 17, 20, 24], [13, 17, 20, 24, 34]].map((a) => new Set(a));

const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const span = (t, a, b) => ease((t - a) / (b - a));

export default function bar(host) {
  host.classList.add('toy', 'moving');
  host.innerHTML = `
    <div class="toy-bar"><div class="line-of"><button type="button">before<i></i></button>${TOOLS.map((t) => `<button type="button">${t}<i></i></button>`).join('')}</div></div>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="A row of columns, one for each piece of work, and a bar across them. With each new tool the columns flood up to the bar and the bar moves up.">
      <g class="cols"></g>
      <g class="olds">${TOOLS.map((t, n) => `<g class="was" data-n="${n}"><line x1="0" x2="${W}" y1="0" y2="0"/><text x="${W - 6}" y="-5" text-anchor="end">the bar before ${LOWER[n]}</text></g>`).join('')}</g>
      <g class="bar"><line x1="0" x2="${W}" y1="0" y2="0"/><text x="${W - 6}" y="-7" text-anchor="end">what moves people</text></g>
    </svg>
    <figcaption><b data-out="says"></b></figcaption>`;
  const $ = (s) => host.querySelector(s), colsEl = $('.cols'), bar = $('.bar'), says = $('[data-out="says"]'), stops = [...host.querySelectorAll('.line-of button')], olds = [...host.querySelectorAll('.was')];
  let seed = 11; const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
  // each column: how it stands against the floor when it is ordinary (k), against the bar when it is one of the few (ks),
  // and how tall it is once each tool has settled (at[n])
  const cols = Array.from({ length: COLS }, (_, i) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    el.setAttribute('x', i * (W / COLS) + 3); el.setAttribute('width', W / COLS - 6); el.setAttribute('rx', 5); el.dataset.c = COLORS[i % COLORS.length];
    colsEl.appendChild(el);
    const k = .5 + rnd() * .5, ks = 1.05 + rnd() * .24, at = [FEW[0].has(i) ? G * ks : k], mid = [0];
    for (let n = 1; n <= TOOLS.length; n++) { const m = FEW[n - 1].has(i) ? at[n - 1] : Math.max(at[n - 1], G ** n * k); mid.push(m); at.push(FEW[n].has(i) ? G ** (n + 1) * ks : m); }
    return { el, at, mid, wave: i / COLS * .55 };
  });
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches; // then nothing plays: each stop is a settled picture to step through
  let t = 0, last = 0, seen = false, held = false, said = '';
  function draw() {
    const live = t >= LEAD && t < LEAD + ERA * TOOLS.length, n = live ? Math.floor((t - LEAD) / ERA) + 1 : t < LEAD ? 0 : TOOLS.length, u = live ? (t - LEAD) % ERA : t < LEAD ? 0 : ERA;
    // one tool: the flood sweeps across (0.2 to 1.5s), the few push and the bar leaves with them (1.5 to 2.5s), the picture pulls back (1.9 to 3.1s)
    const push = n ? span(u, 1.5, 2.5) : 1, pull = n ? span(u, 1.9, 3.1) : 1, was = G ** Math.max(1, n), now = G ** (n + 1);
    const level = n ? was + (now - was) * push : G, view = (n ? was + (now - was) * pull : G) * 1.34, y = (h) => BASE - h / view * FULL;
    cols.forEach((c) => {
      const h = !n ? c.at[0] : c.at[n - 1] + (c.mid[n] - c.at[n - 1]) * span(u - c.wave, .2, .95) + (c.at[n] - c.mid[n]) * push, yy = y(h);
      c.el.setAttribute('y', yy.toFixed(1)); c.el.setAttribute('height', Math.max(0, BASE - yy + 8).toFixed(1)); c.el.classList.toggle('over', h > level);
    });
    bar.setAttribute('transform', `translate(0 ${y(level).toFixed(1)})`);
    olds.forEach((o) => { const k = +o.dataset.n + 1, on = n > k || (n === k && push > .04); o.setAttribute('transform', `translate(0 ${y(G ** k).toFixed(1)})`); o.setAttribute('opacity', on ? (n - k > 1 ? .4 : 1) : 0); o.querySelector('text').style.display = n === k ? '' : 'none'; });
    stops.forEach((b, i) => { b.className = i === n ? 'now' : i < n ? 'past' : ''; b.style.setProperty('--p', i === n ? (n ? Math.min(1, u / ERA) : Math.min(1, t / LEAD)).toFixed(3) : 0); });
    const line = !n ? 'Most work sits under the bar. A few people are over it.'
      : !live ? 'Five tools later the cheapest work is better than the best used to be, and it is still under the bar.'
      : u < 1.5 ? `${ARRIVE[n - 1]}. Cheap work floods in, right up to where the bar was.`
      : 'The few who keep pushing go higher, and take the bar with them.';
    if (line !== said) { said = line; says.textContent = line; }
  }
  function frame(now) {
    const dt = Math.min(50, now - last) / 1000; last = now;
    if (seen && !held && !still) { t += dt; if (t >= TOTAL) t = 0; }
    draw(); requestAnimationFrame(frame);
  }
  stops.forEach((b, i) => b.addEventListener('click', () => { t = !i ? 0 : !still ? LEAD + (i - 1) * ERA : LEAD + i * ERA - (i < TOOLS.length ? .01 : 0); }));
  host.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') held = true; });
  host.addEventListener('pointerleave', () => { held = false; });
  // a tap on a stop while pointing at it should still play that tool through
  host.addEventListener('click', (e) => { if (e.target.closest('.line-of')) held = false; });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { threshold: .5 }).observe(host);
  last = performance.now(); requestAnimationFrame(frame);
}
