/*
  "Keep the six", as something you do with your own hand. Your taps are the hours: twelve half-hours in the day.
  With the tool every tap counts three times, so the job is done by the fourth. Then it is up to you:
  stop there and take the rest of the day back, with the work exactly as good as it ever was, or keep tapping
  and watch it go past the old limit and do what it never did. With the tool off, the whole day gets you to the line.
  In the markdown:  <figure data-toy="six"></figure>
*/
const TAPS = 12, LIMIT = 12, X = 3, U = 14; // half-hours in the day; the old limit, in units of growth; what the tool multiplies a tap by; px per unit
const BLOOM = ['pink', 'yellow', 'purple', 'orange', 'red', 'teal'];

export default function six(host) {
  host.classList.add('toy', 'six');
  host.innerHTML = `
    <div class="toy-bar"><label class="switch" data-c="blue"><input type="checkbox" checked><i></i>with the tool</label><span class="clock"><b data-out="clock"></b> of 6:00</span></div>
    <div class="pips">${'<i></i>'.repeat(TAPS)}</div>
    <svg role="img" aria-label="A plant that grows as you work">
      <g class="limit"><line y1="0" y2="0"/><text y="-7" text-anchor="end">your old limit</text></g>
      <g class="world"><g class="plant"></g><path class="pot" d="M-26,0h52l-6,30h-40z"/></g>
    </svg>
    <div class="acts"><button type="button" class="pill big" data-do="work" data-c="blue">tap to work</button><button type="button" class="pill" data-do="stop" data-c="yellow" hidden>stop here</button><button type="button" class="pill" data-do="again" data-c="blue" hidden>again</button></div>
    <figcaption><b data-out="says"></b></figcaption>`;
  const $ = (s) => host.querySelector(s), tool = $('input'), plant = $('.plant'), world = $('.world'), limit = $('.limit'), pips = [...host.querySelectorAll('.pips i')];
  const work = $('[data-do="work"]'), stop = $('[data-do="stop"]'), again = $('[data-do="again"]'), says = $('[data-out="says"]'), clock = $('[data-out="clock"]');
  // drawn at the width it has on this screen (up to the full column), so the label on the line is its real size on a phone
  const VW = Math.max(300, Math.min(720, Math.round($('svg').getBoundingClientRect().width) || 720)), reach = Math.min(190, VW * .42);
  $('svg').setAttribute('viewBox', `0 0 ${VW} 320`);
  limit.querySelector('line').setAttribute('x1', VW / 2 - reach); limit.querySelector('line').setAttribute('x2', VW / 2 + reach); limit.querySelector('text').setAttribute('x', VW / 2 + reach);
  let taps = 0, units = 0, stopped = false;
  const sway = (u) => Math.sin(u * .9) * 9;
  function addUnit(u, d) {
    const x0 = sway(u - 1), y0 = -(u - 1) * U, x1 = sway(u), y1 = -u * U, side = u % 2 ? 1 : -1;
    let s = `<g class="bit" style="--d:${d}s; transform-origin:${x0.toFixed(1)}px ${y0}px"><path class="stem" d="M${x0.toFixed(1)},${y0}L${x1.toFixed(1)},${y1}"/>`
      + `<ellipse class="leaf" rx="12" ry="5.5" transform="translate(${x1.toFixed(1)} ${y1}) rotate(${side * -28}) translate(${side * 13} 0)"/>`;
    if (u > LIMIT && u % 2 === 0) { // past the old limit it does what it never did before
      const fx = x1 - side * 34, fy = y1 - 10, c = BLOOM[(u / 2) % BLOOM.length];
      s += `<path class="stem" style="stroke-width:3.5" d="M${x1.toFixed(1)},${y1}L${fx.toFixed(1)},${fy}"/><g data-c="${c}" transform="translate(${fx.toFixed(1)} ${fy})">${[0, 72, 144, 216, 288].map((a) => `<circle class="petal" r="7.5" transform="rotate(${a}) translate(0 -8.5)"/>`).join('')}<circle class="eye" r="5.5"/></g>`;
    }
    plant.insertAdjacentHTML('beforeend', s + '</g>');
  }
  function draw() {
    const s = Math.min(1, 250 / Math.max(units * U, LIMIT * U * 1.04));
    world.style.transform = `translate(${VW / 2}px, 286px) scale(${s.toFixed(3)})`;
    limit.style.transform = `translateY(${(286 - LIMIT * U * s).toFixed(1)}px)`;
    const done = taps >= TAPS || stopped, on = tool.checked, past = units > LIMIT, there = units >= LIMIT;
    pips.forEach((p, i) => { p.className = i < taps ? (on && i >= LIMIT / X ? 'over' : 'spent') : stopped ? 'back' : ''; });
    clock.textContent = `${Math.floor(taps / 2)}:${taps % 2 ? '30' : '00'}`;
    work.hidden = done; again.hidden = !done; stop.hidden = done || !there || !on;
    work.textContent = !taps ? 'tap to work' : there && on ? 'keep going' : 'tap to work';
    const back = (TAPS - taps) / 2;
    says.textContent = stopped ? `You got ${back} hour${back === 1 ? '' : 's'} back. It is exactly as good as it ever was.`
      : taps >= TAPS ? (on ? 'Six hours, all spent. It is three times past where you used to stop.' : 'Six hours, and it is as far as you could ever get it.')
      : !taps ? (on ? 'Each tap is half an hour of work. The tool makes every one count three times.' : 'Each tap is half an hour of work. Twelve of them is the job.')
      : past ? 'Past your old limit now. It has never done this before.'
      : there ? `That is the whole job, and it is only ${clock.textContent}. Stop here, or keep going.`
      : 'Keep tapping.';
  }
  function go() {
    if (taps >= TAPS || stopped) return;
    taps++; const n = tool.checked ? X : 1;
    for (let i = 0; i < n; i++) addUnit(++units, i * .07);
    draw();
  }
  function reset() { taps = 0; units = 0; stopped = false; plant.innerHTML = ''; draw(); }
  work.addEventListener('click', go); $('svg').addEventListener('click', go);
  stop.addEventListener('click', () => { stopped = true; draw(); });
  again.addEventListener('click', reset); tool.addEventListener('change', reset);
  reset();
}
