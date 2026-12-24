#!/bin/bash
# 2.5.4 — AYNI ANDA EN ÇOK 3 YÜK KOŞUSU (YER ile değişir) + ölçüm kilidi (yuk-kilit.sh). Çok ajanlı dalgada makine 4 çekirdeği aşmasın diye.
# Boş yer yoksa bekler (en çok YER_BEKLE sn, varsayılan 1800; dolarsa çıkış 75 = KOŞULMADI, sonuç değildir). İç içe çağrı yeni yer istemez.
# Kullanım: bash yuk-yer.sh timeout -k 5 <sn> <komut...>   (süre sınırı İÇERİDE yazılır; bekleme süreye girmez)
O=${YUK_YER_KLASOR:-/root/destek-ortam}
if [ -z "${YUK_YER_ICERDE:-}" ]; then
  son=$(( $(date +%s) + ${YER_BEKLE:-1800} )); al=
  while :; do
    for i in $(seq 1 "${YER:-3}"); do exec 8>"$O/yer-$i.lock"; flock -n 8 && { al=$i; break; }; done
    [ -n "$al" ] && break
    [ "$(date +%s)" -ge "$son" ] && { echo "yuk-yer: ${YER_BEKLE:-1800} sn içinde boş yer çıkmadı, komut KOŞULMADI" >&2; exit 75; }
    sleep 2
  done
  export YUK_YER_ICERDE=1
fi
bash /root/destek-ortam/yuk-kilit.sh "$@" 8>&-
