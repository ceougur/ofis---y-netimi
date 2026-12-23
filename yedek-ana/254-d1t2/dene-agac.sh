#!/bin/bash
# dene-agac.sh — d1t2-254'ün o anki kodunun deneme kopyası (docs hariç); tek fark: DENE_GEC=1 iken devir denetimi durdurmaz (iki dosyanın farkı okunabilsin).
S=/root/destek-ortam/ana-yk/d1t2-254; A=/root/destek-ortam/ana-yk/d1t2-dene
mkdir -p $A && cd $A || exit 1
tar -C $S --exclude=./node_modules --exclude=./.git --exclude=./docs --exclude=./test/e2e/artifacts -cf - . | tar -xf - || exit 1
ln -sfn /home/user/ofis---y-netimi/node_modules node_modules
python3 -I - <<'P'
import io
p='/root/destek-ortam/ana-yk/d1t2-dene/server/lib/devir/devir-worker.mjs'; s=io.open(p,encoding='utf-8').read()
a='if (bozuk.length) throw stop("degismez"'; assert s.count(a)==1
io.open(p,'w',encoding='utf-8').write(s.replace(a,'if (bozuk.length && process.env.DENE_GEC !== "1") throw stop("degismez"'))
P
python3 -I - <<'P'
import io
p='/root/destek-ortam/ana-yk/d1t2-dene/server/routes/devir.mjs'; s=io.open(p,encoding='utf-8').read()
a='if (bekleyen.length) throw Object.assign(new Error("takas şartı: değişmez")'; assert s.count(a)==1
io.open(p,'w',encoding='utf-8').write(s.replace(a,'if (bekleyen.length && process.env.DENE_GEC !== "1") throw Object.assign(new Error("takas şartı: değişmez")'))
P
echo "deneme ağacı hazır"
