#!/bin/bash
# 2.5.3 G1d dar test (ana oturum; S-G1-TAM-FREN = A — kullanıcı 21.12.2026 ~18:05 UTC, AYNEN: "Önerini uygula, testi düzelt, taşımayı 2.5.4'e yaz").
# Fark: test/tyk-tur2b1-250.test.mjs liste satırı eşdeğerliği (head) collectLeft'i karşılaştırmaz; program değişmez (t253-g1c-aday → t253-g1d-aday).
# BEKLENEN (önceden yazıldı): yeni (G1d) iki TZ: çıkış 0, fail 0 — 15 yazım yolunun HEPSİ ilk kez koşar (G1b'de ilk adımda durmuştu);
#   eski (G1c) iki TZ: çıkış 1, 'kart aç (Mevcut Borç): okuma (tek cari) = Taksitler satırı' ve farkta YALNIZ "collectLeft":850;
#   mutant (G1d + okumada ownRemaining + 1, server/routes/plans.mjs withRoom) UTC: çıkış 1, aynı adımda farkta ownRemaining 851 ↔ 850 (testin dişi).
# Kullanım: bash g1d-dar.sh — çıktılar bu klasörde (ozet.txt).
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/g1d
YENI=/root/destek-ortam/ana-yk/g1d-dene   # dal g1d-253 = t253-g1d-aday
ESKI=/root/destek-ortam/ana-yk/g1c        # dal g1c-253 = t253-g1c-aday
MUT=/root/destek-ortam/ana-yk/g1d-mut     # t253-g1d-aday + tek satır mutant (commit'siz)
TMPD=/root/destek-ortam/g1d-tmp
T=test/tyk-tur2b1-250.test.mjs
export HUKUK_LICENSE_URL=http://127.0.0.1:9
mkdir -p "$O" "$TMPD"
kos() { # ad klasör etiket tz
  ( cd "$2" && TZ=$4 TMPDIR=$TMPD bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 900 node --disable-warning=ExperimentalWarning --test $T > "$O/$1-$3.txt" 2>&1 )
  local c=$?
  echo "$1 $3 çıkış $c · $(grep -E '^# (tests|pass|fail|cancelled|skipped|todo) ' "$O/$1-$3.txt" | tr '\n' ' ') · ilk kırmızı: $(grep -m1 -E '^ +(kart|taksit|Otomatik|cari|tahsilat|ödeme|iade)[^:]*: ' "$O/$1-$3.txt" | sed 's/^ *//' | cut -c1-110)" | tee -a "$O/ozet.txt"
}
echo "G1d dar · başladı $(date -u +%H:%M:%S) · yeni $(git -C $YENI rev-parse --short HEAD) · eski $(git -C $ESKI rev-parse --short HEAD) · mutant tabanı $(git -C $MUT rev-parse --short HEAD) · yük $(cut -d' ' -f1-3 /proc/loadavg)" | tee "$O/ozet.txt"
git -C $YENI status -s > "$O/status-yeni-once.txt"; git -C $ESKI status -s > "$O/status-eski-once.txt"; git -C $MUT diff > "$O/mutant.diff"
for tz in UTC Europe/Istanbul; do e=${tz##*/}; [ "$e" = Istanbul ] && e=IST; kos yeni $YENI $e $tz; kos eski $ESKI $e $tz; done
kos mutant $MUT UTC UTC
for f in eski-UTC eski-IST; do echo "$f farkta collectLeft: $(grep -c '"collectLeft":850}' "$O/$f.txt") satır" | tee -a "$O/ozet.txt"; done
echo "mutant farkta ownRemaining 851: $(grep -c '"ownRemaining":851' "$O/mutant-UTC.txt") satır" | tee -a "$O/ozet.txt"
git -C $YENI status -s > "$O/status-yeni-sonra.txt"; git -C $ESKI status -s > "$O/status-eski-sonra.txt"
echo "bitti $(date -u +%H:%M:%S) · yük $(cut -d' ' -f1-3 /proc/loadavg)" | tee -a "$O/ozet.txt"
