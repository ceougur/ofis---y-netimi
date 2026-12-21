#!/bin/bash
# Farktaki kabul testinin dişi: mutantlar AYRI kopyada (T/m). Kullanım: m1-mutant.sh <kopya>
M=$1; cd "$M" || exit 1
kos() { TZ=UTC HUKUK_LICENSE_URL=http://127.0.0.1:9 timeout -k 5 200 node --test --test-name-pattern "$2" test/msux-oturum-kilidi-253.test.mjs > "$TMPDIR/mut.txt" 2>&1; local c=$?; echo "== $1: çıkış $c; $(grep -E '^# (tests|pass|fail|cancelled) ' "$TMPDIR/mut.txt" | tr '\n' ' ')$(grep -E '^ℹ (tests|pass|fail|cancelled) ' "$TMPDIR/mut.txt" | tr '\n' ' ')"; grep -E "ay ay ileri|fiyat 150|1[05]0000|AssertionError" "$TMPDIR/mut.txt" | head -8 | cut -c1-200; }
P="ara günün stok değeri"
F=server/routes/ledger.mjs
kos "mutantsız" "$P"
sed -i 's/^    oturumKilidiDegisti = true;$/    oturumKilidiDegisti = target === "2026-12-31";/' $F; git diff --stat | tail -1; kos "M1 yalnız yıl sonu kilidinde donar" "$P"; git checkout -q -- $F
sed -i 's/^    oturumKilidiDegisti = true;$/    oturumKilidiDegisti = target !== "2026-12-31";/' $F; git diff --stat | tail -1; kos "M2 yıl sonu kilidinde donmaz (Bitir tamamlar)" "$P"; git checkout -q -- $F
sed -i 's/ || (oturum \&\& oturumKilidiDegisti)),/ || oturum),/' $F; git diff --stat | tail -1; kos "M3 oturum her zaman yazabilir (kilit değişmese de)" "$P"; git checkout -q -- $F
