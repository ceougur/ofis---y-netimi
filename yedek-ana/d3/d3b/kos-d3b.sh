#!/bin/bash
# 2.5.3 Dalga 0 birleşik sınama ağacı d3b = d3a (t253-taban + P0 + P3a + P4b; 79adadee2) + P00 (c4d5bab93) — aynı worktree (/root/destek-ortam/ana-yk/d3a), HEAD 42982336d.
# Ana oturumun dar yeniden koşusu (ders 16): P00'ın dar listesi iki TZ (birleşik ağaçta — P3a'nın yeni e2e dosyası ile P00'ın yeni CI listesi denetimleri ilk kez yan yana),
# P0 / P3a / P4b'nin yeni testleri iki TZ yeniden (P00 test/helpers.mjs'i değiştirdi — hepsi onu kullanıyor), P00 eski kod kırmızısı (t253-taban + yeni test; NEDEN okunur — ders 38, 51),
# ci.yml ayrıştırması (ders 49), B 218 gerçek aday sayımı, kâhin ↔ program (birleşik ağaç; P0 para çekirdeğine dokunuyor — ders 60).
# Kullanım: bash kos-d3b.sh <yk|eski|kahin>   — her adım tools/kanit.mjs kos ile; ham çıktı bu klasöre, özet ozet.txt.
D=/root/destek-ortam/ana-yk; K=$D/d3a; E00=$D/p00-eski
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/d3b
R=/home/user/ofis---y-netimi
export HUKUK_LICENSE_URL=http://127.0.0.1:9
T00="test/lisans-servisi-izolasyonu.test.mjs test/platform-tasinabilirlik.test.mjs test/yazim-duzeni.test.mjs test/ci-kapi-listesi.test.mjs test/kanit-araci.test.mjs test/kanit-araci-253.test.mjs test/komsu-listesi-253.test.mjs test/test-gecici-klasor-253.test.mjs test/test-temizlik-243.test.mjs test/yapim-asamasi-kapisi.test.mjs"
T0="test/p0-kilit-artimli-253.test.mjs test/ud4586d-kilit-degisimi-252.test.mjs test/ud4586e-kilit-kaydi-252.test.mjs"
T3=test/devir-p3a-rapor-253.test.mjs
T4="test/p4b-devirli-raporlar-253.test.mjs test/donmus-defter-250.test.mjs"
# TMPDIR git ağacının DIŞINDA (ilk koşuda $O/tmp ana yedek deposunun içindeydi → kanca testi 'git deposu değil' klasörünü bulamadı: d3b 116/117 ve eski 50/63 — D BM-253-D0-R (7))
TD=/root/destek-ortam/ana-yk/tmp-d3b
mkdir -p "$TD"
kos() { # $1 klasör  $2 ad  $3 TZ  geri kalan: komut
  local k=$1 ad=$2 tz=$3; shift 3
  ( cd "$k" && TMPDIR=$TD TZ=$tz node tools/kanit.mjs kos "$ad" -- "$@" ) > "$O/$ad.out" 2>&1
  local c=$?; echo "$(date -u +%H:%M:%S) $ad TZ=$tz çıkış $c" >> "$O/ozet.txt"
  cp -f "$k"/docs/kanit/*/"$ad".* "$O/" 2>/dev/null
  return 0
}
case "$1" in
  yk)
    [ "$(git -C $K rev-parse HEAD)" = "$(git -C $R rev-parse 42982336d)" ] || { echo "d3b HEAD beklenen değil" >> $O/ozet.txt; exit 1; }
    echo "d3b HEAD $(git -C $K rev-parse HEAD)" >> $O/ozet.txt
    python3 -I -c "import yaml,sys; d=yaml.safe_load(open(sys.argv[1])); print('ci.yml ayrıştı; işler:', ', '.join(d['jobs']))" $K/.github/workflows/ci.yml >> $O/ozet.txt 2>&1 \
      || echo "ci.yml AYRIŞMADI" >> $O/ozet.txt
    for tz in UTC Europe/Istanbul; do
      s=$( [ $tz = UTC ] && echo utc || echo ist )
      kos $K d3b-p00-$s $tz node --test $T00
      kos $K d3b-p0p3ap4b-$s $tz node --test $T0 $T3 $T4
    done
    git -C $R show origin/claude/ajan-252-ana:yedek-ana/d2/birlesik/komsu-aday.txt > $O/b218-aday.txt 2>> $O/ozet.txt \
      && { echo "B 218 aday: test/*.mjs olup .test.mjs olmayan $(grep -E '^test/.*\.mjs$' $O/b218-aday.txt | grep -cv '\.test\.mjs$') (P00: 26)" >> $O/ozet.txt;
           ( cd $K && node tools/komsu-listesi.mjs --aday $O/b218-aday.txt ) > $O/b218-liste.txt 2>&1;
           echo "B 218 araç sonrası: .test.mjs olmayan $(grep -cv '\.test\.mjs$' $O/b218-liste.txt) (P00: 0); satır $(wc -l < $O/b218-liste.txt)" >> $O/ozet.txt; } ;;
  eski)
    [ -e $E00 ] || { git -C $R worktree add -q --detach $E00 t253-taban && ln -s $R/node_modules $E00/node_modules; } || exit 1
    cp -f $K/test/kanit-araci.test.mjs $E00/test/kanit-araci-yeni.test.mjs && cp -f $K/test/kanit-araci-253.test.mjs $K/test/test-gecici-klasor-253.test.mjs $E00/test/ || exit 1
    echo "p00-eski hazır (t253-taban + yeni testler; kanit-araci.test.mjs → kanit-araci-yeni.test.mjs)" >> $O/ozet.txt
    for tz in UTC Europe/Istanbul; do
      s=$( [ $tz = UTC ] && echo utc || echo ist )
      kos $E00 d3b-p00-eski-kanit-$s $tz node --test test/kanit-araci-yeni.test.mjs test/kanit-araci-253.test.mjs
      kos $E00 d3b-p00-eski-klasor-$s $tz node --test test/test-gecici-klasor-253.test.mjs test/test-temizlik-243.test.mjs
    done ;;
  kanit)   # yalnız kanıt aracı testleri, TMPDIR git dışında (ilk koşunun kanca testi sapmasını yeniden üretmek için)
    for tz in UTC Europe/Istanbul; do
      s=$( [ $tz = UTC ] && echo utc || echo ist )
      kos $K d3b-kanit2-$s $tz node --test test/kanit-araci.test.mjs test/kanit-araci-253.test.mjs
      kos $E00 d3b-p00-eski2-kanit-$s $tz node --test test/kanit-araci-yeni.test.mjs test/kanit-araci-253.test.mjs
    done
    ( cd $K && node tools/komsu-listesi.mjs --aday $O/b218-aday.txt ) > $O/b218-liste-stdout.txt 2> $O/b218-liste-stderr.txt
    echo "B 218 araç sonrası (yalnız standart çıktı): .test.mjs olmayan $(grep -cv '\.test\.mjs$' $O/b218-liste-stdout.txt) (P00: 0); satır $(wc -l < $O/b218-liste-stdout.txt); elenen $(grep -c elendi $O/b218-liste-stderr.txt)" >> $O/ozet.txt ;;
  kahin)
    for a in "kahin-cari test:kahin-cari" "surucu-muhasebe test:surucu-muhasebe" "kahin-defter test:kahin-defter"; do
      set -- $a; kos $K d3b-$1 Europe/Istanbul npm run -s $2
    done ;;
  *) echo "kip: yk | eski | kanit | kahin"; exit 1 ;;
esac
