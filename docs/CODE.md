# Changing the code

Read this before you change anything outside `content/`. The game is small, but parts of it look odd on purpose: they keep it fair,
fast, or up when a crowd arrives. Each rule says where it lives. The comments there say more.

## Map
| Path | What it does |
|---|---|
| `src/app/page.tsx`, `src/app/v/*`, `src/app/all` | `/`, the other versions, and what preview visitors get. `next.config.ts` picks one. |
| `src/app/api/[action]/route.ts` | Every API call. Hands the work to `src/lib/game.ts`. |
| `src/lib/game.ts` | The rules on the server: start, ask, answer, finish, board. |
| `src/lib/status.ts`, `time.ts` | Which day it is. Shared by the server and the browser. |
| `src/lib/match.ts` | Typed guess to answer, "did you mean", or miss. |
| `src/lib/token.ts` | The signed token that carries a run. |
| `src/lib/store.ts`, `dynamo.ts`, `fresh.ts` | The database, what happens when it fails, and reads kept for a few seconds. |
| `src/components/Game.tsx` | The whole game in the browser. `src/lib/api.ts` and `save.ts` are its calls and its storage. |
| `src/app/base.css` | Layout for all four versions. They share the markup in `Game.tsx`, so one rule here can change all of them. |
| `src/components/Stage.tsx`, `src/themes/*` | The canvas, and what is different in each version. See [ART.md](ART.md). |

## Rules that keep it fair
- An answer never reaches the browser before the question is answered, and a question is never sent before its clock starts. So do not
  import `content/verified` (except `houses.json`) or `src/lib/bank.ts` from anything that runs in the browser.
- The clock is the server's. A reload or a second tab gets the time that is left, not a new clock. The first answer counts.
  The database is what remembers this. Without one, and in warm-ups and past days, somebody who resends an old token can answer again.
  That is the price of playing on when the database is down.
- A daily run has the same id each time the same player starts the same day (`dailyId`). A random id would lose runs whose first start got lost.
- Day 0 is a real day. Never test a day with `if (day)`.
- `content/verified` decides the schedule by position. After a day has been played, do not move or remove its prompts.

## Rules that keep it fast
- `/` and `/v/*` are static files. Reading cookies, headers or the query in them makes every visit run on the server.
  After `npm run build`, `/`, `/v/*` and `/api/houses` must be marked `○`.
- `route.ts`, `warm.ts` and `status.ts` do not import `game`, `store`, `bank` or `dynamo` at the top. They are loaded on demand, so a new server answers quickly.
- A page loads only its own version. Nothing in the browser imports `src/themes/index.ts`.
- `scene()` loads its art with `import()` and bakes in slices. A long loop in one go freezes phones.
- `match.ts` sorts each answer list once and looks guesses up. `src/test/match-reference.ts` is the slow, plain version, and a test
  compares the two on random guesses. To change how guesses are judged, change both, and add words that use the new rule to the lists in that
  test, or it will pass without trying it. `norm()` also cleans the answers and the reports, and `scripts/validate-content.mjs` has a copy.
  Short words can be answers: "um" is the University of Michigan.

## Rules that keep it up
- The game must play with no database. Every call goes through `soft()` or `glance()`, which give up after a while and carry on.
- A finished run is saved with the last answer. If that fails, the server tries again after the reply, and the browser keeps the run in
  `owed` for as long as replies say `saved: false`. Otherwise drop it only for the error codes listed in `pay()` in `Game.tsx`.
- Fields in API replies can be added but not renamed or removed. Tabs opened before a deploy keep the old page for hours.

## Easy to get wrong
- `base.css` loads before the version's own CSS, so with equal weight the version wins. A rule in `base.css` that must win needs
  a heavier selector, such as `main.game .home`.
- In `Game.tsx` the lock is the ref `busy`, and `run.current` tells a late reply that the player has moved on. Anything that opens another screen calls `leave()` first.
- A new number about a run has to be added in several places: the token, `answer()`, and `start()`, which rebuilds a run from the database. To
  show it on the results, also `recap()` and the saved day in `save.ts`, because results opened later from the title card come from there.
- An answer whose write was lost is stored at the end with made-up times (`finish` in `store.ts` and `dynamo.ts`). Do not do sums with them.
- The results card is full. Look at any change to it in all four versions on a phone: `play.mjs` checks that text is there, not that it can be seen.
- Share opens the phone's own share sheet where there is one, so "Copied" is mostly seen on computers.
- The address of a version is in several places. To add one: `src/themes/names.ts`, `src/themes/index.ts`, `src/components/versions/`,
  `src/app/v/`, and the list in `src/app/all/page.tsx`.

## Before you push
Every push to `main` goes live.

    npx tsc --noEmit
    npm test                        # about 15 seconds
    npm run content:check
    npm run build                   # look for the ○ marks

Then play it for real. `ALLOW_LOCAL=1` opens the studio, the pretend clock and a database in a file (`.data/`). Give it to the build too:

    ALLOW_LOCAL=1 npm run build
    TABLE= ALLOW_LOCAL=1 GAME_SECRET=x FAKE_NOW=2027-01-02T18:00:00Z npm start

`play.mjs` expects a server before launch, which is why the clock is set back. For another port use `npx next start -p 3301`. To play with no
database at all, leave out `ALLOW_LOCAL` and `FAKE_NOW` and set `PREVIEW_KEY=dev`. The scripts need Chrome, or `CHROME_BIN` with the path to one.

    node scripts/play.mjs http://localhost:3177 kuvia phone    # a whole run. Also desktop, the other versions, and ZERO=1
    node scripts/shoot.mjs kuvia side 0,350,700 --phase done   # pictures of any moment, to look at. See ART.md
    node scripts/edges.mjs                                     # slow networks and quick fingers. Starts its own servers
    node scripts/perf.mjs load                                 # after a change to the page. Also cold, api and draw

`next-env.d.ts` changes on every build. Do not commit that.
