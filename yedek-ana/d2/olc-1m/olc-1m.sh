#!/bin/bash
# 2.5.2 BM-UD4586-PLAN (4) / BM-1M-EKSIK — 1 M satır devir ölçümü (S-HIZ20-1 = B: bütçe 10 dk). Kullanım: olc-1m.sh <kopya|hazirla|devir|yenile>
# kopya  : P = n-1000000 kopyası (yalnız disk)
# hazirla: test/devir-hiz-hazirlik.mjs P/data (001; taslak sil, 72 ay KDV mahsubu, ön izlemede DURDURUR yok denetimi) — TEK BAŞINA (11.12 07:51: tohumlarla
#          birlikteyken 4 dk'da 6,3 GB'a çıkıp bellek grubunu doldurdu; ana oturum durdurdu — D BM-1M-BELLEK)
# devir  : A = P kopyası; ÖZEL kilitle test/devir-hiz-olcum.mjs A/data K bugün 001 devir (URETIM=1) — toplamMs ≤ 600.000 (ders 52: yük ≤ 2 başta / sonda)
# yenile : B = P kopyası; ÖZEL kilitle test/fixtures/d4c3-hiz-olcum.mjs <aday> B K bugün 001 1 — 'yenileButce10dk'
# BELLEK KORUMASI (BM-ORTAM-OOM dersi): iş kendi süreç grubunda (setsid) koşar; 5 sn'de bir grubun rss'i ve kullanımı örneklenir (en yüksekler özete);
#   grup rss'i SINIR_MB'yi aşarsa YALNIZ bu işin süreç grubu durdurulur (kill -- -<pgid>; joker / pkill YOK) ve özete 'BELLEK KORUMASI' yazılır.
# Kod: aday ağacı 1289379b6. Veri programın kendi ürettiği 1 M (tools/kapi-olcum.mjs --hedef 1000000 --yalniz-kur; 001 834.652 para satırı).
O=/root/destek-ortam/olc-1m; S=/root/destek-ortam/kapi-olcum-1m/n-1000000; W=/root/destek-ortam/ana-yk/aday; L=/root/destek-ortam/olcum.lock
K=2026-12-31; G=2027-01-10; SINIR_MB=${SINIR_MB:-12000}
export HUKUK_LICENSE_URL=http://127.0.0.1:9 TZ=Europe/Istanbul TMPDIR=/root/destek-ortam/tmp-1m
# Ölçüm verisinin yönetici parolası üreticinin kendi kaynağından okunur (bu betiğe / depoya YAZILMAZ — devir-hiz-hazirlik.mjs başlığı).
export OLCUM_PAROLA="$(sed -n 's/^const PASS = "\(.*\)";$/\1/p' $W/tools/kapi-olcum.mjs)"
[ -n "$OLCUM_PAROLA" ] || { echo "ölçüm parolası okunamadı"; exit 1; }
CG=/sys/fs/cgroup/memory$(grep ':memory:' /proc/self/cgroup | cut -d: -f3)
rssmb() { echo $(( $(grep '^total_rss ' $CG/memory.stat | cut -d' ' -f2) / 1048576 )); }
kullmb() { echo $(( $(cat $CG/memory.usage_in_bytes) / 1048576 )); }
durum() { echo "yük $(cut -d' ' -f1-3 /proc/loadavg); grup bellek $(kullmb) / $(( $(cat $CG/memory.limit_in_bytes) / 1048576 )) MB (rss $(rssmb)); disk boş $(df -h / | awk 'NR==2{print $4}')"; }
ozet() { echo "$(date -u +%H:%M:%S) $*" >> $O/ozet.txt; }
# kos <çıktı dosyası> <komut…> — kendi süreç grubunda, bellek örneklemeli; çıkış kodu döner; ENRSS / ENKUL / KORUMA değişkenlerini doldurur.
kos() {
  local out=$1; shift
  setsid "$@" > "$out" 2>&1 &
  local pid=$! r u
  ENRSS=0; ENKUL=0; KORUMA=0
  while kill -0 $pid 2>/dev/null; do
    r=$(rssmb); u=$(kullmb)
    [ $r -gt $ENRSS ] && ENRSS=$r
    [ $u -gt $ENKUL ] && ENKUL=$u
    if [ $r -gt $SINIR_MB ] && [ $KORUMA = 0 ]; then
      KORUMA=1; ozet "BELLEK KORUMASI: grup rss $r MB > $SINIR_MB MB — bu işin süreç grubu ($pid) durduruluyor; $(durum)"
      kill -TERM -- -$pid 2>/dev/null; sleep 10; kill -KILL -- -$pid 2>/dev/null
    fi
    sleep 5
  done
  wait $pid
}
mkdir -p $O $TMPDIR || exit 1
[ "$(git -C $W rev-parse --short=9 HEAD)" = 1289379b6 ] || { ozet "aday ağacı beklenen commit değil"; exit 1; }
case "$1" in
  kopya)
    [ -e $O/p ] && { ozet "P zaten var"; exit 1; }
    cp -a $S $O/p || exit 1; ozet "P kopyası hazır ($(du -sh $O/p | cut -f1)); $(durum)";;
  hazirla)
    [ -e $O/p/hazirlandi ] && { ozet "P zaten hazırlanmış"; exit 1; }
    ozet "BAŞLA hazırlık 001; $(durum)"
    cd $W && kos $O/hazirlik.out env YUK_KILIT_BEKLE=60 bash /root/destek-ortam/yuk-kilit.sh timeout -k 10 3600 node --disable-warning=ExperimentalWarning test/devir-hiz-hazirlik.mjs $O/p/data $K $G
    r=$?; [ $r = 0 ] && [ $KORUMA = 0 ] && date -u +%FT%TZ > $O/p/hazirlandi
    ozet "BİTTİ hazırlık çıkış $r; koruma $KORUMA; en yüksek grup rss $ENRSS MB, kullanım $ENKUL MB; $(tail -3 $O/hazirlik.out | tr '\n' ' ' | cut -c1-400); $(durum)"; exit $r;;
  devam)
    # 11.12 08:53: 'hazirla' 60 dk sınırına takıldı (9.459 taslağın hepsi silinmiş, 72 aydan yalnız 1 KDV mahsubu yazılmış). P'de KALDIĞI YERDEN, adım süreleri yazılarak
    # (scratchpad/olc-1m/hazirlik-izli.mjs — aynı adımlar; zaten silinen taslak / yazılan ay programın kendi yanıtıyla geçilir). SURE: dış sınır (sn).
    [ -e $O/p/hazirlandi ] && { ozet "P zaten hazırlanmış"; exit 1; }
    ozet "BAŞLA hazırlık DEVAM (izli) 001; sınır ${SURE:-6600} sn; $(durum)"
    cd $W && kos $O/hazirlik-devam.out env YUK_KILIT_BEKLE=60 ADAY=$W bash /root/destek-ortam/yuk-kilit.sh timeout -k 10 ${SURE:-6600} node --disable-warning=ExperimentalWarning /tmp/claude-0/s/464153500745/scratchpad/olc-1m/hazirlik-izli.mjs $O/p/data $K $G
    r=$?; [ $r = 0 ] && [ $KORUMA = 0 ] && date -u +%FT%TZ > $O/p/hazirlandi
    ozet "BİTTİ hazırlık DEVAM çıkış $r; koruma $KORUMA; en yüksek grup rss $ENRSS MB, kullanım $ENKUL MB; $(grep -c ' mahsup ' $O/hazirlik-devam.out) ay denendi; $(durum)"; exit $r;;
  devir)
    [ -e $O/p/hazirlandi ] || { ozet "P hazırlanmamış"; exit 1; }
    [ -e $O/a ] && { ozet "A zaten var"; exit 1; }
    cp -a $O/p $O/a || exit 1
    ozet "BAŞLA ölçüm devir 001 (A); $(durum)"
    cd $W && kos $O/olcum-devir.out env URETIM=1 flock -x -w ${KILIT_BEKLE:-3600} $L timeout -k 10 3600 node --disable-warning=ExperimentalWarning test/devir-hiz-olcum.mjs $O/a/data $K $G 001 devir
    r=$?; ozet "BİTTİ ölçüm devir çıkış $r; koruma $KORUMA; en yüksek grup rss $ENRSS MB, kullanım $ENKUL MB; $(grep -o '"toplamMs":[0-9]*' $O/olcum-devir.out | tail -1); $(durum)"; exit $r;;
  yenile)
    [ -e $O/p/hazirlandi ] || { ozet "P hazırlanmamış"; exit 1; }
    [ -e $O/b ] && { ozet "B zaten var"; exit 1; }
    cp -a $O/p $O/b || exit 1
    ozet "BAŞLA ölçüm Devri Yenile 001 (B); $(durum)"
    cd $W && kos $O/olcum-yenile.out flock -x -w ${KILIT_BEKLE:-3600} $L timeout -k 10 5400 node --disable-warning=ExperimentalWarning test/fixtures/d4c3-hiz-olcum.mjs $W $O/b $K $G 001 1
    r=$?; ozet "BİTTİ ölçüm Devri Yenile çıkış $r; koruma $KORUMA; en yüksek grup rss $ENRSS MB, kullanım $ENKUL MB; $(grep -o '"yenileButce10dk":[^,}]*' $O/olcum-yenile.out | tail -1); $(durum)"; exit $r;;
  *) echo "kullanım: olc-1m.sh <kopya|hazirla|devam|devir|yenile>"; exit 2;;
esac
