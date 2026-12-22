#!/bin/bash
# Diş kanıtı: site deposunun kopyasında tek tek bozma → ilgili DEĞİŞMEZ hücresi kırmızı olmalı. Her bozmadan sonra dosya asıldan geri konur.
cd /root/destek-ortam/254-hazirlik/dalga1/operator || exit 1
A=kopya/web/assets/admin.js; ASIL=/home/user/destekofis/web/assets/admin.js
dene() { # ad, beklenen hücreler, python değiştirme (eski ||| yeni)
  cp "$ASIL" $A; python3 -I - "$A" "$3" <<'P' || { echo "$1: BOZULAMADI"; return; }
import sys
p,d=sys.argv[1:];e,y=d.split("|||");t=open(p,encoding="utf8").read();assert t.count(e)==1,t.count(e);open(p,"w",encoding="utf8").write(t.replace(e,y))
P
  s=$(date +%s); KOK=$PWD/kopya CIKTI=boz-$1.out bash ../kos.sh operator kabul-ekran.mjs >/dev/null
  echo "$1 (beklenen kırmızı: $2) → kırmızı DEĞİŞMEZ: $(grep -E '^D[0-9]+ ' boz-$1.out | grep -vE '\| TUTTU$' | cut -d' ' -f1 | tr '\n' ' ') · $(grep '^hücre' boz-$1.out) · $(( $(date +%s)-s )) sn"
}
dene ay D17 'const shown = items.filter(item => test(item) && words.every(word => installationText(item).includes(word)));|||const shown = items.filter(item => test(item) && !(item.state === "trial_expired" && Date.now() - Date.parse(item.trial.expiresAt) > 56 * DAY) && words.every(word => installationText(item).includes(word)));'
dene aranan D12 'overview.attention.map(attentionRow)|||overview.attention.filter(i => i.phone || i.email).map(attentionRow)'
dene birlesme D10 'box.innerHTML = items.length ? items.map(eventRow)|||box.innerHTML = items.length ? items.filter((e, i) => items.findIndex(x => x.type === e.type) === i).map(eventRow)'
cp "$ASIL" $A
