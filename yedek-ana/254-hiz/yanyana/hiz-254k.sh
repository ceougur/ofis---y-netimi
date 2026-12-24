#!/bin/bash
# 2.5.4 HIZ KABULÜ — hiz-254.sh <yeni ağaç> <etiket> [adımlar]   (eski = 2.5.3'ün programı: ana-yk/son3). Makine BOŞKEN: önce üç koşu yeri alınır, sonra ölçüm kilidi; yük > 1,0 iken başlamaz.
# SIRA="yeni eski" ters sırayla ölçer (ilk ölçümdeki 3 sn'lik ön izleme farkı sıradan mı?). BULGU = en az 1 sn VE en az %20 yavaşlama (HIZ İLKESİ). Çıktı hiz/<etiket>/ ; özet hiz/<etiket>/ozet.txt
Y=${1:?yeni ağaç}; E=${2:?etiket}; ADIM=${3:-"p4b k8 hatirlatma ekran"}; ESKI=/root/destek-ortam/ana-yk/son3; H=/root/destek-ortam/ana-yedek/yedek-ana/d3/hiz-p1; B=/root/destek-ortam/254-hazirlik/hiz; S=$B/$E; mkdir -p "$S/tmp"; OZ=$S/ozet.txt
yaz() { echo "$(date -u +%H:%M:%S) $*" | tee -a "$OZ"; }
export TMPDIR=$S/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 NODE_PATH=/home/user/ofis---y-netimi/node_modules NODE_NO_WARNINGS=1
for i in 1 2 3 4; do eval "exec 2$i>/root/destek-ortam/yer-$i.lock"; flock -w 7200 2$i || { yaz "yer-$i alınamadı: ÖLÇÜLMEDİ"; exit 3; }; done
exec 28>/root/destek-ortam/olcum.lock; flock -x -w 3600 28 || { yaz "ölçüm kilidi alınamadı: ÖLÇÜLMEDİ"; exit 3; }
yaz "yer ve kilit alındı · eski $(git -C $ESKI log -1 --format=%h) · yeni $(git -C "$Y" log -1 --format=%h)"
veri() { rm -rf "$S/veri" && mkdir -p "$S/veri/backups" && cp -a /root/destek-ortam/temiz-100k/data "$S/veri/data" && rm -f "$S"/veri/data/*.sqlite-shm && sync; }
sakin() { for n in $(seq 1 80); do awk '{exit !($1 > 1.0)}' /proc/loadavg || break; sleep 5; done; onc=$(cut -d' ' -f1 /proc/loadavg); yaz "$(node $B/yanyana/kal.mjs)"; yaz "=== $1 · başta yük $onc · $(awk -v y="$onc" 'BEGIN{print (y > 2.0) ? "GEÇERSİZ" : "GEÇERLİ"}')"; }
for a in $ADIM; do for ad in ${SIRA:-eski yeni}; do [ $ad = eski ] && R=$ESKI || R=$Y
  [ -s "$S/$a-$ad.json" ] && { yaz "ATLANDI $a $ad (ölçümü var)"; continue; }
  case $a in p4b|k8) veri ;; esac; sakin "$a $ad"
  case $a in
    k8) (cd "$R" && TZ=UTC timeout -k 5 2400 node "$H/olc-k8p1.mjs" "$R" "$S/veri" "$S/k8-$ad.json" 200) > "$S/k8-$ad.out" 2>&1 ;;
    p4b) (cd "$R" && TZ=UTC timeout -k 5 1800 node "$B/olc-p345-254.mjs" "$R" "$S/veri" "$S/p4b-$ad.json") > "$S/p4b-$ad.out" 2>&1
      k=$?; [ -n "$SAKLA" ] && [ ! -d "$S/devirli" ] && cp -a "$S/veri" "$S/devirli" && sync; yaz "p4b çıkış $k · $(tail -1 "$S/p4b-$ad.out" | cut -c1-160)"; sakin "yenile $ad"; (cd "$R" && TZ=UTC timeout -k 5 1800 node $B/hiz-yenile.mjs "$R" "$S/veri" "$S/yenile-$ad.json") > "$S/yenile-$ad.out" 2>&1 ;;
    hatirlatma) (cd "$R" && TZ=Europe/Istanbul KOK=$R timeout -k 5 1800 node $B/hiz-hatirlatma.mjs "$S/hatirlatma-$ad.json" ${N_CARI:-5000}) > "$S/hatirlatma-$ad.out" 2>&1 ;;
    ekran) (cd "$R" && TZ=Europe/Istanbul KOK=$R timeout -k 5 1200 node $B/hiz-ekran.mjs "$S/ekran-$ad.json" ${N_SATIR:-3000}) > "$S/ekran-$ad.out" 2>&1 ;;
  esac
  yaz "çıkış $? · $(tail -1 "$S/$a-$ad.out" | cut -c1-200) · sonda yük $(cut -d' ' -f1-3 /proc/loadavg)"
done; done
rm -rf "$S/veri" "$S/tmp"
python3 -I - "$S" >> "$OZ" <<'PY'
import json, os, sys
S = sys.argv[1]; bulgu = 0
def oku(p):
    try: return json.load(open(p, encoding='utf-8')).get('olcum') or {}
    except Exception as e: print('  OKUNAMADI', p, e); return {}
def med(v):
    if not isinstance(v, dict): return None
    if isinstance(v.get('medyan'), (int, float)): return v['medyan']
    m = v.get('ms'); return sorted(m)[len(m) // 2] if isinstance(m, list) and m else m if isinstance(m, (int, float)) else None
for a in ('k8', 'p4b', 'yenile', 'hatirlatma', 'ekran'):
    if not os.path.exists(f'{S}/{a}-yeni.json') and not os.path.exists(f'{S}/{a}-eski.json'): continue
    e, y = oku(f'{S}/{a}-eski.json'), oku(f'{S}/{a}-yeni.json'); print(f'=== {a} (2.5.3 → 2.5.4)')
    for k in list(e) + [k for k in y if k not in e]:
        p, q = med(e.get(k)), med(y.get(k))
        if p is None or q is None: print(f'  {k:34s} eski {p} · yeni {q} · {json.dumps(e.get(k), ensure_ascii=False)[:120]} / {json.dumps(y.get(k), ensure_ascii=False)[:120]}'); continue
        f = q - p; yz = f / p * 100 if p else 0; im = ''
        if f >= 1000 and yz >= 20: im = ' <- BULGU'; bulgu += 1
        print(f'  {k:34s} {p:>10.1f} -> {q:>10.1f} ms ({f:+.1f}, {yz:+.1f}%){im}')
print(f'HIZ BULGU sayısı: {bulgu}')
PY
tail -1 "$OZ"
