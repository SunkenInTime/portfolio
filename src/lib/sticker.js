const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/**
 * A sticker you can pick up and carry. It leans into the direction it is moving and settles where you drop it.
 * Its CSS must place it with `translate: var(--dx, 0px) var(--dy, 0px); rotate: var(--rot, <rest>deg)`.
 * @param {HTMLElement} el
 * @param {number} rest the angle it sits at, in degrees
 */
export function pickUp(el, rest = -6) {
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
