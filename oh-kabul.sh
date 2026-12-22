#!/bin/bash
# oh-kabul.sh <ağaç> <etiket> — Ödeme Hatırlatma'nın sekiz gizli kabul betiği (sırayla iki kol); özet: oh/ozet-<etiket>.txt
A=$1; E=$2; D=/root/destek-ortam/254-hazirlik/dalga2; O=$D/oh/ozet-$E.txt; : > "$O"
kol() { for b in "$@"; do KOK=$A CIKTI=$b.$E.out SURE=${SURE:-240} bash $D/kos.sh oh $b.mjs >/dev/null 2>&1; echo "$b çıkış $? · $(grep -E '^hücre' $D/oh/$b.$E.out | tail -1)" >> "$O"; done; }
kol kabul-kim kabul-elle kabul-metin kabul-devir & kol kabul-kim-kuyruk kabul-yine-de kabul-yedek kabul-ekran & wait; cat "$O"; grep -hE "TUTMADI|HATA" $D/oh/kabul-*.$E.out | cut -c1-420
