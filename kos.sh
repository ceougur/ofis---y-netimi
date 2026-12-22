#!/bin/bash
# kos.sh <betik.mjs> [EKRAN no]  — sanal ekranla, kibar kilitle, 120 sn sınırla
export TMPDIR=/root/destek-ortam/254-hazirlik/mi2/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 NODE_PATH=/home/user/ofis---y-netimi/node_modules DISPLAY=:${2:-91}
Xvfb "$DISPLAY" -screen 0 1600x1200x24 >/dev/null 2>&1 & X=$!; sleep 1
timeout 120 bash /root/destek-ortam/yuk-kilit.sh node --disable-warning=ExperimentalWarning "/root/destek-ortam/254-hazirlik/mi2/$1"; RC=$?
kill $X; wait $X 2>/dev/null; echo "çıkış $RC"; exit $RC
