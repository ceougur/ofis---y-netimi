#!/usr/bin/env bash
# CI #1166 (c5579a16e, DALGA 2 birleşimi) kırmızılarının NEDENİNİ yerelde okuma (ders 4, 38; "varsayma doğrula").
# Üç düşen test: (1) e2e senaryo-d4a11-rapor-merkezi-252 '(b) bağlanışta eşitleme gerçekten oldu (eşitleme 0)' (Linux e2e);
# (2) test/edm-gercek-duzenek.test.mjs:345 askı (Windows Node 22; 2.5.0 CI #1078'de Linux Node 22'de aynı ad + neden);
# (3) test/mobil-ozet-olcek-247.test.mjs:84 olay döngüsü oranı 0,41 > 0,35 (Windows Node 22).
# Kopyalar: yeni = c5579a16e, eski = t252-d2-oncesi (git archive; ders 23). node_modules ana ağaca bağlantı (npm ci YOK; ders 29).
# Zorla (ders 20): d4a11'in (b) adımından önce düşen okuma işaretliyken bir planlı yenileme (hello) beklenir → eşitleme before1'den ÖNCE olur.
# Kullanım: bash kos.sh <cikti-klasoru>
OUT=${1:?cikti klasoru}
ANA=/home/user/ofis---y-netimi
O=/root/destek-ortam
K=$O/ci1166
mkdir -p "$OUT" "$K" || exit 1
export PLAYWRIGHT_BROWSERS_PATH=$O/pw-1194 HUKUK_LICENSE_URL=http://127.0.0.1:9
kur() { # $1 = ad, $2 = commit
  local d=$K/$1
  [ -d "$d/server" ] && return 0
  mkdir -p "$d" && git -C "$ANA" archive "$2" server client test tools package.json package-lock.json | tar -x -C "$d" && ln -s "$ANA/node_modules" "$d/node_modules" || return 1
  # zorla kopya: (b) adımının ön koşulu — 'before1' sayılmadan önce bir planlı yenileme (hello) gelir
  python3 -I - "$d/test/e2e/senaryo-d4a11-rapor-merkezi-252.mjs" "$d/test/e2e/senaryo-d4a11-zorla-ci1166.mjs" <<'EOF' || return 1
import sys
src = open(sys.argv[1], encoding="utf-8").read()
key = "  const before1 = await counters();\n"
assert src.count(key) == 1, "anahtar satır tek değil"
src = src.replace(key, "  await nextHellos(1); // ZORLA (ci1166): düşen okuma işaretliyken planlı yenileme before1'den önce\n" + key)
open(sys.argv[2], "w", encoding="utf-8").write(src)
print("zorla kopya yazıldı")
EOF
}
kur yeni c5579a16e || { echo "yeni kopya kurulamadı"; exit 1; }
kur eski t252-d2-oncesi || { echo "eski kopya kurulamadı"; exit 1; }
echo "kopyalar: $(du -sh $K | cut -f1)" | tee "$OUT/ozet.txt"

# (3) ÖLÇÜM — olay döngüsü oranı: tek tek, flock -x (ders 15, 52); her sürüm 3 kez, sırayla dönüşümlü.
(
  flock -x -w 900 9 || { echo "ölçüm kilidi alınamadı"; exit 1; }
  echo "== (3) mobil-ozet-olcek-247 (Linux, Node $(node -v)) yük başta: $(cat /proc/loadavg)"
  for i in 1 2 3; do
    for s in yeni eski; do
      (cd $K/$s && timeout -k 5 300 node --test --test-reporter=tap test/mobil-ozet-olcek-247.test.mjs > "$OUT/mobil-$s-$i.tap" 2>&1); c=$?
      echo "$s #$i çıkış $c · $(grep -h 'en uzun kesintisiz' "$OUT/mobil-$s-$i.tap" | head -1) · $(grep -h '^# fail' "$OUT/mobil-$s-$i.tap")"
    done
  done
  echo "yük sonda: $(cat /proc/loadavg)"
) 9>$O/olcum.lock 2>&1 | tee -a "$OUT/ozet.txt"

# (2) YÜK — EDM eşzamanlı askı testi (yeni kod), yük sarıcısıyla.
echo "== (2) edm-gercek-duzenek (yeni) yük başta: $(cat /proc/loadavg)" | tee -a "$OUT/ozet.txt"
(cd $K/yeni && bash $O/yuk-kilit.sh timeout -k 5 900 node --test --test-reporter=tap test/edm-gercek-duzenek.test.mjs > "$OUT/edm-yeni.tap" 2>&1); c=$?
echo "edm yeni çıkış $c · $(grep -h '^# tests\|^# pass\|^# fail\|^# cancelled' "$OUT/edm-yeni.tap" | tr '\n' ' ')" | tee -a "$OUT/ozet.txt"

# (1) YÜK — d4a11 e2e: yeni / eski × olağan / zorla (TZ=UTC, CI gibi).
for s in yeni eski; do
  for v in senaryo-d4a11-rapor-merkezi-252 senaryo-d4a11-zorla-ci1166; do
    (cd $K/$s && TZ=UTC bash $O/yuk-kilit.sh timeout -k 5 900 node --disable-warning=ExperimentalWarning test/e2e/$v.mjs > "$OUT/e2e-$s-$v.log" 2>&1); c=$?
    echo "e2e $s $v çıkış $c · $(grep -h 'geçti, .* kaldı' "$OUT/e2e-$s-$v.log" | tail -1 | cut -c1-120) · $(grep -h '✗' "$OUT/e2e-$s-$v.log" | head -3 | tr '\n' ' ')" | tee -a "$OUT/ozet.txt"
  done
done
echo "BİTTİ $(date -u +%H:%M) yük $(cat /proc/loadavg)" | tee -a "$OUT/ozet.txt"
