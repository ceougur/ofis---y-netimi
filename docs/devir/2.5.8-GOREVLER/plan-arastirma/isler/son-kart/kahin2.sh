cd /tmp/claude-0/s/464153500745/scratchpad/plan258/isler/son-kart/kopya
export TMPDIR=/tmp/claude-0/s/464153500745/scratchpad/plan258/isler/son-kart/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9
for t in tyk-iade-geri-odeme-ud3-250 tyk-250 stok-alis-iadesi-246; do timeout 100 node --test test/$t.test.mjs > ../test-k5-$t.txt 2>&1; echo "$t çıkış $? $(grep -E '^# (tests|pass|fail)' ../test-k5-$t.txt|tr '\n' ' ')"; done > ../testler-k5.txt
timeout 1200 node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs --mutasyonsuz > ../kahin-k5-yeni.txt 2>&1; echo "çıkış $?" >> ../kahin-k5-yeni.txt
