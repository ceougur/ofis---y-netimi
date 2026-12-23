#!/bin/bash
# uc-tur.sh — 2.5.4 son üç küçük düzeltme, SÜRÜM KODU (d1t2-254): elle aileler + h41 / h42, 19 seri, eşit vadeli dört tohum; sonra ikinci denemenin çıktısıyla (b2) alan alan karşılaştırma
cd /root/destek-ortam/254-hazirlik/dalga2/ikikart/dk2 || exit 1
export ONCELIK=${ONCELIK:-4} YER_BEKLE=7000 TZ=Europe/Istanbul; mkdir -p r-uc; echo "$(date -u +%H:%M:%S) BAŞLADI $(git -C /root/destek-ortam/ana-yk/d1t2-254 rev-parse --short HEAD) + $(git -C /root/destek-ortam/ana-yk/d1t2-254 diff -- server | sha256sum | cut -c1-12)"
bash yeni-tur.sh yeni uc &
R=r-uc bash seri.sh yeni "a:11:60:0:: a:15:60:0:: s:33:60:0::1.6 i:23:45:0:ikinci: e:22:60:0:eskidevir: a:16:60:0:: g:25:40:0:gerial: s:28:60:0::1.6 a:12:60:0:: a:13:60:0::" &
R=r-uc bash seri.sh yeni "a:14:60:0:: a:17:60:0:: y:24:40:0:yenileonce: s:27:60:1::1.6 t:21:60:1:: es:29:60:1:eskidevir:1.6 t:32:60:1:: i:31:45:1:ikinci: z:26:40:0:eskidevir,yenilesonra:" &
ETIKET=uc bash esitvade.sh "51:45 52:45 53:45 54:45" "yeni:devirli" &
wait
echo "$(date -u +%H:%M:%S) KARŞILAŞTIRMA"; python3 -I esitmi.py uc b2 r-uc r-b2 | cut -c1-330 | tail -45
