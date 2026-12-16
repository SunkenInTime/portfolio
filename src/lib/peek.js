const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** Rows with data-cover show that picture beside the pointer, framed in the row's colour. */
export function coverOnHover(rows) {
  if (!rows.length) return; // swiss.css hides the cover where there is nothing to point with
  const peek = document.createElement('div'); peek.className = 'peek'; peek.setAttribute('aria-hidden', 'true');
  const img = document.createElement('img'); img.alt = ''; peek.appendChild(img);
  document.body.appendChild(peek);
  const W = 300, GAP = 28;
  rows.forEach((row) => {
    const src = row.dataset.cover; if (!src) return;
    let warmed = false;
    row.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'touch') return;
      if (!warmed) { new Image().src = src; warmed = true; }
      img.src = src; peek.dataset.c = row.dataset.c || ''; peek.classList.add('on');
    });
    row.addEventListener('pointerleave', () => peek.classList.remove('on'));
    row.addEventListener('pointermove', (e) => {
      const right = e.clientX + GAP + W < innerWidth;
      peek.style.setProperty('--px', (right ? e.clientX + GAP : e.clientX - GAP - W) + 'px');
      peek.style.setProperty('--py', clamp(e.clientY - 94, 8, innerHeight - 200) + 'px');
    });
  });
  // a page left by clicking a row is kept in memory with its cover showing, and Back would bring it back like that
  addEventListener('pagehide', () => peek.classList.remove('on'));
}
