#!/bin/bash
# Değişen alanın var olan testleri, deneme yamasında (yama/): hangilerinin beklentisi değişir. Tam npm test DEĞİL.
D=/root/destek-ortam/254-hazirlik/dalga1/tablo; export TMPDIR=$D/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1; cd $D/$1 || exit 1; shift
timeout 540 bash /root/destek-ortam/yuk-kilit.sh node --test --test-concurrency=2 --test-reporter=tap "$@" > $D/testler.out 2>&1; k=$?; grep -aE "^\s*not ok|^# (tests|pass|fail|cancelled|skipped)" $D/testler.out | cut -c1-220; echo "çıkış $k"
