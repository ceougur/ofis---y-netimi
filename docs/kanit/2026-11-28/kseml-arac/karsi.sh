# Kullanım: bash karsi.sh <etiket> <program kökü> <TZ> <senaryo adı>...  — bu ağacın sürücüsü + kâhini, başka program kopyası (KAHIN_PROGRAM_KOKU)
cd /home/user/ofis---y-netimi/.claude/worktrees/agent-a809cf98f780fe51f || exit 1
E=$1; K=$2; Z=$3; shift 3
export HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kseml/kanit TZ=$Z KAHIN_PROGRAM_KOKU=$K
N=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kseml
F=""; for s in "$@"; do F="$F test/bagimsiz/cari/senaryolar/$s.json"; done
cat /proc/loadavg
node tools/kanit.mjs kos kseml-$E -- node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs $F --mutasyonsuz --cikti $N/cikti-$E
echo "ÇIKIŞ $E: $?"
