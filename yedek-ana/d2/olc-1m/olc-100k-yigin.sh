#!/bin/bash
# 2.5.2 S-1M-1 DAYANAĞI — MÜŞTERİ BİLGİSAYARI KÖR NOKTASI (ana oturum; 11.12.2026). Program Node'a yığın sınırı vermez (depoda max-old-space-size yok); Node
# sınırı makinenin belleğinden hesaplar (bu kapsayıcıda 16 GB → 8.240 MB). Müşterinin 8 GB'lık bilgisayarında sınır daha düşük olur. 100 bin satırlık devir
# yolu (olc-100k-bellek.sh AYNEN) yığın sınırı verilerek koşulur: kullanım bash olc-100k-yigin.sh <MB> (2048 → sınır 2.096 MB; 4096 → 4.144 MB — 11.12 10:3x ölçüldü).
# Soru: devir bu sınırla BİTİYOR mu (çıkış 0, durdurur [], Mutabakat kırmızı [])? Yığın taşarsa Node 'JavaScript heap out of memory' ile düşer (çıktıda okunur).
YIGIN=${1:?yığın MB (2048 / 4096)}
O=/root/destek-ortam/ana-yedek/yedek-ana/d2/olc-1m; V=/root/destek-ortam/olc-1m/c100; R=/root/destek-ortam/ana-yk/aday; KAYNAK=/root/destek-ortam/temiz-100k/data
P=$O/olc-birlesik-d.mjs; L=/root/destek-ortam/olcum.lock; SINIR_MB=12000
export HUKUK_LICENSE_URL=http://127.0.0.1:9
CG=/sys/fs/cgroup/memory$(grep ':memory:' /proc/self/cgroup | cut -d: -f3)
rssmb() { echo $(( $(grep '^total_rss ' $CG/memory.stat | cut -d' ' -f2) / 1048576 )); }
mkdir -p $O || exit 1
[ "$(git -C $R rev-parse --short=9 HEAD)" = 1289379b6 ] || { echo "aday ağacı beklenen commit değil" >> $O/bellek-100k-y$YIGIN.txt; exit 1; }
cp /root/destek-ortam/ana-yedek/yedek-ana/d2/birlesik/hiz/olc-birlesik-d.mjs $P || exit 1
rm -rf $V && mkdir -p $V/backups && cp -a $KAYNAK $V/data && sync || exit 1
exec 9>>$L
flock -x -w 3600 9 || { echo "ÖLÇÜLMEDİ — kilit alınamadı" >> $O/bellek-100k-y$YIGIN.txt; exit 3; }
for n in $(seq 1 40); do awk '{exit !($1 > 1.0)}' /proc/loadavg || break; sleep 15; done
ONC=$(cut -d' ' -f1 /proc/loadavg)
echo "=== 100 bin devir belleği — YIĞIN SINIRI $YIGIN MB · $(date -u +%H:%M:%S) · başta yük $ONC · $(awk -v y="$ONC" 'BEGIN{print (y > 2.0) ? "GEÇERSİZ" : "GEÇERLİ"}') · taban grup rss $(rssmb) MB · betik sha $(sha256sum $P | cut -c1-12)" >> $O/bellek-100k-y$YIGIN.txt
: > $O/bellek-100k-y$YIGIN-seri.txt
( cd $R && OLCUM_PAROLA=$(openssl rand -hex 16) TZ=Europe/Istanbul TMPDIR=/root/destek-ortam/tmp-1m exec node --max-old-space-size=$YIGIN --disable-warning=ExperimentalWarning $P $R $V $O/bellek-100k-y$YIGIN.json ) > $O/bellek-100k-y$YIGIN.out 2>&1 &
NP=$!
EN=0; ENT=""; T0=$(date +%s)
while kill -0 $NP 2>/dev/null; do
  r=$(rssmb); h=$(awk '/^VmHWM/{print int($2/1024)}' /proc/$NP/status 2>/dev/null); v=$(awk '/^VmRSS/{print int($2/1024)}' /proc/$NP/status 2>/dev/null)
  echo "$(date -u +%H:%M:%S) grup_rss_MB $r node_VmRSS_MB $v node_VmHWM_MB $h" >> $O/bellek-100k-y$YIGIN-seri.txt
  [ "$r" -gt "$EN" ] && { EN=$r; ENT=$(date -u +%H:%M:%S); }
  if [ "$r" -gt $SINIR_MB ]; then echo "BELLEK KORUMASI $(date -u +%H:%M:%S): grup rss $r MB — node $NP durduruluyor" >> $O/bellek-100k-y$YIGIN.txt; kill -TERM $NP; sleep 5; kill -KILL $NP 2>/dev/null; fi
  [ $(( $(date +%s) - T0 )) -gt 1800 ] && { echo "SÜRE SINIRI 1800 sn — node $NP durduruluyor" >> $O/bellek-100k-y$YIGIN.txt; kill -TERM $NP; sleep 5; kill -KILL $NP 2>/dev/null; }
  sleep 2
done
wait $NP; RC=$?
HWM=$(awk '{print $7}' $O/bellek-100k-y$YIGIN-seri.txt | sort -n | tail -1)
echo "çıkış $RC · süre $(( $(date +%s) - T0 )) sn · en yüksek grup rss $EN MB ($ENT) · node VmHWM son okunan $HWM MB · sonda yük $(cut -d' ' -f1-3 /proc/loadavg)" >> $O/bellek-100k-y$YIGIN.txt
grep -v '^\s*$' $O/bellek-100k-y$YIGIN.out | cut -c1-200 | sed 's/^/    /' >> $O/bellek-100k-y$YIGIN.txt
rm -rf $V
exit $RC
