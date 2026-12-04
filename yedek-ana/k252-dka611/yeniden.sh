#!/bin/bash
# Ana oturumun yeniden üretimi (ders 16): dk-a611 ORTA-1 (p3) ve ORTA-2 (p1).
# KOD: YENİ = /dev/shm/ana-a611 (7c8f31de7, birleşimle kodu aynı); ÖNCE = /dev/shm/k-dka611-eski (0c8606f76 = t252-a611-oncesi); 2.5.1 = /dev/shm/k-dka611-v251 (kullanıcının kullandığı sürüm).
# VERİ (ORTA-1): (a) 2.4.9'un gerçek koduyla üretilip 2.5.1'de açılmış (zincir), (b) doğrudan 2.5.1'in gerçek koduyla üretilmiş.
K=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/k252-dka611
YENI=/dev/shm/ana-a611; ONCE=/dev/shm/k-dka611-eski; V251=/dev/shm/k-dka611-v251; V249=/dev/shm/k-dka611-v249
export HUKUK_LICENSE_URL=http://127.0.0.1:9
mkdir -p /dev/shm/k-dka611-tmp; export TMPDIR=/dev/shm/k-dka611-tmp
cd $K || exit 1
: > ozet.txt; cat /proc/loadavg > yuk-basta.txt
TZ=UTC ROOT=$V249 OUT=$K/v249.sqlite timeout -k 5 600 node p3-uret.mjs > uret-v249.out 2>&1; echo "uret v249 çıkış $?" >> ozet.txt
TZ=UTC ROOT=$V251 SRC=$K/v249.sqlite OUT=$K/v249-251.sqlite timeout -k 5 600 node p3-zincir.mjs > zincir.out 2>&1; echo "zincir 249→251 çıkış $?" >> ozet.txt
TZ=UTC ROOT=$V251 OUT=$K/v251.sqlite timeout -k 5 600 node p3-uret.mjs > uret-v251.out 2>&1; echo "uret v251 çıkış $?" >> ozet.txt
for tz in UTC Europe/Istanbul; do n=${tz//\//-}
  for veri in v249-251 v251; do
    for k in v251 once yeni; do case $k in v251) R=$V251;; once) R=$ONCE;; yeni) R=$YENI;; esac
      TZ=$tz ROOT=$R SRC=$K/$veri.sqlite timeout -k 5 600 node p3-oku.mjs > p3-$n-$veri-$k.json 2> p3-$n-$veri-$k.err; echo "p3 $n veri=$veri kod=$k çıkış $?" >> ozet.txt
    done
  done
  for m in movements all; do
    TZ=$tz ROOT=$YENI timeout -k 5 900 node p1-sifirla.mjs $m > p1-$n-$m.out 2> p1-$n-$m.err; echo "p1 $n $m çıkış $?" >> ozet.txt
  done
done
cat /proc/loadavg > yuk-sonda.txt
