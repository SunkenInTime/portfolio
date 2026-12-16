# me.daracloud.uk — portfolio

Astro site in a style we call Playful Swiss: an almost-black or almost-white page of grey text, set in Allo,
with loud flat objects on it. Light or dark follows the system, with a footer toggle.

The home has Dara on the left (a penguin sticker you can pick up, a sentence whose words are the navigation,
a now-playing record, and where to find him) and the work and writing on the right. The record is fed by
Spotify through a Cloudflare Pages Function: its groove is cut from the album cover, it bounces to the
track's tempo and throws notes. A first visit gets an entrance where the penguin is fired at a tower of
the page's objects. Inner pages are a reading column; the work page is a shelf of colour tiles.
URLs match the old Hugo site exactly; the privacy/legal pages are linked from app store
listings and must keep their paths.

## Commands

| Command           | Action                              |
| ----------------- | ----------------------------------- |
| `npm run dev`     | Dev server at `localhost:4321`      |
| `npm run build`   | Static build to `./dist/`           |
| `npm run preview` | Serve the built site locally        |

## Where things live

- `src/content/projects/` — one markdown file per project. Front matter decides how it shows: `home` (lead, tile or list), `rank`, `color`, `stat`, `shelf`
- `src/content/articles/` — articles (same `/articles/*` URLs as the old site). `color` sets an article's accent; left out, articles take turns
- `src/content/legal/` — privacy policies / ToS / support pages, served at `/privacy-policies/<slug>` (do not rename these files)
- `src/pages/index.astro` + `src/layouts/Home.astro` — the home
- `src/layouts/Site.astro` — every other page (work, writing, the reader, contact, 404, legal)
- `src/styles/swiss.css` — tokens, rows, tiles and the home; `src/styles/pages.css` — the inner pages and the reader
- `src/lib/home.js` — the home's moving parts (sentence, now-playing card); `sticker.js` — a sticker you can pick up (the penguin, a draft's stamp); `entrance.js` — how the home arrives (`?entrance=cannonball|record|sticker|quick|off` forces one); `groove.js` — the record cut from the album cover; `now.js` + `tempo.js` — Spotify polling and tempo; `peek.js` — the cover beside the pointer; `toc.js` — the reader's section marker; `theme.js` — light/dark
- `src/components/Extras.astro` + `src/lib/extras.js` — what an article can have beyond its words: `effect: fire` in the front matter (`fire.js`), `<figure data-toy="plinko">` in the markdown (`plinko.js`), and cards out of links (`cards.js`): anyone in `src/data/people.json` when the text links to their X profile (run `node dev/people.mjs` after adding someone to fetch their picture), any project the text links to, here or on a site named in that project's `sites`, and shout-outs: `<span data-shout="edm">` in the markdown brings out that entry of `src/data/shoutouts.json` (`node dev/shoutouts.mjs` fetches artist pictures)
- `src/data/followers.json` — follower counts shown beside the profile links, refreshed by `dev/followers.mjs` before every build
- `functions/api/` — Cloudflare Pages Functions: `now.js` (Spotify now-playing + tempo sources), `art.js` and `preview.js` (same-origin proxies)
- `public/images/` — images, same `/images/...` paths as the old site; `public/images/home/` — small copies of the covers, made by `node dev/thumbs.mjs` (run it after adding a cover)
- `public/fonts/allo.woff2` — Allo by Josh Puckett (SIL OFL 1.1, licence beside it), cut down to Latin and the weight and optical-size axes
- `dev/` — the local Spotify bridge (`node dev/serve.mjs`, port 4399) and a server for the built site (`node dev/serve-dist.mjs`, port 4400); not deployed

## Spotify

Production needs three secrets on the Pages project: `SPOTIFY_CLIENT_ID`,
`SPOTIFY_CLIENT_SECRET`, `SPOTIFY_REFRESH_TOKEN` (scope `user-read-currently-playing`; the
refresh token comes from the one-time OAuth run in `dev/serve.mjs` at `/auth`). Without
them the record says nothing is playing. In dev, `.env` can set `PUBLIC_API_BASE` to the
bridge's origin so the page reads the local bridge instead of `/api`.
