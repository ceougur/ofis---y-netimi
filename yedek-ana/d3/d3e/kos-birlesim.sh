#!/bin/bash
# 2.5.3 Dalga 0 → çalışma dalı birleşimi sonrası kaynak tarayan testler (ders 58) — ana oturum, 12.12.2026.
# Birleşim: claude/epic-thompson-w0lc2l + t253-d3e (5ec8fb376) + dar kontrol C raporu (6cd2534e8) + dar kontrol H1 raporu (def644fac).
# Koşu ANA AĞAÇTA (çalışma dalı, birleşim commit'i); kanıt KANIT_DIR ile bu klasöre (ana ağaca kanıt dosyası yazılmaz); TMPDIR git dışında.
# Kullanım: bash /root/destek-ortam/yuk-kilit.sh bash kos-birlesim.sh
A=/home/user/ofis---y-netimi
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/d3e
TD=/root/destek-ortam/ana-yk/tmp-birlesim
mkdir -p "$TD" "$O/birlesim"
export HUKUK_LICENSE_URL=http://127.0.0.1:9
echo "$(date -u +%H:%M:%S) BAŞLA birlesim-tara yük $(cut -d' ' -f1-3 /proc/loadavg) HEAD $(git -C $A rev-parse --short HEAD)" >> $O/ozet.txt
for t in lisans-servisi-izolasyonu platform-tasinabilirlik yazim-duzeni ci-kapi-listesi kanit-araci; do
  ( cd "$A" && TMPDIR=$TD TZ=Europe/Istanbul KANIT_DIR="$O/birlesim" node tools/kanit.mjs kos "birlesim-tara-$t" -- node --test test/$t.test.mjs ) > "$O/birlesim/birlesim-tara-$t.out" 2>&1
  echo "$(date -u +%H:%M:%S) birlesim-tara-$t çıkış $?" >> $O/ozet.txt
done
echo "$(date -u +%H:%M:%S) BİTTİ birlesim-tara yük $(cut -d' ' -f1-3 /proc/loadavg); ana ağaç durumu: $(git -C $A status -s | wc -l) satır" >> $O/ozet.txt
