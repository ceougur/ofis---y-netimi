#!/bin/bash
# dort.sh <ad> <taraflar> [tek] : g-<ad>.json → r-<ad>-{ni,nd,oi,od}.json (yeni/eski × ikiz/devirli)
ad=$1; tar=${2:-"ni nd oi od"}; tek=$3
Y=/home/user/ofis---y-netimi/.claude/worktrees/agent-af99ec42e7037c20b; E=/root/destek-ortam/dk-para-sira/eski
for t in $tar; do case $t in n*) A=$Y;; o*) A=$E;; esac; case $t in *i) d=0;; *d) d=1;; esac
rm -f r-$ad-$t.json; AGAC=$A node taraf.mjs g-$ad.json $d r-$ad-$t.json $tek 2>&1 | grep -v -i "warning\|trace-w"; done
