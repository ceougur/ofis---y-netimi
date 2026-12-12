#!/bin/bash
# 2.5.3 H1 (Banka 'Diğer İşlem' hesap kutusu + F-7 ipucu) — ana oturum yeniden koşusu (ders 16, 38, 8, 10).
# Yeni kod: /root/destek-ortam/ana-yk/h1 = d715b3cf2 (H1 ajanının yedek dalı ucu; taban t253-d3c).
# Eski kod: /root/destek-ortam/ana-yk/h1-eski = t253-d3c (1a078e9a9) + YALNIZ yeni senaryo dosyası (ders 23: ayrı kopya).
# Kullanım: bash kos-h1.sh <yeni|komsu>   — her adım tools/kanit.mjs kos ile; ham çıktı bu klasöre, özet ozet.txt.
# yeni : yeni senaryo iki TZ (UTC + İstanbul) + eski kodda kırmızı (İstanbul; ekran görüntüleri ekran-eski / ekran-yeni klasörlerine).
# komsu: ders 10 taraması (git grep hof-bank-voucher / v-other / plan-new / ev-correct / data-adv / wireVoucher / voucherForm) — 10 komşu,
#        İstanbul saatiyle (CI'dekiler orada UTC'de ayrıca koşar; banka-210-planli-yaris ve ui-ux-217 CI dışı — ders 8).
Y=/root/destek-ortam/ana-yk/h1; E=/root/destek-ortam/ana-yk/h1-eski
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/h1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
TD=/root/destek-ortam/ana-yk/tmp-h1
mkdir -p "$TD" "$O"
kos() { # $1 dizin  $2 ad  $3 TZ  geri kalan: komut
  local dir=$1 ad=$2 tz=$3; shift 3
  ( cd "$dir" && TMPDIR=$TD TZ=$tz node tools/kanit.mjs kos "$ad" -- "$@" ) > "$O/$ad.out" 2>&1
  local c=$?
  echo "$(date -u +%H:%M:%S) $ad TZ=$tz çıkış $c · $(grep -E '^# (tests|pass|fail)' "$O/$ad.out" | tr '\n' ' ')" >> "$O/ozet.txt"
  cp -f "$dir"/docs/kanit/*/"$ad".* "$O/" 2>/dev/null
  return 0
}
echo "$(date -u +%H:%M:%S) BAŞLA $1 yük $(cut -d' ' -f1-3 /proc/loadavg) yeni $(git -C $Y rev-parse --short HEAD) eski $(git -C $E rev-parse --short HEAD)" >> $O/ozet.txt
case "$1" in
  yeni)
    kos $Y h1r-yeni-utc UTC node test/e2e/senaryo-banka-h1-253.mjs
    H1_EKRAN=$O/ekran-yeni kos $Y h1r-yeni-ist Europe/Istanbul node test/e2e/senaryo-banka-h1-253.mjs
    H1_EKRAN=$O/ekran-eski kos $E h1r-eski-ist Europe/Istanbul node test/e2e/senaryo-banka-h1-253.mjs ;;
  komsu)
    for f in senaryo-banka-210 senaryo-banka-210-temel senaryo-banka-210b banka-210-planli-yaris banka-210-daha-fazla-yaris banka-230-hareket-yaris \
             senaryo-banka-rapor-243 senaryo-kart-faizi-250 ui-ux-217 senaryo-form-izolasyon-243; do
      kos $Y h1r-$f Europe/Istanbul node test/e2e/$f.mjs
    done ;;
  *) echo "kip: yeni | komsu"; exit 1 ;;
esac
echo "$(date -u +%H:%M:%S) BİTTİ $1 yük $(cut -d' ' -f1-3 /proc/loadavg)" >> $O/ozet.txt
