#!/bin/bash
# 2.5.2 ana oturum (03.12 23:1x) — KİBAR PAYLAŞILAN ÖLÇÜM KİLİDİ. Linux flock bekleyen yazara (özel kilit) öncelik vermez: yük koşuları paylaşılan
# kilidi art arda alınca ölçüm saatlerce bekler (03.12 Ç6-ÖN ölçümü ~30 dk, 13:53 BKT-2 27 dk). Bu sarıcı: ölçüm kilidinde ÖZEL kilit BEKLEYEN
# varsa (/proc/locks '->' WRITE) yeni paylaşılan kilit ALMAZ, ölçüm bitene kadar 15 sn arayla bakar (en çok YUK_KILIT_BEKLE sn, varsayılan 3600 —
# eski 'flock -s -w 3600' ile aynı üst sınır). Ölçüm tarafı özel kilidi BEKLEYEREK ister (flock -x -w N) ki görünür olsun.
# Kullanım: bash yuk-kilit.sh <komut...>   Çıkış: komutun çıkışı; süre dolarsa 75; kilit dosyası okunamazsa 74.
L=${YUK_KILIT_DOSYA:-/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/olcum.lock}
B=${YUK_KILIT_BEKLE:-3600}
touch "$L" 2>/dev/null; ino=$(stat -c %i "$L") || exit 74
son=$(( $(date +%s) + B ))
exec 8>"$L"
while :; do
  if ! grep -Eq -- "-> FLOCK +ADVISORY +WRITE +[0-9]+ +[0-9a-f]+:[0-9a-f]+:$ino " /proc/locks; then
    flock -s -n 8 && break
  fi
  [ "$(date +%s)" -ge "$son" ] && { echo "yuk-kilit: $B sn içinde paylaşılan kilit alınamadı" >&2; exit 75; }
  sleep 15
done
"$@"
