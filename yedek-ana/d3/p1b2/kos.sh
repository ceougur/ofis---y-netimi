#!/bin/bash
# P1b tabanı 2 (t253-p1b-taban + P1) sınaması: 2.5.3 paket testleri + P1 testleri (UTC, sonra İstanbul), sonra kâhin yapım listesi yeniden üretimi (UTC)
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/p1b2
cd /root/destek-ortam/ana-yk/p1b-taban2 || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=/tmp/claude-0/s/464153500745/scratchpad/tmp-p1b2
T=$(ls test/p1-*.test.mjs test/p0-kilit-artimli-253.test.mjs test/devir-dz1-253.test.mjs test/devir-p3a-rapor-253.test.mjs test/p4b-devirli-raporlar-253.test.mjs test/whatsapp-t1-p2-248.test.mjs; git diff --name-only --diff-filter=AM t253-d3e c030d1351 -- 'test/*.test.mjs')
for tz in UTC Europe/Istanbul; do
  ad=$(echo $tz | tr '/' '-')
  TZ=$tz timeout 3000 bash /root/destek-ortam/yuk-kilit.sh node --test --test-concurrency=2 $T > $O/birim-$ad.out 2>&1; echo "çıkış $?" >> $O/birim-$ad.out
  echo "$(date -u +%H:%M) birim $ad: $(grep -E '^# (tests|pass|fail|cancelled|skipped)' $O/birim-$ad.out | tr '\n' ' ')" >> $O/ozet.txt
done
TZ=UTC timeout 3600 bash /root/destek-ortam/yuk-kilit.sh node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs --yapim-asamasi-yaz > $O/yapim-utc.out 2>&1; echo "çıkış $?" >> $O/yapim-utc.out
echo "$(date -u +%H:%M) yapım: $(grep -E 'YAPIM-ASAMASI.json YAZILDI|ESKİ LİSTEYLE FARK|BİLİNEN listesinde|^çıkış' $O/yapim-utc.out | cut -c1-200 | tr '\n' ' ')" >> $O/ozet.txt
