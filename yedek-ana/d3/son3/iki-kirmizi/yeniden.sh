#!/bin/bash
# İki kırmızı senaryonun nedeni kanıtlandıktan SONRA (ozet-odak.txt, ozet.txt, ozet-s6.txt): kapının kendi düzeniyle, zorlama OLMADAN, sakin makinede tek tek yeniden koşu.
# Kırmızı kanıtlar silinmez, '-P3-yuk' adıyla saklanır.
K=/root/destek-ortam/ana-yedek/yedek-ana/d3/son3; KD=$K/kanit/1b62dd023/2026-12-22
y=$(cut -d' ' -f1 /proc/loadavg); awk -v y="$y" 'BEGIN{exit !(y<3.5)}' || { echo "yük $y — bekle"; exit 3; }
for s in senaryo-210 senaryo-is-akisi-248; do a=son3-e2e-$s-UTC
  [ -e "$K/$a-P3-yuk.out" ] || mv "$K/$a.out" "$K/$a-P3-yuk.out" || exit 1
  mkdir -p "$K/kirmizi-P3-yuk"; for u in json log; do [ -e "$KD/$a.$u" ] && { mv "$KD/$a.$u" "$K/kirmizi-P3-yuk/$a.$u" || exit 1; }; done
done
cp "$K/ozet-e2e.txt" "$K/ozet-e2e-P2-kalan.txt"
cd /root/destek-ortam/ana-yk/son3 && P=1 bash "$K/kos-son3.sh" e2e 1b62dd023; echo "e2e çıkış $?"
grep -E "TOPLAM|senaryo-210|is-akisi-248|S229|yuruyus|BAŞARISIZ|KIRMIZI|TEMİZ" "$K/ozet-e2e.txt" | cut -c1-260
