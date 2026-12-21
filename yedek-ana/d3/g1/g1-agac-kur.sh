#!/bin/bash
# 2.5.3 G1 — ana oturum doğrulaması (D BM-253-G1-0'ın sonraki adımları): G1 ajanının ucu 7a6a3044f (yedek dalı claude/ajan-253-g1) ve tabanı t253-g1-taban (0f07fcb3d)
# AYRI kopyalarda (ders 23 / 25 / 54): yeni = /root/destek-ortam/ana-yk/g1-yeni, eski = /root/destek-ortam/ana-yk/g1-eski (+ G1'in yeni / değişen testleri — ders 51: eski kopyaya yalnız test
# girer; G1 yeni yardımcı eklemedi). Yerel etiket t253-g1-aday = 7a6a3044f (etiket defterine aynı anda).
D=/home/user/ofis---y-netimi; Y=/root/destek-ortam/ana-yk/g1-yeni; E=/root/destek-ortam/ana-yk/g1-eski; O=/root/destek-ortam/ana-yedek/yedek-ana/d3/g1
G=7a6a3044f00ebb1f00be92e44d8e5ca4fdb92ed3; T=0f07fcb3d1d188440d944d12c67f8f244ec41d18
[ -e "$Y" ] && { echo "ağaç zaten var: $Y"; exit 1; }
[ -e "$E" ] && { echo "ağaç zaten var: $E"; exit 1; }
[ "$(git -C $D rev-parse t253-g1-taban)" = "$T" ] || { echo "t253-g1-taban beklenen değil"; exit 1; }
git -C $D worktree add --detach $Y $G || exit 1
ln -s $D/node_modules $Y/node_modules || exit 1
git -C $D worktree add --detach $E $T || exit 1
ln -s $D/node_modules $E/node_modules || exit 1
YENI="test/g1-iade-kapanan-253.test.mjs test/g1-kalan-eki-253.test.mjs test/g1-kart-notlari-253.test.mjs test/g1-pos-iade-kalan-253.test.mjs test/g1-tahsilat-siniri-253.test.mjs test/e2e/senaryo-g1-kart-253.mjs"
DEGISEN="test/kilit4b3-iade-kart-252.test.mjs test/p1-devirli-253.test.mjs test/p1c-b259-devirli-253.test.mjs test/ud4586b-iade-kart-252.test.mjs test/ud4586c-devirli-iade-252.test.mjs test/ud4586d-kilit-degisimi-252.test.mjs test/ud4586e-kilit-kaydi-252.test.mjs"
for f in $YENI $DEGISEN; do git -C $D show "$G:$f" > "$E/$f" || exit 1; done
[ "$(git -C $D diff --name-only $T $G -- test | sort | tr '\n' ' ')" = "$(echo $YENI $DEGISEN | tr ' ' '\n' | sort | tr '\n' ' ')" ] || { echo "G1'in test farkı beklenen liste değil"; exit 1; }
git -C $D rev-parse -q --verify t253-g1-aday >/dev/null || git -C $D tag t253-g1-aday $G || exit 1
{ date -u +%FT%TZ; echo "yeni $Y"; git -C $Y log --oneline -1; git -C $Y status -s; echo "eski $E"; git -C $E log --oneline -1; git -C $E status -s;
  echo "--- yeni ↔ taban (kod)"; git -C $D diff --stat $T $G -- . ':!docs'; } > $O/agac.txt 2>&1
cat $O/agac.txt
