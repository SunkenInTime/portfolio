/*
  Cards that come out of links in an article.
    people    a link to someone's X profile: their picture, their name, and what Dara has to say about them
    projects  a link to one of Dara's projects, on this site or on the project's own: its tile, in small
  Both lists are sent by components/Extras.astro and hold only what the page links to.
*/
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const person = (p, handle) => (p.avatar ? `<img class="face" src="${esc(p.avatar)}" alt="" width="52" height="52">` : `<i class="face">${esc(p.name.slice(0, 1))}</i>`)
  + `<div><b>${esc(p.name)}</b><span>@${esc(handle)}</span></div><em>${esc(p.note)}</em>`;
const project = (p) => `<div class="meta">${p.stat ? `<span class="stat">${esc(p.stat)}</span>` : ''}<span>${esc(p.year)}</span></div>`
  + `<b>${esc(p.title)}</b><span>${esc(p.blurb)}</span>${p.image ? `<img class="shot" src="${esc(p.image)}" alt="">` : ''}`;

/**
 * @param {Element} root where to look for links
 * @param {{ people?: Record<string, { name: string, note: string, color: string, avatar: string|null }>,
 *           projects?: { id: string, title: string, blurb: string, stat: string|null, year: string, color: string, image: string|null, sites: string[] }[] }} lists
 */
export function linkCards(root, { people = {}, projects = [] }) {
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
  const show = (a, what) => { shown = a; card.dataset.c = what.color; card.dataset.kind = what.kind; card.innerHTML = what.html; place(a); card.classList.add('on'); };
  const hide = (a) => { if (shown === a) { shown = null; card.classList.remove('on'); } };

  root.querySelectorAll('a[href]').forEach((a) => {
    const what = about(a);
    if (!what) return;
    let warmed = false;
    const warm = () => { if (!warmed && what.picture) { new Image().src = what.picture; warmed = true; } };
    a.setAttribute('aria-description', what.says);
    a.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') { warm(); show(a, what); } });
    a.addEventListener('pointerleave', () => hide(a));
    a.addEventListener('focus', () => { warm(); show(a, what); });
    a.addEventListener('blur', () => hide(a));
  });
  addEventListener('scroll', () => { if (shown) place(shown); }, { passive: true });
  // a page left by clicking a link is kept in memory with its card out, and Back would bring it back like that
  addEventListener('pagehide', () => { shown = null; card.classList.remove('on'); });
}
