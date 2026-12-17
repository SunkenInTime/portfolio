/*
  Cards that come out of links in an article.
    people    a link to someone's X profile: their picture, their name, and what Dara has to say about them
    projects  a link to one of Dara's projects, on this site or on the project's own: its tile, in small
    shouts    a word marked <span data-shout="..."> in the text: the artists behind a genre, or one thing with its cover
  The lists are sent by components/Extras.astro and hold only what the page uses.
*/
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const person = (p, handle) => (p.avatar ? `<img class="face" src="${esc(p.avatar)}" alt="" width="52" height="52">` : `<i class="face">${esc(p.name.slice(0, 1))}</i>`)
  + `<div><b>${esc(p.name)}</b><span>@${esc(handle)}</span></div><em>${esc(p.note)}</em>`;
const project = (p) => `<div class="meta">${p.stat ? `<span class="stat">${esc(p.stat)}</span>` : ''}<span>${esc(p.year)}</span></div>`
  + `<b>${esc(p.title)}</b><span>${esc(p.blurb)}</span>${p.image ? `<img class="shot" src="${esc(p.image)}" alt="">` : ''}`;

const shout = (s) => (s.video ? `<video class="clip" src="${esc(s.video)}"${s.cover ? ` poster="${esc(s.cover)}"` : ''} muted loop playsinline></video>` : s.cover ? `<img class="cover" src="${esc(s.cover)}" alt="">` : '')
  + `<div class="what"><b>${esc(s.title)}</b>${s.note ? `<span>${esc(s.note)}</span>` : ''}</div>`
  + (s.items.length ? `<ul>${s.items.map((i) => `<li>${i.image ? `<img src="${esc(i.image)}" alt="" width="40" height="40">` : `<i>${esc(i.name.slice(0, 1))}</i>`}<div><b>${esc(i.name)}</b>${i.note ? `<span>${esc(i.note)}</span>` : ''}</div></li>`).join('')}</ul>` : '');

/**
 * @param {Element} root where to look for links
 * @param {{ people?: Record<string, { name: string, note: string, color: string, avatar: string|null }>,
 *           projects?: { id: string, title: string, blurb: string, stat: string|null, year: string, color: string, image: string|null, sites: string[] }[],
 *           shouts?: Record<string, { title: string, note: string|null, color: string, cover: string|null, video?: string|null, items: { name: string, note: string|null, image: string|null }[] }> }} lists
 */
export function linkCards(root, { people = {}, projects = [], shouts = {} }) {
  const card = document.createElement('div');
  card.className = 'linkcard'; card.setAttribute('aria-hidden', 'true');
  document.body.appendChild(card);
  let shown = null;

  /** What this link is a link to, if it is one of ours. */
  const about = (a) => {
    let url; try { url = new URL(a.href); } catch { return null; }
    const host = url.hostname.replace(/^www\./, '');
    if (host === 'x.com' || host === 'twitter.com') {
      const m = url.pathname.match(/^\/([A-Za-z0-9_]+)\/?$/), handle = m && m[1].toLowerCase();
      return handle && people[handle] ? { kind: 'person', color: people[handle].color, html: person(people[handle], handle), picture: people[handle].avatar, says: `${people[handle].name}: ${people[handle].note}` } : null;
    }
    const here = url.origin === location.origin && url.pathname.match(/^\/projects\/([^/]+)\/?$/);
    const p = projects.find((x) => (here ? x.id === here[1] : x.sites.includes(host)));
    return p ? { kind: 'project', color: p.color, html: project(p), picture: p.image, says: `${p.title}: ${p.blurb}` } : null;
  };
  const place = (a) => {
    const r = a.getBoundingClientRect(), w = card.offsetWidth, h = card.offsetHeight, gap = 12;
    const x = Math.min(innerWidth - w - 12, Math.max(12, r.left + r.width / 2 - w / 2));
    const above = r.top - h - gap > 8; // over the link when there is room, under it when there is not
    card.style.setProperty('--x', `${x}px`);
    card.style.setProperty('--y', `${above ? r.top - h - gap : r.bottom + gap}px`);
    card.style.setProperty('--from', `${r.left + r.width / 2 - x}px ${above ? '100%' : '0%'}`); // it grows out of the link
  };
  const show = (a, what) => {
    if (shown && shown !== a) shown.classList.remove('out');
    shown = a; a.classList.add('out'); card.dataset.c = what.color; card.dataset.kind = what.kind; card.innerHTML = what.html; place(a); card.classList.add('on');
    const clip = card.querySelector('video'); if (clip) clip.play().catch(() => {});
  };
  const hide = (a = shown) => {
    if (!shown || shown !== a) return;
    shown.classList.remove('out'); shown = null; card.classList.remove('on');
    const clip = card.querySelector('video'); if (clip) clip.pause();
  };

  /**
   * `el` brings out the card `what`: under the pointer, with keyboard focus, or, for a word that is not a link, on a tap.
   * A finger has no hover and a phone does not take focus off a word when the page beside it is tapped,
   * so a tapped card is put away by the next touch anywhere else (below), or by a second tap on its word.
   */
  const bind = (el, what, tappable = false) => {
    let warmed = false, finger = false;
    const warm = () => { if (!warmed) { what.pictures.forEach((src) => { new Image().src = src; }); warmed = true; } };
    if (what.clip) fetch(what.clip).catch(() => {}); // a clip is fetched ahead, so it is moving the moment its card is out
    el.setAttribute('aria-description', what.says);
    el.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') { warm(); show(el, what); } });
    el.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') hide(el); });
    el.addEventListener('focus', () => { if (el.matches(':focus-visible')) { warm(); show(el, what); } }); // a tap focuses too, and is not this
    el.addEventListener('blur', () => hide(el));
    if (!tappable) return;
    el.addEventListener('pointerdown', (e) => { finger = e.pointerType === 'touch'; });
    el.addEventListener('click', () => { if (!finger) return; if (shown === el) hide(el); else { warm(); show(el, what); } });
  };
  root.querySelectorAll('a[href]').forEach((a) => { const what = about(a); if (what) bind(a, { ...what, pictures: what.picture ? [what.picture] : [] }); });
  root.querySelectorAll('[data-shout]').forEach((el) => {
    const s = shouts[el.dataset.shout];
    if (!s) return;
    // not a link, so it has to say for itself that it does something: its colour, and a place in the tab order
    el.classList.add('shout'); el.dataset.c = s.color; el.tabIndex = 0;
    const names = s.items.map((i) => i.name).join(', ');
    bind(el, { kind: 'shout', color: s.color, html: shout(s), pictures: [s.cover, ...s.items.map((i) => i.image)].filter(Boolean), clip: s.video, says: [s.title, s.note, names].filter(Boolean).join(': ') }, true);
  });
  addEventListener('pointerdown', (e) => { if (shown && e.pointerType === 'touch' && !shown.contains(e.target)) hide(); }, { passive: true });
  addEventListener('scroll', () => { if (shown) place(shown); }, { passive: true });
  // a page left by clicking a link is kept in memory with its card out, and Back would bring it back like that
  addEventListener('pagehide', () => hide());
}
