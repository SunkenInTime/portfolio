/*
  A tiny platformer for feeling three words: coyote time, input buffering, and heavier fall gravity.
  With all three off the jump is the one every first platformer has: press a moment after the ledge and nothing
  happens, press a moment before landing and nothing happens, and the fall is slow. Each switch fixes one of them,
  and the game says so when it ignores a press or when a switch saves one.
  In the markdown:  <figure data-toy="coyote"></figure>
*/
const W = 640, H = 240, FLOOR = 186;
// the world wraps, so the first platform runs across the seam; the gaps are 100, 90 and 120 wide
const PLATFORMS = [{ x: 620, w: 140, c: 'blue' }, { x: 220, w: 110, c: 'green' }, { x: 420, w: 80, c: 'pink' }];
const RUN = 230, JUMP = 520, GRAVITY = 1500, HEAVY = 2.2; // px/s, px/s, px/s², and how much harder it pulls on the way down
const COYOTE = .11, BUFFER = .13, STEP = 1 / 120;          // s
const KEYS = { ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right', ' ': 'jump', ArrowUp: 'jump', w: 'jump', W: 'jump' };

export default function coyote(host) {
  host.classList.add('toy', 'coyote');
  const thumbs = matchMedia('(hover: none)').matches; // a phone: the buttons under the game are how it is played
  host.innerHTML = `
    <div class="toy-bar">
      <label class="switch" data-c="yellow"><input type="checkbox" data-on="coyote"><i></i><span>coyote time</span></label>
      <label class="switch" data-c="green"><input type="checkbox" data-on="buffer"><i></i><span>input buffering</span></label>
      <label class="switch" data-c="pink"><input type="checkbox" data-on="heavy"><i></i><span>heavier fall</span></label>
    </div>
    <canvas tabindex="0" aria-label="A small platformer. Arrow keys to run, space to jump."></canvas>
    <div class="pad"><button type="button" data-key="left" aria-label="Run left">◀</button><button type="button" data-key="right" aria-label="Run right">▶</button><button type="button" data-key="jump" class="wide">jump</button></div>
    <figcaption><b data-out="tally">${thumbs ? 'Hold ◀ or ▶ to run, and tap jump.' : 'Click the game, then ← → to run and space to jump.'}</b> Try jumping at the very edge of a platform.</figcaption>`;
  const canvas = host.querySelector('canvas'), g = canvas.getContext('2d'), tally = host.querySelector('[data-out="tally"]');
  const on = { coyote: false, buffer: false, heavy: false };
  const count = { ignored: 0, coyote: 0, buffer: 0 };
  // a change of rules is a fresh count, so the line under the game is about the rules as they are now
  host.querySelectorAll('[data-on]').forEach((box) => box.addEventListener('change', () => { on[box.dataset.on] = box.checked; count.ignored = count.coyote = count.buffer = 0; tally.textContent = 'Now try the same jumps.'; }));

  const sprite = new Image(); sprite.src = '/images/penguin-sticker.webp';
  let colors = {};
  const readColors = () => { const cs = getComputedStyle(host), v = (n) => cs.getPropertyValue(n).trim(); colors = { fg: v('--fg'), muted: v('--muted'), bg: v('--bg'), blue: v('--blue'), green: v('--green'), pink: v('--pink'), yellow: v('--yellow'), red: v('--red') }; };
  const size = () => { const dpr = Math.min(2, devicePixelRatio || 1); canvas.width = W * dpr; canvas.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); };

  // the player: x is its middle, y its feet
  const p = { x: 60, y: FLOOR, vx: 0, vy: 0, grounded: true, face: 1, squash: 0, home: 60 };
  const held = { left: false, right: false };
  let sinceGround = 0, jumpedOff = false, sincePress = Infinity, pressed = false, lateFor = null; // lateFor: a press in the air that nothing has answered yet
  let notes = [];
  const say = (text, kind) => { notes.push({ text, kind, x: p.x, y: p.y - 46, age: 0 }); if (notes.length > 4) notes.shift(); };
  const report = () => {
    const parts = [];
    if (count.ignored) parts.push(`The game ignored ${count.ignored} of your jumps.`);
    if (count.coyote) parts.push(`Coyote time saved ${count.coyote}.`);
    if (count.buffer) parts.push(`Buffering saved ${count.buffer}.`);
    if (parts.length) tally.textContent = parts.join(' ');
  };
  // standing on a platform: its middle is over it, give or take the width of a foot
  const under = (x) => PLATFORMS.some((f) => { const a = ((x - f.x) % W + W) % W; return a <= f.w + 7 || a >= W - 7; });
  const ms = (s) => `${Math.max(1, Math.round(s * 1000))} ms`;

  function step() {
    p.vx = ((held.right ? 1 : 0) - (held.left ? 1 : 0)) * RUN;
    if (p.vx) p.face = Math.sign(p.vx);
    sincePress += STEP;
    const now = pressed; pressed = false;
    if (now) sincePress = 0;
    // a press counts if it is this very step, or, with buffering, a recent one still waiting
    const want = now || (on.buffer && sincePress <= BUFFER);
    const can = p.grounded || (on.coyote && !jumpedOff && sinceGround <= COYOTE);
    if (want && can) {
      if (!p.grounded) { count.coyote++; say(`coyote time: ${ms(sinceGround)} late, still counts`, 'yellow'); }
      else if (!now) { count.buffer++; say(`buffered: pressed ${ms(sincePress)} early`, 'green'); }
      p.vy = -JUMP; p.grounded = false; jumpedOff = true; sincePress = Infinity; lateFor = null; report();
    } else if (now) {
      // pressed in the air. Just off a ledge, it was simply too late; otherwise wait and see how close the landing was
      if (!jumpedOff && sinceGround <= .25 && !on.coyote) { count.ignored++; say(`ignored: ${ms(sinceGround)} after the ledge`, 'red'); report(); }
      else lateFor = 0;
    }
    if (lateFor !== null) lateFor += STEP;

    p.x = ((p.x + p.vx * STEP) % W + W) % W;
    if (p.grounded) {
      if (!under(p.x)) { p.grounded = false; sinceGround = 0; jumpedOff = false; }
    } else {
      sinceGround += STEP;
      p.vy += GRAVITY * (on.heavy && p.vy > 0 ? HEAVY : 1) * STEP;
      const before = p.y; p.y += p.vy * STEP;
      if (p.vy > 0 && before <= FLOOR && p.y >= FLOOR && under(p.x)) {
        p.y = FLOOR; p.vy = 0; p.grounded = true; p.squash = 1; p.home = p.x;
        if (lateFor !== null && lateFor <= .2 && !on.buffer) { count.ignored++; say(`ignored: ${ms(lateFor)} before landing`, 'red'); report(); }
        lateFor = null;
      }
      if (p.y > H + 80) { p.x = p.home; p.y = FLOOR; p.vy = 0; p.grounded = true; lateFor = null; } // fell: back to where it last stood
    }
    p.squash = Math.max(0, p.squash - STEP * 6);
    notes.forEach((n) => { n.age += STEP; n.y -= 22 * STEP; });
    notes = notes.filter((n) => n.age < 1.6);
  }

  const block = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  function draw(playing) {
    g.clearRect(0, 0, W, H);
    for (const f of PLATFORMS) for (const off of [0, -W]) { // twice, so the one across the seam shows at both ends
      g.fillStyle = colors[f.c]; block(f.x + off, FLOOR, f.w, H - FLOOR + 20, 10);
      g.fillStyle = '#00000026'; g.fillRect(f.x + off, FLOOR + 14, f.w, H);
    }
    const sw = 34 * (1 + .18 * p.squash), sh = 41 * (1 - .2 * p.squash);
    for (const off of [0, -W, W]) {
      g.save(); g.translate(p.x + off, p.y); g.scale(p.face, 1);
      if (sprite.complete && sprite.naturalWidth) g.drawImage(sprite, -sw / 2, -sh + 3, sw, sh);
      else { g.fillStyle = colors.fg; block(-10, -30, 20, 30, 8); }
      g.restore();
    }
    g.font = '700 12px Allo, system-ui, sans-serif'; g.textBaseline = 'middle';
    for (const n of notes) {
      const tw = g.measureText(n.text).width + 16, x = Math.min(W - tw - 6, Math.max(6, n.x - tw / 2));
      g.globalAlpha = Math.min(1, (1.6 - n.age) * 2.5);
      g.fillStyle = colors[n.kind]; block(x, n.y - 11, tw, 22, 11);
      g.fillStyle = n.kind === 'red' ? '#fff' : '#2b2200'; g.fillText(n.text, x + 8, n.y + 1);
      g.globalAlpha = 1;
    }
    if (!playing) {
      g.fillStyle = colors.muted; g.font = '600 14px Allo, system-ui, sans-serif'; g.textAlign = 'center';
      g.fillText(thumbs ? 'press a button to play' : 'click to play', W / 2, 40); g.textAlign = 'left';
    }
  }

  let raf = 0, last = 0, bank = 0, playing = false;
  const frame = (t) => {
    bank += Math.min(.05, (t - last) / 1000); last = t;
    while (bank >= STEP) { step(); bank -= STEP; }
    draw(true);
    raf = requestAnimationFrame(frame);
  };
  const play = () => { if (playing) return; playing = true; last = performance.now(); bank = 0; raf = requestAnimationFrame(frame); };
  const pause = () => { playing = false; cancelAnimationFrame(raf); held.left = held.right = false; draw(false); };
  const press = (k, down) => { if (k === 'jump') { if (down) pressed = true; } else held[k] = down; };

  canvas.addEventListener('focus', play); canvas.addEventListener('blur', pause);
  canvas.addEventListener('keydown', (e) => { const k = KEYS[e.key]; if (!k || e.metaKey || e.ctrlKey || e.altKey) return; e.preventDefault(); if (!e.repeat) press(k, true); });
  canvas.addEventListener('keyup', (e) => { const k = KEYS[e.key]; if (k) press(k, false); });
  host.querySelectorAll('[data-key]').forEach((b) => {
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); play(); press(b.dataset.key, true); });
    for (const up of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(up, () => press(b.dataset.key, false));
    // holding a button down is a long press, and a long press asks the browser for its menu: that ends the run
    // mid-stride and, where a menu does open, takes the next swipe to put away
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  });
  // out of sight, it stops. Nothing else would stop a game started from the buttons, which never take the focus,
  // or one left focused while the reader scrolls on
  new IntersectionObserver(([e]) => { if (e.isIntersecting || !playing) return; if (document.activeElement === canvas) canvas.blur(); else pause(); }).observe(canvas);
  addEventListener('themechange', () => { readColors(); if (!playing) draw(false); });
  addEventListener('pagehide', pause);
  sprite.onload = () => { if (!playing) draw(false); };
  readColors(); size(); draw(false);
}
