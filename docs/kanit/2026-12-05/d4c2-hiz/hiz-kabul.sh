#!/bin/bash
# D4c TUR 2 — 100 bin satırlık devirli veride Yenile kabulü + değişen yolların hızı. Çağrı: flock -x -w 3600 <scratchpad>/olcum.lock bash hiz.sh <TZ> <sıra: "eski yeni" | "yeni eski" | yeni>
# KABUL (UTC eksiği): takas → Yenile ×2 → Geri Al, yeni kod, tek tekrar: OLCUM_TEKRAR=1 OLCUM_GERI_AL=1 (okuma uçları bir kez).
export OLCUM_TEKRAR=1 OLCUM_GERI_AL=1
# Parola: her koşuda bellekte üretilen geçici parola yalnız ölçüm kopyasının admin satırına yazılır; hiçbir dosyaya yazılmaz.
S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
B=$S/d4c2
ESKI=/dev/shm/d4c2-eski/kod
YENI=/home/user/ofis---y-netimi/.claude/worktrees/agent-ae0fbd09519f579f8
TZV=$1; ORDER=$2
TZE=$(echo $TZV | tr '/' '-')
export HUKUK_LICENSE_URL=http://127.0.0.1:9
OLCUM_PAROLA=$(openssl rand -hex 16) || exit 1
export OLCUM_PAROLA
mkdir -p $B/hiz /dev/shm/d4c2-tmp /dev/shm/d4c2-veri
echo "kilit alındı $(date -u +%H:%M:%S) · yük $(cut -d' ' -f1-3 /proc/loadavg) · bellek boş $(free -g | awk '/Mem/{print $7}') GB · disk $(df -h / | tail -1 | awk '{print $4}')"
for et in $ORDER; do
  if [ $et = eski ]; then KOD=$ESKI; else KOD=$YENI; fi
  V=/dev/shm/d4c2-veri/kabul-$et-$TZE
  rm -rf "$V" && mkdir -p "$V/backups" && cp -a $S/ana-kabul/temiz-100k/data "$V/data" || exit 1
  O=$B/hiz/kabul-$et-$TZE
  L=$(cut -d' ' -f1 /proc/loadavg)
  echo "=== $et · $(date -u +%H:%M:%S) · yük $(cut -d' ' -f1-3 /proc/loadavg) · $(awk -v l="$L" 'BEGIN{ print (l > 2 ? "GEÇERSİZ (yük > 2)" : "GEÇERLİ") }')"
  TZ=$TZV TMPDIR=/dev/shm/d4c2-tmp timeout -k 5 1700 node --disable-warning=ExperimentalWarning $B/olc-d4c2.mjs $KOD "$V" $O.json $et > $O.log 2>&1; echo "çıkış $?"
  grep -v "^\s*$" $O.log | cut -c1-600 | head -40
  echo "--- sonda yük $(cut -d' ' -f1-3 /proc/loadavg)"
  rm -rf "$V"
done
rmdir /dev/shm/d4c2-veri 2>/dev/null
echo "=== bitti $(date -u +%H:%M:%S) · $(cat /proc/loadavg)"
