# Mutant koşusu: her mutant GEÇİCİ olarak test/bagimsiz/cari/kos-mut-<n>.mjs (commit'lenmez; koşudan sonra TAM yolla silinir)
W=/home/user/ofis---y-netimi/.claude/worktrees/agent-a809cf98f780fe51f
cd $W || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kseml/kanit TZ=UTC
N=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kseml
S=test/bagimsiz/cari/senaryolar
printf '{"kayitlar": []}\n' > $N/bos-liste.json
F="$S/d69-c5c-dkm2-2-degersiz-iptal-iade.json $S/d70-c5c-dkm2-3-supheli-sil.json $S/d71-c5c-mahsup-kilit-komsular.json"
# dayanak: doğru sürücü, Değersiz sınırı tur 2 kodu, boş liste (d69)
KAHIN_PROGRAM_KOKU=/dev/shm/kseml-ya/m2t2 KAHIN_YAPIM_ASAMASI=$N/bos-liste.json node tools/kanit.mjs kos kseml-mut0-m2t2-d69 -- node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs $S/d69-c5c-dkm2-2-degersiz-iptal-iade.json --mutasyonsuz --cikti $N/cikti-mut0-m2t2
echo "ÇIKIŞ mut0-m2t2: $?"
for i in 1 2 3 4 5 6 7; do
  cp $N/mut/kos-mut-$i.mjs $W/test/bagimsiz/cari/kos-mut-$i.mjs || exit 1
  node tools/kanit.mjs kos kseml-mut$i-taban -- node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos-mut-$i.mjs $F --mutasyonsuz --cikti $N/cikti-mut$i
  echo "ÇIKIŞ mut$i-taban: $?"
  KAHIN_PROGRAM_KOKU=/dev/shm/kseml-ya/m2t2 KAHIN_YAPIM_ASAMASI=$N/bos-liste.json node tools/kanit.mjs kos kseml-mut$i-m2t2-d69 -- node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos-mut-$i.mjs $S/d69-c5c-dkm2-2-degersiz-iptal-iade.json --mutasyonsuz --cikti $N/cikti-mut$i-m2t2
  echo "ÇIKIŞ mut$i-m2t2: $?"
  rm -f "$W/test/bagimsiz/cari/kos-mut-$i.mjs"
done
