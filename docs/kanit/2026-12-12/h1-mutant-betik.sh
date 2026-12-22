#!/bin/bash
# H1 mutantları: her biri ayrı uygulanır, yeni senaryo koşulur, dosya geri alınır.
M=/root/destek-ortam/h1/mut
W=/home/user/ofis---y-netimi/.claude/worktrees/agent-a5998f20e06fcdf9a
F=$M/client/assets/hof-bank.js
export TMPDIR=/root/destek-ortam/h1/tmp PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=$W/docs/kanit TZ=Europe/Istanbul
cp "$F" /root/destek-ortam/h1/betik/hof-bank.orijinal.js || exit 1
run() {
  local ad=$1 eski=$2 yeni=$3
  cp /root/destek-ortam/h1/betik/hof-bank.orijinal.js "$F" || exit 1
  python3 -I -c 'import sys; p,a,b=sys.argv[1:4]; s=open(p,encoding="utf-8").read(); assert s.count(a)==1,(a,s.count(a)); open(p,"w",encoding="utf-8").write(s.replace(a,b))' "$F" "$eski" "$yeni" || exit 1
  (cd "$W" && DEPO=$M timeout -k 5 600 bash /root/destek-ortam/yuk-kilit.sh node tools/kanit.mjs kos "h1-mutant-$ad" -- node test/e2e/senaryo-banka-h1-253.mjs > /dev/null 2>&1)
  echo "$ad: çıkış $?"
}
run m1-duzeltte-varsayilan 'const wanted = !lastType && initialGl && options.includes(initialGl) ? initialGl : fallback;' 'const wanted = fallback;'
run m2-onceki-tur-degeri 'const wanted = !lastType && initialGl && options.includes(initialGl) ? initialGl : fallback;' 'const wanted = gl.value || fallback;'
run m3-sabit-659 'const fallback = kind === "other_in" ? meta.defaults.otherIncome : kind === "other_out" ? meta.defaults.otherExpense : "";' 'const fallback = kind === "other_in" ? "649" : kind === "other_out" ? "659" : "";'
run m4-ipucu-her-turde 'if (glHint) glHint.hidden = kind !== "other_out";' 'if (glHint) glHint.hidden = false;'
run m5-hep-varsayilana-don 'if (select && kind !== lastType) {' 'if (select) {'
cp /root/destek-ortam/h1/betik/hof-bank.orijinal.js "$F"
