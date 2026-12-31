cd /tmp/claude-0/s/464153500745/scratchpad/plan258/isler/devir-toplam/kopya || exit 1
export TMPDIR=/tmp/claude-0/s/464153500745/scratchpad/plan258/isler/devir-toplam/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9
for t in "$@"; do
 timeout 280 node --no-warnings --test test/$t.test.mjs > ../test-$t.txt 2>&1; c=$?
 echo "$t cikis $c $(grep -E '^# (tests|pass|fail|cancelled|skipped) ' ../test-$t.txt | tr '\n' ' ')$(grep -E '^ℹ (tests|pass|fail|cancelled|skipped) ' ../test-$t.txt | tr '\n' ' ')"
done
