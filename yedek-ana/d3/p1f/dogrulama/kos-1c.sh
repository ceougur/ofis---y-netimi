#!/bin/bash
# P1f doğrulama 1c (hız düzeltmesi 56b8dbc6f = t253-p1f-aday kos-1b'den SONRA girdi; p1e-a ağacında): kâhin cari UTC (--yapim-asamasi-yaz; liste HEAD'dekiyle aynı kalmalı)
# ‖ kâhin cari İstanbul (yazmadan) ‖ [kâhin defter UTC → değişen alan + hız düzeltmesinin komşuları (ders 10 — test/ taraması: heldOwnRemaining / ownCardHeld / lockKeptReturns /
# keptPlanIds / heldInvoicesOf, planOwnRemaining, whatsapp/targets, lockAwareReturn; Cari Listesi kimlikli yol banka-210-kapi-plan) + kaynak tarayıcılar (ders 58) + şema kapısı /
# yedek-geri yükleme; UTC sonra İstanbul]. Üç akış (yük ≤ 3 + dar kontrol ajanı); her akış yuk-kilit.sh ile (ölçüme yol verir). Süre sınırı: kos-1b ölçüsü (kâhin 17 dk, değişen 1,5 dk) × 1,5 → kâhin 1800 sn, liste 1800 sn.
cd /root/destek-ortam/ana-yk/p1e-a || exit 1
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/p1f/dogrulama
K=/root/destek-ortam/yuk-kilit.sh
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
{ git rev-parse HEAD; git status -s; } > $O/agac3-head.txt
git show HEAD:test/bagimsiz/cari/YAPIM-ASAMASI.json > $O/yapim3-eski-HEAD.json
( TZ=UTC bash $K timeout -k 10 1800 node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs --yapim-asamasi-yaz > $O/kahin-cari-yaz3-UTC.txt 2>&1; echo "exit=$?" >> $O/kahin-cari-yaz3-UTC.txt
  cp test/bagimsiz/cari/YAPIM-ASAMASI.json $O/yapim3-yeni.json ) &
( TZ=Europe/Istanbul bash $K timeout -k 10 1800 node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs > $O/kahin-cari3-IST.txt 2>&1; echo "exit=$?" >> $O/kahin-cari3-IST.txt ) &
L="test/p1-devirli-253.test.mjs test/p1-iade-kesim-kaydi-253.test.mjs test/p1-komsu-hucre-253.test.mjs test/t3hiz-esdegerlik-250.test.mjs test/p1f-whatsapp-gecikmis-253.test.mjs test/p1f-kapali-kart-buyutme-253.test.mjs test/devir-p345e-matris-253.test.mjs test/p1f-tutulan-kart-hiz-253.test.mjs test/p1c-b259-devirli-253.test.mjs test/p1e-kapi-plan-esdegerlik-253.test.mjs test/ud4586e-kilit-kaydi-252.test.mjs test/banka-210-kapi-plan.test.mjs test/iade-kesinti-tarama-249.test.mjs test/mi2-tek-numara-251.test.mjs test/whatsapp-213.test.mjs test/whatsapp-elle-alici-249.test.mjs test/whatsapp-w2-veri-248.test.mjs test/whatsapp-w3-ekstre-248.test.mjs test/kilit4b3-iade-kart-252.test.mjs test/kilit4b4-iade-kart-252.test.mjs test/p1-goc68-253.test.mjs test/ud4586b-iade-kart-252.test.mjs test/ud4586c-devirli-iade-252.test.mjs test/ud4586d-kilit-degisimi-252.test.mjs test/sema-kapisi-bs7.test.mjs test/backup.test.mjs test/yedek-220.test.mjs test/lisans-servisi-izolasyonu.test.mjs test/platform-tasinabilirlik.test.mjs test/yazim-duzeni.test.mjs test/ci-kapi-listesi.test.mjs test/kanit-araci.test.mjs"
for f in $L; do [ -f "$f" ] || { echo "YOK: $f" >> $O/degisen3-eksik.txt; }; done
( TZ=UTC bash $K timeout -k 10 300 node --disable-warning=ExperimentalWarning test/bagimsiz/defter/kos.mjs > $O/kahin-defter3-UTC.txt 2>&1; echo "exit=$?" >> $O/kahin-defter3-UTC.txt
  for tz in UTC Europe/Istanbul; do
    n=$(echo $tz | tr / -)
    TZ=$tz bash $K timeout -k 10 1800 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 --test-reporter=tap $L > $O/degisen3-$n.txt 2>&1; echo "exit=$?" >> $O/degisen3-$n.txt
  done ) &
wait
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
eski=keys(O+'/yapim3-eski-HEAD.json'); yeni=keys(O+'/yapim3-yeni.json')
with open(O+'/yapim3-fark.txt','w',encoding='utf-8') as f:
    f.write(f"eski (HEAD) {len(eski)} kayıt, yeni {len(yeni)} kayıt\nYENİ (eskide yok) {len(yeni-eski)}:\n")
    for k in sorted(yeni-eski): f.write('  + '+k[:400]+'\n')
    f.write(f"KAPANAN (yenide yok) {len(eski-yeni)}:\n")
    for k in sorted(eski-yeni): f.write('  - '+k[:400]+'\n')
    f.write('üst alanlar (paketler, kural, açıklama) ' + ('AYNI' if ust(O+'/yapim3-eski-HEAD.json') == ust(O+'/yapim3-yeni.json') else 'FARKLI') + '\n')
print(open(O+'/yapim3-fark.txt',encoding='utf-8').read()[:3000])
PY
git status -s > $O/agac3-sonra-status.txt
for f in kahin-cari-yaz3-UTC kahin-cari3-IST kahin-defter3-UTC degisen3-UTC degisen3-Europe-Istanbul; do
  echo "== $f $(tail -1 $O/$f.txt)"; grep -E "^# (tests|pass|fail|cancelled|skipped|todo) " $O/$f.txt | tr '\n' ' '; echo; grep -E "^not ok" $O/$f.txt | head -10
done
grep -h -E "denetim geçti|yapım aşaması" $O/kahin-cari-yaz3-UTC.txt $O/kahin-cari3-IST.txt | tail -4
echo "ağaç sonra: $(cat $O/agac3-sonra-status.txt | tr '\n' ' ')"
