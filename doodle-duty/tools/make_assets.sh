#!/usr/bin/env bash
# rebuilds the sprite arrays from emily's reference sheets and injects them into the game file
# usage: tools/make_assets.sh   (needs python3 with numpy and pillow)
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; root="$(dirname "$here")"; ref="$root/reference"
work="$(mktemp -d)"; trap 'rm -rf "$work"' EXIT
x() { python3 -I "$here/extract.py" "$ref/$1" "$2" $3 $4 $5 $6 "${7:-1}" >/dev/null; }
cd "$work"
# name, crop box in the 2400x1792 sheets (each sheet pixel is 7.5 px)
x dog-sprite-reference.jpg idle    112 285 540 815
x dog-sprite-reference.jpg squat   620 300 1190 805
x dog-sprite-reference.jpg kick1   1230 290 1765 712
x dog-sprite-reference.jpg kick2   1795 290 2330 712
x dog-sprite-reference.jpg walk1   98 1355 612 1720 2
x dog-sprite-reference.jpg walk2   650 1355 1165 1720
x dog-sprite-reference.jpg victory 1240 1105 1650 1725
x launcher-and-fling.jpg   tension 500 640 920 995
x launcher-and-fling.jpg   snap    1028 640 1520 1000
x doodle-duty-overview.jpg trophy  2090 1330 2330 1575
x doodle-duty-overview.jpg ply     1740 1595 1950 1735
python3 -I "$here/build_assets.py" "$work" >/dev/null
python3 -I - "$root/Doodle-Duty-gift.html" "$work/ref_assets.js" <<'PY'
import sys, re
html, js = open(sys.argv[1], encoding='utf-8').read(), open(sys.argv[2]).read()
a, b = '// REF_ASSETS:BEGIN\n', '// REF_ASSETS:END\n'
i, j = html.index(a) + len(a), html.index(b)
open(sys.argv[1], 'w', encoding='utf-8').write(html[:i] + js + html[j:])
print('injected', len(js), 'bytes')
PY
