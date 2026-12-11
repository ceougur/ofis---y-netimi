#!/bin/bash
# 2.5.2 — KİBAR PAYLAŞILAN ÖLÇÜM KİLİDİ (ders 15 / 52). Ölçüm kilidinde ÖZEL kilit BEKLEYEN varsa (/proc/locks '->' WRITE) yeni paylaşılan
# kilit ALMAZ, ölçüm bitene kadar 5 sn arayla bakar (en çok YUK_KILIT_BEKLE sn, varsayılan 3600). Ölçüm tarafı özel kilidi BEKLEYEREK ister
# (flock -x -w N <kilit>) ki görünür olsun. Kullanım: bash yuk-kilit.sh <komut...>  Çıkış: komutun çıkışı; süre dolarsa 75; kilit okunamazsa 74.
# Kopmadan sonra ortam-kur.sh bunu ORTAM klasörüne kopyalar (kaynak: depo).
L=${YUK_KILIT_DOSYA:-/root/destek-ortam/olcum.lock}
B=${YUK_KILIT_BEKLE:-3600}
[ -e "$L" ] || touch "$L" 2>/dev/null
ino=$(stat -L -c %i "$L") || exit 74
son=$(( $(date +%s) + B ))
exec 9<"$L"
while :; do
  if ! grep -Eq -- "-> FLOCK +ADVISORY +WRITE +[0-9]+ +[0-9a-f]+:[0-9a-f]+:$ino " /proc/locks; then
    flock -s -n 9 && break
  fi
  [ "$(date +%s)" -ge "$son" ] && { echo "yuk-kilit: $B sn içinde paylaşılan kilit alınamadı" >&2; exit 75; }
  sleep 5
done
"$@"
