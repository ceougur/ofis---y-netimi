#!/bin/bash
# 2.5.3 KB-1 (cari kâhini bakım 41) ana oturum yeniden koşusu (ders 16): kendi kopyam /root/destek-ortam/ana-yk/kb1 = 36a812c1d (claude/ajan-253-kb1 ucu).
# Öz test iki TZ; G3 (eski kâhin t253-taban = /root/destek-ortam/ana-yk/p0-eski); yeni mutantlar 443 + 470–481 İSTANBUL'da (ajan yalnız UTC koştu); eski kâhin kırmızısı
# (değişen / yeni 20 elle senaryo, iki TZ; nedeni çıktıdan okunur — ders 38). Araçlar ajanın kb1-arac'ı (kâhinin kendi aracı; program değeri taşımaz).
# Kullanım: bash yuk-kilit.sh bash kos-kb1.sh
K=/root/destek-ortam/ana-yk/kb1; E=/root/destek-ortam/ana-yk/p0-eski
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/kb1
A=$K/docs/kanit/2026-12-12/kb1-arac
TD=/root/destek-ortam/ana-yk/tmp-kb1; mkdir -p "$TD" "$O"
kos() { local k=$1 ad=$2 tz=$3; shift 3
  ( cd "$k" && TMPDIR=$TD TZ=$tz node tools/kanit.mjs kos "$ad" -- "$@" ) > "$O/$ad.out" 2>&1
  local c=$?; echo "$(date -u +%H:%M:%S) $ad TZ=$tz çıkış $c" >> "$O/ozet.txt"; cp -f "$k"/docs/kanit/*/"$ad".* "$O/" 2>/dev/null; return 0; }
[ "$(git -C $K rev-parse HEAD)" = "36a812c1d2c4466e8b731bb59e6f6ab06134263c" ] || { echo "kb1 HEAD beklenen değil" >> $O/ozet.txt; exit 1; }
[ "$(git -C $E rev-parse HEAD)" = "$(git -C $K rev-parse t253-taban)" ] || { echo "eski HEAD t253-taban değil" >> $O/ozet.txt; exit 1; }
echo "$(date -u +%H:%M:%S) BAŞLA yük $(cut -d' ' -f1-3 /proc/loadavg)" >> $O/ozet.txt
for tz in UTC Europe/Istanbul; do t=${tz##*/}
  ( cd $E/test/bagimsiz/cari && TZ=$tz python3 -I -B $A/tek.py /root/destek-ortam/ana-yk/kb1/test/bagimsiz/cari/senaryolar/d82-c5c-fazla-odeme-taksitli-fatura-iadesi.json,/root/destek-ortam/ana-yk/kb1/test/bagimsiz/cari/senaryolar/d94-c5c-ks38-2-kilit-geri-sonra-ileri.json,/root/destek-ortam/ana-yk/kb1/test/bagimsiz/cari/senaryolar/k40-02-c5c-c7b-kilitsiz-iade-15-01.json,/root/destek-ortam/ana-yk/kb1/test/bagimsiz/cari/senaryolar/k40-03-c5c-c7b-kilitsiz-iade-15-02.json,/root/destek-ortam/ana-yk/kb1/test/bagimsiz/cari/senaryolar/k40-04-c5c-c7b-kilitsiz-iade-15-03.json,/root/destek-ortam/ana-yk/kb1/test/bagimsiz/cari/senaryolar/k40-05-c5c-kilitten-sonra-iade-15-01.json,/root/destek-ortam/ana-yk/kb1/test/bagimsiz/cari/senaryolar/k40-06-c5c-kilitten-sonra-iade-15-02.json,/root/destek-ortam/ana-yk/kb1/test/bagimsiz/cari/senaryolar/k40-07-c5c-kilitten-sonra-iade-15-03.json,/root/destek-ortam/ana-yk/kb1/test/bagimsiz/cari/senaryolar/k40-08-c5c-kilitten-sonra-iade-15-04.json,/root/destek-ortam/ana-yk/kb1/test/bagimsiz/cari/senaryolar/k40-22-c5c-s-dkud4586e-1-iki-iade-ilki-iptal-15-02.json,/root/destek-ortam/ana-yk/kb1/test/bagimsiz/cari/senaryolar/k40-23-c5c-s-dkud4586e-1-iki-iade-ilki-iptal-15-03.json,/root/destek-ortam/ana-yk/kb1/test/bagimsiz/cari/senaryolar/k40-24-c5c-1-6-adayi-iadeden-sonra-bagsiz-tahsilat-kilit-kalkar.json,/root/destek-ortam/ana-yk/kb1/test/bagimsiz/cari/senaryolar/k41-01-c5c-s-dkud4586e-1-iki-iade-kilit-kaldir-yeniden-02-02.json,/root/destek-ortam/ana-yk/kb1/test/bagimsiz/cari/senaryolar/k41-02-c5c-s-fark251-1-kart-tahsilati-silinir-02-02.json,/root/destek-ortam/ana-yk/kb1/test/bagimsiz/cari/senaryolar/k41-03-c5c-s-fark251-1-kilit-kaldir-tahsilat-sil-yeniden-02-02.json,/root/destek-ortam/ana-yk/kb1/test/bagimsiz/cari/senaryolar/k41-04-c5c-s-fark251-1-kilit-geri-al-ileri-al-02-03.json,/root/destek-ortam/ana-yk/kb1/test/bagimsiz/cari/senaryolar/k41-05-c5c-e6-d-kendi-kart-tahsilati-kilitli-02-04.json,/root/destek-ortam/ana-yk/kb1/test/bagimsiz/cari/senaryolar/k41-06-c5c-e6-d-kendi-kart-tahsilati-kilitsiz-02-04.json,/root/destek-ortam/ana-yk/kb1/test/bagimsiz/cari/senaryolar/k41-07-c5c-ks39-1-kilit-geri-sonra-tahsilat-ile-iade-arasina.json,/root/destek-ortam/ana-yk/kb1/test/bagimsiz/cari/senaryolar/k41-08-c5c-y41-1-kayit-tek-kaynak-bagsiz-sonra-tam-iade-kilit-kalkar.json > $O/eski-kirmizi-$t.txt 2>&1; echo "$(date -u +%H:%M:%S) eski-kirmizi $tz çıkış $?" >> $O/ozet.txt )
done
( cd $K && TZ=UTC python3 -I -B $A/g3.py $E/test/bagimsiz/cari test/bagimsiz/cari > $O/g3.json 2> $O/g3.err; echo "$(date -u +%H:%M:%S) g3 çıkış $?" >> $O/ozet.txt
  python3 -I -B $A/g3-sinif.py $O/g3.json > $O/g3-sinif.txt 2>&1; echo "$(date -u +%H:%M:%S) g3-sinif çıkış $?" >> $O/ozet.txt )
kos $K kb1-oz-utc UTC python3 -I -B test/bagimsiz/cari/oz-test.py
kos $K kb1-oz-ist Europe/Istanbul python3 -I -B test/bagimsiz/cari/oz-test.py
( cd $K && TZ=Europe/Istanbul timeout -k 5 3000 python3 -I -B $A/yasayan-yeniden.py test/bagimsiz/cari 443,470,471,472,473,474,475,476,477,478,479,480,481 > $O/mut-yeni-ist.txt 2>&1; echo "$(date -u +%H:%M:%S) mut-yeni-ist çıkış $?" >> $O/ozet.txt )
echo "$(date -u +%H:%M:%S) BİTTİ yük $(cut -d' ' -f1-3 /proc/loadavg)" >> $O/ozet.txt
