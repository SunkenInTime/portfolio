/*
  The home's moving parts. Each one is optional: without this file the page is the same page,
  with a still sticker, plain list rows and a quiet record.
*/
import { startNowPlaying } from './now.js';
import { cutGroove } from './groove.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** A sticker you can pick up and carry. It leans into the direction it is moving and settles where you drop it. */
export function pickUp(el) {
  const rest = -6; // degrees it sits at
  let grab = null;
  const set = (k, v) => el.style.setProperty(k, v);
  el.addEventListener('pointerdown', (e) => {
    el.setPointerCapture(e.pointerId);
    grab = { x: e.clientX, y: e.clientY, dx: parseFloat(el.style.getPropertyValue('--dx')) || 0, dy: parseFloat(el.style.getPropertyValue('--dy')) || 0, vx: 0, px: e.clientX };
    el.classList.add('drag'); e.preventDefault();
  });
  el.addEventListener('pointermove', (e) => {
    if (!grab) return;
    grab.vx = grab.vx * 0.6 + (e.clientX - grab.px) * 0.4; grab.px = e.clientX;
    set('--dx', grab.dx + e.clientX - grab.x + 'px');
    set('--dy', grab.dy + e.clientY - grab.y + 'px');
    set('--rot', rest + clamp(grab.vx * 0.9, -16, 16) + 'deg');
  });
  const drop = () => { if (!grab) return; set('--rot', rest + clamp(grab.vx * 0.5, -10, 10) + 'deg'); grab = null; el.classList.remove('drag'); };
  el.addEventListener('pointerup', drop); el.addEventListener('pointercancel', drop);
}

/** Pointing at a word in the sentence dims every section that is not about it. */
export function sentenceNav(words, feed) {
  const sections = feed.querySelectorAll('section[data-k]');
  words.forEach((a) => {
    const on = () => { feed.classList.add('pick'); sections.forEach((s) => s.classList.toggle('hot', s.dataset.k === a.dataset.go)); };
    const off = () => feed.classList.remove('pick');
    a.addEventListener('pointerenter', on); a.addEventListener('pointerleave', off);
    a.addEventListener('focus', on); a.addEventListener('blur', off);
  });
  // a page left by clicking a word is kept in memory as it was, dimmed, and Back would bring it back like that
  addEventListener('pagehide', () => feed.classList.remove('pick'));
}

/** What goes round the record's label: the track and artist, repeated or trimmed to fill one turn. */
export function labelText(track, artist) {
  const cut = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);
  let once = `${cut(track, 26)} · ${cut(artist, 18)} · `.toUpperCase();
  if (once.length > 40) once = `${cut(track, 34)} · `.toUpperCase();
  let out = once;
  while (out.length + once.length <= 40) out += once;
  return out.trimEnd();
}

const NOTES = [
  // a quaver, and a pair of them joined by a beam
  '<ellipse cx="8" cy="19" rx="5" ry="3.8" transform="rotate(-20 8 19)"/><rect x="11" y="3" width="2.6" height="16" rx="1.3"/><path d="M12.3 3c1 4 6.5 4 6.2 9.5-1.8-3-4-3.2-6.2-3.3z"/>',
  '<ellipse cx="5.5" cy="19.5" rx="4.5" ry="3.4" transform="rotate(-20 5.5 19.5)"/><ellipse cx="17" cy="17" rx="4.5" ry="3.4" transform="rotate(-20 17 17)"/><rect x="7.6" y="5" width="2.4" height="14.5"/><rect x="19.1" y="2.5" width="2.4" height="14.5"/><path d="M7.6 5 21.5 2.5v4.6L7.6 9.6z"/>',
];
const NOTE_COLORS = ['pink', 'yellow', 'blue', 'green', 'orange', 'purple', 'teal'];

/**
 * What shows that music is playing: the record bounces on the beat, and every other beat it throws a note
 * that pops out past the edge of the card and is gone. The tempo is the track's; where each beat falls is
 * not known, so the bounce keeps time with the song without landing exactly on its beats.
 * @param {SVGElement} record
 * @param {HTMLElement} holder the positioned box around the card; the notes go in it so the card does not crop them
 */
