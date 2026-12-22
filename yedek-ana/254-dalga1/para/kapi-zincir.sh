#!/bin/bash
# kapi-zincir.sh <commit> <etiket> <komşu listesi> — para turunun kapısı sırayla: komşular (erken haber) → tam npm test → kâhin. Komşularda kırmızı varsa tam test BAŞLAMAZ (ders 6: önce neden okunur).
B=/root/destek-ortam/ana-yedek/yedek-ana/254-dalga1/para; O=/root/destek-ortam/ana-yk/para254-tmp/kapi/$2/ozet-$2.txt
bash $B/para-kapi.sh "$1" "$2" komsu "$3" > /dev/null || exit 1
grep -E "TOPLAM komsu" "$O" | tail -1 | grep -qE "^ +TOPLAM komsu: ([0-9]+)/\1 · kırmızı 0 · iptal 0 · atlanan 0" || { echo "komşularda kırmızı / eksik — tam test başlatılmadı"; tail -30 "$O"; exit 2; }
bash $B/para-kapi.sh "$1" "$2" tam > /dev/null; bash $B/para-kapi.sh "$1" "$2" kahin > /dev/null; tail -60 "$O"
