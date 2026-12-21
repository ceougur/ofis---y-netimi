#!/bin/bash
# 2.5.3 G1b (ana oturum; 6439a9600 + düzeltmeler) — kâhin: cari UTC (--yapim-asamasi-yaz; BİLİNEN listesi G1b'de temizlendi → yapım listesi BOŞ beklenir: G1 paketinin 2 kaydı (d94-c5c-ks38-2-kilit-geri-sonra-ileri, k41-07) KAPANMALI, başka değişiklik beklenmez) → cari İstanbul (yazmadan) → defter UTC.
# Sıralı (yük: G1 tam testi paralel). Süre sınırı: kâhin ~17 dk × 1,5 → 1800 sn; defter 300 sn.
Y=/root/destek-ortam/ana-yk/g1b; O=/root/destek-ortam/ana-yedek/yedek-ana/d3/g1b; K=/root/destek-ortam/yuk-kilit.sh
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
{ git -C $Y rev-parse HEAD; git -C $Y status -s; } > $O/kahin-head.txt
git -C $Y show HEAD:test/bagimsiz/cari/YAPIM-ASAMASI.json > $O/yapim-eski-HEAD.json
(cd $Y && TZ=UTC bash $K timeout -k 10 1800 node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs --yapim-asamasi-yaz > $O/kahin-cari-yaz-UTC.txt 2>&1; echo "exit=$?" >> $O/kahin-cari-yaz-UTC.txt)
cp $Y/test/bagimsiz/cari/YAPIM-ASAMASI.json $O/yapim-yeni.json
(cd $Y && TZ=Europe/Istanbul bash $K timeout -k 10 1800 node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs > $O/kahin-cari-IST.txt 2>&1; echo "exit=$?" >> $O/kahin-cari-IST.txt)
(cd $Y && TZ=UTC bash $K timeout -k 10 300 node --disable-warning=ExperimentalWarning test/bagimsiz/defter/kos.mjs > $O/kahin-defter-UTC.txt 2>&1; echo "exit=$?" >> $O/kahin-defter-UTC.txt)
python3 -I - "$O" <<'PY'
import json,sys
O=sys.argv[1]
def keys(p):
    d=json.load(open(p,encoding='utf-8'))
    items=d if isinstance(d,list) else (d.get('kayitlar') or [])
    return {json.dumps(it,sort_keys=True,ensure_ascii=False) for it in items}
def ust(p):
    d=json.load(open(p,encoding='utf-8'))
    return json.dumps({k:v for k,v in d.items() if k not in ('kayitlar','uretim')},sort_keys=True,ensure_ascii=False) if isinstance(d,dict) else ''
eski=keys(O+'/yapim-eski-HEAD.json'); yeni=keys(O+'/yapim-yeni.json')
with open(O+'/yapim-fark.txt','w',encoding='utf-8') as f:
    f.write(f"eski (HEAD) {len(eski)} kayıt, yeni {len(yeni)} kayıt\nYENİ (eskide yok) {len(yeni-eski)}:\n")
    for k in sorted(yeni-eski): f.write('  + '+k[:400]+'\n')
    f.write(f"KAPANAN (yenide yok) {len(eski-yeni)}:\n")
    for k in sorted(eski-yeni): f.write('  - '+k[:400]+'\n')
    f.write('üst alanlar ' + ('AYNI' if ust(O+'/yapim-eski-HEAD.json') == ust(O+'/yapim-yeni.json') else 'FARKLI') + '\n')
print(open(O+'/yapim-fark.txt',encoding='utf-8').read()[:3000])
PY
git -C $Y status -s > $O/kahin-sonra-status.txt
for f in kahin-cari-yaz-UTC kahin-cari-IST kahin-defter-UTC; do echo "== $f $(tail -1 $O/$f.txt)"; done
grep -h -E "denetim geçti|yapım aşaması|BULGU|BİLİNEN" $O/kahin-cari-yaz-UTC.txt $O/kahin-cari-IST.txt | tail -8
tail -5 $O/kahin-defter-UTC.txt
echo "ağaç sonra: $(tr '\n' ' ' < $O/kahin-sonra-status.txt)"
