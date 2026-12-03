#!/bin/bash
# 2.5.2 ana oturum — (f) EKRAN YÜRÜYÜŞÜ + KULLANICI İSTEĞİ (03.12.2026 ~03:47 UTC, AYNEN: "gezdiğin ekran görüntülerinde tarih süzgeçleri doğru çalışıyormu kontrol et.
# genelde tarih yazarken rerend ediyor"). Sınama ağacı /dev/shm/sa-f (t252-f-sinama1). Ekran görüntüleri $E altında; ana oturum Read ile BAKAR (ders 57).
#  T1 tarih-yazim-f.mjs — Rapor Merkezi'nin tarih aralıklı BÜTÜN raporları (grup süzgeçli üçünde elle beklenen TOPLAM'lar), UTC + ekran görüntüleri
#  T2 aynı, Europe/Istanbul (görüntüsüz)
#  T3 tarih-elle-tarama-252 (BKT-1 taraması), UTC + ekran görüntüleri
#  T4 senaryo-bkt1-cari-252, UTC + ekran görüntüleri   T5 senaryo-bkt1-bildirim-252, UTC + ekran görüntüleri
# Yük koşusu: flock -s olcum.lock (ders 52). Başta yük > 4 ise ERTELENİR (çıkış 3; bekleme döngüsü yok — ders 50).
# Kullanım: bash ekran-f.sh [T1 T2 T3 T4 T5]   (varsayılan hepsi)
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
D=$SP/k252-f
K=$D/kanit
ANA=/home/user/ofis---y-netimi
AG=/dev/shm/sa-f
E=$D/ekran
mkdir -p "$K" /dev/shm/f-tmp "$E"
[ $# -eq 0 ] && set -- T1 T2 T3 T4 T5
kos() { # ağaç ad tz sınır komut...
  local agac=$1 ad=$2 tz=$3 sinir=$4; shift 4
  ( cd "$agac" && TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=$SP/pw-1194 KANIT_DIR=$K TMPDIR=/dev/shm/f-tmp timeout -k 5 "$sinir" flock -s "$SP/olcum.lock" node $ANA/tools/kanit.mjs kos "$ad" -- "$@" > "$K/$ad.konsol" 2>&1 )
  local rc=$?
  echo "$(date -u +%H:%M) $ad çıkış $rc · $(grep -a '^\[kanit\] '"$ad" "$K/$ad.konsol" | sed 's/ · commit.*//' | cut -c1-170)" >> "$K/ADIMLAR.txt"
}
if awk '{exit !($1 > 4.0)}' /proc/loadavg; then echo "$(date -u +%H:%M) EKRAN: YÜK YÜKSEK ($(cut -d' ' -f1-3 /proc/loadavg)) — ERTELENDİ: $*" >> "$K/ADIMLAR.txt"; exit 3; fi
echo "$(date -u +%H:%M) EKRAN başladı ($*) · yük $(cut -d' ' -f1-3 /proc/loadavg) · ağaç $(git -C $AG rev-parse --short HEAD)" >> "$K/ADIMLAR.txt"
for t in "$@"; do
  case $t in
  T1) rm -rf "$E/tarih-rm-UTC" && mkdir -p "$E/tarih-rm-UTC" || exit 1
      kos $AG f-e-tarih-rm-UTC UTC 1500 node $D/tarih-yazim-f.mjs $AG "$E/tarih-rm-UTC" ;;
  T2) kos $AG f-e-tarih-rm-Istanbul Europe/Istanbul 1500 node $D/tarih-yazim-f.mjs $AG ;;
  T3) rm -rf "$E/tarama" && mkdir -p "$E/tarama" || exit 1
      ( export EKRAN_DIR="$E/tarama"; kos $AG f-e-tarih-elle-tarama-252-UTC UTC 1500 node test/e2e/tarih-elle-tarama-252.mjs ) ;;
  T4) rm -rf "$E/bkt1-cari" && mkdir -p "$E/bkt1-cari" || exit 1
      ( export EKRAN_DIR="$E/bkt1-cari"; kos $AG f-e-senaryo-bkt1-cari-252-UTC UTC 1500 node test/e2e/senaryo-bkt1-cari-252.mjs ) ;;
  T5) rm -rf "$E/bkt1-bildirim" && mkdir -p "$E/bkt1-bildirim" || exit 1
      ( export EKRAN_DIR="$E/bkt1-bildirim"; kos $AG f-e-senaryo-bkt1-bildirim-252-UTC UTC 1500 node test/e2e/senaryo-bkt1-bildirim-252.mjs ) ;;
  esac
done
echo "$(date -u +%H:%M) EKRAN bitti ($*)" >> "$K/ADIMLAR.txt"
