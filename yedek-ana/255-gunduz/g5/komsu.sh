#!/bin/bash
# gunluk (eded8bbdf) komşuları: devir D3 / D4a / D4c, 253 matris ve raporlar, stok, iade, izin, şema kapısı
A=/root/destek-ortam/ana-yk/gunluk-255; cd /root/destek-ortam/ana-yk/ek-tmp || exit 1
export TZ=UTC ES=2 ONCELIK=4 YER_BEKLE=7000
L() { (cd "$A" && ls $1 2>/dev/null | grep '\.test\.mjs$'); }
SURE=3000 bash kos.sh "$A" g5-d3 $(L 'test/devir-d3-*.test.mjs') &
SURE=3600 bash kos.sh "$A" g5-d4c $(L 'test/devir-d4c*.test.mjs') $(L 'test/devir-p345e-matris-253.test.mjs') $(L 'test/p4b-devirli-raporlar-253.test.mjs') $(L 'test/devir-ktaiade-b-alis.test.mjs') &
wait
SURE=3600 bash kos.sh "$A" g5-d4a $(L 'test/devir-d4a*.test.mjs') &
SURE=2400 bash kos.sh "$A" g5-stok $(L 'test/accounts-stock.test.mjs') $(L 'test/bank-post-izinli*.test.mjs') $(L 'test/duzenle-korunur-254.test.mjs') $(L 'test/sema-kapisi-bs7.test.mjs') $(L 'test/defter-243-stok-acilis.test.mjs') $(L 'test/eksi-stok-217.test.mjs') $(L 'test/fatura-243-stok-kdv.test.mjs') $(L 'test/gg243-*stok*.test.mjs') $(L 'test/goc-243-stok-*.test.mjs') $(L 'test/izt3-stok-iade-canli-250.test.mjs') $(L 'test/stok-alis-iadesi-246.test.mjs') $(L 'test/lisans-servisi-izolasyonu.test.mjs') $(L 'test/platform-tasinabilirlik.test.mjs') $(L 'test/yazim-duzeni.test.mjs') $(L 'test/ci-kapi-listesi.test.mjs') $(L 'test/kanit-araci.test.mjs') &
wait
echo BİTTİ
