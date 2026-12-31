# Running Maroonillion

    npm install
    npm run dev             # http://localhost:3177
    npm test                # rules: dates, matching, schedule, store
    npm run content:check
    node scripts/play.mjs   # plays a whole run in Chrome against the dev server. ZERO=1 plays day 0
    node scripts/perf.mjs load   # speed of a production build: cold, api, load or draw

Before launch, visitors play day 0: seven questions of its own (`content/verified/day0.json`) with its own board, and a box at the end
that asks what they thought. It gives nothing away about day 1. To play day 1 early, open
`/preview?key=dev` on your machine, or `/preview?key=<PREVIEW_KEY>` on the live site. `/preview?off=1`
goes back to the public view. Preview runs have their own board and never touch real scores.

## Where things are
- [CODE.md](CODE.md): a map of the code, and the rules that keep it fair, fast and up. Read it before changing code.
- `content/verified/*.json`: the prompts and answers, with sources. Read [CONTENT.md](CONTENT.md) before editing.
  Day 1 asks the first prompt in each file, day 2 the second, and so on, so reorder a file to plan a day.
- Answers never reach the browser before you answer. `src/lib/game.ts` judges on the server and keeps the clock.
- A run travels as a signed token, so the game still works if the database is down. One DynamoDB table
  holds the board, House Cup, "x% said this", and guesses that players say should have counted. `src/lib/dynamo.ts` lists what is in it.
- Stats, streaks, name, house and an unfinished run are saved in the player's browser.
- `src/themes/`: the versions. `DEFAULT_THEME` in `src/themes/names.ts` is what the public sees (Kuvia).
  The others stay reachable at `/?v=descent`, `/?v=elevator` and `/?v=quad`, but only preview visitors get buttons for them.
  [ART.md](ART.md) is the art brief, and `/studio?v=descent&pos=400&phase=reveal&tier=100` freezes any moment.

## Putting it online
Keys go in Vercel's settings or a local `.env.local`, never in this repo.
1. Vercel: import the repo and set `GAME_SECRET` (see `.env.example`). The game works from here, just without a board.
   Never set `ALLOW_LOCAL` there. Every push to `main` goes live.
2. The board lives on AWS in `us-east-2`. Sign in with `aws login`, then create the table and the role that only the live
   site can use. There is no AWS key to copy or lose: Vercel hands each server a short-lived pass.

       aws cloudformation deploy --region us-east-2 --stack-name maroonillion --template-file aws/backend.yaml \
         --parameter-overrides Team=<vercel team slug> --capabilities CAPABILITY_IAM

   Set `TABLE=maroonillion` and `AWS_ROLE_ARN` (the stack's `RoleArn` output) in Vercel, plus `PREVIEW_KEY` if you want to
   play early, and redeploy.
3. Vercel Firewall: no blocking limit. Hundreds of people on campus Wi-Fi share a few addresses, so a limit per address locks the campus
   out. If you want to watch, add one rule on `/api/start` and `/api/report` with the action **Log**. Switch it to 429 by hand only if
   somebody abuses the site, and at 3000 or more per 10 minutes for each address. Do not turn on Attack Challenge Mode: the game's own
   calls cannot pass a challenge. The ceilings in `aws/backend.yaml` are what limit the bill.
4. Open `/preview?key=...` on the live site, play a run, then open Board and check that your name is on it. If it is not,
   the database is not connected.
5. On January 4 recheck the food prompts and repeat step 4.

## Before January 5
Only the owner can do these. Pushing code does none of them.
- [ ] **Deploy the AWS stack again.** Run the `aws cloudformation deploy` command in step 2 once more. The table on AWS keeps the old
      ceiling of 150 writes a second until then, and with a crowd that is far too low. It changes the table in place and loses nothing. Check:
      `aws dynamodb describe-table --region us-east-2 --table-name maroonillion --query Table.OnDemandThroughput` should say 3000 and 1000.
- [ ] **Relax the firewall.** In Vercel, open Firewall and remove any rate limit made from the old version of step 3, or set it to Log.
- [ ] **Check the Vercel plan.** Hobby includes 1 million function calls a month and can pause the site when they run out. 3000 players a
      day use that up in about two weeks. Be on Pro, with a spend alert.
- [ ] Add an AWS Budgets alert, so that a runaway bill sends an email.
- [ ] From January 4 on, do not change `GAME_SECRET` or the order of the prompts in `content/verified`. Either one would break runs in progress.
- [ ] On the night, watch `WriteThrottleEvents` for the table in CloudWatch. Anything above zero for minutes means that the ceiling is too low.

## Looking after it

    node scripts/board.mjs show 1
    node scripts/board.mjs hide 1 "Rude Name"
    node scripts/board.mjs reports        # guesses that players say should have counted
    node scripts/board.mjs show 0         # who played day 0
    node scripts/board.mjs feedback       # what day 0 testers thought

`npm test` checks the rules without AWS, against a stand-in for the table (`src/test/fake-dynamo.ts`). `TEST_TABLE=<name> npm test` also
runs the store checks on a real table (`pk` and `sk`, both strings). Never point it at the live one.

Rehearse launch night: `npm run build`, then
`TABLE= ALLOW_LOCAL=1 GAME_SECRET=x FAKE_NOW=2027-01-05T05:59:30Z npm start`. The empty `TABLE=` keeps rehearsal scores off the real board.
