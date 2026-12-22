#!/bin/bash
# GitHub koşularını okur (yük yok): bütün koşular bitince ya da beklenmeyen ilk kırmızı işte çıkar. Kullanım: bekle-kosu.sh <dakika> <koşu no…>
R=repos/ceougur/ofis---y-netimi; SON=$(( $(date +%s) + $1*60 )); shift
while :; do
  ACIK=0; KIRMIZI=""
  for r in "$@"; do
    d=$(gh api "$R/actions/runs/$r" --jq '"\(.status) \(.conclusion)"' 2>/dev/null) || d="okunamadi null"
    [ "${d%% *}" = "completed" ] || ACIK=1
    k=$(gh api "$R/actions/runs/$r/jobs?per_page=100" --jq '.jobs[] | select(.conclusion=="failure" or .conclusion=="timed_out" or .conclusion=="cancelled") | .name' 2>/dev/null | grep -v "^Kâhin cari/evrak" | grep -v "^Uzun Doğrulama Kapısı")
    [ -n "$k" ] && KIRMIZI="$KIRMIZI$r: $k; "
  done
  if [ -n "$KIRMIZI" ] || [ $ACIK = 0 ] || [ "$(date +%s)" -ge $SON ]; then break; fi
  sleep 120
done
date -u +"%H:%M UTC"; [ -n "$KIRMIZI" ] && echo "KIRMIZI İŞ: $KIRMIZI"; [ $ACIK = 1 ] && echo "hâlâ koşan var"
for r in "$@"; do gh api "$R/actions/runs/$r" --jq '"\(.name) #\(.run_number) \(.head_sha[0:9]) \(.status) \(.conclusion)"'; gh api "$R/actions/runs/$r/jobs?per_page=100" --jq '.jobs[] | "   \(.status) \(.conclusion) · \(.name)"'; done
