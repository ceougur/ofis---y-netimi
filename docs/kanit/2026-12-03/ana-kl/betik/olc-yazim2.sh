#!/bin/bash
# 2.5.2 ana oturum — kilit birleşimi hız kabulünde YAZIM yolunun yeniden ölçümü: kabul.sh'de Borç Yaz / cari nakit tahsilatı taban ↔ yeni +~30 ms (4 / 4 örnek) → doğrulama.
# Aynı betik (ana-kabul/betik/olc-yazim.mjs), tekrar 6, her koşu temiz-100k'nın TAZE kopyası, sıra taban → yeni → taban → yeni (ders 15). Özel kilit + 60 sn dinlenme + yük ≤ 2 (ders 52).
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
D=$SP/k252-kl3; O=$D/olcum; V=$O/yveri
exec 9>"$SP/olcum.lock"
flock -x -w 1800 9 || { echo "$(date -u +%H:%M) yazım2: kilit alınamadı" >> "$O/ADIMLAR.txt"; exit 1; }
sleep 60
yuk=$(cut -d' ' -f1 /proc/loadavg)
awk -v y="$yuk" 'BEGIN{exit !(y <= 2.0)}' || { echo "$(date -u +%H:%M) yazım2: yük $yuk > 2 — GEÇERSİZ" >> "$O/ADIMLAR.txt"; exit 2; }
echo "$(date -u +%H:%M) yazım2 başladı · yük $(cat /proc/loadavg)" >> "$O/ADIMLAR.txt"
for tur in 1 2; do
  for v in taban yeni; do
    case $v in taban) R=/dev/shm/kl-hiz-taban ;; yeni) R=/dev/shm/sa-kl ;; esac
    rm -rf "$V" && cp -a "$SP/ana-kabul/temiz-100k" "$V" || exit 1
    sync
    ( cd $SP/ana-kabul/betik && HUKUK_LICENSE_URL=http://127.0.0.1:9 timeout -k 5 600 node --disable-warning=ExperimentalWarning olc-yazim.mjs "$R" "$V" 6 ) > "$O/yazim2-$v-$tur.txt" 2>&1
    echo "$(date -u +%H:%M) yazım2 $v tur $tur çıkış $? · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$O/ADIMLAR.txt"
  done
done
rm -rf "$V"
echo "$(date -u +%H:%M) yazım2 BITTI · yük $(cat /proc/loadavg)" >> "$O/ADIMLAR.txt"
