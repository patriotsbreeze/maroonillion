#!/bin/bash
# serve.sh <scratch copy of the app> : builds it with the reel page and starts two servers. Run from a copy, never from the repo itself.
# 3201 plays the game with no board, so no invented player counts show up. 3202 has the sample board.
set -e; here=$(cd "$(dirname "$0")" && pwd); app=$1; day=${2:-1}
[ -f "$app/src/lib/game.ts" ] && [ "$(cd "$app" && pwd)" != "$(cd "$here/../.." && pwd)" ] || { echo "give me a scratch copy"; exit 1; }
mkdir -p "$app/src/app/reel"; cp "$here/reel-page.tsx" "$app/src/app/reel/page.tsx"
cd "$app"; GAME_SECRET=film npm run build > build.log 2>&1 || { tail -30 build.log; exit 1; }
node "$here/board-data.mjs" "$app" "$day"
export NODE_OPTIONS="--require $here/slowclock.cjs" GAME_SECRET=film TABLE=
node node_modules/next/dist/bin/next start -p ${GAME_PORT:-3201} > game.log 2>&1 & echo $! > game.pid
ALLOW_LOCAL=1 node node_modules/next/dist/bin/next start -p ${BOARD_PORT:-3202} > board.log 2>&1 & echo $! > board.pid
for p in ${GAME_PORT:-3201} ${BOARD_PORT:-3202}; do for i in $(seq 50); do curl -s -o /dev/null localhost:$p/api/status && break; sleep 0.3; done; curl -s localhost:$p/api/status; echo; done
