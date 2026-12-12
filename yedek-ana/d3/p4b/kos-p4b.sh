#!/bin/bash
# 2.5.3 P4b — ana oturumun dar yeniden koşusu (ders 16): yeni test iki TZ (P4b ucu 201e4dc6b),
# eski kod kırmızısı (t253-taban + yeni test, iki TZ; NEDEN okunur — ders 38), kâhin ↔ program (tek TZ; aday kapısında iki TZ).
# Kullanım: bash kos-p4b.sh <yk|eski|kahin>   — her adım tools/kanit.mjs kos ile; ham çıktı bu klasöre.
D=/root/destek-ortam/ana-yk; K=$D/p4b; E=$D/p4b-eski
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/p4b
export HUKUK_LICENSE_URL=http://127.0.0.1:9
T=test/p4b-devirli-raporlar-253.test.mjs
kos() { # $1 klasör  $2 ad  $3 TZ  geri kalan: komut
  local k=$1 ad=$2 tz=$3; shift 3
  ( cd "$k" && TZ=$tz node tools/kanit.mjs kos "$ad" -- "$@" ) > "$O/$ad.out" 2>&1
  local c=$?; echo "$(date -u +%H:%M:%S) $ad TZ=$tz çıkış $c" >> "$O/ozet.txt"
  cp -f "$k"/docs/kanit/*/"$ad".* "$O/" 2>/dev/null
  return 0
}
case "$1" in
  yk)
    kos $K p4b-yk-utc UTC node --test $T
    kos $K p4b-yk-ist Europe/Istanbul node --test $T ;;
  eski)
    cp -f $K/$T $E/$T || { echo "kopya yok" >> $O/ozet.txt; exit 1; }
    kos $E p4b-eski-utc UTC node --test $T
    kos $E p4b-eski-ist Europe/Istanbul node --test $T ;;
  kahin)
    kos $K p4b-kahin-cari Europe/Istanbul npm run test:kahin-cari
    kos $K p4b-surucu-muhasebe Europe/Istanbul npm run test:surucu-muhasebe
    kos $K p4b-kahin-defter Europe/Istanbul npm run test:kahin-defter ;;
  *) echo "kullanım: yk|eski|kahin"; exit 2 ;;
esac
