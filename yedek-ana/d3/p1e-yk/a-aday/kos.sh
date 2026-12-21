#!/bin/bash
# 2.5.3 P1e-A ADAYI (ön hazırlık; karar S-P1E-KAHIN-1 kullanıcıda — B / C seçilirse atılır): p1e-a = p1e-b + madde 2 satırı geri (yorumlu) + N15 / P2o kararlara göre.
# (1) yapım listesi yeniden (UTC, mutasyonsuz) — eski listeyle fark dökülür; (2) P1e'nin 8 dosyası + 5 kaynak tarayıcı iki TZ (son biçimle).
A=/root/destek-ortam/ana-yk/p1e-a; O=/root/destek-ortam/ana-yedek/yedek-ana/d3/p1e-yk/a-aday; D=/root/destek-ortam/ana-yk
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
yaz() { echo "$(date -u +%H:%M:%S) $*" >> $O/ozet.txt; }
yaz "BAŞLA $(git -C $A rev-parse --short=9 HEAD) +$(git -C $A status -s | grep -v node_modules | wc -l) değişmiş · yük $(cut -d' ' -f1-3 /proc/loadavg) · disk boş $(df -h / | awk 'NR==2{print $4}')"
cp $A/test/bagimsiz/cari/YAPIM-ASAMASI.json $O/yapim-eski.json
( T=$D/tmp-p1ea-yapim; mkdir -p $T; cd $A && TZ=UTC TMPDIR=$T bash /root/destek-ortam/yuk-kilit.sh node test/bagimsiz/cari/kos.mjs --yapim-asamasi-yaz --mutasyonsuz > $O/yapim-utc.txt 2>&1; echo "$(date -u +%H:%M:%S) yapım UTC çıkış $? · $(tail -3 $O/yapim-utc.txt | tr '\n' ' ' | cut -c1-300)" >> $O/ozet.txt; rm -rf $T ) &
P=$!
F="test/banka-210-kapi-plan.test.mjs test/p1e-kapi-plan-esdegerlik-253.test.mjs test/banka-210-gg2-hiz.test.mjs test/banka-210-hiz-esdegerlik.test.mjs test/birlesik-tur2-yaris-250.test.mjs test/iade-kapama-k1.test.mjs test/izt-izleyen-tur-250.test.mjs test/p1b-iade-taksit-253.test.mjs test/lisans-servisi-izolasyonu.test.mjs test/platform-tasinabilirlik.test.mjs test/yazim-duzeni.test.mjs test/ci-kapi-listesi.test.mjs test/kanit-araci.test.mjs"
for tz in UTC Europe/Istanbul; do s=$( [ $tz = UTC ] && echo utc || echo ist ); T=$D/tmp-p1ea2-$s; mkdir -p $T
  ( cd $A && TZ=$tz TMPDIR=$T KANIT_DIR=$O/kanit bash /root/destek-ortam/yuk-kilit.sh node tools/kanit.mjs kos "p1e-a-son-$s" -- node --test $F ) > $O/p1e-a-son-$s.txt 2>&1
  yaz "p1e-a-son-$s çıkış $? · $(grep -m1 '\[kanit\]' $O/p1e-a-son-$s.txt | cut -c1-230)"; rm -rf $T; done
wait $P
python3 -I - $O/yapim-eski.json $A/test/bagimsiz/cari/YAPIM-ASAMASI.json >> $O/ozet.txt <<'PY'
import json,sys
def yukle(p):
    d=json.load(open(p,encoding='utf-8'))
    k=d.get('kayitlar') if isinstance(d,dict) and 'kayitlar' in d else d
    if isinstance(k,dict): k=list(k.values())
    return {(e['senaryo'],e['anahtar']):e for e in k}
e,y=yukle(sys.argv[1]),yukle(sys.argv[2])
print('eski',len(e),'yeni',len(y))
for x in sorted(set(y)-set(e)): print('  + yeni',x[0][:60],x[1],'program',json.dumps(y[x]['program'],ensure_ascii=False)[:60],'kâhin',json.dumps(y[x]['beklenen'],ensure_ascii=False)[:60],'paket',y[x].get('paket','')[:40])
for x in sorted(set(e)-set(y)): print('  - kapanan',x[0][:60],x[1])
for x in sorted(set(e)&set(y)):
    if json.dumps(e[x]['program'])!=json.dumps(y[x]['program']): print('  ~ değişen',x[0][:60],x[1],e[x]['program'],'→',y[x]['program'])
from collections import Counter
print('paketler',dict(Counter(v.get('paket','?')[:30] for v in y.values())))
PY
yaz "BİTTİ yük $(cut -d' ' -f1-3 /proc/loadavg)"; echo BITTI > $O/bitti
