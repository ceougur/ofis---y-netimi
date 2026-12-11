#!/bin/bash
# BKT-3 komşu birim testleri: yeni kodda iki saat diliminde; ESKI_DE listesindekiler tabanda da (ders 28 değişen beklenti → beklenen nedenle kırmızı).
# Kullanım: run-komsu.sh <parça adı> <test dosyası>...   ESKI_DE="dosya1 dosya2" ortam değişkeni.
W=/home/user/ofis---y-netimi/.claude/worktrees/agent-a4ad9071ed93bd098
E=/dev/shm/bkt3-k/eski
K=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/bkt3/kanit
P=$1; shift
export HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=$K
for f in "$@"; do
  b=$(basename "$f" .mjs); b=${b%.test}
  for tz in UTC Europe/Istanbul; do
    t=${tz//\//_}
    cd "$W" || exit 1
    TZ=$tz node "$W/tools/kanit.mjs" kos "bkt3-$P-$b-yeni-$t" -- node --test "$f"
    echo "$b yeni $tz çıkış $?"
    case " $ESKI_DE " in *" $f "*)
      cd "$E" || exit 1
      TZ=$tz node "$W/tools/kanit.mjs" kos "bkt3-$P-$b-eski-$t" -- node --test "$f"
      echo "$b eski $tz çıkış $?";;
    esac
  done
done
