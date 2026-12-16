/*
  "And then the reference point moves." A row of work, and a bar across it: above the bar is what moves people.
  Each new tool does the same two things. The floor floods, so everything cheap rises to where the bar was; and
  the few who keep pushing go higher, and take the bar with them. What stood out last time is grey this time.
  In the markdown:  <figure data-toy="bar"></figure>
*/
const TOOLS = ['Game engines', 'DAWs', 'Digital painting', 'UI frameworks', 'AI'];
const COLS = 36, W = 720, H = 300, TOP = 26, FULL = H - TOP; // a column at height 1 is FULL px tall
const COLORS = ['pink', 'blue', 'green', 'orange', 'purple', 'teal'];

export default function bar(host) {
  host.classList.add('toy', 'moving');
  host.innerHTML = `
    <div class="toy-bar"><button type="button" class="pill" data-do="next" data-c="blue"></button><span data-out="era" class="era"></span></div>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="A row of columns, one for each piece of work, and a bar across them."><g class="cols"></g><g class="line"><line x1="0" x2="${W}" y1="0" y2="0"/><text x="${W - 6}" y="-7" text-anchor="end">what moves people</text></g></svg>
    <figcaption><b data-out="says"></b></figcaption>`;
  const colsEl = host.querySelector('.cols'), line = host.querySelector('.line'), next = host.querySelector('[data-do="next"]'), era = host.querySelector('[data-out="era"]'), says = host.querySelector('[data-out="says"]');
  let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
  // the few who keep pushing, spread along the row
  const obsessed = new Set([4, 11, 17, 24, 31]);
  let heights = [], level = 0, step = 0;
  const cols = Array.from({ length: COLS }, (_, i) => {
    const r = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    r.setAttribute('x', i * (W / COLS) + 3); r.setAttribute('y', TOP); r.setAttribute('width', W / COLS - 6); r.setAttribute('height', FULL); r.setAttribute('rx', 5);
    if (obsessed.has(i)) r.dataset.c = COLORS[i % COLORS.length];
    colsEl.appendChild(r); return r;
  });
  const start = () => { seed = 7; step = 0; heights = cols.map((_, i) => (obsessed.has(i) ? .3 + rnd() * .05 : .05 + rnd() * .15)); level = .26; };
  const advance = () => {
    const was = level;
    heights = heights.map((h, i) => (obsessed.has(i) ? h + .12 + rnd() * .03 : Math.max(h, was * (.72 + rnd() * .3)))); // the floor reaches the old bar; the few go past it
    level = Math.min(...[...obsessed].map((i) => heights[i])) - .035;
    step++;
  };
  const draw = () => {
    cols.forEach((r, i) => { r.style.setProperty('--h', heights[i]); r.classList.toggle('over', heights[i] > level); });
    line.style.setProperty('--y', `${TOP + FULL * (1 - level)}px`);
    const done = step >= TOOLS.length;
    next.textContent = done ? 'start over' : step ? `next: ${TOOLS[step]}` : `a new tool arrives: ${TOOLS[0]}`;
    const was = step ? TOOLS[step - 1] : '';
    era.textContent = step ? `after ${/^[A-Z][a-z]/.test(was) ? was[0].toLowerCase() + was.slice(1) : was}` : 'before any of it';
    says.textContent = !step ? 'Most work sits under the bar. A few people are over it.'
      : done ? 'Five tools later the cheapest work is better than the best used to be, and it is still under the bar.'
      : 'The floor floods up to where the bar was. The few who kept pushing took the bar with them.';
  };
  next.addEventListener('click', () => { if (step >= TOOLS.length) start(); else advance(); draw(); });
  start(); draw();
}
