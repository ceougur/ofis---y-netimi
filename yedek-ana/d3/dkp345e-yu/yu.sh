# Ana oturum: dk-p345e YÜKSEK-A / YÜKSEK-C yeniden üretimi (yeni = t253-p345e, eski = t253-p345d); dar kontrolün n-matris.mjs betiği, yalnız ilgili hücreler, ikinci devir yok
D=/root/destek-ortam/ana-yedek/yedek-ana/d3/dkp345e-yu
for z in UTC Europe/Istanbul; do zz=${z//\//-}
  for v in yeni eski; do R=/root/destek-ortam/ana-yk/p345e; [ $v = eski ] && R=/root/destek-ortam/ana-yk/p345e-eski
    (cd $D && SADECE=N31,N38,N45,N47,N48,N49,N52,N53 IKINCI=0 ROOT=$R TZ=$z TMPDIR=$D/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 timeout -k 5 1200 node $D/n-matris.mjs > $D/out/n-$v-$zz.json 2> $D/out/n-$v-$zz.err); echo "n $v $zz çıkış $? $(date -u +%H:%M)" >> $D/out/durum.txt
  done
done
echo BİTTİ >> $D/out/durum.txt
