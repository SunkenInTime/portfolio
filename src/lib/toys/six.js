/*
  "Keep the six", as something to hold. A tool makes six hours of work take two. One switch decides what happens
  to the other four: they are handed back and the work is exactly as good as before, or they are kept and the
  work goes that much further past where the limit used to be.
  In the markdown:  <figure data-toy="six"></figure>
*/
const HOURS = 6, MAX = 4; // the reach bar is drawn out of MAX times the old limit

export default function six(host) {
  host.classList.add('toy', 'six');
  host.innerHTML = `
    <div class="toy-bar">
      <label class="dial">the tool makes you <b data-out="x"></b> faster <input type="range" min="1" max="${MAX}" step="0.5" value="3" aria-label="How much faster the tool makes you"></label>
      <div class="seg" role="group" aria-label="What you do with the time">
        <button type="button" data-mode="back" aria-pressed="true">take the hours back</button>
        <button type="button" data-mode="keep" aria-pressed="false" data-c="yellow">keep the six</button>
      </div>
    </div>
    <div class="meter">
      <span class="lbl">your six hours</span>
      <div class="track hours"><i class="job"></i><i class="extra"></i>${'<u></u>'.repeat(HOURS - 1)}</div>
      <span class="lbl">how far the work gets</span>
      <div class="track reach"><i class="got"></i><em></em></div>
    </div>
    <figcaption><b data-out="says"></b></figcaption>`;
  const range = host.querySelector('input'), out = host.querySelector('[data-out="x"]'), says = host.querySelector('[data-out="says"]');
  const modes = host.querySelectorAll('[data-mode]');
  let mode = 'back';
  const hours = (n) => `${+n.toFixed(1)} hour${+n.toFixed(1) === 1 ? '' : 's'}`;
  const draw = () => {
    const x = +range.value, job = HOURS / x, keep = mode === 'keep';
    out.textContent = `${x}×`;
    host.dataset.mode = mode;
    host.style.setProperty('--job', job / HOURS);                 // the part of the six the old job now takes
    host.style.setProperty('--reach', (keep ? x : 1) / MAX);      // how far the work gets, out of MAX
    modes.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
    says.textContent = x === 1 ? 'No tool: six hours gets you to your limit, like always.'
      : keep ? `You still spend all six. The work ends up ${x}× past where your limit used to be.`
      : `Same work, done in ${hours(job)}. You get ${hours(HOURS - job)} back, and nothing you made is any better.`;
  };
  range.addEventListener('input', draw);
  modes.forEach((b) => b.addEventListener('click', () => { mode = b.dataset.mode; draw(); }));
  draw();
}
