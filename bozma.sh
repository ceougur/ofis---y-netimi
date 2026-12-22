#!/bin/bash
# Bozma turu: <kök> <betik> <ad> <dosya> — python değişikliği /dev/stdin'den (a -> b), koş, geri al.
set -u; D=/root/destek-ortam/254-hazirlik/dalga1/tablo; kok=$1; b=$2; ad=$3; f=$D/$kok/$4
cp "$f" "$D/tmp/asil"; BF="$f" python3 -I -c "
import os,sys
a,b=sys.stdin.read().split('\n=>\n'); b=b.rstrip('\n'); p=os.environ['BF']; s=open(p,encoding='utf-8').read(); assert s.count(a)==1,s.count(a); open(p,'w',encoding='utf-8').write(s.replace(a,b))" || { cp "$D/tmp/asil" "$f"; exit 1; }
echo "== $ad ($kok)"; CIKTI=bozma-$ad.out KOK=$D/$kok bash ../kos.sh tablo $b > /dev/null; grep -a "| TUTMADI\|HATA" $D/bozma-$ad.out | cut -c1-110 | grep -a "$5"; tail -2 $D/bozma-$ad.out; cp "$D/tmp/asil" "$f"
