#!/bin/bash
# P345e: önceki dar kontrollerin betikleri YENİ kodda (ve karşılaştırma için ESKİ t253-p345d'de) — her betik devirli ↔ devirsiz farkını ('fark') kendisi yazar.
# Kullanım: bash dk-kos.sh <yeni|eski> <TZ>
YAN=$1
TZV=$2
case $YAN in
  yeni) ROOTV=/home/user/ofis---y-netimi/.claude/worktrees/agent-ac9bc557a60a488e4 ;;
  eski) ROOTV=/root/destek-ortam/p345e/eski-p345d ;;
  *) echo "yan?"; exit 2 ;;
esac
TZN=${TZV//\//-}
OUTD=/root/destek-ortam/p345e/kanit/dk-$YAN-$TZN
mkdir -p "$OUTD" || exit 1
cd /root/destek-ortam/p345e/dk || exit 1
for s in senaryo-4.mjs senaryo-6.mjs senaryo-7.mjs senaryo-8.mjs senaryo-10.mjs senaryo-11.mjs c/senaryo-1.mjs c/senaryo-5.mjs b/p1-taksit-kenar.mjs; do
  ad=$(basename "$s" .mjs)
  [ "$s" = "c/senaryo-1.mjs" ] && ad=c-senaryo-1
  [ "$s" = "c/senaryo-5.mjs" ] && ad=c-senaryo-5
  ROOT=$ROOTV TZ=$TZV TMPDIR=/root/destek-ortam/p345e/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 timeout -k 5 900 bash /root/destek-ortam/yuk-kilit.sh node "$s" > "$OUTD/$ad.out" 2> "$OUTD/$ad.err"
  echo "$ad çıkış $? bayt $(wc -c < "$OUTD/$ad.out")"
done
