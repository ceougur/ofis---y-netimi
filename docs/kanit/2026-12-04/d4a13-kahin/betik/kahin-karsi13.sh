#!/bin/bash
# D4a TUR 13 — kâhin taban ↔ yeni karşılaştırması (normalleştirme: süre, /dev/shm yolu, commit, koşu adı, saat). Çıktı: d4a13-kahin/karsilastirma.txt
D=/home/user/ofis---y-netimi/.claude/worktrees/agent-a507ce995fd66ff2e/docs/kanit/2026-12-04/d4a13-kahin
cd $D || exit 1
norm() { sed -E 's/[0-9]+(\.[0-9]+)? ?(ms|sn|s)\b//g; s#/dev/shm/[^ ]*##g; s/commit [0-9a-f]+ \+[0-9]+ izlenmeyen//; s/(taban|yeni)-(UTC|Europe-Istanbul)/X-\2/g; s/[0-9]{2}:[0-9]{2}:[0-9]{2}//g' "$1"; }
{
  echo "D4a TUR 13 kâhin karşılaştırması (taban 7a2b6adc8 ↔ yeni; normalleştirme: süre, /dev/shm yolu, commit, koşu adı, saat):"
  for j in cari defter; do for tz in UTC Europe-Istanbul; do
    n=$(diff <(norm kahin-$j-taban-$tz.out.txt) <(norm kahin-$j-yeni-$tz.out.txt) | grep -c '^[<>]')
    echo "$j $tz: farklı satır $n"
  done; done
  echo "sürücü: surucu-sayim.txt (senaryo farkı UTC 0, Europe/Istanbul 0)"
} > karsilastirma.txt
cat karsilastirma.txt
