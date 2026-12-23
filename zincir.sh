#!/bin/bash
# Kendi betiklerimin sıralı koşusu (aynı anda TEK koşu): zincir.sh <bugun|kopya> <betik...>
kip=$1; shift; cd /root/destek-ortam/255-dalga1/kucuk || exit 1
for b in "$@"; do
  if [ "$kip" = kopya ]; then KOK=/root/destek-ortam/255-dalga1/kucuk/kopya CIKTI=${b%.mjs}-deneme.out bash ../kos.sh kucuk "$b" > /dev/null 2>&1
  else bash ../kos.sh kucuk "$b" --bugun > /dev/null 2>&1; fi
  echo "$kip $b çıkış $?"
done
