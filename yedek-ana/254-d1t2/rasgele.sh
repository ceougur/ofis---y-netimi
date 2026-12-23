#!/bin/bash
# rasgele.sh <N cari> <ikinci devir 0|1> <tohum…> — aynı rastgele adımlar dört yolda: y1 = düzeltilmiş kodun devri · e1 = D1 öncesi kodun devri · v1 = 2.5.3'ün devri · y0 = devirsiz, kilitsiz ikiz.
# Devir durursa nedeni yazılır; durduran cariler ATLA'ya girer, dört yol yeniden koşar. Her koşu sıraya girer (yuk-yer.sh). Karşılaştırma: kiyas-r.py <tohum…>
D=/root/destek-ortam/254-hazirlik/d1t2; C=$D/cikti-r
Y=${YENI:-/root/destek-ortam/ana-yk/d1t2-254}; E=/root/destek-ortam/dk-d1/eski; V=/root/destek-ortam/ana-yk/son3
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=Europe/Istanbul
N=$1; I=$2; shift 2
bir() { # <ad> <kök> <devirli> <tohum> <kilitsiz>
  export TMPDIR=$D/tmp/r-$1-$4 KILITSIZ=$5; mkdir -p "$TMPDIR"
  bash /root/destek-ortam/yuk-yer.sh timeout -k 5 420 node --no-warnings $D/kos.mjs $2 $3 $4 $N $C/$1-$4.json $I > $C/$1-$4.gunluk 2>&1
  rmdir "$TMPDIR" 2>/dev/null
}
durdu() { python3 -I -c "
import json,re,sys
try: d=json.load(open(sys.argv[1]))
except Exception: print('OKUNAMADI'); raise SystemExit
print(','.join(sorted(set(re.findall(r'“Cari (C\d+)”',json.dumps([d.get('devir'),d.get('devir2')],ensure_ascii=False))))) or 'CARİSİZ' if 'DEVİR' in str(d.get('hata') or '') else '')" $1; }
tohum() {
  local t=$1 dene; export ATLA=
  for dene in 1 2 3; do
    for a in y1 e1 v1 y0; do rm -f $C/$a-$t.json; done
    bir y1 $Y 1 $t 0 & bir e1 $E 1 $t 0 & bir v1 $V 1 $t 0 & bir y0 $Y 0 $t 1 & wait
    local y=$(durdu $C/y1-$t.json) e=$(durdu $C/e1-$t.json) v=$(durdu $C/v1-$t.json) z=$(durdu $C/y0-$t.json)
    [ -n "$y$e$v$z" ] && echo "tohum $t deneme $dene DURDU yeni=[$y] d1öncesi=[$e] 253=[$v] ikiz=[$z]"
    [ -z "$y$e$v" ] && break
    ATLA=$(echo "$ATLA,$y,$e,$v" | tr ',' '\n' | grep '^C[0-9]' | sort -u | paste -sd,); export ATLA
    [ -z "$ATLA" ] && break
  done
  echo "tohum $t bitti atla=[$ATLA] $(date -u +%H:%M:%S)"
}
for t in "$@"; do tohum $t; done; echo BİTTİ
