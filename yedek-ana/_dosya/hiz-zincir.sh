#!/bin/bash
# 2.5.2 ana oturum — D4a2345 hız parçalarını TEK özel kilit altında sırayla koşar (dinlenmeli kilit). Kilit doluysa ya da 1 dk yük > 2 ise
# HİÇ başlamaz (çıkış 7 / 8; süreli işte bekleme yok — ders 50). Her çağrı ≤ ~25 dk olacak biçimde parça verilir (ajanların paylaşılan kilit
# beklemesi -w 3600 — uzun tutulursa onların koşusu düşer). Kullanım: bash hiz-zincir.sh HA HB   (HV kilitsiz yüktür, BURADA koşulmaz)
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
O=$SP/k252-d4a2345/hiz
mkdir -p $O
exec 9>"$SP/olcum.lock"
# 23:3x: özel kilit GÖRÜNÜR biçimde beklenir (flock -x -w; kibar sarıcılar yol verir — ders 50: sıra flock ile). Kilit alınınca kilitli yükler durur;
# her parça kendi 90 sn dinlenmesini yapar (kose-hiz.sh kilit()); zincir başında 90 sn + gerekirse 120 sn, yük yine > 2 ise ölçülmez (çıkış 8).
echo "$(date -u +%H:%M:%S) ZİNCİR $*: özel kilit bekleniyor (en çok ${BEKLE:-2400} sn) · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> $O/ADIMLAR.txt
flock -x -w ${BEKLE:-2400} 9 || { echo "$(date -u +%H:%M:%S) ZİNCİR $*: özel kilit ${BEKLE:-2400} sn içinde alınamadı — BAŞLAMADI" >> $O/ADIMLAR.txt; exit 7; }
sleep 90
awk '{exit !($1 <= 2.0)}' /proc/loadavg || sleep 120
awk '{exit !($1 <= 2.0)}' /proc/loadavg || { echo "$(date -u +%H:%M:%S) ZİNCİR $*: kilit altında yük $(cut -d' ' -f1-3 /proc/loadavg) > 2 — ÖLÇÜLMEDİ" >> $O/ADIMLAR.txt; exit 8; }
echo "$(date -u +%H:%M:%S) ZİNCİR $* başladı (özel kilit tek sefer) · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> $O/ADIMLAR.txt
for p in "$@"; do
  [ "$p" = HV ] && { echo "HV burada koşulmaz" >> $O/ADIMLAR.txt; continue; }
  OLCUM_KILIT_TUTULU=1 bash $SP/k252-d4a2345/kose-hiz.sh $p
done
echo "$(date -u +%H:%M:%S) ZİNCİR $* bitti" >> $O/ADIMLAR.txt
