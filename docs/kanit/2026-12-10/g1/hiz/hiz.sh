#!/bin/bash
# G1 hız (ders 47 / 53; KTA-POS hiz.sh'tan uyarlandı — kopya ve geçici veri DİSKTE).
# Çağrı: flock -x -w 3600 /root/destek-ortam/olcum.lock bash hiz.sh <TZ> "<sıra: eski | yeni | eski yeni …>" <etiket>
# Her koşu taze 100 bin kopyası (kaynak /root/destek-ortam/temiz-100k salt okunur). Parola: bellekte üretilen geçici parola; dosyaya yazılmaz.
B=/root/destek-ortam/g1/out/hiz
ESKI=/root/destek-ortam/g1/eski
YENI=/home/user/ofis---y-netimi/.claude/worktrees/agent-a3ca6cf092180ad48
KAYNAK=/root/destek-ortam/temiz-100k/data
TZV=$1
TZE=$(echo $TZV | tr '/' '-')
export HUKUK_LICENSE_URL=http://127.0.0.1:9
OLCUM_PAROLA=$(openssl rand -hex 16) || exit 1
export OLCUM_PAROLA
mkdir -p $B /root/destek-ortam/g1/tmp || exit 1
echo "kilit alındı $(date -u +%H:%M:%S) · yük $(cut -d' ' -f1-3 /proc/loadavg) · bellek kullanılabilir $(free -g | awk '/Mem/{print $7}') GB"
for et in $2; do
  if [ $et = eski ]; then KOD=$ESKI; else KOD=$YENI; fi
  V=/root/destek-ortam/g1/hiz-veri
  rm -rf "$V" && mkdir -p "$V/backups" && cp -a $KAYNAK "$V/data" || exit 1
  O=$B/hiz-$3-$et-$TZE
  L=$(cut -d' ' -f1 /proc/loadavg)
  echo "=== $et · $(date -u +%H:%M:%S) · yük $(cut -d' ' -f1-3 /proc/loadavg) · $(awk -v l="$L" 'BEGIN{ print (l > 2 ? "GEÇERSİZ (yük > 2)" : "GEÇERLİ") }')"
  TZ=$TZV TMPDIR=/root/destek-ortam/g1/tmp timeout -k 5 1700 node --disable-warning=ExperimentalWarning /root/destek-ortam/g1/bin/olc-g1.mjs $KOD "$V" $O.json > $O.log 2>&1; echo "çıkış $?"
  grep -v "^\s*$" $O.log | cut -c1-300 | head -20
  echo "--- sonda yük $(cut -d' ' -f1-3 /proc/loadavg)"
  rm -rf "$V"
done
echo "=== bitti $(date -u +%H:%M:%S) · $(cat /proc/loadavg)"
