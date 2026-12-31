#!/bin/bash
# stop.sh <scratch copy> : stops only the servers that serve.sh started there.
for f in day0 day1 board; do p=$(cat "$1/$f.pid" 2>/dev/null) && kill $p 2>/dev/null; done; rm -f "$1"/{day0,day1,board}.pid; true
