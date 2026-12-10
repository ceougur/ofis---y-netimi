#!/bin/bash
# 10.12.2026 — BİRLEŞİK AĞAÇ (7244baf60; D BM-BIRLESIK-AGAC) ANA OTURUM AĞIR KAPISI — İKİNCİ BETİK.
#   (kos-birlesik.sh koşarken o dosya DEĞİŞTİRİLMEZ: bash betiği koşarken dosyadan okur.)
#   e2e : CI DIŞI arayüz senaryoları (ders 8, 37) BİR KEZ (BM-SORU-28 (a)): 2.5.1 aday kapısının 15'i (senaryo-210…218, is-akisi-248, raporlar, tablodan-aktar,
#         tarih-248, taslak, whatsapp) + 2.5.2'nin devir senaryoları (d5-devir-252 UTC + İstanbul, d5-devirsiz-dom-252, d5-v251-devir-252, d5t2-devirsiz — ESKI =
#         t252-s7-d: birleşik turun devirsiz ekrana etkisi —, d5t2-v251, d5t3-v251 UTC + İstanbul) + ui-ux-217. ci.yml'nin 144 e2e dosyası CI'de koşar (bağımsız
#         koşucu — KANIT KURALI 1); yerelde yinelenmez (D BM-BIRLESIK-E2E). Her senaryo kendi parçası (≤ 20 dk). v2.5.1 kopyası git worktree (ders 23 / 54);
#         koşudan önce ve sonra temiz denetlenir; ekran görüntüleri ve DOM çıktısı ağaç DIŞINDA.
#   d3  : d3 gerçek veri (görev #17; D BM-D3GV-1): --eski v2.5.0 UTC + İstanbul, v2.5.1 İstanbul; tohum 7; her biri ≤ 40 dk.
#         ÖNCEDEN YAZILAN BEKLENEN (BM-D3GV-1; birleşik tur D'nin KDV olgusu eklendi): v2.5.0 → 2 YEŞİL (S-KD-1 carileri 4 / 4), 1 KIRMIZI yalnız KDV yüzünden,
#         9 ve 19 KIRMIZI (kdv-mahsup-yapilmamis), kalan YEŞİL, sınıf dışı fark 0; v2.5.1 → 1 ve 2 KIRMIZI tasarım gereği (2.5.1 kartı Kayıt Tarihi'nde yazıyor),
#         9 / 19 KDV, kalan YEŞİL. Beklenti dışı her kırmızı ya da DURDURUR nedeni (D'nin 'mahsuptan sonra değişen ay' nedeni dahil) ders 6 ile okunur.
ANA=/home/user/ofis---y-netimi
Y=/root/destek-ortam/ana-yedek
D=$Y/yedek-ana/d2/birlesik
KD=$D/kanit
B=/root/destek-ortam/ana-yk
W=$B/birlesik
S7D=$B/s7c-ci
BEKLENEN=7244baf60
IS=${1:?iş adı: e2e | d3}
CG=/sys/fs/cgroup/memory$(grep ':memory:' /proc/self/cgroup | cut -d: -f3)
grup() { [ -r "$CG/memory.usage_in_bytes" ] && echo "grup bellek $(( $(cat $CG/memory.usage_in_bytes) / 1048576 )) / $(( $(cat $CG/memory.limit_in_bytes) / 1048576 )) MB"; }
export HUKUK_LICENSE_URL=http://127.0.0.1:9 LANG=tr_TR.UTF-8
export TMPDIR=$B/tmp-birlesik-$IS
export PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
OZ=$D/ozet-$IS.txt
mkdir -p "$KD" "$TMPDIR" || exit 1
yedekle() {
  ( cd "$Y" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add "$1" && git commit -q -m "$2" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep $((2**i)); done' _ yedek-ana/d2/birlesik "yedek-ana: birleşik ağaç ağır kapı 10.12 — $1" ) >> "$D/yedek.log" 2>&1
}
temiz() { [ -z "$(git -C "$1" status --porcelain | grep -v node_modules)" ]; }
eski_kur() {  # git worktree --detach (ders 23 / 54); node_modules bağlantısı ana depodan
  local e=$B/eski-$1
  [ -d "$e" ] || git -C "$ANA" worktree add --detach "$e" "$1" >/dev/null 2>&1 || { echo "eski kopya kurulamadı: $1" >> "$OZ"; return 1; }
  [ "$(git -C "$e" rev-parse HEAD)" = "$(git -C "$ANA" rev-parse "$1^{commit}")" ] || { echo "eski kopya yanlış commit: $1" >> "$OZ"; return 1; }
  [ -e "$e/node_modules" ] || ln -s "$ANA/node_modules" "$e/node_modules" || return 1
  temiz "$e" || { echo "eski kopya temiz değil: $1" >> "$OZ"; return 1; }
  echo "$e"
}
kos() {
  local ad=$1 tz=$2 sn=$3; shift 3
  echo "$(date -u +%H:%M:%S) BAŞLA $ad (TZ=$tz) yük $(cut -d' ' -f1-3 /proc/loadavg); $(grup)" >> "$OZ"
  ( cd "$W" && TZ=$tz KANIT_DIR="$KD" YUK_KILIT_BEKLE=5400 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 "$sn" node "$ANA/tools/kanit.mjs" kos "$ad" -- "$@" ) > "$D/$ad.out" 2>&1
  local r=$?
  echo "$(date -u +%H:%M:%S) BİTTİ $ad çıkış $r; $(grep -E '^\[kanit\]' "$D/$ad.out" | tail -1 | cut -c1-220); $(grup)" >> "$OZ"
  yedekle "$ad çıkış $r"
}
[ "$(git -C "$W" rev-parse --short=9 HEAD)" = "$BEKLENEN" ] || { echo "birleşik ağaç $BEKLENEN değil" >> "$OZ"; exit 1; }
temiz "$W" || { echo "birleşik ağaç temiz değil" >> "$OZ"; exit 1; }
[ "$(git -C "$S7D" rev-parse --short=9 HEAD)" = "c319431b4" ] && temiz "$S7D" || { echo "s7-d kopyası (c319431b4) yok ya da temiz değil" >> "$OZ"; exit 1; }
echo "$(date -u +%H:%M:%S) BAŞLADI $IS birleşik $(git -C "$W" rev-parse --short=9 HEAD); yük $(cat /proc/loadavg); disk $(df -h / | awk 'NR==2{print $4}'); $(grup)" >> "$OZ"
case $IS in
  e2e)
    V251=$(eski_kur v2.5.1) || exit 1
    for e in senaryo-210 senaryo-211 senaryo-212 senaryo-213 senaryo-214 senaryo-215 senaryo-216 senaryo-217 senaryo-218 senaryo-is-akisi-248 senaryo-raporlar \
             senaryo-tablodan-aktar senaryo-tarih-248 senaryo-taslak senaryo-whatsapp ui-ux-217 senaryo-d5-devir-252 senaryo-d5-devirsiz-dom-252; do
      kos birlesik-e2e-$e-UTC UTC 1200 env EKRAN_DIR="$TMPDIR/ekran-$e-UTC" D5_DOM_OUT="$TMPDIR/dom-$e-UTC" node test/e2e/$e.mjs
    done
    kos birlesik-e2e-senaryo-d5-v251-devir-252-UTC UTC 1200 env D5_V251="$V251" EKRAN_DIR="$TMPDIR/ekran-d5-v251-UTC" node test/e2e/senaryo-d5-v251-devir-252.mjs
    kos birlesik-e2e-senaryo-d5t2-devirsiz-UTC UTC 1200 env ESKI="$S7D" CIKTI="$D/d5t2-devirsiz-fark.json" node test/e2e/senaryo-d5t2-devirsiz.mjs
    kos birlesik-e2e-senaryo-d5t2-v251-UTC UTC 1200 env D5_V251="$V251" EKRAN_DIR="$TMPDIR/ekran-d5t2-v251-UTC" node test/e2e/senaryo-d5t2-v251.mjs
    kos birlesik-e2e-senaryo-d5t3-v251-UTC UTC 1200 env D5_V251="$V251" EKRAN_DIR="$TMPDIR/ekran-d5t3-v251-UTC" node test/e2e/senaryo-d5t3-v251.mjs
    kos birlesik-e2e-senaryo-d5-devir-252-IST Europe/Istanbul 1200 env EKRAN_DIR="$TMPDIR/ekran-d5-devir-IST" node test/e2e/senaryo-d5-devir-252.mjs
    kos birlesik-e2e-senaryo-d5t3-v251-IST Europe/Istanbul 1200 env D5_V251="$V251" EKRAN_DIR="$TMPDIR/ekran-d5t3-v251-IST" node test/e2e/senaryo-d5t3-v251.mjs
    for k in "$W" "$S7D" "$V251"; do temiz "$k" || echo "$(date -u +%H:%M:%S) KOŞUDAN SONRA TEMİZ DEĞİL: $k — $(git -C "$k" status --porcelain | grep -v node_modules | head -5 | tr '\n' ' ')" >> "$OZ"; done ;;
  d3)
    for c in "v2.5.0 UTC" "v2.5.0 Europe/Istanbul" "v2.5.1 Europe/Istanbul"; do
      set -- $c; ESKIS=$1; TZV=$2; AD=$(echo "$TZV" | tr '/' '-')
      E=$(eski_kur "$ESKIS") || exit 1
      TAP=$D/d3-$ESKIS-$AD-t7.tap
      echo "$(date -u +%H:%M:%S) BAŞLA d3 eski $ESKIS ($(git -C "$E" rev-parse --short=9 HEAD)) TZ $TZV tohum 7 yük $(cut -d' ' -f1-3 /proc/loadavg); $(grup)" >> "$OZ"
      ( cd "$W" && TZ=$TZV YUK_KILIT_BEKLE=3600 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 2400 node test/devir-d3-gercek-veri.mjs --eski "$E" --tohum 7 ) > "$TAP" 2>&1
      r=$?
      echo "$(date -u +%H:%M:%S) BİTTİ d3 $ESKIS $TZV çıkış $r; $(grep -E '^# (tests|pass|fail|cancelled|skipped) ' "$TAP" | tr '\n' ' ')" >> "$OZ"
      grep -E '^\s*(# )?not ok' "$TAP" | cut -c1-260 | sed 's/^/    /' >> "$OZ"
      grep -E 'S-KD-1 iletisi|BEKLENEN FARK|devirsiz eşdeğer|DURDURUR|veri klasörü' "$TAP" | cut -c1-300 | sed 's/^/    /' >> "$OZ"
      temiz "$E" || echo "    eski kopya koşudan sonra temiz değil: $E" >> "$OZ"
      yedekle "d3 $ESKIS $TZV çıkış $r"
    done ;;
  *) echo "bilinmeyen iş $IS" >> "$OZ"; exit 1 ;;
esac
temiz "$W" || echo "$(date -u +%H:%M:%S) BİRLEŞİK AĞAÇ KOŞUDAN SONRA TEMİZ DEĞİL" >> "$OZ"
echo "$(date -u +%H:%M:%S) $IS BİTTİ; yük $(cat /proc/loadavg)" >> "$OZ"
yedekle "$IS bitti"
