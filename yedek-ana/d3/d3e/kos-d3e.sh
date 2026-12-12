#!/bin/bash
# 2.5.3 sınama ağacı d3e = t253-d3d (2410878c0) + H1 (d715b3cf2) + CI listesi (73765e6e8; commit'li) + KB-2 (974436858; muhasebe kâhini bakımı 20 / K-D 8 — birleşim COMMIT'SİZ:
# sürücü ayrımı ve cari yapım listesinin yeniden üretimi AYNI commit'e girer — SÜREN ESASLAR 'YAPIM AŞAMASI LİSTESİ').
# Kullanım: bash kos-d3e.sh <surucu|yapim|tara|mobil|defter>   — her adım tools/kanit.mjs kos ile; ham çıktı bu klasöre, özet ozet.txt.
#   surucu: muhasebe sürücüsü (kâhin ↔ program; iki saat dilimini sürücü kendisi koşar) — karşılaştırma tabanı d3b'nin aynı koşusu (yedek-ana/d3/d3b/d3b-surucu-muhasebe.out).
#   yapim : cari kâhini yapım aşaması listesi yeniden üretimi (İstanbul) — elle verilen 2.5.3 paket etiketleri 'korundu' görünmeli (BM-253-YAPIM-D3D).
#   tara  : kaynak tarayan testler (ders 58) + ci kapı listesi (ders 49 sonrası).
#   mobil : mobil yazma kâhini iki TZ, bilinen E02 t4 farkı --haric ile (BM-253-YAPIM-D3D).
D=/root/destek-ortam/ana-yk; K=$D/d3e
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/d3e
export HUKUK_LICENSE_URL=http://127.0.0.1:9
export PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
TD=/root/destek-ortam/ana-yk/tmp-d3e
mkdir -p "$TD"
kos() { # $1 ad  $2 TZ  geri kalan: komut
  local ad=$1 tz=$2; shift 2
  ( cd "$K" && TMPDIR=$TD TZ=$tz node tools/kanit.mjs kos "$ad" -- "$@" ) > "$O/$ad.out" 2>&1
  local c=$?; echo "$(date -u +%H:%M:%S) $ad TZ=$tz çıkış $c" >> "$O/ozet.txt"
  cp -f "$K"/docs/kanit/*/"$ad".* "$O/" 2>/dev/null
  return 0
}
echo "$(date -u +%H:%M:%S) BAŞLA $1 yük $(cut -d' ' -f1-3 /proc/loadavg) HEAD $(git -C $K rev-parse --short HEAD) MERGE_HEAD $(git -C $K rev-parse --short MERGE_HEAD 2>/dev/null)" >> $O/ozet.txt
case "$1" in
  surucu)
    kos d3e-surucu-muhasebe Europe/Istanbul npm run -s test:surucu-muhasebe ;;
  yapim)
    git -C $K show HEAD:test/bagimsiz/cari/YAPIM-ASAMASI.json > $O/yapim-eski.json || exit 1
    kos d3e-kahin-cari-yapim Europe/Istanbul node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs --yapim-asamasi-yaz
    cp -f $K/test/bagimsiz/cari/YAPIM-ASAMASI.json $O/yapim-yeni.json ;;
  tara)
    for t in lisans-servisi-izolasyonu platform-tasinabilirlik yazim-duzeni ci-kapi-listesi kanit-araci; do
      kos d3e-tara-$t Europe/Istanbul node --test test/$t.test.mjs
    done ;;
  mobil)
    for tz in UTC Europe/Istanbul; do
      s=$( [ $tz = UTC ] && echo utc || echo ist )
      kos d3e-mobil-yazma-$s $tz npm run -s test:kahin-mobil-yazma -- --haric E02-es-havale-pos-mobil,E02-es-havale-pos-masaustu
    done ;;
  defter)
    # 09:4x UTC eki: defter kâhini ↔ program son koşu d3b (187 / 187); d3c'de DZ1 devir raporu ve devir rotasını değiştirdi → çalışma dalına birleşimden ÖNCE d3e'de (CI'de UTC).
    kos d3e-kahin-defter Europe/Istanbul npm run -s test:kahin-defter ;;
  *) echo "kip: surucu | yapim | tara | mobil | defter"; exit 1 ;;
esac
echo "$(date -u +%H:%M:%S) BİTTİ $1 yük $(cut -d' ' -f1-3 /proc/loadavg)" >> $O/ozet.txt
