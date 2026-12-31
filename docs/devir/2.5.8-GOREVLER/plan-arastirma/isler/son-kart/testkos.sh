cd /tmp/claude-0/s/464153500745/scratchpad/plan258/isler/son-kart/kopya
export TMPDIR=/tmp/claude-0/s/464153500745/scratchpad/plan258/isler/son-kart/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9
for t in "$@"; do timeout 200 node --test test/$t.test.mjs > ../test-$t.txt 2>&1; echo "$t çıkış $? $(grep -E '^# (tests|pass|fail)' ../test-$t.txt | tr '\n' ' ')"; done
