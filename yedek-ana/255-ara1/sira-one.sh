#!/bin/bash
# Yük sırasında (yuk-yer.sh) kritik yoldaki bekleyenleri öne alır: ikinci listedeki süreçlerin biletleri, birinci listedekiler BAŞLAYANA dek sona alınır (en çok 45 dk), sonra eski adına döner.
# Hiçbir süreç durdurulmaz, ek yer açılmaz. Kullanım: bash sira-one.sh "<öne alınacak pid…>" "<geride bekleyecek pid…>"
S=/root/destek-ortam/yer-sira
cd "$S" || exit 1
declare -A ESKI
for p in $2; do
  for f in [0-9]-*-"$p"; do
    [ -e "$f" ] || continue
    ESKI[$p]=$f
    mv "$f" "7-${f#*-}"
  done
done
echo "geride: ${!ESKI[*]}"
for _ in $(seq 1 270); do
  bekleyen=
  for p in $1; do
    for f in [0-9]-*-"$p"; do [ -e "$f" ] && kill -0 "$p" 2>/dev/null && bekleyen=1; done
  done
  [ -z "$bekleyen" ] && break
  sleep 10
done
for p in "${!ESKI[@]}"; do
  yeni="7-${ESKI[$p]#*-}"
  [ -e "$yeni" ] && mv "$yeni" "${ESKI[$p]}"
done
echo "eski sıraya döndü: $(date -u +%H:%M)"
