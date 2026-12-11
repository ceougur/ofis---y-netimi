#!/bin/bash
# 2.5.2 son-mm1 — ANA OTURUM YENIDEN KOSUSU (ders 16 / 2 / 7 / 23 / 38): yeni kod cf3d4762c ve eski kod t252-b2 AYRI kopyalarda.
# Kullanim: bash kos.sh <parca>   parca: kur | yeni | eski | e2e | mutant
# Her parca <= ~30 dk; bitince kanit ana yedek dalina gonderilir (claude/ajan-252-ana). Yuk paylasilan olcum kilidiyle (yuk-kilit.sh).
R=/home/user/ofis---y-netimi
Y=/root/destek-ortam/ana-yk/mm1
E=/root/destek-ortam/ana-yk/mm1-eski
M=/root/destek-ortam/ana-yk/mm1-mut
K=/root/destek-ortam/ana-yedek/yedek-ana/d2/son-mm1-yk
T=/root/destek-ortam/ana-yk/tmp-mm1
UC=cf3d4762ce8aee07847f66ef8ae8b9fbf7be86c9
YK=/root/destek-ortam/yuk-kilit.sh
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 LANG=tr_TR.UTF-8 TMPDIR=$T
mkdir -p "$K/kanit" "$T" || exit 1
YENI_T="test/son-mm1-yenile-durma.test.mjs test/son-mm1-ileti.test.mjs"
DEG_T="test/devir-d4c2-yenile.test.mjs test/devir-d4c4-cakisma.test.mjs test/devir-d4c4-neden.test.mjs test/devir-ktapos2.test.mjs"
gonder() {
  cd /root/destek-ortam/ana-yedek || return 1
  flock -w 300 /root/destek-ortam/yedek-git.lock bash -c "git add yedek-ana/d2/son-mm1-yk && git commit -q -m \"$1\" -m \"Co-Authored-By: Claude <noreply@anthropic.com>\" -m \"Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og\" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep \$((2**i)); done"
}
kos() {
  # $1 agac, $2 ad, kalan: komut. TZ disaridan verilir. Sonuc: kanit json (cikis kodu + ozet) + cikis.txt satiri.
  local A=$1 AD=$2; shift 2
  ( cd "$A" && KANIT_DIR="$K/kanit" bash "$YK" node tools/kanit.mjs kos "$AD" --sure 30 -- "$@" > "$K/kanit/$AD.ekran.txt" 2>&1 )
  echo "$(date -u +%H:%M:%S) $AD TZ=$TZ cikis $?" >> "$K/cikis.txt"
}
case "$1" in
kur)
  cd "$R" || exit 1
  [ -d "$Y" ] || git worktree add --detach "$Y" "$UC" || exit 1
  [ -e "$Y/node_modules" ] || ln -s "$R/node_modules" "$Y/node_modules" || exit 1
  [ -d "$E" ] || git worktree add --detach "$E" t252-b2 || exit 1
  [ -e "$E/node_modules" ] || ln -s "$R/node_modules" "$E/node_modules" || exit 1
  for f in $YENI_T $DEG_T test/e2e/senaryo-son-mm1.mjs test/e2e/senaryo-d5t2-yenile.mjs; do git show "$UC:$f" > "$E/$f" || exit 1; done
  [ -d "$M" ] || git worktree add --detach "$M" "$UC" || exit 1
  [ -e "$M/node_modules" ] || ln -s "$R/node_modules" "$M/node_modules" || exit 1
  { echo "yeni $(git -C "$Y" rev-parse HEAD)"; echo "eski $(git -C "$E" rev-parse HEAD)"; git -C "$E" status -s; echo "mut $(git -C "$M" rev-parse HEAD)"; } > "$K/kur.txt" || exit 1
  cat "$K/kur.txt"
  ;;
yeni)
  for tz in UTC Europe/Istanbul; do n=${tz##*/}
    TZ=$tz kos "$Y" "ana-mm1-yeni-$n" node --test $YENI_T
    TZ=$tz kos "$Y" "ana-mm1-degisen-$n" node --test $DEG_T
  done
  gonder "ana: son-mm1 yeniden kosu - yeni kod iki TZ (yeni + degisen testler)"
  ;;
eski)
  for tz in UTC Europe/Istanbul; do n=${tz##*/}
    TZ=$tz kos "$E" "ana-mm1-eski-yeni-$n" node --test $YENI_T
    TZ=$tz kos "$E" "ana-mm1-eski-degisen-$n" node --test $DEG_T
  done
  gonder "ana: son-mm1 yeniden kosu - eski kod t252-b2 iki TZ (beklenen kirmizi)"
  ;;
e2e)
  for tz in UTC Europe/Istanbul; do n=${tz##*/}
    EKRAN_DIR="$K/ekran-$n" TZ=$tz kos "$Y" "ana-mm1-e2e-son-mm1-$n" node --disable-warning=ExperimentalWarning test/e2e/senaryo-son-mm1.mjs
    TZ=$tz kos "$Y" "ana-mm1-e2e-d5t2-yenile-$n" node --disable-warning=ExperimentalWarning test/e2e/senaryo-d5t2-yenile.mjs
  done
  TZ=Europe/Istanbul kos "$E" "ana-mm1-eski-e2e-son-mm1-Istanbul" node --disable-warning=ExperimentalWarning test/e2e/senaryo-son-mm1.mjs
  TZ=Europe/Istanbul kos "$E" "ana-mm1-eski-e2e-d5t2-yenile-Istanbul" node --disable-warning=ExperimentalWarning test/e2e/senaryo-d5t2-yenile.mjs
  gonder "ana: son-mm1 yeniden kosu - e2e yeni kod iki TZ + eski kod Istanbul"
  ;;
mutant)
  git -C "$R" show "$UC:docs/kanit/2026-12-11/son-mm1-mutant.py.txt" > "$K/mutant.py" || exit 1
  for m in m2 m6 m7; do
    git -C "$M" diff --quiet || { echo "mut kopyasi kirli" >> "$K/cikis.txt"; exit 1; }
    python3 -I "$K/mutant.py" "$M" "$m" >> "$K/cikis.txt" 2>&1 || exit 1
    git -C "$M" diff --stat >> "$K/cikis.txt"
    TZ=UTC kos "$M" "ana-mm1-mutant-$m-UTC" node --test $YENI_T $DEG_T
    git -C "$M" checkout -q -- server/routes/devir.mjs client/assets/hof-devir.js || exit 1
  done
  git -C "$M" diff --quiet && echo "mut kopyasi temiz" >> "$K/cikis.txt"
  gonder "ana: son-mm1 yeniden kosu - mutantlar m2 m6 m7 UTC"
  ;;
*) echo "parca?"; exit 2 ;;
esac
