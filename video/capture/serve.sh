#!/bin/bash
# serve.sh <scratch copy of the app>: builds it with the reel page and starts three servers. Never point it at the repo itself.
# 3201 is the site before launch (day 0), 3203 is launch day (day 1). Neither has a board, so no invented player counts show up. 3202 has the sample board.
set -e; here=$(cd "$(dirname "$0")" && pwd); app=$1
[ -f "$app/src/lib/game.ts" ] && [ "$(cd "$app" && pwd)" != "$(cd "$here/../.." && pwd)" ] || { echo "give me a scratch copy"; exit 1; }
mkdir -p "$app/src/app/reel"; cp "$here/reel-page.tsx" "$app/src/app/reel/page.tsx"
cd "$app"; GAME_SECRET=film npm run build > build.log 2>&1 || { tail -30 build.log; exit 1; }
node "$here/board-data.mjs" "$app" 0
export NODE_OPTIONS="--require $here/slowclock.cjs" GAME_SECRET=film TABLE=
go() { node node_modules/next/dist/bin/next start -p $2 > $1.log 2>&1 & echo $! > $1.pid; }
VIDEO_NOW=2026-12-31T15:00:00Z go day0 3201; VIDEO_NOW=2027-01-05T15:00:00Z go day1 3203; ALLOW_LOCAL=1 VIDEO_NOW=2026-12-31T15:00:00Z go board 3202
for p in 3201 3202 3203; do for i in $(seq 50); do curl -s -o /dev/null localhost:$p/api/status && break; sleep 0.3; done; curl -s localhost:$p/api/status; echo; done
