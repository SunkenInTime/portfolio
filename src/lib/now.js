/*
  Now playing: polls /api/now (a Cloudflare Pages Function, see functions/api/now.js).
  While a track plays, the element given as `now` gets the class `on`, links to the track, and shows its name.
  When nothing plays, or the endpoint is missing, it is left as it was built.
  Whatever the answer, the element gets the class `known` once the first one is in.
*/

import { estimateTempo } from './tempo.js';

/**
 * @param {{ now: HTMLAnchorElement, track: HTMLElement, artist: HTMLElement }} el  where the track is shown
 * @param {string} base  origin that serves /api/now and /api/art; empty for same-origin
 * @param {(t: { playing: boolean, art: string|null, track?: string, artist?: string, bpm?: number|null, energy?: number|null }) => void} [onTrack]
 *   called when playback starts, changes track, or stops; and again for the same track when a tempo becomes known
 */
export function startNowPlaying(el, base = '', onTrack) {
  const endpoint = base + '/api/now';
  let showing = null; // what identifies the track showing now; null while nothing plays, so that resuming the same track counts as starting
  let plays = 0;      // goes up each time playback starts, changes track or stops: anything slower than that is out of date
  let dead = false;

  const apply = (t) => {
    if (!t || !t.playing) {
      if (showing !== null) { showing = null; plays++; el.now.classList.remove('on'); if (onTrack) onTrack({ playing: false, art: null }); }
      return;
    }
    const key = t.id || `${t.track}|${t.artist}`; // a file played from the listener's own disk has no id
    if (key === showing) return;
    showing = key; const mine = ++plays;
    el.track.textContent = t.track; el.artist.textContent = t.artist; el.now.href = t.url || '#';
    el.now.classList.add('on');
    if (!onTrack) return;
    const info = { playing: true, art: t.art ? `${base}/api/art?u=${encodeURIComponent(t.art)}` : null, track: t.track, artist: t.artist, bpm: t.bpm || null, energy: t.energy ?? null };
    onTrack(info);
    // no tempo from the endpoint: work one out from the preview clip, and pass it on if this track is still the one playing
    if (!info.bpm && t.preview) estimateTempo(base + t.preview).then((e) => { if (e && plays === mine) onTrack({ ...info, bpm: e.bpm, energy: e.energy }); });
  };

  const poll = async () => {
    if (dead) return;
    try {
      const r = await fetch(endpoint, { cache: 'no-store' });
      if (r.status === 404) { dead = true; return; } // no function behind this page
      if (r.ok) apply(await r.json());
    } catch { /* offline or blocked: keep the last state */ }
    finally { el.now.classList.add('known'); } // the first answer is in, whatever it was: the home holds its words back until then
  };

  poll();
  const timer = setInterval(() => { if (!document.hidden) poll(); }, 15000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });
  return () => { dead = true; clearInterval(timer); };
}
