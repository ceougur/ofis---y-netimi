#!/bin/bash
# 2.5.3 sınama ağacı d3d = t253-d3c (1a078e9a9; Dalga 0 + DZ1) + KB-1 (cari kâhini bakımı 41; 36a812c1d) — birleşim commit'siz (/root/destek-ortam/ana-yk/d3d).
# YAPIM AŞAMASI LİSTESİ (CLAUDE.md SÜREN ESASLAR): kâhin bakımı birleşiminde liste AYNI commit'te yeniden üretilir; eski listeyle farkı dökülür.
# Kullanım: bash kos-d3d.sh <yapim|mobil|kahin-utc>   — her adım tools/kanit.mjs kos ile; ham çıktı bu klasöre, özet ozet.txt.
D=/root/destek-ortam/ana-yk; K=$D/d3d
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/d3d
export HUKUK_LICENSE_URL=http://127.0.0.1:9
TD=/root/destek-ortam/ana-yk/tmp-d3d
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
  yapim)
    git -C $K show HEAD:test/bagimsiz/cari/YAPIM-ASAMASI.json > $O/yapim-eski.json || exit 1
    kos d3d-kahin-cari-yapim Europe/Istanbul node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs --yapim-asamasi-yaz
    cp -f $K/test/bagimsiz/cari/YAPIM-ASAMASI.json $O/yapim-yeni.json ;;
  mobil)
    for tz in UTC Europe/Istanbul; do
      s=$( [ $tz = UTC ] && echo utc || echo ist )
      kos d3d-mobil-yazma-$s $tz npm run -s test:kahin-mobil-yazma
    done ;;
  kahin-utc) # birleşim commit'inde (2410878c0) varsayılan kâhin ↔ program koşusu, ikinci saat dilimi (İstanbul hükmü yazım koşusundan: aynı kod, aynı değerler)
    kos d3d-kahin-cari-utc UTC npm run -s test:kahin-cari ;;
  *) echo "kip: yapim | mobil | kahin-utc"; exit 1 ;;
esac
echo "$(date -u +%H:%M:%S) BİTTİ $1 yük $(cut -d' ' -f1-3 /proc/loadavg)" >> $O/ozet.txt
