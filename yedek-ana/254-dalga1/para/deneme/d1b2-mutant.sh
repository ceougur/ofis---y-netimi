#!/bin/bash
# d1b2-mutant.sh <mutant…> — D1b ikinci turunun kasıtlı bozmaları (küçük kopyada); her biri kalıcı iki testte koşar. Beklenen: KIRMIZI. HAT=<ad> ayrı kopya (yan yana koşu). KOPYA=<git worktree>: eski sürüm etiketi isteyen hücreler (Devri Yenile) yalnız orada koşar
S=/root/destek-ortam/ana-yk/para254; H=${HAT:-a}; K=${KOPYA:-/root/destek-ortam/ana-yk/para254-tmp/d1b2-mut-$H}; OZ=/root/destek-ortam/ana-yk/para254-tmp/d1b2-mutant.txt
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=Europe/Istanbul
mkdir -p $K/tmp || exit 1; [ -e $K/package.json ] || { (cd $S && git archive HEAD -- . ':!docs/kanit' ':!docs/devir' | tar -x -C $K) && ln -sfn /home/user/ofis---y-netimi/node_modules $K/node_modules; }
[ -n "$KOPYA" ] || export GIT_CEILING_DIRECTORIES=/root/destek-ortam/ana-yk
for m in "$@"; do
  for f in server/lib/devir/plan.mjs server/lib/devir/open-items.mjs server/lib/devir/apply.mjs server/lib/devir/renew.mjs server/lib/integrity.mjs test/d1b-ocak-iadesi-devir-254.test.mjs test/devir-d5t2-saf.test.mjs test/fixtures/para-254-ortak.mjs; do cp $S/$f $K/$f; done
  python3 -I - $K $m <<'PY' || { echo "$m UYGULANAMADI" | tee -a $OZ; continue; }
import io,sys
k,m=sys.argv[1:3]; D="/server/lib/devir/"; T="/server/lib/integrity.mjs"
M={
"kunyesiz":(D+"plan.mjs",'link.table === "cheques" || link.table === "invoices" ? { arsiv } : {}','link.table === "cheques" ? { arsiv } : {}'),
"iki-basvuru":(D+"apply.mjs","      if (!ref.kullanici && userRef.get(ref.tablo, ref.satir, ref.alan)) continue;\n",""),
"kullanici-yok":(D+"renew.mjs",'tur: "arsiv-basvurusu", arsiv, kullanici: true });','tur: "arsiv-basvurusu", arsiv });'),
"sahip-devir":(D+"apply.mjs",'const owner = ref.kullanici ? "" : runId;','const owner = runId;'),
"kimlik-devir":(D+"apply.mjs",'insertRef.run(`${owner || "kullanici"}:','insertRef.run(`${runId}:'),
"surum-farki-cakisma":(D+"renew.mjs","unchangedItems: oldPlanItems }","unchangedItems: undefined }"),
"donusum-yok":(D+"renew.mjs","    if (newPlanItems.has(kalem)) continue;\n","    continue;\n"),
"donusum-kunyesiz":(D+"renew.mjs","yil: K.slice(0, 4), ...documentOf(eskiHedef) }","yil: K.slice(0, 4) }"),
"taban-yalniz":(D+"renew.mjs","Math.min(before?.minor ?? Infinity, uncorrected)","(before?.minor ?? Infinity)"),
"mahsup-basvurusuz":(T,"""`(o.${field} = ''${has("archive_refs") ?""","""`(o.${field} = ''${false ?"""),
"mahsup-tanimaz":(T,"`(o.${field} GLOB ${KALEM} OR ${archivedSide(field)})`","`(o.${field} GLOB ${KALEM})`"),
}
f,a,b=M[m]; s=io.open(k+f,encoding="utf-8").read(); assert s.count(a)==1,(m,s.count(a)); io.open(k+f,"w",encoding="utf-8").write(s.replace(a,b))
PY
  (cd $K && TMPDIR=$K/tmp bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 600 node --test --test-reporter=tap test/d1b-ocak-iadesi-devir-254.test.mjs test/devir-d5t2-saf.test.mjs > $K/mut-$m.out 2>&1); k=$?
  echo "$m çıkış $k · $(grep -aE '^\s+not ok ' $K/mut-$m.out | cut -c1-90 | sed 's/^ *not ok [0-9]* - //' | tr '\n' '|')" | tee -a $OZ
done
