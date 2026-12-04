#!/bin/bash
# 2.5.2 ana oturum — D4a TUR 2 + 3 + 4 + 5 BİRLİKTE HIZ KABUL ÖLÇÜMÜ (ders 47, 52, 53 (a); BM-D4A5-1 (6)). k252-d4a234/kosd-hiz.sh'tan (03.12 23:1x) uyarlandı:
# ÖNCE = çalışma dalı t252-k4b1-birlesim (b07465f08 — sınama ağacının üzerine kurulduğu commit, KİLİT 4b-1 dahil); SONRA = /dev/shm/sa-d4a2345 (t252-d4a2345-sinama1);
# devirli ÖNCE yine t252-d4a4-taban. ÖZEL KİLİT: dış sarıcı (hiz-zincir.sh) BİR KEZ alır ve OLCUM_KILIT_TUTULU=1 verir — parça kendi kilidini almaz (13:53 BKT-2 denemesinde özel kilit 27 dk alınamadı).
# Eski başlık:
# ÖNCE = /dev/shm/d4a234-eski (kodu çalışma dalı 2fb556708; yalnız test dosyaları farklı) · SONRA = /dev/shm/sa-d4a234 (7da725066)
# DEVİRLİ veride ÖNCE = /dev/shm/d4a234-t4 (t252-d4a4-taban = D4a TUR 2 + 3; çalışma dalında takaslı devir 100 bin veride yürümüyor → devirli yolun öncesi D4a TUR 4'ün tabanı)
# Veri: temiz 100 bin (OKUNUR, yazılmaz) ve ondan SONRA koduyla zorla (TANI kancası; ürün kodu değil) üretilmiş devirli 100 bin (HV). Her ölçüm TAZE kopya.
# Her parça kendi özel kilidini alır (flock -x), 90 sn dinlenir, yük > 2 ise TEK seferlik 120 sn daha (döngü yok — ders 50); her satırın başında yük; başta yük > 2 olan satır GEÇERSİZ.
# Parola ortamdan (olc-kart.mjs'ten okunur; dosyaya / depoya yazılmaz). Ajanların betikleri yalnız okunur.
# Kullanım: bash kosd-hiz.sh <parça>   HV (devirli veri üret; kilitsiz yük) · HA (kabul.sh ABBA) · HK (dört kapı yazımı devirsiz, UTC ABBA + İstanbul BA) · HM (Mutabakat + Ana Defter devirsiz ABBA)
#                                      HD (devirli: Mutabakat + Ana Defter ABBA × 2 + dört kapı yazımı ABBA) · HB (devir 001 ön izleme / kuru koşu ABBA)
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
D=$SP/k252-d4a2345
O=$D/hiz
ONCE=/dev/shm/d4a2345-once
SONRA=/dev/shm/sa-d4a2345
T4=/dev/shm/d4a2345-t4
SRC=$SP/ana-kabul/temiz-100k
DEVIRLI=$D/veri/devirli-100k
K=/dev/shm/d4a2345-olc
ANA=/home/user/ofis---y-netimi
mkdir -p $O /dev/shm/d4a2345-tmp
OLCUM_PAROLA=$(python3 -I -c "import re,sys;print(re.search(r'const PASS = \"([^\"]+)\"', open(sys.argv[1]).read()).group(1))" $SP/ana-kabul/betik/olc-kart.mjs) || { echo "parola okunamadı" >> $O/ADIMLAR.txt; exit 1; }
export OLCUM_PAROLA HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=/dev/shm/d4a2345-tmp
yuk() { echo "yük $(cut -d' ' -f1-3 /proc/loadavg)$(awk '{if ($1 > 2.0) print " · GEÇERSİZ (yük > 2)"}' /proc/loadavg)"; }
taze() { rm -rf "$K" && mkdir -p "$K/backups" && cp -a "$1/data" "$K/data" || { echo "$(date -u +%H:%M:%S) kopya kurulamadı ($1)" >> $O/ADIMLAR.txt; exit 1; }; sync; }
dinlen() { # 04.12: kopyanın (taze) disk yükü sonraki ölçümün başlangıç yükünü 2'nin üstüne çıkarıyordu — kopyadan sonra TEK seferlik 75 sn dinlenme (döngü yok — ders 50; 1 dk ortalaması ~e^-1'e iner); yük yine > 2 ise satır GEÇERSİZ yazılır
  sleep 75; }
