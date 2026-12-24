#!/bin/bash
# Ölçüm kapısının ortak başlangıç dosyası: temiz-100k'nın kopyası t255-zemin koduyla açılır (şema 69), taslaklar silinir, KDV mahsupları yazılır. Sonuç: kapi/hazir/data. Ölçüm değildir, sırada koşar.
KA=/root/destek-ortam/255-dalga1/para/kapi; Z=/root/destek-ortam/ana-yk/zemin-255
[ -e "$KA/hazir" ] && { echo "hazir var: $(ls $KA/hazir)"; exit 2; }
mkdir -p "$KA/hazir/backups" "$KA/tmp" && cp -a /root/destek-ortam/temiz-100k/data "$KA/hazir/data" || exit 1
rm -f /root/destek-ortam/255-dalga1/para/kapi/hazir/data/destekofis.sqlite-shm /root/destek-ortam/255-dalga1/para/kapi/hazir/data/e-belge-kullanim.sqlite-shm
export TMPDIR=$KA/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=UTC
cd "$KA" && timeout -k 5 1200 node hazirla.mjs "$Z" "$KA/hazir"; C=$?
ls -la "$KA/hazir/data" | cut -c20-120; du -sh "$KA/hazir"; echo "çıkış $C"; exit $C
