#!/bin/bash
# 2.5.3 P1f birleşim ağacı — uçtan uca, İstanbul TZ (ders 9 / 28 / 35 / 37): P1f'nin değişen kodunun ekran yolları (WhatsApp, Kartı Kapat — ana e2e run.mjs dahil —,
# iade / kilit / bekleyen iade, göç, Mutabakat Günlüğü, şema kapısı) + M44'ün dört senaryosu (WhatsApp bağlama ve ayar, 224, kilit 4a / 4b1).
# Senaryo başına sınır 1200 sn; senaryolar ~15–60 sn, ana run birkaç dk (toplam 2 saatlik arka plan sınırının altında).
S=/root/destek-ortam/ana-yk/p1f-brl
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/p1f/brl/e2e; mkdir -p $O; Z=$O/ozet.txt
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 TMPDIR=/root/destek-ortam/ana-yk/p1f-brl-e2e-tmp
mkdir -p $TMPDIR
echo "$(date -u +%H:%M:%S) başla · $(git -C $S rev-parse --short=9 HEAD) · $(git -C $S status -s | tr '\n' ' ')" > $Z
for f in run senaryo-bkt1-cari-252 senaryo-is-akisi-248 senaryo-tarih-248 senaryo-whatsapp-gonder-248 senaryo-whatsapp-sablon-248 senaryo-whatsapp-ayar-248 senaryo-224 senaryo-kilit4a-252 senaryo-kilit4b1-252 senaryo-c7b-kabul-250 senaryo-c7b-tur3-250 senaryo-dkfix-250 senaryo-izt-250 senaryo-izt2-250 uiux-a-243 senaryo-kart-iade-gecmis-250 senaryo-ktaiade-iade-devir-252 senaryo-izt3-250 senaryo-kilit4b3-252 senaryo-tyk-tur2a-250 senaryo-iade-246 senaryo-kilit-iletileri-253 senaryo-duzeltme-kilidi-250 senaryo-acilis-duzeni-250 sema-kapisi-bs7; do
  [ -f "$S/test/e2e/$f.mjs" ] || { echo "$(date -u +%H:%M:%S) e2e $f YOK" >> $Z; continue; }
  mkdir -p /root/destek-ortam/ana-yk/p1f-brl-e2e-ekran/$f
  (cd $S && DEPO=$S EKRAN_DIR=/root/destek-ortam/ana-yk/p1f-brl-e2e-ekran/$f TZ=Europe/Istanbul bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 1200 node --disable-warning=ExperimentalWarning test/e2e/$f.mjs > $O/e2e-$f.txt 2>&1); r=$?
  echo "$(date -u +%H:%M:%S) e2e $f IST çıkış $r · $(tail -2 $O/e2e-$f.txt | tr '\n' ' ' | cut -c1-180)" >> $Z
done
git -C $S status -s > $O/sonra-status.txt
echo "$(date -u +%H:%M:%S) BİTTİ" >> $Z
cat $Z
