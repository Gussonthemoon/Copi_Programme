#!/bin/sh
# Builds the Wasm core and embeds it, compressed (deflate) and in base64, in index.html (const WASM_Z).
set -e
cd "$(dirname "$0")"
cargo build --release --target wasm32-unknown-unknown
python3 - <<'PY'
import base64, re, zlib
w = open('target/wasm32-unknown-unknown/release/nurbs_core.wasm', 'rb').read()
c = zlib.compressobj(9, zlib.DEFLATED, -15); z = c.compress(w) + c.flush()
b = base64.b64encode(z).decode()
p = '../index.html'; s = open(p).read()
s, n = re.subn(r"const WASM_Z = '[^']*';", "const WASM_Z = '" + b + "';", s)
assert n == 1
open(p, 'w').write(s)
print('wasm', len(w), 'bytes, embedded', len(b), 'chars')
PY