seyrek() { # hedef commit
  [ -e $1 ] && return 0
  git -C $ANA worktree add -q --detach --no-checkout $1 $2 || return 1
  git -C $1 sparse-checkout set server client test tools package.json package-lock.json || return 1
  git -C $1 checkout -q || return 1
  ln -s $ANA/node_modules $1/node_modules || return 1
  echo "$(date -u +%H:%M:%S) kopya $1 = $(git -C $1 rev-parse --short HEAD)" >> $O/ADIMLAR.txt
}
kilit() {
  if [ -n "$OLCUM_KILIT_TUTULU" ]; then
    echo "$(date -u +%H:%M:%S) $1: özel kilit DIŞ SARICIDA tutuluyor · yük $(cat /proc/loadavg) — 90 sn dinlenme" >> $O/ADIMLAR.txt
  else
    echo "$(date -u +%H:%M:%S) $1: özel kilit bekleniyor · yük $(cat /proc/loadavg)" >> $O/ADIMLAR.txt
    exec 9>$SP/olcum.lock
    flock -x -w 5400 9 || { echo "$(date -u +%H:%M:%S) özel kilit 5400 sn içinde alınamadı" >> $O/ADIMLAR.txt; exit 1; }
    echo "$(date -u +%H:%M:%S) $1: özel kilit alındı · yük $(cat /proc/loadavg) — 90 sn dinlenme" >> $O/ADIMLAR.txt
  fi
  sleep 90
  if awk '{exit !($1 > 2.0)}' /proc/loadavg; then echo "$(date -u +%H:%M:%S) yük > 2 ($(cat /proc/loadavg)) — tek seferlik 120 sn" >> $O/ADIMLAR.txt; sleep 120; fi
}
kok() { case $1 in once) echo $ONCE;; sonra) echo $SONRA;; t4) echo $T4;; esac; }
h=$1
seyrek $ONCE $(git -C $ANA rev-parse t252-k4b1-birlesim) || { echo "$(date -u +%H:%M:%S) ÖNCE kopyası kurulamadı" >> $O/ADIMLAR.txt; exit 5; }
[ -e $SONRA/server ] || { echo "$(date -u +%H:%M:%S) SONRA kopyası yok ($SONRA)" >> $O/ADIMLAR.txt; exit 5; }
echo "$(date -u +%H:%M:%S) $h başladı · $(yuk)" >> $O/ADIMLAR.txt
case $h in
HV)
  [ -e $DEVIRLI/data ] && { echo "$(date -u +%H:%M:%S) devirli veri zaten var" >> $O/ADIMLAR.txt; exit 0; }
  mkdir -p $D/veri && rm -rf $D/veri/hv-tmp && mkdir -p $D/veri/hv-tmp/backups && cp -a $SRC/data $D/veri/hv-tmp/data || exit 1
  ( cd /tmp && TZ=UTC bash $SP/yuk-kilit.sh timeout -k 5 1500 node --disable-warning=ExperimentalWarning $SP/d4a4/betik/olc-sinif.mjs $SONRA $D/veri/hv-tmp $O/HV-sinif-zorla-utc.json zorla > $O/HV-sinif-zorla-utc.log 2>&1 )
  rc=$?; echo "$(date -u +%H:%M:%S) HV olc-sinif zorla çıkış $rc" >> $O/ADIMLAR.txt
  [ $rc -eq 0 ] && mv $D/veri/hv-tmp $DEVIRLI && echo "$(date -u +%H:%M:%S) devirli veri $DEVIRLI ($(du -sh $DEVIRLI | cut -f1))" >> $O/ADIMLAR.txt ;;
HA)
  kilit HA
  n=0; for yan in once sonra sonra once; do n=$((n+1)); R=$(kok $yan)
    echo "$(date -u +%H:%M:%S) HA $n $yan · $(yuk)" >> $O/ADIMLAR.txt
    bash $SP/ana-kabul/betik/kabul.sh $R $O/HA-$n-$yan.txt
  done ;;
