#!/bin/bash
# e2e-kapi.sh <ağaç> <etiket> <aynı anda> <ci-e2e.tsv | dis-e2e.tsv> [TZ=UTC] — son adayın ekran kapısı: GitHub'daki uçtan uca adımların tamamı (ci-e2e.tsv, adimlar.py üretir) ve GitHub dışındakiler (dis-e2e.tsv).
# Her adım kanıt aracıyla, ortak kuyruktan, kendi geçici klasöründe. Yarıda kesilirse aynı komutla sürer: aynı commit'te GEÇTİ olan adım atlanır. Özet: cikti/<etiket>/ozet-<liste>.txt
A=$1; E=$2; N=$3; L=$4; K=/root/destek-ortam/ana-yedek/yedek-ana/254-kapi; C=/root/destek-ortam/254-kapi/$E; B=/root/destek-ortam/ana-yk; ANA=/home/user/ofis---y-netimi
[ -f "$K/$L" ] || { echo "liste yok: $L"; exit 1; }
[ -z "$(git -C "$A" status --porcelain | grep -v node_modules)" ] || { echo "ağaç temiz değil: $A"; exit 1; }
SHA=$(git -C "$A" rev-parse HEAD); mkdir -p "$C/kanit" "$C/out" "$C/tmp" "$C/cikti" || exit 1; OZ=$C/ozet-${L%.tsv}.txt
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 LANG=${DIL:-C.UTF-8} PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 TZ=${TZ:-UTC} YER_BEKLE=7000 ONCELIK=${ONCELIK:-5}
eski() { local e=$B/eski-$1; [ -d "$e" ] || git -C "$ANA" worktree add --detach "$e" "$1" >/dev/null 2>&1; [ -e "$e/node_modules" ] || ln -s "$ANA/node_modules" "$e/node_modules"; echo "$e"; }
grep -q "@V251@" "$K/$L" && V251=$(eski v2.5.1); grep -q "@V252@" "$K/$L" && V252=$(eski v2.5.2)
gecti() { python3 -I - "$C/kanit" "$1" "$SHA" <<'PY'
import json, os, sys
for kok, _, fs in os.walk(sys.argv[1]):
    if sys.argv[2] + '.json' in fs:
        d = json.load(open(os.path.join(kok, sys.argv[2] + '.json'), encoding='utf-8'))
        if d.get('commit') == sys.argv[3] and d.get('hukum') == 'GEÇTİ': sys.exit(0)
sys.exit(1)
PY
}
echo "$(date -u +%H:%M:%S) BAŞLADI $L $(git -C "$A" log -1 --format=%h) · $(wc -l < "$K/$L") adım · aynı anda $N · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$OZ"
while IFS=$'\t' read -r ad kom _; do
  [ -n "$ad" ] || continue
  gecti "$ad" && { echo "   ATLANDI $ad (aynı commit'te GEÇTİ)" >> "$OZ"; continue; }
  kom=${kom//@CIKTI@/$C/cikti}; kom=${kom//@V251@/$V251}; kom=${kom//@V252@/$V252}; kom=${kom//@AGAC@/$A}
  while [ "$(jobs -rp | wc -l)" -ge "$N" ]; do wait -n; done
  ( t=$C/tmp/$ad; mkdir -p "$t"; b=$(date +%s)
    cd "$A" && TMPDIR=$t KANIT_DIR=$C/kanit bash /root/destek-ortam/yuk-yer.sh timeout -k 5 1800 node tools/kanit.mjs kos "$ad" $kom > "$C/out/$ad.out" 2>&1; c=$?
    echo "$(date -u +%H:%M:%S) $ad · çıkış $c · $(( $(date +%s) - b )) sn · $(grep -E '^\[kanit\]' "$C/out/$ad.out" | tail -1 | cut -c1-170)" >> "$OZ"
    [ $c = 0 ] || grep -E '✗|✖|Error:' "$C/out/$ad.out" | head -4 | cut -c1-260 | sed 's/^/      /' >> "$OZ" ) &
done < "$K/$L"; wait
python3 -I - "$C/kanit" "$K/$L" "$SHA" >> "$OZ" <<'PY'
import json, os, sys
kd, liste, sha = sys.argv[1:4]; ad = [l.split('\t')[0] for l in open(liste, encoding='utf-8') if l.strip()]; bul = {}
for kok, _, fs in os.walk(kd):
    for f in fs:
        if f.endswith('.json') and f[:-5] in ad:
            d = json.load(open(os.path.join(kok, f), encoding='utf-8'))
            if d.get('commit') == sha: bul[f[:-5]] = d
g = [a for a in ad if (bul.get(a) or {}).get('hukum') == 'GEÇTİ']; o = [(bul[a].get('ozet') or {}) for a in bul]
print(f"ÖZET: {len(g)}/{len(ad)} adım GEÇTİ · denetim {sum(x.get('gecen') or 0 for x in o)}/{sum(x.get('toplam') or 0 for x in o)} · kırmızı {sum(x.get('basarisiz') or 0 for x in o)}")
for a in ad:
    if a not in g: print('  GEÇMEDİ', a, (bul.get(a) or {}).get('hukum') or 'KANIT YOK')
PY
echo "$(date -u +%H:%M:%S) BİTTİ yük $(cut -d' ' -f1-3 /proc/loadavg) · disk $(df -h / | awk 'NR==2{print $4}')" >> "$OZ"; grep -E "ÖZET|GEÇMEDİ|çıkış [1-9]|BİTTİ|BAŞLADI" "$OZ" | cut -c1-230 | tail -40
