#!/bin/bash
# 10.12.2026 — d81 YENİDEN ÜRETİMİ (ders 6; ana oturum). KC-37 deneme birleşiminde kahin-cari UTC'nin 9 farkı tek senaryoda: d81 (S-K4B3-2 = B — iade kilitsizken yazılır,
# dönem SONRA kilitlenir). Program: SKF2 açık 0, gecikmiş 0, kart KS 600; kâhin: 300 / 300 / 300 (kart küçülür). Bu betik farkı yeniden üretir ve kök nedeni ayırır:
#   A) bugünkü kod (kc37-den = çalışma dalı 32a680465 + KC-37) — d81 aynen;
#   B) bugünkü kod — d81'in KİLİT adımı ÇIKARILMIŞ kopyası (kilit hiç yok: iade kartı küçültmeli — 'eskisi gibi');
#   C) bugünkü kod — d79 (ikiz: kilit VARKEN yazılan iade; kâhin ile program aynı olmalı);
#   D) v2.5.1'in GERÇEK kodu (etiket v2.5.1, ayrı kopya — ders 23) — d81 aynen ve kilitsiz kopya ('eskisi gibi'nin tanımı).
# Her koşu iki TZ (UTC, Europe/Istanbul). Yük kuralı: yuk-kilit.sh (ölçüm sürerken beklemeli paylaşılan kilit — ders 52).
ANA=/home/user/ofis---y-netimi
Y=/root/destek-ortam/ana-yedek
D=$Y/yedek-ana/d2/yk-kc37
S=$D/d81
K=/dev/shm/ana-yk
OZ=$S/ozet.txt
export HUKUK_LICENSE_URL=http://127.0.0.1:9
export TMPDIR=/dev/shm/ana-yk-tmp-d81
mkdir -p "$S" "$TMPDIR" || exit 1
yedekle() {
  ( cd "$Y" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add "$1" && git commit -q -m "$2" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep $((2**i)); done' _ yedek-ana/d2/yk-kc37/d81 "yedek-ana: d81 yeniden üretimi 10.12 — $1" ) >> "$S/yedek.log" 2>&1
}
echo "$(date -u +%H:%M:%S) BAŞLADI; yük $(cat /proc/loadavg)" > "$OZ"
SEN=$K/kc37-den/test/bagimsiz/cari/senaryolar
cp "$SEN/d81-c5c-s-k4b3-2-kilitsiz-iade-sonra-kilit.json" "$S/d81.json" || exit 1
cp "$SEN"/d79-*.json "$S/" || exit 1
python3 -I - "$S/d81.json" "$S/d81-kilitsiz.json" <<'PY' || exit 1
import json, sys
d = json.load(open(sys.argv[1], encoding="utf-8"))
d["ad"] = d["ad"] + "-KILITSIZ"
n = len(d["adimlar"])
d["adimlar"] = [a for a in d["adimlar"] if a.get("islem") != "donem_kilitle"]
assert len(d["adimlar"]) == n - 1
json.dump(d, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
PY
if [ ! -e "$K/v251-d81" ]; then
  git -C "$ANA" worktree add -q --detach "$K/v251-d81" v2.5.1 || exit 1
  ln -s "$ANA/node_modules" "$K/v251-d81/node_modules" || exit 1
fi
echo "$(date -u +%H:%M:%S) v2.5.1 kopyası $(git -C "$K/v251-d81" rev-parse --short=9 HEAD)" >> "$OZ"
kos() {
  local kopya=$1 ad=$2 tz=$3; shift 3
  local out=$S/$ad-${tz//\//_}
  mkdir -p "$out" || return 1
  echo "$(date -u +%H:%M:%S) BAŞLA $ad TZ=$tz yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$OZ"
  ( cd "$K/$kopya" && TZ=$tz timeout -k 5 900 bash /root/destek-ortam/yuk-kilit.sh node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs "$@" --mutasyonsuz --cikti "$out" ) > "$out.out" 2>&1
  echo "$(date -u +%H:%M:%S) BİTTİ $ad TZ=$tz çıkış $?" >> "$OZ"
}
for tz in UTC Europe/Istanbul; do
  kos kc37-den A-bugun-d81 $tz "$S/d81.json"
  kos kc37-den B-bugun-d81-kilitsiz $tz "$S/d81-kilitsiz.json"
  kos kc37-den C-bugun-d79 $tz "$S"/d79-*.json
  kos v251-d81 D-v251-d81 $tz "$S/d81.json"
  kos v251-d81 D-v251-d81-kilitsiz $tz "$S/d81-kilitsiz.json"
done
python3 -I - "$S" >> "$OZ" <<'PY'
import json, sys, glob, os
S = sys.argv[1]
keys = ["adim:si:durum", "k1:fatura:SKF2:acik", "k1:cari:S:gecikmis", "k1:kart:KS:toplam", "k1:kart:KS:kalan", "k1:kart:KS:odenen", "k1:cari:S:bakiye"]
for f in sorted(glob.glob(os.path.join(S, "*", "*.program.json"))):
    p = json.load(open(f, encoding="utf-8"))
    rel = os.path.relpath(f, S)
    print(rel, {k: p.get(k, "YOK") for k in keys if k in p or "d81" in rel})
PY
echo "$(date -u +%H:%M:%S) HEPSİ BİTTİ" >> "$OZ"
yedekle "bitti"
