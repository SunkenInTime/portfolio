/*
  A Plinko board you can play with, for the AGENTS.md article.
  Balls dropped from the top bounce left or right off each peg. On their own they land wherever: mostly the
  middle. Switch AGENTS.md on and the pegs turn into paddles leaning toward the hole you picked, so the same
  drop lands there most of the time. Nobody pushes the ball; the board is what changed.
  In the markdown:  <figure data-toy="plinko"><img ...the still picture, shown where scripts do not run...></figure>
*/
const NS = 'http://www.w3.org/2000/svg';
const ROWS = 8, DX = 62, DY = 38, CX = 360, TOP = 58, W = 720, H = 478;
const FLOOR = TOP + ROWS * DY + 96, BIN_TOP = TOP + (ROWS - 1) * DY + 26;
const COLORS = ['pink', 'blue', 'green', 'orange', 'purple', 'teal', 'red'];
const el = (name, attrs = {}, parent) => { const n = document.createElementNS(NS, name); for (const k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; };
const pegAt = (r, i) => ({ x: CX + (i - r / 2) * DX, y: TOP + r * DY });
const binX = (k) => CX + (k - ROWS / 2) * DX;

export default function plinko(host) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  host.classList.add('toy', 'plinko');
  host.innerHTML = `
    <div class="toy-bar">
      <button type="button" class="pill" data-do="drop" data-c="blue">Drop 20</button>
      <label class="switch"><input type="checkbox" data-do="steer"><i></i><span>AGENTS.md</span></label>
      <button type="button" class="pill" data-do="clear" data-c="red">Clear</button>
    </div>
    <svg viewBox="70 0 ${W - 140} ${H}" role="img" aria-label="A Plinko board. Balls fall from the top through rows of pegs into nine holes."></svg>
    <figcaption><b data-out="tally">Drop a ball.</b> Click the board to drop one, or a hole to pick where you want them.</figcaption>`;
  const svg = host.querySelector('svg'), tally = host.querySelector('[data-out="tally"]'), steer = host.querySelector('[data-do="steer"]');

  let target = 6, on = false, dropped = 0, n = 0, round = 0; // `round` goes up on Clear; a ball from an earlier round is not counted
  const counts = new Array(ROWS + 1).fill(0);

  // the holes
  const bins = counts.map((_, k) => {
    const g = el('g', { class: 'bin', tabindex: 0, role: 'button', 'aria-label': `Hole ${k + 1}` }, svg), x = binX(k);
    el('rect', { class: 'hit', x: x - DX / 2, y: BIN_TOP, width: DX, height: FLOOR - BIN_TOP + 30, fill: 'transparent' }, g);
    el('rect', { class: 'well', x: x - DX / 2 + 4, y: BIN_TOP, width: DX - 8, height: FLOOR - BIN_TOP, rx: 9 }, g);
    const bar = el('rect', { class: 'bar', x: x - DX / 2 + 4, y: FLOOR, width: DX - 8, height: 0, rx: 9 }, g);
    const num = el('text', { x, y: FLOOR + 22, 'text-anchor': 'middle' }, g); num.textContent = '0';
    const pick = () => { target = k; aim(); say(); };
    g.addEventListener('click', (e) => { e.stopPropagation(); pick(); });
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
    return { g, bar, num };
  });
  // the pegs: a dot, and a paddle that only shows when the board is steering
  const pegs = [];
  for (let r = 0; r < ROWS; r++) for (let i = 0; i <= r; i++) {
    const p = pegAt(r, i), g = el('g', { class: 'peg', transform: `translate(${p.x} ${p.y})` }, svg);
    el('rect', { class: 'paddle', x: -13, y: -3.5, width: 26, height: 7, rx: 3.5 }, g);
    el('circle', { class: 'dot', r: 5 }, g);
    pegs.push({ g, r, i });
  }
  const balls = el('g', {}, svg);

  /** The chance a ball at peg (r, i) goes right. Even when left alone; toward the picked hole when steering. */
  const right = (r, i) => {
    if (!on) return .5;
    const need = target - i, left = ROWS - r; // rights still needed, rows still to fall
    // going right exactly as often as it still has to would land it every time; a peg now and then gets it wrong
    return Math.min(.985, Math.max(.015, need / left));
  };
  function aim() {
    pegs.forEach(({ g, r, i }) => { const p = right(r, i); g.dataset.lean = !on || Math.abs(p - .5) < .06 ? '0' : p > .5 ? 'right' : 'left'; });
    bins.forEach((b, k) => b.g.classList.toggle('want', k === target));
    host.classList.toggle('steering', on);
  }
  function say() {
    const most = Math.max(10, ...counts);
    bins.forEach((b, k) => { const h = 70 * counts[k] / most; b.bar.setAttribute('y', FLOOR - h); b.bar.setAttribute('height', h); b.num.textContent = counts[k]; });
    tally.textContent = dropped ? `${counts[target]} of ${dropped} landed in the hole you want.` : 'Drop a ball.';
  }

  /** Decide a ball's whole fall, then play it. */
  function drop() {
    let i = 0; const stops = [{ x: CX, y: TOP - 46 }, pegAt(0, 0)];
    for (let r = 0; r < ROWS; r++) {
      if (Math.random() < right(r, i)) i++;
      stops.push(r < ROWS - 1 ? pegAt(r + 1, i) : { x: binX(i), y: FLOOR - 8 });
    }
    const mine = round, land = () => { if (mine !== round) return; counts[i]++; dropped++; say(); };
    if (still) return land();
    const ball = el('circle', { class: 'ball', r: 8, 'data-c': COLORS[n++ % COLORS.length] }, balls);
    const frames = [];
    stops.forEach((s, k) => {
      const t = k / (stops.length - 1);
      frames.push({ transform: `translate(${s.x}px, ${s.y - 13}px)`, offset: t, easing: 'cubic-bezier(.35, 0, .65, 1)' });
      // between two pegs the ball hops: up a little, and across
      if (k && k < stops.length - 1) { const q = stops[k + 1]; frames.push({ transform: `translate(${(s.x + q.x) / 2}px, ${s.y - 30}px)`, offset: t + .32 / (stops.length - 1), easing: 'cubic-bezier(.4, 0, .9, .5)' }); }
    });
    frames[frames.length - 1].transform = `translate(${stops[stops.length - 1].x}px, ${stops[stops.length - 1].y}px)`;
    ball.animate(frames, { duration: 1500, easing: 'linear' }).finished.then(() => { ball.remove(); land(); }, () => ball.remove());
  }
  const burst = (many) => { const mine = round; for (let k = 0; k < many; k++) setTimeout(() => { if (mine === round) drop(); }, still ? 0 : k * 90); };

  host.querySelector('[data-do="drop"]').addEventListener('click', () => burst(20));
  host.querySelector('[data-do="clear"]').addEventListener('click', () => { round++; balls.replaceChildren(); counts.fill(0); dropped = 0; say(); });
  steer.addEventListener('change', () => { on = steer.checked; aim(); say(); });
  svg.addEventListener('click', drop);

  aim(); say();
  // a few balls on their own the first time the board comes into view, so it is plain that it moves
  if (!still && 'IntersectionObserver' in window) {
    const seen = new IntersectionObserver((entries) => { if (entries.some((e) => e.isIntersecting)) { seen.disconnect(); burst(8); } }, { threshold: .6 });
    seen.observe(svg);
  }
}
