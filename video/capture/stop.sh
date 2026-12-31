#!/bin/bash
# stop.sh <scratch copy> : stops only the two servers that serve.sh started there.
for f in game board; do p=$(cat "$1/$f.pid" 2>/dev/null) && kill $p 2>/dev/null; done; rm -f "$1/game.pid" "$1/board.pid"; true
