#!/bin/bash
# KDV-7: KDV'ye dokunan ekran senaryoları (yeni kod, UTC) + yeni senaryo İstanbul + yeni senaryo taban kopyada (kırmızı beklenir) + kâhin-defter.
Y=/home/user/ofis---y-netimi/.claude/worktrees/agent-aef178f3caa8a0625
E=/dev/shm/kdv7-t/eski
K=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kdv7/kanit
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/pw-1194 KANIT_DIR=$K
cd $Y || exit 1
for s in senaryo-kdv-kayitsiz-atlama-252 senaryo-kdv-mahsup-sonrasi-251 senaryo-kdv-zincir-251 senaryo-kdv-devreden-251 senaryo-kdv-donemi-250 senaryo-ui251-gorunum senaryo-defter-243 senaryo-c7b-kabul-250 senaryo-mobil-247 senaryo-banka-210; do
  TZ=UTC timeout -k 5 900 node tools/kanit.mjs kos kdv7-e2e-$s-utc -- node --disable-warning=ExperimentalWarning test/e2e/$s.mjs 2>&1 | grep "kanit\] kdv7" | cut -c1-170
done
TZ=Europe/Istanbul timeout -k 5 900 node tools/kanit.mjs kos kdv7-e2e-senaryo-kdv-kayitsiz-atlama-252-europe-istanbul -- node --disable-warning=ExperimentalWarning test/e2e/senaryo-kdv-kayitsiz-atlama-252.mjs 2>&1 | grep "kanit\] kdv7" | cut -c1-170
timeout -k 5 900 node tools/kanit.mjs kos kdv7-kahin-defter -- npm run test:kahin-defter 2>&1 | grep "kanit\] kdv7" | cut -c1-170
cp $Y/test/e2e/senaryo-kdv-kayitsiz-atlama-252.mjs $E/test/e2e/ || exit 1
cd $E || exit 1
TZ=UTC timeout -k 5 900 node tools/kanit.mjs kos kdv7-taban-e2e-senaryo-kdv-kayitsiz-atlama-252-utc -- node --disable-warning=ExperimentalWarning test/e2e/senaryo-kdv-kayitsiz-atlama-252.mjs 2>&1 | grep "kanit\] kdv7" | cut -c1-170
cat /proc/loadavg
