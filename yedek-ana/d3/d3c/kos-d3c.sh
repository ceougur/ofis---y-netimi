#!/bin/bash
# 2.5.3 DZ1 ana oturum yeniden koşusu (ders 16): d3c = t253-d3b + DZ1 (t253-d3c = 1a078e9a9; /root/destek-ortam/ana-yk/d3c).
# Eski kod = t253-d3b AYRI kopyası (/root/destek-ortam/ana-yk/dz1-eski) + yalnız DZ1'in yeni testi ve fikstürü (ders 23 / 51); e2e eski kod = yeni ağaçtaki senaryo DEPO=eski kopya.
# Değişen alanın testleri + kaynak tarayıcılar (ders 58) iki TZ; eski kod kırmızısının NEDENİ çıktıdan okunur (ders 38). Komşu taraması birleşim adayında (ÖZ ELEŞTİRİ (5)).
# Kullanım: bash yuk-kilit.sh bash kos-d3c.sh
D=/root/destek-ortam/ana-yk; N=$D/d3c; E=$D/dz1-eski
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/d3c
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 LANG=tr_TR.UTF-8
TD=$D/tmp-d3c; mkdir -p "$TD" "$O"
kos() { # $1 klasör  $2 ad  $3 TZ  geri kalan: komut
  local k=$1 ad=$2 tz=$3; shift 3
  ( cd "$k" && TMPDIR=$TD TZ=$tz node tools/kanit.mjs kos "$ad" -- "$@" ) > "$O/$ad.out" 2>&1
  local c=$?; echo "$(date -u +%H:%M:%S) $ad TZ=$tz çıkış $c" >> "$O/ozet.txt"
  cp -f "$k"/docs/kanit/*/"$ad".* "$O/" 2>/dev/null
  return 0
}
[ "$(git -C $N rev-parse HEAD)" = "1a078e9a962df87b9c54ae078bedde0ac8857a1a" ] || { echo "d3c HEAD beklenen değil" >> $O/ozet.txt; exit 1; }
[ "$(git -C $E rev-parse HEAD)" = "42982336dcc2166bb08031dcdb8945a0b7af13da" ] || { echo "eski HEAD beklenen değil" >> $O/ozet.txt; exit 1; }
echo "$(date -u +%H:%M:%S) BAŞLA yük $(cut -d' ' -f1-3 /proc/loadavg)" >> $O/ozet.txt
TB="test/devir-dz1-253.test.mjs test/devir-p3a-rapor-253.test.mjs"
TS="test/lisans-servisi-izolasyonu.test.mjs test/platform-tasinabilirlik.test.mjs test/yazim-duzeni.test.mjs test/ci-kapi-listesi.test.mjs test/kanit-araci.test.mjs"
for tz in UTC Europe/Istanbul; do
  t=${tz##*/}
  kos $N d3c-birim-$t $tz node --disable-warning=ExperimentalWarning --test $TB $TS
  kos $E dz1-eski-birim-$t $tz node --disable-warning=ExperimentalWarning --test test/devir-dz1-253.test.mjs
  kos $N d3c-e2e-p3a-$t $tz node test/e2e/senaryo-p3a-devir-253.mjs
  kos $N dz1-eski-e2e-p3a-$t $tz env DEPO=$E node test/e2e/senaryo-p3a-devir-253.mjs
done
echo "$(date -u +%H:%M:%S) BİTTİ yük $(cut -d' ' -f1-3 /proc/loadavg)" >> $O/ozet.txt
