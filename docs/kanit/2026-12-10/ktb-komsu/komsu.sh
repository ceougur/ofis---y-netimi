#!/bin/bash
# KTB komşu koşusu (ders 10, 58, 60): parçalar ≤ ~30 dk, iki TZ; her parça ayrı kanıt adıyla. Ağaç: KTB ağacı.
O=/root/destek-ortam/ktb/komsu
mkdir -p $O || exit 1
t() { for f in "$@"; do echo test/$f.test.mjs; done; }
P1=$(t mutabakat-213 mutabakat-araci-uyari-250 mutabakat-cekirdek mutabakat-yil-donumu banka-210-mutabakat-araci guvenilirlik-221-ariza guvenilirlik-221-bulgular guvenilirlik-221-goc guvenilirlik-221-rastgele guvenilirlik-221-tatbikat)
P2=$(t lisans-servisi-izolasyonu platform-tasinabilirlik yazim-duzeni ci-kapi-listesi kanit-araci)
P3=$(t projeksiyon-vade-246 defter-243-raporlar raporlar-210-banka banka-210-nakit-akis-k10 nakit-akis-ileri-tarihli-yol nakit-akis-kasa-mm6 nakit-akis-sekme-30e tyk-250 tyk-api-250 tyk-birlesik8-ekranlar-250 tyk-son-250 tyk-kilit-taksitli-250 tyk-onbellek-250)
P4=$(t c7b-kdv-donemi-250 c7b-kdv-ozeti-donem-250 c7b-kdv-s4-250 c7b-sifirla-kdv-mahsup-250 defter-243-vergi devir-d4a9-kdv-devreden devir-d4a9-kdv-ileti devir-d4a10-kdv-kapsam devir-d4c4-kdv devir-d4c4-neden devir-d4a6-kdv-ozeti devir-d4a12-is5 devir-d4a2-defter devir-d4a3-takas devir-d3-olgu kdv-ozeti-zincir-251)
P5=$(t devir-d4c4-sifirla-kilit devir-d4a13-sifirla-kapsam devir-d4a13-o2 devir-d4a13-o1 sirketler-217 sema-kapisi-bs7 donmus-defter-250 donmus-defter-tur1-250 donmus-defter-yasam-250 kilit-izi-alanlar-250 kural-farki-kapi-disi-250)
P6=$(t devir-d4a11-yaslandirma devir-d4a14-iade-kart yaslandirma-carisiz-evrak-250 raporlar-224 devir-d4c3-b5 devir-d4a1-uzman devir-d4c3-g devir-d2-yedek-250)
for p in ${PARCALAR:-P1 P2 P3 P4 P5 P6}; do
  for tz in UTC Europe/Istanbul; do
    s=$(echo $tz | tr -dc 'A-Za-z' | head -c3)
    ad=komsu-$(echo $p | tr 'P' 'p')-$s
    KTB_SURE=1800 bash /root/destek-ortam/ktb/kos.sh $ad $tz ${!p} > $O/$ad.txt 2>&1
    echo "$ad: $(grep -E "^\[kanit\] $ad" $O/$ad.txt | tail -1)"
  done
done
echo BITTI
