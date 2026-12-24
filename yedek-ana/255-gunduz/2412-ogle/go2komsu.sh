#!/bin/bash
# Gider Ödemesi düzeltme turunun ekran ve birim komşuları (go2k = go2-255'in anlık kopyası)
A=/root/destek-ortam/ana-yk/ek-tmp/go2k; cd /root/destek-ortam/ana-yk/ek-tmp || exit 1; export YER_BEKLE=7000
b() { TZ=UTC ES=2 SURE=600 ONCELIK=1 bash kos.sh $A go2-komsu test/gider-formu-255.test.mjs test/gider-odemesi-toplu-255.test.mjs test/d4-tahsilat-formu-254.test.mjs test/g1-tahsilat-siniri-253.test.mjs test/kalan-metin-246.test.mjs test/tyk-birlesik8-ekranlar-250.test.mjs test/uiux-244-ux9.test.mjs test/yazim-duzeni.test.mjs test/platform-tasinabilirlik.test.mjs test/ci-kapi-listesi.test.mjs test/kanit-araci.test.mjs test/lisans-servisi-izolasyonu.test.mjs test/duzenleme-pencereleri.test.mjs; }
b &
DIL=C.UTF-8 ONCELIK=1 SURE=400 bash e2e1.sh $A go2-e1 senaryo-gider-odemesi-255 &
DIL=C.UTF-8 ONCELIK=1 SURE=400 bash e2e1.sh $A go2-e2 senaryo-alacak-nedeni-255 &
ONCELIK=2 SURE=500 bash e2e1.sh $A go2-e3 senaryo-gunluk-255 G9 &
DIL=C.UTF-8 ONCELIK=2 SURE=600 bash e2e1.sh $A go2-e4 senaryo-cari-vade-245 &
DIL=C.UTF-8 ONCELIK=2 SURE=600 bash e2e1.sh $A go2-e5 senaryo-pil-karti-245 &
DIL=C.UTF-8 ONCELIK=2 SURE=600 bash e2e1.sh $A go2-e6 senaryo-ekstre-ayrinti-245 &
wait; echo BİTTİ
