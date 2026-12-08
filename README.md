# Alibi — logic mysteries

A grid-deduction murder-mystery game. Each case is a floor plan with rooms and
furniture, a cast of suspects, a victim and a list of witness statements. Work
out where everyone was standing and the culprit falls out.

**Rules**

1. Every row and every column holds exactly one person.
2. Nobody stands on a table, plant or bookshelf (chairs, beds and rugs are fine).
3. The murderer is the only person who was in the same room as the victim.

A 3×3 guided tutorial and 85 cases ship in `public/puzzles.json`, from 4×4
(Rookie) through 8×8 (Master Sleuth) to 9×9 (Superintendent) and 10×10
(Commissioner). The tutorial opens the Rookie level. Inside a
level, cases unlock one at a time. The next level opens once half of the
level before it is solved. When everyone is on the board, tap **Submit
solution**: a dialog says whether the reconstruction is right (and, if not,
how many people are in the right place). Reopening a solved case shows the
closed case with the murderer marked.

**Settings.** Each case is set somewhere (a manor, a train, a beach, a zoo, a
desert dig, a yacht, a jungle expedition and more: 21 settings). The setting
decides the floor texture, what surrounds the floor plan (sea, sky, snow,
dunes, grass), the room colours and the furniture: on the beach the potted
plants are palm trees, the bookshelves are rocks and the beds are hammocks.
The statements and rules use the same names. The case title shifts the room
colours, so no two cases look the same. Settings live in `public/js/themes.js`
and the isometric furniture (all drawn as SVG) in `public/js/art.js`.

**Daily case.** `daily.html` is a second entry point (also an app shortcut on
the installed icon, and a card on the home screen). From 1 December 2026, a
new case opens at local midnight every day; past days stay playable and future
days are listed but locked. Boards grow through the week: Monday 4×4,
Tuesday 5×5 … Saturday 9×9, Sunday 10×10. `public/daily.json` says which case's story each date uses: when
you add cases and run `npm run generate`, every case that has never had a day
is put on the next free upcoming day of its size (newest first). Days up to
tomorrow never change. A date the schedule doesn't cover gets a random case of
that size (marked 🎲 Random pick), chosen from the date so everyone gets the
same one. Each day has a new floor plan, cast and statements, built from a seed
that includes the date. The generator pre-builds every scheduled day into
`public/days.json` (big boards can take many seconds to build on a phone);
random-pick days are built in the browser, in a background worker. Daily progress and the streak are saved
alongside the case files. "Reset all progress" at the
bottom of the home screen wipes everything. Every character has a cartoon
avatar (drawn in `public/js/avatars.js`); the victim's avatar has a dead look.

## Run locally

No build step and no dependencies. Serve `public/` as static files:

```bash
npm start            # python3 -m http.server 4180 --directory public
```

Open http://localhost:4180.

## Deploy with Docker

```bash
docker compose up -d --build                 # http://localhost:8080
ALIBI_PORT=9000 docker compose up -d --build # pick another port
```

nginx serves `public/` with the right content types and no-cache headers on
the app shell, so installed copies pick up updates. Put it behind an HTTPS
reverse proxy (Caddy, Traefik, nginx) so phones can install it.

## Install on a phone

It is a PWA: a manifest, icons and a service worker that caches everything so
it plays fully offline. To install on a phone it must be served over **HTTPS**
(GitHub Pages, Netlify, Cloudflare Pages, or any static host). All paths are
relative, so it also works from a sub-path such as `user.github.io/alibi/`.

- Android / Chrome: “Install app” from the menu, or the Install button on the home screen.
- iPhone / Safari: Share → Add to Home Screen.

The service worker is network-first: online players always get the latest
files, and the cached copy is used offline. Bump `CACHE` in `public/sw.js`
when you add or rename files, so the offline cache is rebuilt.

## Making puzzles

```bash
npm run generate          # rebuilds public/puzzles.json and public/daily.json
node tools/generate.mjs -v   # also prints every case's statements
```

- `tools/cases.mjs` — titles, intros, victims, setting, board size and room count. Add an entry to `THEMED_CASES` (or any of the other lists) to add a case. Titles must be unique: the generator refuses duplicates; the hand-made tutorial (`TUTORIAL`) also lives here with its coach steps.
- `public/js/themes.js` — room names per setting, the name pool, and each setting's look and furniture names. Never edit an existing room list (it would rebuild that setting's cases); add a new setting instead.
- `public/js/builder.js` (run by `tools/generate.mjs`, and by the app for daily cases) — builds the floor plan, places people, scatters furniture, then removes statements one at a time (most obvious first) for as long as the case stays solvable. Statements that would name the murderer outright (someone in the same room as the victim, the murderer in the crime scene, or a head-count of the crime scene) are never used.
- `public/js/deduce.js` — a human-style solver (row/column, room head-count and pair eliminations; 7×7 and 8×8 also allow one-step "what if" reasoning). A case is only accepted if this solver can finish it, so every case can be solved by deduction without guessing.
- `public/js/logic.js` — shared by the app and the generator: statement checking, statement text and a brute-force solver that confirms each case has exactly one solution.

Generation is deterministic (each case is seeded by its title), so adding new
cases never changes existing ones. Cases are ordered by board size; case
numbers follow that order and can shift when cases are added, so saved
progress is keyed by a slug of the title (`key` in `puzzles.json`). Progress
saved by older versions, keyed by case number, is carried over once using
`legacyId`. Don't rename a case title after release, or its progress is lost.

## Files

```
public/index.html          app shell
public/style.css           styles (light + dark, mobile + desktop)
public/js/app.js           UI, progress (localStorage), routing
public/js/logic.js         shared rules / statements
public/js/avatars.js       cartoon avatars (SVG)
public/js/art.js           isometric furniture (SVG)
public/js/themes.js        settings: rooms, looks, furniture names
public/js/builder.js       case generator (also builds the daily cases)
public/js/deduce.js        human-style solver used by the generator
public/daily.html          daily case entry point
public/daily.json          daily schedule (date -> case), kept by the generator
public/days.json           pre-built boards for the scheduled days
public/js/build-worker.js  builds random-pick days off the main thread
public/puzzles.json        generated cases
public/sw.js               offline cache
public/manifest.webmanifest
public/icons/              app icons (icon.svg is the source)
Dockerfile, nginx.conf,
docker-compose.yml         container deployment
tools/                     case list and generator script
```
