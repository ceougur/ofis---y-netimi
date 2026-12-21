#!/bin/bash
# P1f doğrulama 1b (B2 geri + göç bağsız para → B + her iade ayrı Mutabakat Günlüğü satırı; commit'li p1e-a ağacında):
# kâhin cari yapım listesi yeniden üretimi (UTC, --yapim-asamasi-yaz) → ESKİ listeyle (HEAD~1'deki) fark → İstanbul'da yazmadan koşu; kâhin defter (UTC);
# değişen alan + bekleyen iade komşuları + kaynak tarayıcılar + şema kapısı / yedek-geri yükleme (iki TZ). Göç testi ayrı (kos-goc68b.sh).
cd /root/destek-ortam/ana-yk/p1e-a || exit 1
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/p1f/dogrulama
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
{ git rev-parse HEAD; git status -s; } > $O/agac2-head.txt
git show t253-p1e:test/bagimsiz/cari/YAPIM-ASAMASI.json > $O/yapim2-eski-t253-p1e.json 2>&1
git show HEAD:test/bagimsiz/cari/YAPIM-ASAMASI.json > $O/yapim2-eski-HEAD.json
( TZ=UTC node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs --yapim-asamasi-yaz > $O/kahin-cari-yaz2-UTC.txt 2>&1; echo "exit=$?" >> $O/kahin-cari-yaz2-UTC.txt
  cp test/bagimsiz/cari/YAPIM-ASAMASI.json $O/yapim2-yeni.json
  TZ=Europe/Istanbul node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs > $O/kahin-cari2-IST.txt 2>&1; echo "exit=$?" >> $O/kahin-cari2-IST.txt ) &
( TZ=UTC node --disable-warning=ExperimentalWarning test/bagimsiz/defter/kos.mjs > $O/kahin-defter2-UTC.txt 2>&1; echo "exit=$?" >> $O/kahin-defter2-UTC.txt ) &
L="test/p1-devirli-253.test.mjs test/p1-iade-kesim-kaydi-253.test.mjs test/p1-komsu-hucre-253.test.mjs test/t3hiz-esdegerlik-250.test.mjs test/p1f-whatsapp-gecikmis-253.test.mjs test/p1f-kapali-kart-buyutme-253.test.mjs test/devir-p345e-matris-253.test.mjs test/sema-kapisi-bs7.test.mjs test/backup.test.mjs test/yedek-220.test.mjs test/lisans-servisi-izolasyonu.test.mjs test/platform-tasinabilirlik.test.mjs test/yazim-duzeni.test.mjs test/ci-kapi-listesi.test.mjs test/kanit-araci.test.mjs"
for tz in UTC Europe/Istanbul; do
  n=$(echo $tz | tr / -)
  ( TZ=$tz timeout -k 10 5400 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 --test-reporter=tap $L > $O/degisen2-$n.txt 2>&1; echo "exit=$?" >> $O/degisen2-$n.txt ) &
done
wait
python3 -I - "$O" <<'PY'
import json,sys
O=sys.argv[1]
def keys(p):
    d=json.load(open(p,encoding='utf-8'))
    items=d if isinstance(d,list) else d.get('kayitlar') or d.get('items') or d.get('records') or []
    out=set()
    for it in items:
        out.add(json.dumps(it,sort_keys=True,ensure_ascii=False))
    return out, d
eski,_=keys(O+'/yapim2-eski-HEAD.json'); yeni,_=keys(O+'/yapim2-yeni.json')
with open(O+'/yapim2-fark.txt','w',encoding='utf-8') as f:
    f.write(f"eski (HEAD) {len(eski)} kayıt, yeni {len(yeni)} kayıt\nYENİ (eskide yok) {len(yeni-eski)}:\n")
    for k in sorted(yeni-eski): f.write('  + '+k+'\n')
    f.write(f"KAPANAN (yenide yok) {len(eski-yeni)}:\n")
    for k in sorted(eski-yeni): f.write('  - '+k[:400]+'\n')
print(open(O+'/yapim2-fark.txt',encoding='utf-8').read()[:3000])
PY
for f in kahin-cari-yaz2-UTC kahin-cari2-IST kahin-defter2-UTC degisen2-UTC degisen2-Europe-Istanbul; do
  echo "== $f $(tail -1 $O/$f.txt)"; grep -E "^# (tests|pass|fail|cancelled|skipped|todo) " $O/$f.txt | tr '\n' ' '; echo; grep -E "^not ok" $O/$f.txt | head -10
done
