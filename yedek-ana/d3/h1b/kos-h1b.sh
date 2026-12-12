#!/bin/bash
# 2.5.3 H1b yeniden koşusu (ana oturum; ders 16, 38, 51, 17). Sınama ağacı ana-yk/h1b = cd71d84aa (H1b yedek dalı ucu; taban t253-d3e).
# Kurmak: git worktree add --detach /root/destek-ortam/ana-yk/h1b cd71d84aa && ln -s /home/user/ofis---y-netimi/node_modules <ağaç>/node_modules
# Kullanım: bash kos-h1b.sh <yeni|eski|komsu|g|hepsi> — her adım tools/kanit.mjs kos ile; kanıt KANIT_DIR=$O/kanit; özet $O/ozet.txt.
#   yeni : senaryo-banka-h1-253 iki TZ (ajanın sayısı 82 / 82 her birinde).
#   eski : DEPO=ana-yk/d3e (t253-d3e, kod temiz) + YENİ test dosyası, UTC — ajana göre 19 kırmızı; NEDEN okunur
#          ((a) kutu 659 / defter 659 beklenen 770; (f) 'satır yok'; Ib, Ic, Id, Ie).
#   komsu: e2e senaryo-banka-210-temel iki TZ; senaryo-banka-210, banka-210-planli-yaris (Gerçekleştir artık async), banka-210-kart-onbellek-yaris
#          (önbellek), senaryo-form-izolasyon-243 UTC; hof-bank.js'e dokunan 9 birim dosyası iki TZ. Geniş komşu taraması birleşim adayında BİR KEZ (ÖZ ELEŞTİRİ 5).
#   g    : v2.5.2'nin GERÇEK verisi (ders 17): FAZ 1 v2.5.2 kodu (hiz-d3/kod-taban = t253-taban) ekranından 653'lü aylık plan; FAZ 2 yeni kodla
#          Gerçekleştir — "Hesap: 653 · Komisyon Giderleri", defter B 653 2.500,00, sonraki dönem 19.04.2026 yine 653 beklenir (ajanın betiği).
D=/root/destek-ortam/ana-yk; K=$D/h1b; E=$D/d3e; A=/home/user/ofis---y-netimi
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/h1b
export HUKUK_LICENSE_URL=http://127.0.0.1:9
export PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
TD=$D/tmp-h1b
mkdir -p "$TD" "$O/kanit"
BIRIM="test/banka-210-arayuz-hareket.test.mjs test/banka-210-arayuz.test.mjs test/banka-210-ertelenen.test.mjs test/banka-210-fis.test.mjs test/banka-210-transfer.test.mjs test/banka-210-yetki-matrisi.test.mjs test/banka-alt-hesap-aciklama.test.mjs test/hakem-k7-kmh.test.mjs test/liste-kapisi-daha-fazla.test.mjs"
kos() { # $1 kök  $2 ad  $3 TZ  geri kalan: komut
  local kok=$1 ad=$2 tz=$3; shift 3
  ( cd "$kok" && TMPDIR=$TD TZ=$tz KANIT_DIR="$O/kanit" node tools/kanit.mjs kos "$ad" -- "$@" ) > "$O/$ad.out" 2>&1
  local c=$?; echo "$(date -u +%H:%M:%S) $ad TZ=$tz çıkış $c · $(tail -1 "$O/$ad.out" | cut -c1-160)" >> "$O/ozet.txt"
  return 0
}
yeni() {
  kos $K h1b-yeni-utc UTC node test/e2e/senaryo-banka-h1-253.mjs
  kos $K h1b-yeni-ist Europe/Istanbul node test/e2e/senaryo-banka-h1-253.mjs
}
eski() {
  [ "$(git -C $E rev-parse HEAD)" = "$(git -C $A rev-parse t253-d3e^{commit})" ] || { echo "$(date -u +%H:%M:%S) eski: d3e ağacı t253-d3e değil" >> $O/ozet.txt; return 1; }
  [ -z "$(git -C $E status -s -- server client test tools package.json)" ] || { echo "$(date -u +%H:%M:%S) eski: d3e ağacında değişmiş kod" >> $O/ozet.txt; return 1; }
  DEPO=$E kos $K h1b-eski-d3e-utc UTC node test/e2e/senaryo-banka-h1-253.mjs
}
komsu() {
  kos $K h1b-k-210-temel-utc UTC node test/e2e/senaryo-banka-210-temel.mjs
  kos $K h1b-k-210-temel-ist Europe/Istanbul node test/e2e/senaryo-banka-210-temel.mjs
  kos $K h1b-k-210-utc UTC node test/e2e/senaryo-banka-210.mjs
  kos $K h1b-k-210-planli-yaris-utc UTC node test/e2e/banka-210-planli-yaris.mjs
  kos $K h1b-k-210-kart-onbellek-yaris-utc UTC node test/e2e/banka-210-kart-onbellek-yaris.mjs
  kos $K h1b-k-form-izolasyon-243-utc UTC node test/e2e/senaryo-form-izolasyon-243.mjs
  kos $K h1b-k-birim-utc UTC node --test $BIRIM
  kos $K h1b-k-birim-ist Europe/Istanbul node --test $BIRIM
}
g() {
  local G=$TD/g; local T=$D/hiz-d3/kod-taban
  [ "$(git -C $T rev-parse HEAD)" = "$(git -C $A rev-parse t253-taban^{commit})" ] || { echo "$(date -u +%H:%M:%S) g: kod-taban t253-taban değil" >> $O/ozet.txt; return 1; }
  rm -rf "$G" && mkdir -p "$G/v1" && ln -s $A/node_modules $G/node_modules || return 1
  git -C $K show HEAD:docs/kanit/2026-12-12/h1b/h1b-betik-g-eski-veri.mjs.txt > $G/g.mjs || return 1
  FAZ=1 DEPO=$T VERI=$G/v1 kos $K h1b-g-faz1-v252 UTC node $G/g.mjs
  cp -a $G/v1 $G/v2 || return 1
  FAZ=2 DEPO=$K VERI=$G/v2 EKRAN=$O/ekran-g kos $K h1b-g-faz2-yeni UTC node $G/g.mjs
}
echo "$(date -u +%H:%M:%S) BAŞLA $1 yük $(cut -d' ' -f1-3 /proc/loadavg) HEAD $(git -C $K rev-parse --short HEAD)" >> $O/ozet.txt
case "$1" in
  yeni) yeni ;; eski) eski ;; komsu) komsu ;; g) g ;;
  hepsi) yeni; eski; komsu; g ;;
  *) echo "kip: yeni | eski | komsu | g | hepsi"; exit 1 ;;
esac
echo "$(date -u +%H:%M:%S) BİTTİ $1" >> $O/ozet.txt
