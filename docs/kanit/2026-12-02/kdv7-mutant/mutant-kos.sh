#!/bin/bash
# KDV-7 mutant koşusu: her mutant için yeni deterministik test + rastgele sınıf (KDV-7). Çıktı: $OUT/<mutant>.tap + özet.
MUT=/dev/shm/kdv7-t/mut
OUT=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kdv7/cikti/mutant
mkdir -p "$OUT"
cd "$MUT" || exit 1
: > "$OUT/ozet.txt"
for m in M1-adim-hep M2-adim-kesin M3-son-fis M4-kilit M5-span-yok M6-ay-esit M7-ad-ters M8-not-her-aralik; do
  python3 -I /tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kdv7/betik/mutant.py "$MUT" "$m" || exit 1
  env TZ=UTC HUKUK_LICENSE_URL=http://127.0.0.1:9 timeout -k 5 300 node --test test/kdv-ozeti-kayitsiz-atlama-252.test.mjs > "$OUT/$m-deterministik.tap" 2>&1
  a=$?
  env TZ=UTC HUKUK_LICENSE_URL=http://127.0.0.1:9 timeout -k 5 600 node --test --test-name-pattern="KDV-7" test/kdv-ozeti-rastgele-251.test.mjs > "$OUT/$m-rastgele.tap" 2>&1
  b=$?
  echo "$m deterministik çıkış $a ($(grep -E '^# (pass|fail)' "$OUT/$m-deterministik.tap" | tr '\n' ' ')) · rastgele çıkış $b ($(grep -E '^# (pass|fail)' "$OUT/$m-rastgele.tap" | tr '\n' ' ')$(grep -o '[0-9]* tohumda [0-9]* sapma' "$OUT/$m-rastgele.tap" | head -1))" >> "$OUT/ozet.txt"
done
python3 -I /tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kdv7/betik/mutant.py "$MUT" geri
git -C "$MUT" status -s >> "$OUT/ozet.txt"
cat "$OUT/ozet.txt"
