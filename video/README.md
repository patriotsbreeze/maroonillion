# The demo video

Source for the Maroonillion videos. Nothing here is part of the app, and nothing here changes it. Rendered films are not in the repo.

| Cut | For | Questions on screen |
|---|---|---|
| `day0` | Posting and sending to testers before January 5 | 3 of the 7 from day 0, answers to 2 |
| `day1` | January 5, never earlier | 3 of the 7 from day 1, answers to 2 |

Each cut comes in `wide` (1920x1080) and `tall` (1080x1920). `cuts.js` holds the questions, the words and the shot times.

Five more day 0 films try other styles, each in its own three files named `styles/<letter>` under `capture/`, `edit/` and `sound/`:
`A` one joke with huge numbers (16 s), `B` the viewer plays (28 s), `C` the walk to the sunrise (34 s), `D` an old cartridge game (30 s) and
`E` a phone and a group chat (30 s, vertical). Across all six, only four of the seven day 0 questions are on screen. In `C` Ash walks slower than in the game.

`K` is the current direction, "Krillion, but for UChicago" (17 s): plain modern type (Figtree, SIL Open Font License), one phone, the winter walk and nothing else.
It has a `wide` and a `tall` size. What it changes from the real game: the small print on the result card is hidden, the question stays on that card, Ash walks slowly in the
full-screen scenes, the near elm is left out of the tall ones, and the walk skips ahead between 100, 400 and 700 points. The phone and its keyboard are drawn.

## How it works
1. `capture/` films the real game. `inject.js` stops the page's clock (timers, `requestAnimationFrame`, `Date`, CSS animations) and moves it on by
   exactly 1/60 s for each screenshot, so no frame is dropped or repeated. The page is 960x540 at 2x, so one art pixel is exactly 4 film pixels.
   Answers are typed into the real page and judged by the real server. For phones, the card is zoomed and the small print hidden. That is the only change.
2. `edit/` draws the film in a browser canvas from those frames, plus labels in the game's own fonts (Jersey 15 and Pixelify Sans, both under the SIL Open Font License).
3. `sound/` makes the music and plays the game's own sounds (`src/lib/sound.ts`), logged during filming, on the frame where they happened. No samples.

## Make it again
Needs ffmpeg, Python with numpy, and Playwright with Chromium. Use a scratch copy of the app, not this checkout:

    git worktree add --detach /tmp/app <branch> && (cd /tmp/app && npm ci)
    capture/serve.sh /tmp/app
    node capture/shots.mjs --cut day0 --fmt wide          # K=2 in front for 4K. --only one,walk for some shots
    python3 sound/mix.py day0 out/clips out/day0.wav
    node edit/render.mjs --cut day0 --fmt wide --out out/day0-wide.mkv      # --k 2 for 4K. --stills 0,90 for single frames
    edit/encode.sh out/day0-wide.mkv out/day0.wav out/day0-wide.mp4
    capture/stop.sh /tmp/app

For a style: `node capture/styles/A.mjs`, `node edit/render.mjs --style A --fmt wide --out out/A.mkv` (E uses `--fmt tall`, K has both), then `sound/styles/A.py` and `encode.sh`.
The sound follows the wide clips, so film those first. The scores on the House Cup shot are made up (`capture/board-data.mjs`) and labelled "Sample scores." on screen.
