cd /tmp/claude-0/s/464153500745/scratchpad/plan258/isler/kart-ek/kopya
[ "$(cut -d. -f1 /proc/loadavg)" -ge 6 ] && sleep 60
for t in "$@"; do TMPDIR=$PWD/../tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 timeout 280 node --no-warnings --test --test-reporter=tap test/$t.test.mjs > ../tmp/$t.tap 2>&1; c=$?; echo "$t çıkış $c $(grep -E '^# (tests|pass|fail|cancelled|skipped) ' ../tmp/$t.tap | tr '\n' ' ')"; [ $c -ne 0 ] && grep -E '^ *not ok|^ *error:' ../tmp/$t.tap | cut -c1-260 | head -8; done
