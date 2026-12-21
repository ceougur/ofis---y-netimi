#!/bin/bash
# 2.5.3 dk-p1 bulgularının ANA OTURUM yeniden üretimi (ders 16; prensip: dar kontrol bulguları yeniden üretilir). Ajanın betikleri AYNEN (kopya), ağaçlar ana oturumun:
# c030 = ana-yk/p1b-taban (sunucu c030d1351), p1e = ana-yk/p1e-b (sunucu t253-p1e), a = ana-yk/p1e-a (aday: madde 2 geri). İki TZ.
Y=/root/destek-ortam/ana-yedek/yedek-ana/d3/dk-p1-yu; D=/root/destek-ortam/ana-yk
export HUKUK_LICENSE_URL=http://127.0.0.1:9
yaz() { echo "$(date -u +%H:%M:%S) $*" >> $Y/ozet.txt; }
yaz "BAŞLA yük $(cut -d' ' -f1-3 /proc/loadavg)"
for tz in UTC Europe/Istanbul; do t=$(echo $tz | tr / -)
  for ag in c030:p1b-taban p1e:p1e-b a:p1e-a; do ad=${ag%%:*}; w=$D/${ag#*:}; T=$D/tmp-dkyu-$ad-$t; mkdir -p $T
    for b in gecikmis kapsayan kapali hucre; do
      ( cd $Y && TZ=$tz TMPDIR=$T timeout 900 bash /root/destek-ortam/yuk-kilit.sh node $b.mjs $w > $Y/$b-$ad-$t.json 2> $Y/$b-$ad-$t.err ); yaz "$b $ad $tz çıkış $?"; done
    ( cd $Y && TZ=$tz TMPDIR=$T timeout 900 bash /root/destek-ortam/yuk-kilit.sh node goc.mjs $w $w yerli > $Y/goc-yerli-$ad-$t.json 2> $Y/goc-yerli-$ad-$t.err ); yaz "goc yerli $ad $tz çıkış $?"
    if [ $ad = c030 ]; then ( cd $Y && TZ=$tz TMPDIR=$T OKU_ZAMAN=2027-02-20T10:00:00+03:00 timeout 900 bash /root/destek-ortam/yuk-kilit.sh node kapsayan.mjs $w > $Y/kapsayan2002-$ad-$t.json 2>&1 ); fi
    if [ $ad != c030 ]; then ( cd $Y && TZ=$tz TMPDIR=$T OKU_ZAMAN=2027-02-20T10:00:00+03:00 timeout 900 bash /root/destek-ortam/yuk-kilit.sh node kapsayan.mjs $w > $Y/kapsayan2002-$ad-$t.json 2>&1 ); fi
    rm -rf $T; done; done
yaz "BİTTİ yük $(cut -d' ' -f1-3 /proc/loadavg)"; echo BITTI > $Y/bitti
