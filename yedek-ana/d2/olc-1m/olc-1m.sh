#!/bin/bash
# 2.5.2 BM-UD4586-PLAN (4) / BM-1M-EKSIK — 1 M satır devir ölçümü (S-HIZ20-1 = B: bütçe 10 dk). Kullanım: olc-1m.sh <kopya|hazirla|devir|yenile>
# kopya  : P = n-1000000 kopyası (yalnız disk)
# hazirla: test/devir-hiz-hazirlik.mjs P/data (001; taslak sil, 72 ay KDV mahsubu, ön izlemede DURDURUR yok denetimi) — YÜK (yuk-kilit.sh, paylaşılan kilit)
# devir  : A = P kopyası; ÖZEL kilitle test/devir-hiz-olcum.mjs A/data K bugün 001 devir (URETIM=1) — toplamMs ≤ 600.000 (ders 52: yük ≤ 2 başta / sonda)
# yenile : B = P kopyası; ÖZEL kilitle test/fixtures/d4c3-hiz-olcum.mjs <aday> B K bugün 001 1 — 'yenileButce10dk'
# Kod: aday ağacı 1289379b6. Veri programın kendi ürettiği 1 M (tools/kapi-olcum.mjs --hedef 1000000 --yalniz-kur; 001 834.652 para satırı).
O=/root/destek-ortam/olc-1m; S=/root/destek-ortam/kapi-olcum-1m/n-1000000; W=/root/destek-ortam/ana-yk/aday; L=/root/destek-ortam/olcum.lock
K=2026-12-31; G=2027-01-10
export HUKUK_LICENSE_URL=http://127.0.0.1:9 TZ=Europe/Istanbul TMPDIR=/root/destek-ortam/tmp-1m
CG=/sys/fs/cgroup/memory$(grep ':memory:' /proc/self/cgroup | cut -d: -f3)
durum() { echo "yük $(cut -d' ' -f1-3 /proc/loadavg); grup bellek $(( $(cat $CG/memory.usage_in_bytes) / 1048576 )) / $(( $(cat $CG/memory.limit_in_bytes) / 1048576 )) MB; disk boş $(df -h / | awk 'NR==2{print $4}')"; }
ozet() { echo "$(date -u +%H:%M:%S) $*" >> $O/ozet.txt; }
mkdir -p $O $TMPDIR || exit 1
[ "$(git -C $W rev-parse --short=9 HEAD)" = 1289379b6 ] || { ozet "aday ağacı beklenen commit değil"; exit 1; }
case "$1" in
  kopya)
    [ -e $O/p ] && { ozet "P zaten var"; exit 1; }
    cp -a $S $O/p || exit 1; ozet "P kopyası hazır ($(du -sh $O/p | cut -f1)); $(durum)";;
  hazirla)
    ozet "BAŞLA hazırlık 001; $(durum)"
    ( cd $W && YUK_KILIT_BEKLE=1200 bash /root/destek-ortam/yuk-kilit.sh timeout -k 10 3600 node --disable-warning=ExperimentalWarning test/devir-hiz-hazirlik.mjs $O/p/data $K $G ) > $O/hazirlik.out 2>&1
    r=$?; ozet "BİTTİ hazırlık çıkış $r; $(tail -3 $O/hazirlik.out | tr '\n' ' ' | cut -c1-400); $(durum)"; exit $r;;
  devir)
    [ -e $O/a ] && { ozet "A zaten var"; exit 1; }
    cp -a $O/p $O/a || exit 1
    ozet "BAŞLA ölçüm devir 001 (A); $(durum)"
    ( cd $W && URETIM=1 flock -x -w 600 $L timeout -k 10 3600 node --disable-warning=ExperimentalWarning test/devir-hiz-olcum.mjs $O/a/data $K $G 001 devir ) > $O/olcum-devir.out 2>&1
    r=$?; ozet "BİTTİ ölçüm devir çıkış $r; $(grep -o '"toplamMs":[0-9]*' $O/olcum-devir.out | tail -1); $(durum)"; exit $r;;
  yenile)
    [ -e $O/b ] && { ozet "B zaten var"; exit 1; }
    cp -a $O/p $O/b || exit 1
    ozet "BAŞLA ölçüm Devri Yenile 001 (B); $(durum)"
    ( cd $W && flock -x -w 600 $L timeout -k 10 5400 node --disable-warning=ExperimentalWarning test/fixtures/d4c3-hiz-olcum.mjs $W $O/b $K $G 001 1 ) > $O/olcum-yenile.out 2>&1
    r=$?; ozet "BİTTİ ölçüm Devri Yenile çıkış $r; $(grep -o '"yenileButce10dk":[^,}]*' $O/olcum-yenile.out | tail -1); $(durum)"; exit $r;;
  *) echo "kullanım: olc-1m.sh <kopya|hazirla|devir|yenile>"; exit 2;;
esac
