/*
  The reader's extras. Each one is its own file and is only fetched by a page that uses it,
  so an ordinary article pays for none of them.
*/
/** Things to play with: <figure data-toy="name"></figure> in an article's markdown. */
const TOYS = {
  plinko: () => import('./plinko.js'),
  coyote: () => import('./toys/coyote.js'),
  six: () => import('./toys/six.js'),
  paths: () => import('./toys/paths.js'),
  bar: () => import('./toys/bar.js'),
};

export function extras() {
  const reader = document.querySelector('.reader');
  if (!reader) return;
  // a looping demo is a moving picture: for people who ask for less motion it waits to be played
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) reader.querySelectorAll('video[autoplay]').forEach((v) => { v.pause(); v.controls = true; });
  const cards = document.getElementById('cards');
  if (cards) import('./cards.js').then((m) => m.linkCards(reader, JSON.parse(cards.textContent || '{}')));
  if (reader.dataset.effect === 'fire') import('./fire.js').then((m) => m.fire(reader));
  reader.querySelectorAll('[data-toy]').forEach((el) => { const load = TOYS[el.dataset.toy]; if (load) load().then((m) => m.default(el)); });
}
