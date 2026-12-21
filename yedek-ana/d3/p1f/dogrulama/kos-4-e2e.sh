#!/bin/bash
# P1f uçtan uca (ders 9 / 28 / 35 — değişen kodun ekran yolları), İstanbul TZ, p1e-a ağacında: WhatsApp (B1), Kartı Kapat (B4; ana e2e run.mjs dahil),
# iade / kilit / bekleyen iade (B2 geri + göç), Mutabakat Günlüğü (her iade ayrı satır), şema kapısı.
S=/root/destek-ortam/ana-yk/p1e-a
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/p1f/dogrulama/e2e; mkdir -p $O; Z=$O/ozet.txt
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 TMPDIR=/root/destek-ortam/ana-yk/p1f-e2e-tmp
mkdir -p $TMPDIR
echo "$(date -u +%H:%M:%S) başla · $(git -C $S rev-parse --short=9 HEAD) · $(git -C $S status -s | tr '\n' ' ')" > $Z
for f in run senaryo-bkt1-cari-252 senaryo-is-akisi-248 senaryo-tarih-248 senaryo-whatsapp-gonder-248 senaryo-whatsapp-sablon-248 senaryo-c7b-kabul-250 senaryo-c7b-tur3-250 senaryo-dkfix-250 senaryo-izt-250 senaryo-izt2-250 uiux-a-243 senaryo-kart-iade-gecmis-250 senaryo-ktaiade-iade-devir-252 senaryo-izt3-250 senaryo-kilit4b3-252 senaryo-tyk-tur2a-250 senaryo-iade-246 senaryo-kilit-iletileri-253 senaryo-duzeltme-kilidi-250 senaryo-acilis-duzeni-250 sema-kapisi-bs7; do
  mkdir -p /root/destek-ortam/ana-yk/p1f-e2e-ekran/$f
  (cd $S && DEPO=$S EKRAN_DIR=/root/destek-ortam/ana-yk/p1f-e2e-ekran/$f TZ=Europe/Istanbul timeout -k 5 2400 node --disable-warning=ExperimentalWarning test/e2e/$f.mjs > $O/e2e-$f.txt 2>&1); r=$?
  echo "$(date -u +%H:%M:%S) e2e $f IST çıkış $r · $(tail -2 $O/e2e-$f.txt | tr '\n' ' ' | cut -c1-180)" >> $Z
done
echo "$(date -u +%H:%M:%S) BİTTİ" >> $Z
cat $Z
