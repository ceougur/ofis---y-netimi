#!/bin/bash
# P345e kanıt koşuları (son test: alt kümeye M48 / M49 + WhatsApp son tahsilatı BİLİNEN FARK): matris yeni + eski (t253-p345d) + p345c; iki TZ; adlar -son.
K=/root/destek-ortam/p345e/kanit/kos
Y=/home/user/ofis---y-netimi/.claude/worktrees/agent-ac9bc557a60a488e4
for tz in UTC Europe/Istanbul; do
  tzn=${tz//\//-}
  for pair in "yeni:$Y" "eski:/root/destek-ortam/p345e/eski-p345d" "p345c:/root/destek-ortam/p345e/eski-p345c"; do
    ad=${pair%%:*}; dir=${pair#*:}
    (cd "$dir" && P345E_DOKUM=/root/destek-ortam/p345e/dokum/son-$ad-$tzn.json TZ=$tz TMPDIR=/root/destek-ortam/p345e/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=$K timeout -k 5 1200 bash /root/destek-ortam/yuk-kilit.sh node tools/kanit.mjs kos p345e-matris-$ad-$tzn-son -- node --test test/devir-p345e-matris-253.test.mjs > $K/p345e-matris-$ad-$tzn-son.out 2>&1)
    echo "$tzn matris $ad son $? $(date -u +%H:%M)"
  done
done
