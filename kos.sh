#!/bin/bash
D=/root/destek-ortam/254-hazirlik/cz-mi2
export TMPDIR=$D/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 NODE_PATH=/home/user/ofis---y-netimi/node_modules DISPLAY=:93
Xvfb "$DISPLAY" -screen 0 1600x1200x24 >/dev/null 2>&1 & X=$!; sleep 1
timeout 120 bash /root/destek-ortam/yuk-kilit.sh node --disable-warning=ExperimentalWarning "$D/$1"; RC=$?
kill $X; wait $X 2>/dev/null; echo "çıkış $RC"; exit $RC
