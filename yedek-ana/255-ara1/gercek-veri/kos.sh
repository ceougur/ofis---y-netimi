#!/bin/bash
# 2.5.5 son aday — GERÇEK VERİ (ders 17): eski sürümün gerçek koduyla üretilen 14 aylık veri, son adayla açılır (göç), devir ön izlemesi ve devirsiz eşdeğer (test/devir-d3-gercek-veri.mjs, tohum 7).
# Kullanım: bash kos.sh <son aday ağacı> <etiket: v2.5.4 | v2.5.3 | v2.5.1> <TZ>
# ÖNCEDEN YAZILAN BEKLENEN (2.5.3 kapısındaki gibi, D BM-253-KAPI3-4): 22 denetim, 18 yeşil, 4 kırmızı = 1, 9, 19 (kdv-mahsup-yapilmamis: üreteç bazı ayların KDV mahsubunu bilerek atlar) ve
#   2 (S-KD-1 kart çifti; eski kart Kayıt Tarihi'nde); 13 'sınıf dışı fark 0', 14 yeşil. v2.5.3 / v2.5.4 verisinde 2'nin YEŞİL olması da kabul (kartı o sürümler doğru yazıyor olabilir). Başka her fark ders 6.
W=$1; S=$2; Z=$3; B=/root/destek-ortam/ana-yk; D=/root/destek-ortam/ana-yedek/yedek-ana/255-ara1/gercek-veri
case $S in v2.5.4) E=$B/v254-agac;; v2.5.3) E=$B/v253-test;; v2.5.1) E=$B/eski-v2.5.1;; *) exit 2;; esac
[ "$(git -C $E describe --tags --exact-match 2>/dev/null)" = "$S" ] && [ -z "$(git -C $E status -s -uno)" ] || { echo "$S ağacı etiketle aynı değil"; exit 2; }
A=$S-${Z//\//-}-$(git -C "$W" rev-parse --short=9 HEAD); T=$B/ek-tmp/gv-$A; mkdir -p "$T"; cd "$W" || exit 1
echo "$(date -u +%T) BAŞLA $A" >> $D/ozet.txt
TMPDIR=$T TZ=$Z HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 YER=4 ONCELIK=5 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 3600 node test/devir-d3-gercek-veri.mjs --eski "$E" --tohum 7 > $D/$A.tap 2>&1; r=$?
{ echo "$(date -u +%T) BİTTİ $A çıkış $r; $(grep -E '^# (tests|pass|fail|cancelled|skipped) ' $D/$A.tap | tr '\n' ' ') kırmızı: $(grep -oE '^\s*not ok [0-9]+' $D/$A.tap | grep -oE '[0-9]+' | tr '\n' ' ')"; } >> $D/ozet.txt
