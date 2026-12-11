#!/bin/bash
# Birleşik tur K hız. Kullanım: bash hiz.sh <TZ> "<sıra: oncesi eski yeni>" <etiket>
# Özel ölçüm kilidini alır (ders 52); her koşunun veri kopyası ayrı klasörde, koşudan sonra TAM yolla silinir (aynı anda tek 100 bin kopyası).
# Parola: her koşuda bellekte üretilen geçici parola yalnız ölçüm kopyasının admin satırına yazılır; hiçbir dosyaya yazılmaz.
B=/root/destek-ortam/birlesik-k/hiz
KAYNAK=/root/destek-ortam/temiz-100k/data
TZV=$1
TZE=$(echo $TZV | tr '/' '-')
export HUKUK_LICENSE_URL=http://127.0.0.1:9
echo "başlangıç $(date -u +%H:%M:%S) · yük $(cut -d' ' -f1-3 /proc/loadavg) · disk boş $(df -h / | awk 'NR==2{print $4}')"
BAS=$(date -u +%s)
exec 8>>/root/destek-ortam/olcum.lock
flock -x -w 3600 8 || { echo "ölçüm kilidi 3600 sn içinde alınamadı — DOĞRULANMADI"; exit 75; }
echo "kilit bekleme $(( $(date -u +%s) - BAS )) sn"
OLCUM_PAROLA=$(openssl rand -hex 16) || exit 1
export OLCUM_PAROLA
mkdir -p /root/destek-ortam/birlesik-k/tmp || exit 1
for et in $2; do
  case $et in
    oncesi) KOD=/root/destek-ortam/birlesik-k/oncesi ;;
    eski) KOD=/root/destek-ortam/birlesik-k/eski ;;
    yeni) KOD=/home/user/ofis---y-netimi/.claude/worktrees/agent-a410c1a592262eeaa ;;
    *) echo "bilinmeyen $et"; exit 1 ;;
  esac
  V=/root/destek-ortam/birlesik-k/veri-$3-$et-$TZE
  [ -e $V ] && { echo "$V zaten var"; exit 1; }
  mkdir -p $V/backups && cp -a $KAYNAK $V/data || exit 1
  O=$B/hiz-$3-$et-$TZE
  BK=0; while awk -v l="$(cut -d' ' -f1 /proc/loadavg)" 'BEGIN{ exit !(l > 2) }' && [ $BK -lt 600 ]; do sleep 15; BK=$((BK + 15)); done
  L=$(cut -d' ' -f1 /proc/loadavg)
  echo "=== $et · $(date -u +%H:%M:%S) · yük bekleme $BK sn · yük $(cut -d' ' -f1-3 /proc/loadavg) · $(awk -v l="$L" 'BEGIN{ print (l > 2 ? "GEÇERSİZ (yük > 2)" : "GEÇERLİ") }')"
  TZ=$TZV TMPDIR=/root/destek-ortam/birlesik-k/tmp timeout -k 5 1500 node --disable-warning=ExperimentalWarning $B/olc-k.mjs $KOD "$V" $O.json > $O.log 2>&1; echo "çıkış $?"
  grep -v "^\s*$" $O.log | cut -c1-300 | head -40
  echo "--- sonda yük $(cut -d' ' -f1-3 /proc/loadavg)"
  rm -rf "$V"
done
echo "=== bitti $(date -u +%H:%M:%S) · $(cat /proc/loadavg)"
