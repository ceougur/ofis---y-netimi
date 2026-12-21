#!/bin/bash
# 2.5.3 dk-p1 bulgularının AKAN SAATLE yeniden üretimi (ders 13 / 14: ajanın betikleri sunucu saatini SABİT tutuyordu — fixed: true; kâhin ve gerçek kurulum saati akar).
# Betikler ajanınkinin AYNISI, yalnız 'fixed: true' → 'fixed: false' (sed). Ağaçlar: c030 = ana-yk/p1b-taban, p1e = ana-yk/p1e-b, a = ana-yk/p1e-a. TZ argümanla.
Y=/root/destek-ortam/ana-yedek/yedek-ana/d3/dk-p1-yu/akan; D=/root/destek-ortam/ana-yk
export HUKUK_LICENSE_URL=http://127.0.0.1:9
tz=${1:-UTC}; t=$(echo $tz | tr / -)
yaz() { echo "$(date -u +%H:%M:%S) $*" >> $Y/ozet.txt; }
yaz "BAŞLA $tz yük $(cut -d' ' -f1-3 /proc/loadavg)"
for ag in c030:p1b-taban p1e:p1e-b a:p1e-a; do ad=${ag%%:*}; w=$D/${ag#*:}; T=$D/tmp-dkak-$ad-$t; mkdir -p $T
  for b in gecikmis kapsayan kapali hucre; do
    ( cd $Y && TZ=$tz TMPDIR=$T timeout 900 bash /root/destek-ortam/yuk-kilit.sh node $b.mjs $w > $Y/$b-$ad-$t.json 2> $Y/$b-$ad-$t.err ); yaz "$b $ad $tz çıkış $?"; done
  ( cd $Y && TZ=$tz TMPDIR=$T ILK_VADE=2027-02-01 OKU_ZAMAN=2027-03-02T10:00:00+03:00 timeout 900 bash /root/destek-ortam/yuk-kilit.sh node kapsayan.mjs $w > $Y/kapsayan-k4202-$ad-$t.json 2> $Y/kapsayan-k4202-$ad-$t.err ); yaz "kapsayan-k4202 $ad $tz çıkış $?"
  ( cd $Y && TZ=$tz TMPDIR=$T timeout 900 bash /root/destek-ortam/yuk-kilit.sh node goc.mjs $w $w yerli > $Y/goc-yerli-$ad-$t.json 2> $Y/goc-yerli-$ad-$t.err ); yaz "goc yerli $ad $tz çıkış $?"
  rm -rf $T; done
yaz "BİTTİ $tz yük $(cut -d' ' -f1-3 /proc/loadavg)"; echo BITTI > $Y/bitti-$t
