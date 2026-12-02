# Kullanım: bash uc.sh <etiket> <TZ>   — d69 / d70 / d71'i bu ağacın sürücüsüyle koşar (liste uygulanır; --mutasyonsuz)
cd /home/user/ofis---y-netimi/.claude/worktrees/agent-a809cf98f780fe51f || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kseml/kanit TZ=$2
N=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kseml
S=test/bagimsiz/cari/senaryolar
cat /proc/loadavg
node tools/kanit.mjs kos kseml-$1 -- node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs $S/d69-c5c-dkm2-2-degersiz-iptal-iade.json $S/d70-c5c-dkm2-3-supheli-sil.json $S/d71-c5c-mahsup-kilit-komsular.json --mutasyonsuz --cikti $N/cikti-$1
echo "ÇIKIŞ $1: $?"
