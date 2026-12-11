#!/bin/bash
# 2.5.2 BM-1M-SONUC — 100 BİN SATIRDA DEVRİN BELLEĞİ (ana oturum; 11.12.2026). 1 M devir ölçümü 12 GB bellek korumasına takıldı (devir bitmedi); kullanıcıya sorulacak
# fren sorusunun dayanağı için aynı aday kodla (1289379b6) 100 bin satırda devir yolunun EN YÜKSEK belleği ölçülür. Betik: birleşik ağacın hız kabulündeki D betiği AYNEN
# (yedek-ana/d2/birlesik/hiz/olc-birlesik-d.mjs: taslak sil → 72 ay KDV mahsubu → ön izleme → kuru koşu → ön izleme → takaslı devir → yeni yıl okumaları → Devri Yenile).
# Taze 100 bin kopyası DİSKTE (/root/destek-ortam/olc-1m/c100), koşudan sonra TAM yolla silinir. Özel ölçüm kilidi; başta yük ≤ 1 beklenir (en çok 10 dk), > 2 GEÇERSİZ (ders 52).
# Bellek: 2 sn'de bir bellek grubunun anonim belleği (total_rss) + node sürecinin VmRSS / VmHWM; her çıktı satırı geliş anıyla damgalanır (aşamanın en yüksek belleği için).
# KORUMA: grup rss 12.000 MB'yi aşarsa YALNIZ ölçülen node süreci kimliğiyle durdurulur (olc-1m.sh'deki grup sinyali timeout'un kendi süreç grubuna ulaşmadı — 10:01 dersi).
O=/root/destek-ortam/ana-yedek/yedek-ana/d2/olc-1m; V=/root/destek-ortam/olc-1m/c100; R=/root/destek-ortam/ana-yk/aday; KAYNAK=/root/destek-ortam/temiz-100k/data
P=$O/olc-birlesik-d.mjs; L=/root/destek-ortam/olcum.lock; SINIR_MB=12000
export HUKUK_LICENSE_URL=http://127.0.0.1:9
CG=/sys/fs/cgroup/memory$(grep ':memory:' /proc/self/cgroup | cut -d: -f3)
rssmb() { echo $(( $(grep '^total_rss ' $CG/memory.stat | cut -d' ' -f2) / 1048576 )); }
mkdir -p $O || exit 1
[ "$(git -C $R rev-parse --short=9 HEAD)" = 1289379b6 ] || { echo "aday ağacı beklenen commit değil" >> $O/bellek-100k.txt; exit 1; }
cp /root/destek-ortam/ana-yedek/yedek-ana/d2/birlesik/hiz/olc-birlesik-d.mjs $P || exit 1
rm -rf $V && mkdir -p $V/backups && cp -a $KAYNAK $V/data && sync || exit 1
exec 9>>$L
flock -x -w 3600 9 || { echo "ÖLÇÜLMEDİ — kilit alınamadı" >> $O/bellek-100k.txt; exit 3; }
for n in $(seq 1 40); do awk '{exit !($1 > 1.0)}' /proc/loadavg || break; sleep 15; done
ONC=$(cut -d' ' -f1 /proc/loadavg)
echo "=== 100 bin devir belleği · $(date -u +%H:%M:%S) · başta yük $ONC · $(awk -v y="$ONC" 'BEGIN{print (y > 2.0) ? "GEÇERSİZ" : "GEÇERLİ"}') · taban grup rss $(rssmb) MB · betik sha $(sha256sum $P | cut -c1-12)" >> $O/bellek-100k.txt
: > $O/bellek-100k-seri.txt
( cd $R && OLCUM_PAROLA=$(openssl rand -hex 16) TZ=Europe/Istanbul TMPDIR=/root/destek-ortam/tmp-1m exec node --disable-warning=ExperimentalWarning $P $R $V $O/bellek-100k.json ) > $O/bellek-100k.out 2>&1 &
NP=$!
EN=0; ENT=""; T0=$(date +%s)
while kill -0 $NP 2>/dev/null; do
  r=$(rssmb); h=$(awk '/^VmHWM/{print int($2/1024)}' /proc/$NP/status 2>/dev/null); v=$(awk '/^VmRSS/{print int($2/1024)}' /proc/$NP/status 2>/dev/null)
  echo "$(date -u +%H:%M:%S) grup_rss_MB $r node_VmRSS_MB $v node_VmHWM_MB $h" >> $O/bellek-100k-seri.txt
  [ "$r" -gt "$EN" ] && { EN=$r; ENT=$(date -u +%H:%M:%S); }
  if [ "$r" -gt $SINIR_MB ]; then echo "BELLEK KORUMASI $(date -u +%H:%M:%S): grup rss $r MB — node $NP durduruluyor" >> $O/bellek-100k.txt; kill -TERM $NP; sleep 5; kill -KILL $NP 2>/dev/null; fi
  [ $(( $(date +%s) - T0 )) -gt 1800 ] && { echo "SÜRE SINIRI 1800 sn — node $NP durduruluyor" >> $O/bellek-100k.txt; kill -TERM $NP; sleep 5; kill -KILL $NP 2>/dev/null; }
  sleep 2
done
wait $NP; RC=$?
HWM=$(awk '{print $7}' $O/bellek-100k-seri.txt | sort -n | tail -1)
echo "çıkış $RC · süre $(( $(date +%s) - T0 )) sn · en yüksek grup rss $EN MB ($ENT) · node VmHWM son okunan $HWM MB · sonda yük $(cut -d' ' -f1-3 /proc/loadavg)" >> $O/bellek-100k.txt
grep -v '^\s*$' $O/bellek-100k.out | cut -c1-200 | sed 's/^/    /' >> $O/bellek-100k.txt
rm -rf $V
exit $RC
