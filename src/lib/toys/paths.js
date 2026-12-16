/*
  A hundred rough directions. Sweep across them to throw them away; the few that have a pulse will not go.
  When only those are left, pick one, and it is the one that gets worked on: it grows, and its rough outline
  becomes a finished shape.
  In the markdown:  <figure data-toy="paths"></figure>
*/
const N = 100, ALIVE = 5;
const COLORS = ['pink', 'blue', 'green', 'orange', 'purple'];

export default function paths(host) {
  host.classList.add('toy', 'paths');
  host.innerHTML = `
    <div class="toy-bar">
      <b class="left" data-out="left"></b>
      <button type="button" class="pill" data-do="rest" data-c="red">throw away the rest</button>
      <button type="button" class="pill" data-do="again" data-c="blue">again</button>
    </div>
    <div class="grid"></div>
    <figcaption><b data-out="says"></b></figcaption>`;
  const grid = host.querySelector('.grid'), left = host.querySelector('[data-out="left"]'), says = host.querySelector('[data-out="says"]');
  let cells = [], chosen = null;

  // a rough direction: a lopsided outline. The finished one keeps its lean but is drawn clean, with something inside it.
  const rough = (rnd) => { const k = 5 + Math.floor(rnd() * 4), pts = []; for (let i = 0; i < k; i++) { const a = i / k * Math.PI * 2 + rnd() * .5, r = 16 + rnd() * 26; pts.push(`${(50 + Math.cos(a) * r).toFixed(1)},${(50 + Math.sin(a) * r).toFixed(1)}`); } return pts.join(' '); };
  const fine = (rnd) => { const k = 6 + Math.floor(rnd() * 3), spin = rnd() * 6, pts = []; for (let i = 0; i < k * 2; i++) { const a = i / (k * 2) * Math.PI * 2 + spin, r = i % 2 ? 26 : 40; pts.push(`${(50 + Math.cos(a) * r).toFixed(1)},${(50 + Math.sin(a) * r).toFixed(1)}`); } return pts.join(' '); };

  function deal() {
    chosen = null; host.dataset.state = 'sweeping'; grid.innerHTML = ''; cells = [];
    let seed = Math.floor(Math.random() * 1e9); const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
    const alive = new Set(); while (alive.size < ALIVE) alive.add(Math.floor(rnd() * N));
    let n = 0;
    for (let i = 0; i < N; i++) {
      const live = alive.has(i), el = document.createElement(live ? 'button' : 'div');
      el.className = 'cell' + (live ? ' live' : '');
      if (live) { el.type = 'button'; el.dataset.c = COLORS[n++ % COLORS.length]; el.setAttribute('aria-label', 'A direction with a pulse'); el.tabIndex = -1; }
      el.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true"><polygon class="rough" points="${rough(rnd)}"/>${live ? `<g class="fine"><polygon points="${fine(rnd)}"/><circle cx="50" cy="50" r="11"/></g>` : ''}</svg>`;
      el.style.setProperty('--tilt', `${Math.round(rnd() * 30 - 15)}deg`);
      grid.appendChild(el); cells.push(el);
    }
    tell();
  }
  const remaining = () => cells.filter((c) => !c.classList.contains('dead')).length;
  function tell() {
    const n = remaining();
    if (chosen) { left.textContent = '1 left'; says.textContent = 'That one. Everything you saved by not polishing the other ninety-nine goes here.'; return; }
    left.textContent = `${n} left`;
    if (n > ALIVE) says.textContent = n === N ? 'A hundred rough directions. Sweep across them to throw them away.' : 'Keep going. The ones with a pulse will not go.';
    else { host.dataset.state = 'picking'; cells.forEach((c) => { if (c.classList.contains('live')) c.tabIndex = 0; }); says.textContent = 'Five left, and each has a pulse. Pick the one you want to make.'; }
  }
  const kill = (el) => { if (!el || chosen || !el.classList || !el.classList.contains('cell') || el.classList.contains('live') || el.classList.contains('dead')) return; el.classList.add('dead'); tell(); };
  function pick(el) {
    if (chosen || host.dataset.state !== 'picking') return;
    chosen = el; host.dataset.state = 'made';
    cells.forEach((c) => { if (c !== el) c.classList.add('dead'); });
    // carry it to the middle of the grid and let it fill the space
    const gr = grid.getBoundingClientRect(), r = el.getBoundingClientRect();
    el.style.setProperty('--to', `${gr.left + gr.width / 2 - (r.left + r.width / 2)}px ${gr.top + gr.height / 2 - (r.top + r.height / 2)}px`);
    el.style.setProperty('--grow', (Math.min(gr.width, gr.height) * .7 / r.width).toFixed(2));
    el.classList.add('made'); tell();
  }
  // a mouse throws things away by passing over them; a finger by being dragged across
  grid.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') kill(e.target.closest('.cell')); });
  grid.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') { const at = document.elementFromPoint(e.clientX, e.clientY); kill(at && at.closest('.cell')); } });
  grid.addEventListener('click', (e) => { const el = e.target.closest('.cell.live'); if (el) pick(el); });
  host.querySelector('[data-do="rest"]').addEventListener('click', () => { cells.forEach((c) => { if (!c.classList.contains('live')) c.classList.add('dead'); }); tell(); });
  host.querySelector('[data-do="again"]').addEventListener('click', deal);
  deal();
}
