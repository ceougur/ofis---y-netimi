#!/bin/bash
# 2.5.4 — AYNI ANDA EN ÇOK 3 YÜK KOŞUSU (YER ile değişir) + ölçüm kilidi (yuk-kilit.sh). Çok ajanlı dalgada makine 4 çekirdeği aşmasın diye.
# SIRA (22.12.2026, kullanıcı uyarısı, D BM-254-KALITE): ilk gelen ilk girer; ONCELIK=9 (ana oturumun acele etmeyen koşusu) herkesten sonra. Sıra başındaki, 1 dk'lık yük YUK_SINIR'ı (4.5)
# aşarken en çok 5 dk bekler. Boş yer yoksa bekler (en çok YER_BEKLE sn, varsayılan 1800; dolarsa çıkış 75 = KOŞULMADI, sonuç değildir). İç içe çağrı yeni yer istemez.
# Kullanım: bash yuk-yer.sh timeout -k 5 <sn> <komut...>   (süre sınırı İÇERİDE yazılır; bekleme süreye girmez)
O=${YUK_YER_KLASOR:-/root/destek-ortam}
if [ -z "${YUK_YER_ICERDE:-}" ]; then
  S=$O/yer-sira; mkdir -p "$S"; bilet=$S/${ONCELIK:-5}-$(date +%s%N)-$$; : > "$bilet"; trap 'rm -f "$bilet"' EXIT
  son=$(( $(date +%s) + ${YER_BEKLE:-1800} )); al=; bas=
  while :; do
    ilk=1; for f in "$S"/*; do [ "$f" = "$bilet" ] && break; p=${f##*-}; if kill -0 "$p" 2>/dev/null; then ilk=; break; else rm -f "$f"; fi; done
    if [ -n "$ilk" ]; then
      bas=${bas:-$(date +%s)}
      if [ "$(awk -v s="${YUK_SINIR:-4.5}" '{print ($1>s)}' /proc/loadavg)" = 0 ] || [ $(( $(date +%s) - bas )) -ge 300 ]; then
        kac=${YER:-3}; [ "$(awk '{print ($1<3.0)}' /proc/loadavg)" = 1 ] && kac=$((kac + 1)) # yük 3'ün altındaysa bir yer daha (dört çekirdek boş durmasın)
        for i in $(seq 1 "$kac"); do exec 8>"$O/yer-$i.lock"; flock -n 8 && { al=$i; break; }; done
        [ -n "$al" ] && break
      fi
    fi
    [ "$(date +%s)" -ge "$son" ] && { echo "yuk-yer: ${YER_BEKLE:-1800} sn içinde boş yer çıkmadı, komut KOŞULMADI" >&2; exit 75; }
    sleep 2
  done
  rm -f "$bilet"; export YUK_YER_ICERDE=1
fi
bash /root/destek-ortam/yuk-kilit.sh "$@" 8>&-
