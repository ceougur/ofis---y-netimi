#!/bin/bash
# 2.5.2 — ana oturumun 100 binlik HIZ KABUL verisi (eski adı temiz-100k; 2.5.0'da kapi-olcum'un n-100000 kopyası). Program KENDİ verisini üretir
# (tools/kapi-olcum.mjs: gerçek sunucu + API, iki şirket, tohum 001 = 11 / 002 = 12, kopyalarla 100 bin para satırı). Bayt bayt eskisinin aynısı
# DEĞİLDİR; önce / sonra ölçümü her zaman AYNI kopyadan yapıldığı için karşılaştırma geçerli kalır. Yük koşusudur: yuk-kilit.sh ile.
# Kullanım (depo kökünden; kod = hangi kodla üretileceği, varsayılan bu ağaç): bash docs/devir/2.5.2-DEVAM/ortam/veri-100k.sh
cd "$(git rev-parse --show-toplevel)" || exit 1
O=/root/destek-ortam; K=$O/kapi-olcum
mkdir -p $O /dev/shm/veri100k-tmp || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=/dev/shm/veri100k-tmp TZ=UTC
bash $O/yuk-kilit.sh timeout -k 10 6600 node tools/kapi-olcum.mjs --hedef 100000 --yalniz-kur --klasor $K || exit 1
rm -rf $O/temiz-100k && cp -a $K/n-100000 $O/temiz-100k || exit 1
echo "VERİ: $O/temiz-100k ($(du -sh $O/temiz-100k | cut -f1)) · kod $(git rev-parse --short HEAD) · $(date -u +%H:%M)"
