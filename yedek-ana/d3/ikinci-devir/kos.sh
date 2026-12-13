#!/bin/bash
# P4a raporu §3 yeniden üretimi (ders 6): t253-p2-brl (eski kod) — 2026 dönem kârı varken ikinci devir; denetim: sıfırlamalı
cd /root/destek-ortam/ana-yk/p2-brl || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/ikinci-devir
for tz in UTC Europe/Istanbul; do
  for kip in kar sifir; do
    if [ $kip = kar ]; then E="SIFIRLAMA_YOK=1"; else E="SIFIRLAMA_YOK="; fi
    env $E TZ=$tz bash /root/destek-ortam/yuk-kilit.sh node --test --test-name-pattern="ikinci devir" test/zz-ana-ikinci-devir-590.test.mjs > $O/${kip}-${tz//\//-}.out 2>&1
    echo "$tz $kip cikis=$?"; grep -o -E '# P4a ikinci devir veri .{0,400}' $O/${kip}-${tz//\//-}.out | head -1
  done
done
