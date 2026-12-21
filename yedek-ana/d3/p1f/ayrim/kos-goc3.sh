#!/bin/bash
# 2.5.3 P1f düzeltme sınaması: göç 68 aday + açılış denetimi (p1e-a çalışma ağacı) — v2.5.2 gerçek kodu ile S1–S8; UTC.
A=/root/destek-ortam/ana-yedek/yedek-ana/d3/p1f/ayrim
G=$A/goc-lk3.mjs
V=/root/destek-ortam/p1f-v252; P4=/root/destek-ortam/ana-yk/p1e-a
h=$(git -C $V rev-parse --short=9 HEAD); [ "$h" = "bad65977a" ] || { echo "HEAD $V $h"; exit 1; }
git -C $P4 log --oneline -1 > $A/goc3-agac.txt; git -C $P4 diff --stat >> $A/goc3-agac.txt
kos() { echo "$(date -u +%H:%M:%S) $1 başladı" >> $A/goc3-zaman.txt; TZ=UTC HUKUK_LICENSE_URL=http://127.0.0.1:9 timeout 900 node $G $2 $3 $1 > $A/goc3-$1-UTC.json 2> $A/goc3-$1-UTC.err; echo "$(date -u +%H:%M:%S) $1 exit=$?" >> $A/goc3-zaman.txt; }
kos v252-v252 $V $V
kos goc-v252-yeni $V $P4
kos yerli-yeni $P4 $P4
