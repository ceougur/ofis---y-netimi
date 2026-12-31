#!/bin/bash
# dene.sh <ek> <ağaç> tohum...
K=/tmp/claude-0/s/464153500745/scratchpad/plan258/isler/kart-sayi; cd $K; E=$1; A=$2; shift 2
for t in "$@"; do H=in,in,in,alacak,alis,stokiade,iade,insil,stoksil,borcsil,iptal; [ $t = 2 ] && H=in,in,in,alacak,alis,stokiade,iade,insil,stoksil; ./kosu.sh $A $E $t 60 $H; python3 -I bak.py fi-bugun-$t.json fi-$E-$t.json 0; done
