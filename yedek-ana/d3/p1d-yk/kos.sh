#!/bin/bash
# P1d ana oturum yeniden koşusu (t253-p1d = 42d898a4d); eski: t253-p1d-taban (ana-yk/p1c) ve t253-p1c-taban + yeni test
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/p1d-yk
export HUKUK_LICENSE_URL=http://127.0.0.1:9
Y=/root/destek-ortam/ana-yk/p1d
LISTE=$(tr '\n' ' ' < $O/liste.txt)
for tz in UTC Europe/Istanbul; do
  n=$(echo $tz | tr / -); T=/tmp/claude-0/s/464153500745/scratchpad/tmp-p1dyk-$n; mkdir -p $T
  (cd $Y && TZ=$tz TMPDIR=$T bash /root/destek-ortam/yuk-kilit.sh node --test $LISTE > $O/yeni-$n.out 2>&1; echo "çıkış $?" >> $O/yeni-$n.out)
done
for w in p1c p1c-taban; do
  E=/root/destek-ortam/ana-yk/$w
  cp $Y/test/p1d-kilit-kalkar-kayit-253.test.mjs $E/test/
  for tz in UTC Europe/Istanbul; do
    n=$(echo $tz | tr / -); T=/tmp/claude-0/s/464153500745/scratchpad/tmp-p1dyk-$n
    (cd $E && TZ=$tz TMPDIR=$T bash /root/destek-ortam/yuk-kilit.sh node --test test/p1d-kilit-kalkar-kayit-253.test.mjs > $O/eski-$w-$n.out 2>&1; echo "çıkış $?" >> $O/eski-$w-$n.out)
  done
  rm -f $E/test/p1d-kilit-kalkar-kayit-253.test.mjs
done
(cd $Y && TZ=UTC bash /root/destek-ortam/yuk-kilit.sh node test/bagimsiz/cari/kos.mjs --yapim-asamasi-yaz > $O/yapim-utc.out 2>&1; echo "çıkış $?" >> $O/yapim-utc.out)
echo BITTI > $O/bitti
