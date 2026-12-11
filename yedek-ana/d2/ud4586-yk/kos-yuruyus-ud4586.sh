#!/bin/bash
# 2.5.2 ana oturum — UD #4586 düzeltme turunun DAR EKRAN YÜRÜYÜŞÜ (yuruyus-ud4586.mjs; k2 + b2). İstanbul saatinde (kullanıcının gerçek kurulumu — ders 14), yük sarıcısıyla (ders 52).
# Geçici veri belleğe (S-DISK-3 = A): TMPDIR=/dev/shm/yuruyus-ud4586-<saat>; sonunda yalnız bu tam yol silinir. Betikler KOŞMADAN ÖNCE ana yedek dalına gönderilir (KOPMA KURTARMA (3)).
# Kullanım: bash kos-yuruyus-ud4586.sh <kod kökü> [KIP]   (KIP: k2,b2 | hepsi; varsayılan hepsi)
D=/root/destek-ortam/ana-yedek/yedek-ana/d2/ud4586-yk
KOD=${1:?kod kökü}
KIP=${2:-hepsi}
SAAT=$(date -u +%H%M)
OUTD="$D/ekran-$SAAT"
TMPD="/dev/shm/yuruyus-ud4586-$SAAT"
export PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
export HUKUK_LICENSE_URL=http://127.0.0.1:9
mkdir -p "$OUTD" "$TMPD" || exit 1
cd "$D" || exit 1
echo "$(date -u +%H:%M:%S) BAŞLA ekran $SAAT kip $KIP · kod $(git -C "$KOD" rev-parse --short=9 HEAD) · yük $(cut -d' ' -f1-3 /proc/loadavg)" | tee -a ozet-ekran.txt
YUK_KILIT_BEKLE=3600 timeout 1800 bash /root/destek-ortam/yuk-kilit.sh env TZ=Europe/Istanbul TMPDIR="$TMPD" ROOT="$KOD" OUT="$OUTD" KIP="$KIP" node "$D/yuruyus-ud4586.mjs" > "$OUTD/kosu.out" 2>&1
rc=$?
echo "$(date -u +%H:%M:%S) BİTTİ ekran $SAAT çıkış $rc · $(grep -c '^UYUYOR' "$OUTD/kosu.out") uyuyor, $(grep -c '^UYMUYOR' "$OUTD/kosu.out") uymuyor, $(grep -c '^HATA' "$OUTD/kosu.out") hata" | tee -a ozet-ekran.txt
rm -rf "$TMPD"
exit $rc