function beatOf(record, holder) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let pulse = null, timer = null, key = '', n = 0;
  const toss = () => {
    const i = n++, el = document.createElement('span');
    el.className = 'note'; el.setAttribute('aria-hidden', 'true'); el.dataset.c = NOTE_COLORS[i % NOTE_COLORS.length];
    el.style.setProperty('--s', 17 + (i * 7) % 9 + 'px');
    el.innerHTML = `<svg viewBox="0 0 24 24">${NOTES[i % 3 === 2 ? 1 : 0]}</svg>`;
    // it leaves the record's upper edge somewhere between up-and-left and straight up, and keeps going that way
    const a = (200 + (i * 47) % 80) * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a), lean = (i % 2 ? 1 : -1) * (12 + (i * 5) % 14);
    const at = (d, drift = 0) => `${dx * d + drift}px ${dy * d}px`;
    holder.appendChild(el);
    el.animate([
      { translate: at(48), scale: 0, rotate: `${-lean}deg`, easing: 'cubic-bezier(.34, 1.56, .64, 1)' },
      { translate: at(72), scale: 1, rotate: `${lean}deg`, offset: .22, easing: 'cubic-bezier(.3, .6, .5, 1)' },
      { translate: at(104, lean * .5), scale: 1, rotate: `${-lean * .6}deg`, offset: .78, easing: 'cubic-bezier(.5, 0, .8, .4)' },
      { translate: at(112, lean * .7), scale: 0, rotate: `${lean}deg` },
    ], { duration: 1500, easing: 'linear' }).finished.then(() => el.remove(), () => el.remove());
  };
  const stop = () => { if (pulse) pulse.cancel(); pulse = null; clearTimeout(timer); timer = null; key = ''; };
  /** @param {number|null} bpm  @param {number|null} energy 0 to 1; a louder track bounces harder */
  const start = (bpm, energy) => {
    if (still) return;
    const tempo = Math.min(180, Math.max(60, bpm || 110)), push = Math.min(1, Math.max(0, energy ?? .5)), k = `${tempo}|${push.toFixed(2)}`;
    if (k === key) return;
    stop(); key = k;
    const ms = 60000 / tempo;
    pulse = record.animate([{ scale: 1 + .03 + .035 * push, easing: 'cubic-bezier(.2, .7, .3, 1)' }, { scale: 1, offset: .55 }, { scale: 1 }], { duration: ms, iterations: Infinity });
    const loop = () => { if (!document.hidden) toss(); timer = setTimeout(loop, ms * 2); };
    timer = setTimeout(loop, ms);
  };
  return { start, stop };
}

/**
 * The now-playing card. While a track plays it shows the track, links to it, and the record turns.
 * When Spotify sends a cover the record is pressed from it (see groove.js); with no cover, or one that
 * cannot be read, it is the plain record with the track round its label. Nothing playing: plain and still.
 * While it plays, the record bounces to the track's tempo and throws notes (beatOf).
 * @param {{ now: HTMLAnchorElement, track: HTMLElement, artist: HTMLElement, player?: HTMLElement }} el
 * @param {string} base origin that serves /api/now; empty for same-origin
 * @param {Promise<void>} [settled] resolves when the entrance is over; the record is left alone until then, because the entrance is flying a copy of it
 */
export function nowPlayingCard(el, base = '', settled = Promise.resolve()) {
  const svg = el.now.querySelector('.record');
  if (!svg) return startNowPlaying({ now: el.now, track: el.track, artist: el.artist }, base);
  const plain = svg.innerHTML; // the record as the page was built, with its idle label
  const idle = (svg.querySelector('textPath') || {}).textContent || '';
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let shown = null, turn = 0;  // the cover the record is pressed from now; only the newest request may draw
  let pressed = false, finish = null;
  const beat = el.player ? beatOf(svg, el.player) : null;
  const label = (root, text) => { const l = root.querySelector('textPath'); if (l) l.textContent = text; };
  /*
    Change the record without a jump: the new one is laid over the old and fades in, while the record
    slides to its new place in the card (swiss.css). Both are the same disc, so only the colour and the
    groove appear to change. A plain record becoming another plain one only changes the words on its label.
  */
  const draw = (inside, toPressed, text = idle) => {
    if (finish) finish();
    if (!toPressed && !pressed) { label(svg, text); return; }
    const settle = () => { finish = null; svg.innerHTML = inside; label(svg, text); };
    pressed = toPressed; el.now.classList.toggle('art', toPressed);
    if (still) return settle();
    const layer = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    layer.innerHTML = inside.replaceAll('record-label-path', 'record-label-path-next'); // two labels are on screen for a moment; ids must stay unique
    label(layer, text);
    svg.appendChild(layer);
    const fade = layer.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: 'ease' });
    finish = () => { fade.cancel(); settle(); };
    fade.finished.then(() => { if (finish) settle(); }, () => {});
  };
  return startNowPlaying({ now: el.now, track: el.track, artist: el.artist }, base, async (t) => {
    const mine = ++turn;
    await settled;
    if (mine !== turn) return;
    if (!t.playing) { el.now.removeAttribute('href'); if (beat) beat.stop(); draw(plain, false); shown = null; return; }
    if (beat) beat.start(t.bpm, t.energy);
    const text = labelText(t.track || '', t.artist || '');
    if (!t.art) { draw(plain, false, text); shown = null; return; }
    if (t.art === shown) return; // the same track again, now with a tempo
    let inside = null;
    try { inside = await cutGroove(t.art); } catch { /* no cover to read: the plain record */ }
    if (mine !== turn) return;
    if (inside) { draw(inside, true); shown = t.art; } else { draw(plain, false, text); shown = null; }
  });
}
