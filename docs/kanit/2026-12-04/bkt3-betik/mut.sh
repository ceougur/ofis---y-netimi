#!/bin/bash
# BKT-3 mutasyon koşusu: mut.sh <mutasyon adı> <tür: birim|e2e> <test dosyası>...
# Kopya: /dev/shm/bkt3-k/mut/<ad> (yalnız server client test docs/kilavuz package.json; node_modules bağlantı); iki saat dilimi; bitince yalnız kendi tam yolu silinir.
W=/home/user/ofis---y-netimi/.claude/worktrees/agent-a4ad9071ed93bd098
S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/bkt3
K=$S/kanit
ad=$1; tur=$2; shift 2
D=/dev/shm/bkt3-k/mut/$ad
rm -rf "/dev/shm/bkt3-k/mut/$ad"
mkdir -p "$D/docs" || exit 1
cp -r "$W/server" "$W/client" "$W/test" "$W/package.json" "$D/" || exit 1
cp -r "$W/docs/kilavuz" "$D/docs/" || exit 1
ln -s "$W/node_modules" "$D/node_modules" || exit 1
python3 -I "$S/mut-uygula.py" "$D" "$ad" || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=$K
for f in "$@"; do
  b=$(basename "$f" .mjs); b=${b%.test}
  for tz in UTC Europe/Istanbul; do
    t=${tz//\//_}
    if [ "$tur" = e2e ]; then
      cd "$W" || exit 1
      LANG=tr_TR.UTF-8 TZ=$tz DEPO=$D EKRAN_DIR=$S/ekran/mut-$ad-$t PLAYWRIGHT_BROWSERS_PATH=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/pw-1194 \
        timeout -k 5 900 node "$W/tools/kanit.mjs" kos "bkt3-mut-$ad-$b-$t" -- node "$f"
    else
      cd "$D" || exit 1
      TZ=$tz timeout -k 5 900 node "$W/tools/kanit.mjs" kos "bkt3-mut-$ad-$b-$t" -- node --test "$f"
    fi
    echo "MUT $ad $b $tz çıkış $? (0 = YAŞADI, 0 dışı = yakalandı — nedeni kanıt dosyasında)"
  done
done
rm -rf "/dev/shm/bkt3-k/mut/$ad"
