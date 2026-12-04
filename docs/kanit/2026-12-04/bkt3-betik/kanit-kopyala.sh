#!/bin/bash
# BKT-3 kanıtlarını depoya kopyalar (yalnız bkt3-* adları, kendi yollarım).
S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/bkt3
W=/home/user/ofis---y-netimi/.claude/worktrees/agent-a4ad9071ed93bd098
D=$W/docs/kanit/2026-12-04
mkdir -p "$D/bkt3-surucu" "$D/bkt3-ekran/e2e" "$D/bkt3-betik" || exit 1
cp "$S"/kanit/2026-12-04/bkt3-* "$D/" || exit 1
for f in surucu.log kuru.log e2e1.log e2e1b.log e2e1c.log e2e2.log e2e3.log e2e4.log mut1.log mut2.log mut3.log mut4.log; do
  [ -f "$S/$f" ] && cp "$S/$f" "$D/bkt3-surucu/$f"
done
for k in senaryo-bkt3-canli-yukleme-252-yeni-UTC senaryo-bkt3-canli-yukleme-252-yeni-Europe_Istanbul senaryo-bkt3-canli-yukleme-252-eski-UTC senaryo-bkt3-canli-yukleme-252-eski-Europe_Istanbul; do
  mkdir -p "$D/bkt3-ekran/e2e/$k" && cp "$S/ekran/$k"/*.png "$D/bkt3-ekran/e2e/$k/" || exit 1
done
for f in mut-uygula.py mut.sh mut-surucu.sh surucu2.sh surucu3.sh run-e2e.sh run-birim.sh run-komsu.sh run-parca-a.sh run-parca-b.sh run-pdf.sh run-ekran.sh run-kahin.sh ekran-bkt3.mjs olc-bkt3.mjs olc-abba.sh olc-abba-2.sh kanit-kopyala.sh; do
  [ -f "$S/$f" ] && cp "$S/$f" "$D/bkt3-betik/$f"
done
du -sh "$D/bkt3-surucu" "$D/bkt3-ekran" "$D/bkt3-betik"
ls "$D" | grep -c '^bkt3-'
