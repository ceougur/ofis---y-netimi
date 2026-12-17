# Ana oturum: dk-p345d YÜKSEK-1/2/3 yeniden üretimi (yeni = t253-p345d, eski = t253-p345c kopyası, v252 = v2.5.2)
D=/root/destek-ortam/ana-yedek/yedek-ana/d3/dkp345d-yu; mkdir -p $D/out $D/tmp
Y=/root/destek-ortam/ana-yk/p345d; E=/root/destek-ortam/ana-yk/p345d-eski; V=/root/destek-ortam/ana-yk/v252
k() { ( cd $D && TZ=$1 TMPDIR=$D/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 timeout -k 5 600 "${@:2}" ); }
for z in UTC Europe/Istanbul; do zz=${z//\//-}
  for s in 6 8 10; do for v in yeni eski; do R=$Y; [ $v = eski ] && R=$E
    ROOT=$R k $z node $D/senaryo-$s.mjs > $D/out/s$s-$v-$zz.json 2> $D/out/s$s-$v-$zz.err; echo "s$s $v $zz çıkış $?" >> $D/out/durum.txt; done; done
  ROOT=$V k $z node $D/senaryo-12a.mjs > $D/out/s12a-$zz.json 2> $D/out/s12a-$zz.err; echo "s12a $zz çıkış $?" >> $D/out/durum.txt
  for v in yeni eski; do R=$Y; [ $v = eski ] && R=$E
    ROOT=$R KAYNAK=$D/out/s12a-$zz.json k $z node $D/senaryo-12c.mjs > $D/out/s12c-$v-$zz.json 2> $D/out/s12c-$v-$zz.err; echo "s12c $v $zz çıkış $?" >> $D/out/durum.txt; done
done
echo BİTTİ >> $D/out/durum.txt
