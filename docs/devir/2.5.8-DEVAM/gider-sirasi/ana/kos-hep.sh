# kos-son.sh <aile:tohum:adet…>: son biçim (genis+kutu+para+geri), agac2
D=/home/user/ofis---y-netimi/.claude/worktrees/agent-a4b6f0ef4a45b1119/docs/devir/2.5.8-DEVAM/gider-sirasi/dizi.mjs; cd /tmp/claude-0/s/464153500745/scratchpad/kabul258/kurt/gs
export HUKUK_LICENSE_URL=http://127.0.0.1:9 TZ=UTC TMPDIR=/tmp/claude-0/s/464153500745/scratchpad/kabul258/kurt/gs/tmp YOLLAR=",1:genis+kutu+para+geri,1:genis+kutu+para+geri+hep" YENI_SIRA=1
for x in "$@"; do IFS=: read a t n <<< "$x"; node --no-warnings $D /tmp/claude-0/s/464153500745/scratchpad/kabul258/kurt/gs/agac2 $t $n $a H-$a-$t.json 0 > H-$a-$t.txt 2>&1; echo "$a $t $?"; done
