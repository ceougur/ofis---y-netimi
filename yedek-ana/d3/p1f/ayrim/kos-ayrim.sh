#!/bin/bash
# 2.5.3 P1f AYRIM (kullanıcı 21.12.2026 "Nedeni Araştır"): cari kâhinin yapım koşusunda P1f (4/4) ağacında doğan 59 YENİ fark
# (k40-05…19, k40-23, k42-01 — kilit + iade) hangi P1f adımında doğdu? Aynı kâhin (test/bagimsiz 2a2c2739a..6c8115e7a arası
# özdeş — git diff --stat boş), dört temsilci senaryo, UTC, --mutasyonsuz. Ders 6 / 23 (eski kod ayrı worktree'de).
# Adım 1 = 2a2c2739a (madde 2 geri; yapım listesinde k40 YOKTU — BM-253-P1E-A), adım 2 = c29f8343f (B2).
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/p1f/ayrim
S="test/bagimsiz/cari/senaryolar/k40-05-c5c-kilitten-sonra-iade-15-01.json test/bagimsiz/cari/senaryolar/k40-09-c5c-kilit-a-kaldirilir-15-01.json test/bagimsiz/cari/senaryolar/k40-23-c5c-s-dkud4586e-1-iki-iade-ilki-iptal-15-03.json test/bagimsiz/cari/senaryolar/k42-01-c5c-ks41-1-kilitli-iade-artani-avans-kilit-kalkar.json"
kos() { # $1 ad, $2 ağaç, $3 beklenen HEAD (9 hane)
  cd "$2" || { echo "$1: ağaç yok" > "$O/$1.txt"; return 1; }
  h=$(git rev-parse --short=9 HEAD)
  [ "$h" = "$3" ] || { echo "$1: HEAD $h ≠ $3" > "$O/$1.txt"; return 1; }
  echo "ağaç $2 HEAD $h · TZ=UTC · $(date -u +%H:%M:%S)" > "$O/$1.txt"
  TZ=UTC HUKUK_LICENSE_URL=http://127.0.0.1:9 timeout 1500 node test/bagimsiz/cari/kos.mjs $S --mutasyonsuz >> "$O/$1.txt" 2>&1
  echo "exit=$? · $(date -u +%H:%M:%S)" >> "$O/$1.txt"
}
kos adim1-2a2c2739a /root/destek-ortam/p1f-1 2a2c2739a &
kos adim2-c29f8343f /root/destek-ortam/p1f-eski c29f8343f &
wait
