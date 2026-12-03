#!/bin/bash
# KİLİT TUR 4a — D (kilit tur 1–3 + 4a testleri) ve E (komşular: git grep "rule-diff-correction | eski-kilit-yolu | hof-kural-farki | unlockBlock |
# adm-period-unlock | client/assets/admin.js | routes/ledger.mjs" + yazım düzeni + devir-d4b1-uygula + platform taşınabilirlik). Parça başına TZ=UTC ve TZ=Europe/Istanbul.
# Kullanım: komsu.sh <parça adı> <TZ> <süre sn>
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
K=$SP/kilit4a/kos.sh
W=/home/user/ofis---y-netimi/.claude/worktrees/agent-a7d75abb49af3f8c6
cd $W || exit 9
case "$1" in
  D) FILES=$(ls test/kilit*.test.mjs) ;;
  E1) FILES="test/c6h-kural-farki-fis.test.mjs test/c6h-tek-okuma.test.mjs test/c6h-alt-hesap-farki.test.mjs test/kural-farki-duzeltme-250.test.mjs test/kural-farki-yil-250.test.mjs test/devir-d3-kural.test.mjs test/devir-d4b1-uygula.test.mjs" ;;
  E2) FILES="test/acilis-duzeni-v249-250.test.mjs test/acilis-olabilir-250.test.mjs test/acilis-onarimi-hiz-250.test.mjs test/banka-210-arayuz-hareket.test.mjs test/banka-210-arayuz.test.mjs test/banka-210-saat.test.mjs test/banka-onarim-kayit-250.test.mjs test/c7b-eski-surum-sinif-250.test.mjs test/defter-kaynak-iz-250.test.mjs test/defter-turu-c4.test.mjs" ;;
  E3) FILES="test/donmus-defter-bellek-250.test.mjs test/fis-defteri-kayit-250.test.mjs test/hesap-plani-sinif-250.test.mjs test/hesapsiz-acilis-v249-250.test.mjs test/kapali-kart-ekstre-tarihi-250.test.mjs test/pos-komisyon-v249-250.test.mjs test/supheli-kuyruk-defter-250.test.mjs test/yazim-duzeni.test.mjs test/platform-tasinabilirlik.test.mjs" ;;
  *) echo "parça?"; exit 2 ;;
esac
t=${2##*/}
bash $K $W kilit4a-$1-$t "$2" "$3" -- node --test --test-concurrency=1 $FILES > $SP/kilit4a/k-$1-$t.log 2>&1
rc=$?
grep -A20 "başarısız testler" $SP/kilit4a/k-$1-$t.log | cut -c1-500
grep "\[kanit\] kilit4a" $SP/kilit4a/k-$1-$t.log | cut -c1-220
exit $rc
