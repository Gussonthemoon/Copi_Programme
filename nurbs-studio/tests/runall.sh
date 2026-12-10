#!/bin/bash
# Runs every tests/tNN.js (3 at a time) and prints one line per test: name, FAILS count, console errors.
# Usage: tests/runall.sh [outfile]   (rebuild dbg.html first with: python3 tests/regen.py)
cd "$(dirname "$0")"
out=${1:-/dev/stdout}
ls t[0-9]*.js | sort -V | xargs -P 3 -I{} sh -c 'r=$(timeout 400 node {} 2>&1); f=$(printf "%s\n" "$r" | grep -o "FAILS [0-9]*" | tail -1); e=$(printf "%s\n" "$r" | grep -c "^PAGEERR"); [ -z "$f" ] && f="CRASH"; echo "{} $f pageerr=$e"' | sort -V > "$out"
