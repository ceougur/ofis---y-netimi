# P345d yeniden koşu 3: kos2'de kopya verilmediği için koşmayan 4 e2e (ESKI = t253-p345c kopyası, D5_V251 = v2.5.1 kökü)
. /root/destek-ortam/ana-yedek/yedek-ana/d3/p345d/ortak.sh
E=/root/destek-ortam/ana-yk/p345d-eski; V=/root/destek-ortam/ana-yk/v251-kok
for f in senaryo-d5-v251-devir-252 senaryo-d5t2-devirsiz senaryo-d5t2-v251 senaryo-d5t3-v251; do
  (cd $Y && ESKI=$E D5_V251=$V LANG=tr_TR.UTF-8 TZ=Europe/Istanbul timeout 1200 node --disable-warning=ExperimentalWarning test/e2e/$f.mjs > $O/e2e3-$f.out 2>&1); echo "$(date -u +%H:%M:%S) e2e3 $f IST çıkış $? · $(tail -2 $O/e2e3-$f.out | tr '\n' ' ' | cut -c1-160)" >> $S
done
echo "$(date -u +%H:%M:%S) KOS3 BİTTİ" >> $S
