#!/bin/bash
# P345e kanıt koşuları (tools/kanit.mjs kos): matris — yeni (bu tur), eski (t253-p345d temiz kopya), p345c (t253-p345c temiz kopya; sınıflama) — ve p4a yaşlandırma (yeni); iki TZ.
K=/root/destek-ortam/p345e/kanit/kos
Y=/home/user/ofis---y-netimi/.claude/worktrees/agent-ac9bc557a60a488e4
for tz in UTC Europe/Istanbul; do
  tzn=${tz//\//-}
  for pair in "yeni:$Y" "eski:/root/destek-ortam/p345e/eski-p345d" "p345c:/root/destek-ortam/p345e/eski-p345c"; do
    ad=${pair%%:*}; dir=${pair#*:}
    (cd "$dir" && TZ=$tz TMPDIR=/root/destek-ortam/p345e/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=$K timeout -k 5 1200 bash /root/destek-ortam/yuk-kilit.sh node tools/kanit.mjs kos p345e-matris-$ad-$tzn -- node --test test/devir-p345e-matris-253.test.mjs > $K/p345e-matris-$ad-$tzn.out 2>&1)
    echo "$tzn matris $ad $? $(date -u +%H:%M)"
  done
  (cd "$Y" && TZ=$tz TMPDIR=/root/destek-ortam/p345e/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=$K timeout -k 5 1200 bash /root/destek-ortam/yuk-kilit.sh node tools/kanit.mjs kos p345e-p4a-yeni-$tzn -- node --test test/devir-p4a-yaslandirma-253.test.mjs > $K/p345e-p4a-yeni-$tzn.out 2>&1)
  echo "$tzn p4a yeni $? $(date -u +%H:%M)"
done
