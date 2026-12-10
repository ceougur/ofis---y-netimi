#!/usr/bin/env bash
# CI #1166 (3) mobil-ozet-olcek-247 ölçümünü YENİDEN koşar. kos.sh'in kopyalarında bulut/ yoktu (test/kapi-yerel.mjs → bulut/kapi/kapi.mjs
# ERR_MODULE_NOT_FOUND) → kos.sh'in 6 ölçümü GEÇERSİZ (kurulum hatası, ölçüm değil; ders 4). Bu betik iki kopyaya bulut/'u ekler, ölçümü
# flock -x altında tek tek yineler (ders 15, 52); kilit alındıktan sonra 90 sn yük durulması; başta ve sonda /proc/loadavg; yük > 2 ise GEÇERSİZ yazar.
# Kullanım: bash olcum2.sh <cikti-klasoru>
OUT=${1:?cikti klasoru}
ANA=/home/user/ofis---y-netimi
O=/root/destek-ortam
K=$O/ci1166
for s in yeni:c5579a16e eski:t252-d2-oncesi; do
  n=${s%%:*}; c=${s#*:}
  [ -d "$K/$n/server" ] || { echo "kopya yok: $K/$n"; exit 1; }
  [ -d "$K/$n/bulut" ] || git -C "$ANA" archive "$c" bulut | tar -x -C "$K/$n" || { echo "bulut eklenemedi: $n"; exit 1; }
done
(
  flock -x -w 1800 9 || { echo "ölçüm kilidi alınamadı"; exit 1; }
  sleep 90
  bas=$(cut -d' ' -f1 /proc/loadavg)
  echo "== (3) mobil-ozet-olcek-247 YENİDEN (Linux, Node $(node -v)) yük başta: $(cat /proc/loadavg)"
  for i in 1 2 3 4 5; do
    for s in yeni eski; do
      (cd $K/$s && timeout -k 5 300 node --test --test-reporter=tap test/mobil-ozet-olcek-247.test.mjs > "$OUT/mobil2-$s-$i.tap" 2>&1); c=$?
      echo "$s #$i çıkış $c · $(grep -h 'en uzun kesintisiz' "$OUT/mobil2-$s-$i.tap" | head -1) · $(grep -h '^# pass\|^# fail' "$OUT/mobil2-$s-$i.tap" | tr '\n' ' ')"
    done
  done
  son=$(cut -d' ' -f1 /proc/loadavg)
  echo "yük sonda: $(cat /proc/loadavg)"
  python3 -I -c "import sys; b,s=float(sys.argv[1]),float(sys.argv[2]); print('ÖLÇÜM GEÇERLİ (yük ≤ 2)' if max(b,s)<=2 else 'ÖLÇÜM GEÇERSİZ: yük > 2 (ders 52)')" "$bas" "$son"
) 9>$O/olcum.lock 2>&1 | tee -a "$OUT/ozet.txt"
