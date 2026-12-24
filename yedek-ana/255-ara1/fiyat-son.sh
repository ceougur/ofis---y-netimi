#!/bin/bash
# Fiyatın geri dönmesi çıkmış kod: kalan komşu + ekran senaryoları (kucuk-e-255)
T=/root/destek-ortam/ana-yk/ek-tmp; A=/root/destek-ortam/ana-yk/kucuk-e-255; cd $T
ES=2 SURE=600 ONCELIK=3 bash kos.sh $A fiyat-kom test/devir-d4b1-uygula.test.mjs test/yazim-duzeni.test.mjs test/lisans-servisi-izolasyonu.test.mjs test/platform-tasinabilirlik.test.mjs test/ci-kapi-listesi.test.mjs test/kanit-araci.test.mjs
ONCELIK=3 DIL=C.UTF-8 bash e2e1.sh $A fiyat-gunluk senaryo-gunluk-255
