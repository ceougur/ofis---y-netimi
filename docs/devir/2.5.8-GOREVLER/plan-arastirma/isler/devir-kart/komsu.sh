cd /tmp/claude-0/s/464153500745/scratchpad/plan258/isler/devir-kart/kopya || exit 1
for t in guncelleme-217 guncelleme-hazir devir-gecmis-rastgele-255 degersiz-iade-devir-257 birlesik-d-ktb-supheli-252 d2-yenile-kilit-254 d2-yenile-iadeli-fatura-254 devir-ikinci-yil-257 p4b-devirli-raporlar-253 devir-d4a14-iade-kart iptal-kapali-devir-257 ud4586c-devirli-iade-252 iade-duzelt-257 ks413-iade-taksit-253 mutabakat-supheli; do
  [ -f test/$t.test.mjs ] || { echo "$t yok"; continue; }
  TMPDIR=../tmp timeout 280 node --no-warnings --test --test-reporter=tap test/$t.test.mjs > ../test-$t.txt 2>&1; echo "$t çıkış $?" $(grep -E "^# (tests|pass|fail|cancel|skip)" ../test-$t.txt | tr '\n' ' '); grep -E "^ *not ok" ../test-$t.txt | cut -c1-180 | head -4
done
