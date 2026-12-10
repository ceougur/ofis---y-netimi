#!/bin/bash
# 2.5.2 ana oturum — BİRLEŞİK AĞAÇ EKRAN YÜRÜYÜŞÜ (BM-SORU-28 (a)): birleşik ağaçta (7244baf60), İstanbul saatinde (kullanıcının gerçek kurulumu — ders 14), yük sarıcısıyla (ders 52).
# Geçici veri belleğe (S-DISK-3 = A): TMPDIR=/dev/shm/yuruyus-birlesik-<saat>; sonunda yalnız bu tam yol silinir. Betik KOŞMADAN ÖNCE ana yedek dalına gönderilir (KOPMA KURTARMA (3)).
# Kullanım: bash kos-yuruyus.sh [KIP]   (KIP: d1,d2s,d2,d3,d4,k2,k34 | hepsi; varsayılan hepsi)
D=/root/destek-ortam/ana-yedek/yedek-ana/d2/birlesik
KOD=/root/destek-ortam/ana-yk/birlesik
KIP=${1:-hepsi}
SAAT=$(date -u +%H%M)
OUTD="$D/ekran/$SAAT"
TMPD="/dev/shm/yuruyus-birlesik-$SAAT"
export PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
export HUKUK_LICENSE_URL=http://127.0.0.1:9
mkdir -p "$OUTD" "$TMPD" || exit 1
cd "$D" || exit 1
echo "$(date -u +%H:%M:%S) BAŞLA ekran $SAAT kip $KIP · kod $(git -C "$KOD" rev-parse --short HEAD) · yük $(cut -d' ' -f1-3 /proc/loadavg)" | tee -a ozet-ekran.txt
YUK_KILIT_BEKLE=3600 timeout 2400 bash /root/destek-ortam/yuk-kilit.sh env TZ=Europe/Istanbul TMPDIR="$TMPD" ROOT="$KOD" OUT="$OUTD" KIP="$KIP" node "$D/yuruyus-birlesik.mjs" > "$OUTD/kosu.out" 2>&1
rc=$?
echo "$(date -u +%H:%M:%S) BİTTİ ekran $SAAT çıkış $rc · $(grep -c '^UYUYOR' "$OUTD/kosu.out") uyuyor, $(grep -c '^UYMUYOR' "$OUTD/kosu.out") uymuyor, $(grep -c '^HATA' "$OUTD/kosu.out") hata" | tee -a ozet-ekran.txt
rm -rf "$TMPD"
exit $rc