HK)
  kilit HK
  n=0; for x in "UTC once" "UTC sonra" "UTC sonra" "UTC once" "Europe/Istanbul sonra" "Europe/Istanbul once"; do n=$((n+1)); set -- $x; R=$(kok $2); taze $SRC
    echo "=== $n · $2 ($(git -C $R rev-parse --short HEAD)) · TZ $1 · $(date -u +%H:%M:%S) · $(yuk)" >> $O/HK-kapi.txt
    ( cd /tmp && TZ=$1 timeout -k 5 900 node --disable-warning=ExperimentalWarning $SP/d4a4/betik/olc-kapi4.mjs $R $K 2026-10-08T12:00:00+03:00 2026-10-08 5 >> $O/HK-kapi.txt 2>&1 ); echo "çıkış $? · sonda $(cat /proc/loadavg)" >> $O/HK-kapi.txt
  done ;;
HM)
  kilit HM
  n=0; for yan in once sonra sonra once; do n=$((n+1)); R=$(kok $yan); taze $SRC
    echo "=== $n · $yan ($(git -C $R rev-parse --short HEAD)) · UTC · $(date -u +%H:%M:%S) · $(yuk)" >> $O/HM-mutabakat.txt
    ( cd /tmp && TZ=UTC timeout -k 5 1200 node --disable-warning=ExperimentalWarning $SP/d4a4/betik/olc-mutabakat-hiz.mjs $R $K 2026-10-08T12:00:00+03:00 $O/HM-$n-$yan.json >> $O/HM-mutabakat.txt 2>&1 ); echo "çıkış $? · sonda $(cat /proc/loadavg)" >> $O/HM-mutabakat.txt
  done ;;
HD)
  [ -e $DEVIRLI/data ] || { echo "$(date -u +%H:%M:%S) devirli veri yok — önce HV" >> $O/ADIMLAR.txt; exit 5; }
  seyrek $T4 $(git -C $ANA rev-parse t252-d4a4-taban) || exit 5
  kilit HD
  n=0; for yan in t4 sonra sonra t4 sonra t4 t4 sonra; do n=$((n+1)); R=$(kok $yan); taze $DEVIRLI; dinlen
    echo "=== $n · $yan ($(git -C $R rev-parse --short HEAD)) · devirli · UTC · $(date -u +%H:%M:%S) · $(yuk)" >> $O/HD-mutabakat.txt
    ( cd /tmp && TZ=UTC timeout -k 5 1200 node --disable-warning=ExperimentalWarning $SP/d4a4/betik/olc-mutabakat-hiz.mjs $R $K 2027-01-10T12:00:00+03:00 $O/HD-$n-$yan.json >> $O/HD-mutabakat.txt 2>&1 ); echo "çıkış $? · sonda $(cat /proc/loadavg)" >> $O/HD-mutabakat.txt
  done
  n=0; for yan in t4 sonra sonra t4; do n=$((n+1)); R=$(kok $yan); taze $DEVIRLI; dinlen
    echo "=== $n · $yan ($(git -C $R rev-parse --short HEAD)) · devirli · UTC · $(date -u +%H:%M:%S) · $(yuk)" >> $O/HD-kapi.txt
    ( cd /tmp && TZ=UTC timeout -k 5 900 node --disable-warning=ExperimentalWarning $SP/d4a4/betik/olc-kapi4.mjs $R $K 2027-01-10T12:00:00+03:00 2027-01-09 5 >> $O/HD-kapi.txt 2>&1 ); echo "çıkış $? · sonda $(cat /proc/loadavg)" >> $O/HD-kapi.txt
  done ;;
HB)
  kilit HB
  n=0; for yan in once sonra sonra once; do n=$((n+1)); R=$(kok $yan); taze $SRC
    echo "=== devir 001 · $n · $yan ($(git -C $R rev-parse --short HEAD)) · UTC · $(date -u +%H:%M:%S) · $(yuk)" >> $O/HB-devir.txt
    ( cd $R && TZ=UTC timeout -k 5 1200 node --disable-warning=ExperimentalWarning test/devir-d4b2-hiz-olcum.mjs $K/data 2025-12-31 2026-10-10 001 > $O/HB-$n-$yan.json 2> $O/HB-$n-$yan.log ); echo "çıkış $? · sonda $(cat /proc/loadavg)" >> $O/HB-devir.txt
  done ;;
*) echo "bilinmeyen parça $h" >> $O/ADIMLAR.txt ;;
esac
rm -rf "$K"
echo "$(date -u +%H:%M:%S) $h bitti · $(yuk)" >> $O/ADIMLAR.txt
