#!/usr/bin/env bash
# CI #1166 (1) düzeltmesi — senaryo-d4a11-rapor-merkezi-252 (b) ölçüm penceresi yarışı (ders 20, 38). Düzeltme ana ağaçta (commit'lenmemiş test farkı):
# T1'den önce planlı yenilemeye eşlenir + ölçüm başında düşen okuma işareti okunur ('(b) ön koşul').
# Kanıt: (A) düzeltilmiş test ana ağaçta UTC × 3 + Europe/Istanbul × 3 (kanit kos, KANIT_DIR = depo kanıt klasörü);
#        (B) ZORLA: düzeltilmiş teste kos.sh'teki ön koşul (before1'den önce planlı yenileme) eklenir → '(b) ön koşul' NEDENİYLE düşmeli (yanıltıcı '(b) eşitleme 0' değil);
#        (C) TESTİN DİŞİ (ders 7): İş R'nin (adcd0ccc9) ürün farkı geri alınmış kopyada düzeltilmiş test KIRMIZI olmalı;
#        (D) ders 58 kaynak tarayıcıları ana ağaçta.
# Kullanım: bash duzeltme.sh <depo-kanit-klasoru> <cikti-klasoru>
KD=${1:?depo kanit klasoru}; OUT=${2:?cikti klasoru}
ANA=/home/user/ofis---y-netimi
O=/root/destek-ortam
K=$O/ci1166
T=test/e2e/senaryo-d4a11-rapor-merkezi-252.mjs
mkdir -p "$KD" "$OUT" || exit 1
export PLAYWRIGHT_BROWSERS_PATH=$O/pw-1194 HUKUK_LICENSE_URL=http://127.0.0.1:9
git -C $ANA diff --quiet -- $T && { echo "ana ağaçta test farkı YOK — düzeltme uygulanmamış"; exit 1; }
git -C $ANA diff --stat | tee "$OUT/ana-fark.txt"
# kopyalar: duz = c5579a16e + düzeltilmiş test; mut = duz + İş R ürün farkı geri alınmış
for n in duz mut; do
  d=$K/$n
  if [ ! -d "$d/server" ]; then
    mkdir -p "$d" && git -C $ANA archive c5579a16e server client test tools bulut package.json package-lock.json | tar -x -C "$d" && ln -s $ANA/node_modules "$d/node_modules" || exit 1
    cp $ANA/$T "$d/$T" || exit 1
  fi
done
git -C $ANA show adcd0ccc9 -- client/assets/hof-report-center.js > "$OUT/is-r.patch" || exit 1
(cd $K/mut && git apply -R --check "$OUT/is-r.patch" && git apply -R "$OUT/is-r.patch") 2>&1 | tee "$OUT/mut-uygula.txt"
(cd $K/mut && git apply --check "$OUT/is-r.patch") >/dev/null 2>&1 && echo "mut: İş R farkı geri alındı (yeniden uygulanabilir)" | tee -a "$OUT/mut-uygula.txt" || { echo "mut kopyası kurulamadı"; exit 1; }
python3 -I - "$K/duz/$T" "$K/duz/test/e2e/senaryo-d4a11-zorla2-ci1166.mjs" <<'EOF' || exit 1
import sys
src = open(sys.argv[1], encoding="utf-8").read()
key = "  const before1 = await counters();\n"
assert src.count(key) == 1, "anahtar satır tek değil"
open(sys.argv[2], "w", encoding="utf-8").write(src.replace(key, "  await nextHellos(1); // ZORLA (ci1166): düşen okuma işaretliyken planlı yenileme before1'den önce\n" + key))
print("zorla2 kopya yazıldı")
EOF
oz() { echo "$1 çıkış $2 · $(grep -h 'geçti, .* kaldı' "$3" | tail -1 | cut -c1-110) · $(grep -h '✗\|ön koşul' "$3" | head -4 | tr '\n' ' ' | cut -c1-420)" | tee -a "$OUT/ozet.txt"; }
echo "== başta yük $(cat /proc/loadavg) $(date -u +%H:%M)" | tee -a "$OUT/ozet.txt"
# (A) ana ağaç, düzeltilmiş test, iki TZ × 3
for tz in UTC Europe/Istanbul; do
  for i in 1 2 3; do
    ad="e2e-d4a11-duz-${tz//\//_}-$i"
    (cd $ANA && TZ=$tz KANIT_DIR=$KD bash $O/yuk-kilit.sh timeout -k 5 900 node tools/kanit.mjs kos $ad -- node --disable-warning=ExperimentalWarning $T > "$OUT/$ad.log" 2>&1); oz "$ad" $? "$OUT/$ad.log"
  done
done
# (B) zorla2 (düzeltilmiş test + gap'e planlı yenileme)
(cd $K/duz && TZ=UTC bash $O/yuk-kilit.sh timeout -k 5 900 node --disable-warning=ExperimentalWarning test/e2e/senaryo-d4a11-zorla2-ci1166.mjs > "$OUT/zorla2-UTC.log" 2>&1); oz "zorla2-UTC" $? "$OUT/zorla2-UTC.log"
# (C) testin dişi: İş R geri alınmış ürün + düzeltilmiş test
(cd $K/mut && TZ=UTC bash $O/yuk-kilit.sh timeout -k 5 900 node --disable-warning=ExperimentalWarning $T > "$OUT/mut-isr-UTC.log" 2>&1); oz "mut-isr-UTC" $? "$OUT/mut-isr-UTC.log"
# (D) ders 58 kaynak tarayıcıları (ana ağaç)
(cd $ANA && KANIT_DIR=$KD bash $O/yuk-kilit.sh timeout -k 5 900 node tools/kanit.mjs kos tarayicilar-ci1166 -- node --test test/lisans-servisi-izolasyonu.test.mjs test/platform-tasinabilirlik.test.mjs test/yazim-duzeni.test.mjs test/ci-kapi-listesi.test.mjs test/kanit-araci.test.mjs > "$OUT/tarayicilar.log" 2>&1); echo "tarayicilar çıkış $? · $(grep -h '^# tests\|^# pass\|^# fail\|^ℹ tests\|^ℹ pass\|^ℹ fail' "$OUT/tarayicilar.log" | tr '\n' ' ')" | tee -a "$OUT/ozet.txt"
echo "BİTTİ $(date -u +%H:%M) yük $(cat /proc/loadavg)" | tee -a "$OUT/ozet.txt"
