#!/bin/bash
# 2.5.2 ana oturum — BKT-2 + Mİ-2 küçük tur AKIŞ yeniden koşusu (rapor §21; iki TZ; eski kod kırmızısı; mutasyon örneklemi; hız ABBA).
# Yeni kod: ajanın ağacı (3acada96d = t252-bkt2-uc; kod = çalışma dalı kodu + BKT-2 — aradaki çalışma dalı commit'leri yalnız belge).
# Eski kod: /dev/shm/bkt2-eski = t252-bkt2-taban seyrek kopya + YALNIZ yeni / değişen test dosyaları (beklenen kırmızı nedenleri rapor §3).
# Mutasyon: /dev/shm/bkt2-mut = t252-bkt2-uc seyrek kopya (betik mutantı uygular, testi koşar, git ile geri alır).
# Her parça ≤ ~30 dk (TEST BÖLME). Kullanım: bash kosb.sh <parça>...   Parçalar: U E1 E2 G N ES EE MUT H
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
D=$SP/k252-bkt2
K=$D/kanit
ANA=/home/user/ofis---y-netimi
AG=/dev/shm/sa-bkt2   # 03.12 12:25: sınama ağacı t252-bkt2-sinama1 (çalışma dalı + BKT-2 + test yarışı düzeltmesi + CI listesi); önceki: ajan ağacı
ES=/dev/shm/bkt2-eski
MUT=/dev/shm/bkt2-mut
mkdir -p "$K" /dev/shm/bkt2-tmp
kos() { # ağaç ad tz sınır komut...
  local agac=$1 ad=$2 tz=$3 sinir=$4; shift 4
  ( cd "$agac" && TZ=$tz LANG=C.UTF-8 HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=$SP/pw-1194 KANIT_DIR=$K TMPDIR=/dev/shm/bkt2-tmp flock -s -w 3600 "$SP/olcum.lock" timeout -k 5 "$sinir" node $ANA/tools/kanit.mjs kos "$ad" -- "$@" > "$K/$ad.konsol" 2>&1 )
  local rc=$?
  echo "$(date -u +%H:%M) $ad çıkış $rc · $(grep -a '^\[kanit\] '"$ad" "$K/$ad.konsol" | sed 's/ · commit.*//' | cut -c1-170)" >> "$K/ADIMLAR.txt"
}
seyrek() { # hedef commit
  [ -e $1 ] && return 0
  git -C $ANA worktree add -q --detach --no-checkout $1 $2 || return 1
  git -C $1 sparse-checkout set server client test tools package.json package-lock.json || return 1
  git -C $1 checkout -q || return 1
  ln -s $ANA/node_modules $1/node_modules || return 1
  echo "$(date -u +%H:%M) kopya $1 = $(git -C $1 rev-parse --short HEAD)" >> "$K/ADIMLAR.txt"
}
YENI_TEST="test/bkt2-canli-imlec-252.test.mjs test/bkt2-grup-tahsilat-acilis-252.test.mjs test/e2e/senaryo-bkt1-cari-252.mjs test/e2e/senaryo-bkt2-canli-252.mjs test/e2e/senaryo-bkt2-rapor-merkezi-252.mjs test/e2e/senaryo-grup-raporu-252.mjs test/e2e/tarih-form-tarama-252.mjs test/mi2-grup-ozeti-251.test.mjs test/mi2d-grup-raporu-252.test.mjs"
eski_kur() {
  [ -e $ES/test/bkt2-grup-tahsilat-acilis-252.test.mjs ] && return 0
  seyrek $ES $(git -C $ANA rev-parse t252-bkt2-taban) || return 1
  for f in $YENI_TEST; do cp -p $AG/$f $ES/$f || return 1; done
  echo "$(date -u +%H:%M) eski kopyaya yalnız yeni / değişen test dosyaları kondu (9; yardımcı / fikstür değişmedi)" >> "$K/ADIMLAR.txt"
}
temiz() { local kirli; kirli=$(git -C $1 status --porcelain | grep -vx '?? node_modules'); [ -z "$kirli" ] && return 0; echo "$(date -u +%H:%M) KOPYA KİRLİ $1 — DURDU: $kirli" | head -5 >> "$K/ADIMLAR.txt"; exit 4; }
U4="test/bkt2-grup-tahsilat-acilis-252.test.mjs test/mi2d-grup-raporu-252.test.mjs test/mi2-grup-ozeti-251.test.mjs test/bkt2-canli-imlec-252.test.mjs"
for parca in "$@"; do
  if awk '{exit !($1 > 4.0)}' /proc/loadavg; then echo "$(date -u +%H:%M) YÜK YÜKSEK ($(cut -d' ' -f1-3 /proc/loadavg)) — ERTELENDİ: $parca ve sonrası" >> "$K/ADIMLAR.txt"; exit 3; fi
  echo "$(date -u +%H:%M) PARÇA $parca başladı · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$K/ADIMLAR.txt"
  NT="node --disable-warning=ExperimentalWarning --test --test-concurrency=1"
  case $parca in
  U)  for tz in UTC Europe/Istanbul; do kos $AG b2-u-${tz##*/} $tz 900 $NT $U4; done ;;
  E1) for s in senaryo-bkt2-rapor-merkezi-252 senaryo-bkt2-canli-252 tarih-form-tarama-252; do kos $AG b2-$s-UTC UTC 900 node test/e2e/$s.mjs; done ;;
  E2) for s in senaryo-bkt2-rapor-merkezi-252 senaryo-bkt2-canli-252 tarih-form-tarama-252; do kos $AG b2-$s-Istanbul Europe/Istanbul 900 node test/e2e/$s.mjs; done ;;
  G)  for tz in UTC Europe/Istanbul; do for s in senaryo-grup-raporu-252 senaryo-bkt1-cari-252; do kos $AG b2-$s-${tz##*/} $tz 900 node test/e2e/$s.mjs; done; done ;;
  N)  kos $AG b2-npm-bkt1-bildirim-UTC UTC 900 npm run -s test:senaryo-bkt1-bildirim-252
      kos $AG b2-npm-tarih-elle-UTC UTC 900 npm run -s test:tarih-elle-tarama-252 ;;
  ES) eski_kur || { echo "$(date -u +%H:%M) eski kopya KURULAMADI" >> "$K/ADIMLAR.txt"; exit 5; }
      for tz in UTC Europe/Istanbul; do kos $ES b2-eski-u-${tz##*/} $tz 900 $NT $U4; done ;;
  EE) eski_kur || exit 5
      for s in senaryo-bkt2-rapor-merkezi-252 senaryo-bkt2-canli-252 tarih-form-tarama-252 senaryo-grup-raporu-252; do kos $ES b2-eski-$s-UTC UTC 900 node test/e2e/$s.mjs; done ;;
  MUT) seyrek $MUT $(git -C $ANA rev-parse t252-bkt2-sinama1) || exit 5; temiz $MUT
      kos $AG b2-mut-UTC UTC 1700 python3 -I $D/mutasyon.py $MUT UTC K-GRT-KATMA,K-GRT-IKI-KEZ,K-F2-IMLEC-YOK,K-F1-ESKI,K-F1-NOT,K-F2-TAKVIM,M33; temiz $MUT ;;
  H)  SIRA=${SIRA:-"taban yeni yeni taban"}; n=0
      eski_kur || exit 5
      for yan in $SIRA; do
        n=$((n + 1)); if [ $yan = taban ]; then R=$ES; else R=$AG; fi
        KOPYA=/dev/shm/bkt2-hiz-veri-$n
        rm -rf "$KOPYA" && cp -a "$SP/ana-kabul/temiz-100k" "$KOPYA" || { echo "$(date -u +%H:%M) hız kopyası kurulamadı" >> "$K/ADIMLAR.txt"; exit 6; }
        echo "$(date -u +%H:%M) hız $n $yan başladı · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$K/ADIMLAR.txt"
        ( cd /tmp && TZ=UTC HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=/dev/shm/bkt2-tmp flock -x -w 3600 "$SP/olcum.lock" timeout -k 5 900 node "$D/olc-bkt2.mjs" "$R" "$KOPYA" 5 > "$K/hiz-$n-$yan.out" 2>&1 )
        echo "$(date -u +%H:%M) hız $n $yan çıkış $? · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$K/ADIMLAR.txt"
        rm -rf "$KOPYA"
        [ $n -lt 4 ] && sleep 60
      done ;;
  *) echo "$(date -u +%H:%M) bilinmeyen parça $parca" >> "$K/ADIMLAR.txt" ;;
  esac
  echo "$(date -u +%H:%M) PARÇA $parca bitti" >> "$K/ADIMLAR.txt"
done
echo "$(date -u +%H:%M) BITTI $*" >> "$K/ADIMLAR.txt"
