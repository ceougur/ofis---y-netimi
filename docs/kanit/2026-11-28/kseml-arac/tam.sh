cd /home/user/ofis---y-netimi/.claude/worktrees/agent-a809cf98f780fe51f || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kseml/kanit
N=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kseml
for Z in UTC Europe/Istanbul; do
  E=$(echo $Z | tr '/' '-')
  cat /proc/loadavg
  TZ=$Z node tools/kanit.mjs kos kseml-tam-$E -- npm run test:kahin-cari -- --cikti $N/cikti-tam-$E
  echo "ÇIKIŞ tam-$E: $?"
done
# komşu: kâhinin öz testi (yalnız koşulur)
for Z in UTC Europe/Istanbul; do
  E=$(echo $Z | tr '/' '-')
  TZ=$Z node tools/kanit.mjs kos kseml-oz-test-$E -- python3 -I test/bagimsiz/cari/oz-test.py
  echo "ÇIKIŞ oz-$E: $?"
done
