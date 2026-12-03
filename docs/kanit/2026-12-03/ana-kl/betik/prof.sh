#!/bin/bash
# 2.5.2 ana oturum — kilit birleşimi: cari yazım yolunun CPU profili (çözümleme; ölçüm kanıtı DEĞİL — paylaşılan kilit). Taban ↔ yeni, her koşu taze veri kopyası.
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
D=$SP/k252-kl3; O=$D/olcum; V=$O/pveri
for v in taban yeni; do
  case $v in taban) R=/dev/shm/kl-hiz-taban ;; yeni) R=/dev/shm/sa-kl ;; esac
  rm -rf "$V" && cp -a "$SP/ana-kabul/temiz-100k" "$V" || exit 1
  ( cd $D && HUKUK_LICENSE_URL=http://127.0.0.1:9 timeout -k 5 600 flock -s "$SP/olcum.lock" node --disable-warning=ExperimentalWarning prof-yazim.mjs "$R" "$V" "$O/prof-$v.txt" 8 ) > "$O/prof-$v.konsol" 2>&1
  echo "$(date -u +%H:%M) profil $v çıkış $? · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$O/ADIMLAR.txt"
done
rm -rf "$V"
