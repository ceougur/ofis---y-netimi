cd /home/user/ofis---y-netimi/.claude/worktrees/agent-a809cf98f780fe51f || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kseml/kanit TZ=UTC
N=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kseml
S=test/bagimsiz/cari/senaryolar
cat /proc/loadavg
for f in d69-c5c-dkm2-2-degersiz-iptal-iade d70-c5c-dkm2-3-supheli-sil d71-c5c-mahsup-kilit-komsular; do
  node tools/kanit.mjs kos kseml-kirmizi-$f -- node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs $S/$f.json --mutasyonsuz --cikti $N/cikti-kirmizi-$f
  echo "ÇIKIŞ $f: $?"
done
node tools/kanit.mjs kos kseml-kirmizi-tam-utc -- npm run test:kahin-cari -- --cikti $N/cikti-kirmizi-tam
echo "ÇIKIŞ tam: $?"
