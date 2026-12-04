#!/bin/bash
# D4a TUR 12 — İş 7 hız (TUR 11 hiz11.sh'tan). Çağrı: flock -x -w 3600 <scratchpad>/olcum.lock bash hiz12.sh <TZ> <eski-once|yeni-once>
# Parola: her koşuda bellekte üretilen geçici parola yalnız ölçüm kopyasının admin satırına yazılır; hiçbir dosyaya yazılmaz.
S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
B=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/k252-a12/hiz
ESKI=/dev/shm/ana-a12-hizeski
YENI=/dev/shm/ana-a12
TZV=$1; SIRA=$2
TZE=$(echo $TZV | tr '/' '-')
export HUKUK_LICENSE_URL=http://127.0.0.1:9
OLCUM_PAROLA=$(openssl rand -hex 16) || exit 1
export OLCUM_PAROLA
if [ "$SIRA" = "eski-once" ]; then ORDER="eski yeni"; else ORDER="yeni eski"; fi
mkdir -p /tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/k252-a12/hiz/out /dev/shm/ana-a12-hiztmp
echo "kilit alındı $(date -u +%H:%M:%S) · yük $(cut -d' ' -f1-3 /proc/loadavg) · bellek boş $(free -g | awk '/Mem/{print $7}') GB"
sleep 60
for KIP in sifirla-devirsiz devirli; do
for et in $ORDER; do
  if [ $et = eski ]; then KOD=$ESKI; else KOD=$YENI; fi
  V=/dev/shm/ana-a12-hizveri/hiz-$et-$TZE
  rm -rf "$V" && mkdir -p "$V/backups" && cp -a $S/ana-kabul/temiz-100k/data "$V/data" || exit 1
  O=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/k252-a12/hiz/out/a12hiz-$KIP-$et-$TZE
  L=$(cut -d' ' -f1 /proc/loadavg)
  echo "=== $KIP $et · $(date -u +%H:%M:%S) · yük $(cut -d' ' -f1-3 /proc/loadavg) · $(awk -v l="$L" 'BEGIN{ print (l > 2 ? "GEÇERSİZ (yük > 2)" : "GEÇERLİ") }')"
  OLC_KIP=$KIP TZ=$TZV TMPDIR=/dev/shm/ana-a12-hiztmp timeout -k 5 1700 node --disable-warning=ExperimentalWarning $B/olc12.mjs $KOD "$V" $O.json > $O.log 2>&1; echo "çıkış $?"
  grep -v "^\s*$" $O.log | cut -c1-400 | head -30
  echo "--- sonda yük $(cut -d' ' -f1-3 /proc/loadavg)"
  rm -rf "$V"
done
done
rmdir /dev/shm/ana-a12-hizveri 2>/dev/null
echo "=== bitti $(date -u +%H:%M:%S) · $(cat /proc/loadavg)"
