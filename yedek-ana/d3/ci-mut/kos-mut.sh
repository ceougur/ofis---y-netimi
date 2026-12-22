#!/bin/bash
# kos-mut.sh <ağaç> <aralık…> — CI'deki muhasebe mutasyon satırı: tam kip ↔ MUTASYON_HIZLI=1 (ci.yml'deki env) aynı dilimde aynı hükmü mü veriyor, süre oranı ne (ana oturum, 22.12.2026)
W=$1; shift; O=/root/destek-ortam/ana-yedek/yedek-ana/d3/ci-mut
cd "$W" || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 MUTASYON_PARALEL=2 TZ=UTC TMPDIR=/root/destek-ortam/ana-yk/ud-iz/tmp-mut
mkdir -p "$TMPDIR" "$O/kanit"
echo "$(date -u +%H:%M:%S) BAŞLA $(git rev-parse --short=9 HEAD) yük $(cut -d' ' -f1-3 /proc/loadavg)" | tee -a "$O/ozet.txt"
for a in "$@"; do
  for kip in tam hizli; do
    n=mut-$kip-${a/:/-}; s=$(date +%s)
    if [ $kip = hizli ]; then export MUTASYON_HIZLI=1; else unset MUTASYON_HIZLI; fi
    MUTASYON_ARALIK=$a KANIT_DIR="$O/kanit" timeout -k 10 3000 node tools/kanit.mjs kos $n python3 test/bagimsiz/muhasebe/mutasyon.py > "$O/$n.out" 2>&1
    echo "$(date -u +%H:%M:%S) $n çıkış $? süre $(( $(date +%s) - s )) sn; $(grep '^\[kanit\]' "$O/$n.out" | tail -1 | cut -c1-160)" | tee -a "$O/ozet.txt"
  done
  for kip in tam hizli; do grep -E "ÖLDÜ|SAĞ KALDI" "$O/mut-$kip-${a/:/-}.out" | sed -E 's/ \([0-9]+\/[0-9]+ test kırmızı.*$//; s/[[:space:]]+$//' > "$O/hukum-$kip-${a/:/-}.txt"; done
  if cmp -s "$O/hukum-tam-${a/:/-}.txt" "$O/hukum-hizli-${a/:/-}.txt"; then echo "  dilim $a: hükümler AYNI ($(wc -l < "$O/hukum-tam-${a/:/-}.txt") mutant)"; else echo "  dilim $a: HÜKÜM FARKI"; diff "$O/hukum-tam-${a/:/-}.txt" "$O/hukum-hizli-${a/:/-}.txt"; fi | tee -a "$O/ozet.txt"
done
echo "$(date -u +%H:%M:%S) BİTTİ yük $(cut -d' ' -f1-3 /proc/loadavg)" | tee -a "$O/ozet.txt"
