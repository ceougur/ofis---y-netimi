#!/bin/bash
# 10.12.2026 — KS38-1 / KS38-2 sorulmadan ÖNCE programın bugünkü davranışı (D BM-KC38-R (3)): cari kâhin karşılaştırıcısı yalnız program değerlerini okumak için (program.json) —
# KS38-1: ks38-1-bagsiz.json (bağsız POS, kilit kalır); KS38-2: d85'in C2'si (bağlı POS, iade, kilit 03.10'a geri alınır — sorudaki örneğin AYNISI). Ağaç s7c (t252-s7-c). İki TZ.
W=/root/destek-ortam/ana-yk/s7c
D=/root/destek-ortam/ana-yedek/yedek-ana/d2/ks38
export HUKUK_LICENSE_URL=http://127.0.0.1:9
export TMPDIR=/root/destek-ortam/ana-yk/tmp-s7c
mkdir -p "$TMPDIR" || exit 1
for TZV in UTC Europe/Istanbul; do
  AD=$(echo "$TZV" | tr '/' '-'); O=$D/cikti-$AD; mkdir -p "$O" || exit 1
  ( cd "$W" && TZ=$TZV YUK_KILIT_BEKLE=1800 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 900 node test/bagimsiz/cari/kos.mjs "$D/ks38-1-bagsiz.json" test/bagimsiz/cari/senaryolar/d85-c5c-s-kc37-1-sus-kalanlar.json --cikti "$O" --mutasyonsuz ) > "$D/kos-$AD.log" 2>&1
  echo "$TZV çıkış $?" >> "$D/ozet.txt"
done
python3 -I - "$D" <<'EOP' >> "$D/ozet.txt"
import json,sys,os
D=sys.argv[1]
for ad in ['UTC','Europe-Istanbul']:
    O=os.path.join(D,'cikti-'+ad)
    for sen,keys in [('ks38-1-bagsiz-pos-iade-kilitli',None),('d85-c5c-s-kc37-1-sus-kalanlar',None)]:
        f=os.path.join(O,sen+'.program.json')
        if not os.path.exists(f): print(ad,sen,'program.json YOK'); continue
        p=json.load(open(f,encoding='utf-8'))
        sel={k:v for k,v in p.items() if (sen.startswith('ks38') and ('C1' in k or 'F1' in k or 'F2' in k or k.startswith('adim:'))) or (sen.startswith('d85') and ('C2' in k or ':F2:' in k or k.startswith('adim:i2')))}
        print(ad,sen); [print('   ',k,'=',v) for k,v in sorted(sel.items())]
EOP
