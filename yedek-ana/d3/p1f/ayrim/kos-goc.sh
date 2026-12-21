#!/bin/bash
# 2.5.3 P1f AYRIM 2: S7 (k40-05 LK2) ve dk-p1 S1–S6 — 2.5.2'nin GERÇEK kodu (v2.5.2 = bad65977a) ne gösteriyor, göç 68 ve canlı yazım ne gösteriyor? UTC.
A=/root/destek-ortam/ana-yedek/yedek-ana/d3/p1f/ayrim
G=$A/goc-lk2.mjs
V=/root/destek-ortam/p1f-v252; M=/home/user/ofis---y-netimi; P1=/root/destek-ortam/p1f-1; B2=/root/destek-ortam/p1f-eski; P4=/root/destek-ortam/ana-yk/p1e-a
for t in "$V bad65977a" "$M a0ba0fdfe" "$P1 2a2c2739a" "$B2 c29f8343f" "$P4 6c8115e7a"; do set -- $t; h=$(git -C $1 rev-parse --short=9 HEAD); [ "$h" = "$2" ] || { echo "HEAD $1 $h ≠ $2"; exit 1; }; done
kos() { echo "$(date -u +%H:%M:%S) $1 başladı" >> $A/goc-zaman.txt; TZ=UTC HUKUK_LICENSE_URL=http://127.0.0.1:9 timeout 900 node $G $2 $3 $1 > $A/goc-$1-UTC.json 2> $A/goc-$1-UTC.err; echo "$(date -u +%H:%M:%S) $1 exit=$?" >> $A/goc-zaman.txt; }
kos v252-v252 $V $V
kos goc-v252-p1f1 $V $P1
kos goc-v252-p1f $V $P4
kos yerli-c030 $M $M
kos yerli-p1f1 $P1 $P1
kos yerli-b2 $B2 $B2
kos yerli-p1f $P4 $P4
