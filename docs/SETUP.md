# Running Maroonillion

    npm install
    npm run dev             # http://localhost:3177
    npm test                # rules: dates, matching, schedule, store
    npm run content:check
    node scripts/play.mjs   # plays a whole run in Chrome against the dev server

Before launch, visitors see a countdown and a 3 question warm-up. To play early, open
`/preview?key=dev` on your machine, or `/preview?key=<PREVIEW_KEY>` on the live site. `/preview?off=1`
goes back to the public view. Preview runs have their own board and never touch real scores.

## Where things are
- `content/verified/*.json`: the prompts and answers, with sources. Read [CONTENT.md](CONTENT.md) before editing.
  Day 1 asks the first prompt in each file, day 2 the second, and so on, so reorder a file to plan a day.
- Answers never reach the browser before you answer. `src/lib/game.ts` judges on the server and keeps the clock.
- A run travels as a signed token, so the game still works if the database is down. Supabase holds
  the board, House Cup, "x% said this", and guesses that players say should have counted (`reports` table).
- Stats, streaks, name, house and an unfinished run are saved in the player's browser.
- `src/themes/`: the versions. `DEFAULT_THEME` in `src/themes/index.ts` is what the public sees (Kuvia).
  The others stay reachable at `/?v=descent`, `/?v=elevator` and `/?v=quad`, but only preview visitors get buttons for them.
  [ART.md](ART.md) is the art brief, and `/studio?v=descent&pos=400&phase=reveal&tier=100` freezes any moment.

## Putting it online
Keys go in Vercel's settings or a local `.env.local`, never in this repo.
1. Vercel: import the repo and set `GAME_SECRET` (see `.env.example`). The game works from here, just without a board.
   Never set `ALLOW_LOCAL` there. Every push to `main` goes live.
2. The board: `scripts/leaderboard.sh <supabase org id>` creates the Supabase project, loads `supabase/schema.sql`, gives
   Vercel the keys and saves your early access link in `.data/preview-link.txt`. It never prints a key. By hand: run the
   schema in the SQL editor, then set the other variables from `.env.example` and redeploy.
3. Vercel Firewall: add a loose rate limit on `/api/start`, about 60 per 10 minutes for each address. Campus Wi-Fi shares
   addresses, so do not go lower.
4. Open `/preview?key=...` on the live site, play a run, then open Board and check that your name is on it. If it is not,
   the database is not connected.
5. On January 4 check that Supabase has not paused the project (free ones can pause after a quiet week), recheck the food
   prompts, and repeat step 4.

Take a rude name off the board: `update runs set name = null, house = null where day = 1 and name = '...';`
Read what players say should have counted: `select * from reports order by n desc;`

Rehearse launch night: `npm run build`, then
`ALLOW_LOCAL=1 GAME_SECRET=x FAKE_NOW=2027-01-05T05:59:30Z npm start`.
