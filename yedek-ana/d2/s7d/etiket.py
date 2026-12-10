# 10.12.2026 — 7. adım s7-d: yeniden üretilmiş YAPIM-ASAMASI.json'da yeni kayıtlara paket etiketi (D BM-S7C-KAHIN; YAPIM AŞAMASI LİSTESİ KURALI)
# Kullanım: python3 -I etiket.py <ağaç kökü>   (ağaçta --yapim-asamasi-yaz koşulmuş olmalı; yapim-once.json bu betiğin klasöründe)
#   Yeni kayıtlar TAM olarak şu üç sınıf olmalı (yoksa DUR):
#     KALAN — d77 / d83 / d84 / d85: k<n>:hareket:<iade>:kalan, program "alan yok", kâhin 10000 / 20000 → BM-KALEM-KALAN (birleşik düzeltme turu)
#     D82   — d82: k1:fatura:SIP:acik / gosterilen / liste:gosterilen, program 0, kâhin 30000 → BM-D82 (KTA-2 gerilemesi; birleşik düzeltme turu)
#     KART  — d81: k1:kart:KS:odenen (30000 / 0); d86 / d87: k1:kart:KS:odenen (30000 / 0) + k1:kart:KS:toplam (60000 / 30000) → "KC-38 — d81 kart gösterimi" (KS38-3 bekler)
#   Kapanan kayıtlar TAM olarak: d77'nin iki (Cari kâhini 36) + d81'in sekiz ('KTA-2 — S-K4B3-2 = B borç sırası (d81)') kaydı (yoksa DUR)
#   ELLE ETİKET GERİ: değeri aynı kalan eski kayıtta paket / not eski listeden; değeri değişen eski kayıt olursa DUR
#   İki yeni paket adı dosyanın "paketler" dizisine ve sürücünün YAPIM_PAKETLER satırına "AYRIŞTIRILMADI"dan önce eklenir; AYRIŞTIRILMADI kalmaz
#   Dosya sürücünün biçimiyle yazılır (JSON.stringify(…, null, 1) + "\n"); önce gidiş-dönüş bayt eşitliği denetlenir
import json, sys, os, re
from collections import Counter
kok = sys.argv[1]
J = os.path.join(kok, 'test/bagimsiz/cari/YAPIM-ASAMASI.json')
M = os.path.join(kok, 'test/bagimsiz/cari/kos.mjs')
O = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'yapim-once.json')
P_KALAN = "Birleşik düzeltme turu — ayrı POS iadesi kaleminin Kalan'ı (BM-KALEM-KALAN)"
P_D82 = 'Birleşik düzeltme turu — d82 kilitsiz iade belgesi (KTA-2 gerilemesi)'
P_KART = 'KC-38 — d81 kart gösterimi'
P_KTA2 = 'KTA-2 — S-K4B3-2 = B borç sırası (d81)'
P_K36 = 'Cari kâhini 36'
ham = open(J, encoding='utf-8').read()
d = json.loads(ham)
yaz = lambda o: json.dumps(o, ensure_ascii=False, indent=1) + '\n'
assert yaz(d) == ham, 'gidiş-dönüş bayt eşitliği yok — biçim farklı, DUR'
k = d['kayitlar']
eski_liste = json.load(open(O, encoding='utf-8'))['kayitlar']
eskiler = {(e['senaryo'], e['anahtar']): e for e in eski_liste}
yeniler = {(e['senaryo'], e['anahtar']): e for e in k}
# kapananlar
kapanan = [eskiler[x] for x in eskiler if x not in yeniler]
kp = Counter((x['senaryo'][:3], x['paket']) for x in kapanan)
assert dict(kp) == {('d77', P_K36): 2, ('d81', P_KTA2): 8}, ('kapanan kayıtlar beklenmedik', dict(kp))
# ELLE ETİKET GERİ
for e in k:
    o = eskiler.get((e['senaryo'], e['anahtar']))
    if not o:
        continue
    assert o['beklenen'] == e['beklenen'] and o['program'] == e['program'], ('değeri değişen eski kayıt — DUR', e['senaryo'], e['anahtar'], o['program'], e['program'])
    if (o['paket'], o.get('not')) != (e['paket'], e.get('not')):
        print('elle etiket geri', e['senaryo'], e['anahtar'], e['paket'], '→', o['paket'])
        e['paket'] = o['paket']
        if 'not' in o:
            e['not'] = o['not']
        else:
            e.pop('not', None)
# yeni kayıtlar
yeni = [e for e in k if (e['senaryo'], e['anahtar']) not in eskiler]
sinif = Counter()
for e in yeni:
    s3, a, p, b = e['senaryo'][:3], e['anahtar'], e['program'], e['beklenen']
    once = e['paket']
    if s3 in ('d77', 'd83', 'd84', 'd85') and re.fullmatch(r'k\d+:hareket:i\d+:kalan', a) and p == 'alan yok' and b in (10000, 20000):
        e['paket'] = P_KALAN
        e['not'] = 'BM-KALEM-KALAN (BAŞ MİMAR KARARI, görünüm): ayrı POS iadesi kaleminin cari hareketinde Kalan yok (program yalnız vadeli elle borç / alacakta veriyor); kalemin kalanı takvim / Vade Takip / projeksiyonda kâhinle aynı. Birleşik düzeltme turu. Otomatik etiket: ' + once
        sinif['KALAN'] += 1
    elif s3 == 'd82' and a in ('k1:fatura:SIP:acik', 'k1:fatura:SIP:gosterilen', 'k1:fatura:SIP:liste:gosterilen') and p == 0 and b == 30000:
        e['paket'] = P_D82
        e['not'] = 'BM-D82: GERİLEME — KTA-2 birleşimi (5edca61e0) getirdi (ikiye bölme: taban / KTB 34 / 34, KTA-2 ve sonrası 31 / 34); kilitsiz yazılan iadenin belgesi açık görünmüyor. Birleşik düzeltme turu. Otomatik etiket: ' + once
        sinif['D82'] += 1
    elif (s3 == 'd81' and a == 'k1:kart:KS:odenen' and p == 30000 and b == 0) or (s3 in ('d86', 'd87') and ((a == 'k1:kart:KS:odenen' and p == 30000 and b == 0) or (a == 'k1:kart:KS:toplam' and p == 60000 and b == 30000))):
        e['paket'] = P_KART
        e['not'] = 'BM-S7C-KAHIN (3): kart Toplam / Ödenen gösterimi — program = 2.5.1 (600 / 300), kâhin Okuma 2 (300 / 0); kalan, gecikmiş, bakiye aynı; KS38-3 kullanıcıda (ders 43 / 40). Otomatik etiket: ' + once
        sinif['KART'] += 1
    else:
        raise AssertionError(('beklenmeyen yeni kayıt — DUR', e['senaryo'], a, p, b, once))
assert dict(sinif) == {'KALAN': 4, 'D82': 3, 'KART': 5}, ('yeni kayıt sayıları beklenmedik', dict(sinif))
assert len(k) == len(eski_liste) - 10 + 12, ('kayıt sayısı beklenmedik', len(k), len(eski_liste))
pk = d['paketler']
assert pk[-1] == 'AYRIŞTIRILMADI' and P_KALAN not in pk and P_D82 not in pk and P_KART in pk, pk
d['paketler'] = pk[:-1] + [P_KALAN, P_D82, 'AYRIŞTIRILMADI']
kalan_ayr = [e for e in k if e['paket'] == 'AYRIŞTIRILMADI']
assert not kalan_ayr, ('AYRIŞTIRILMADI kalan kayıt var', [(e['senaryo'], e['anahtar']) for e in kalan_ayr])
open(J, 'w', encoding='utf-8').write(yaz(d))
m = open(M, encoding='utf-8').read()
eski = '"' + P_KART + '", "AYRIŞTIRILMADI"]; // '
assert m.count(eski) == 1, 'YAPIM_PAKETLER satırı beklenen biçimde değil'
m = m.replace(eski, '"' + P_KART + '", "' + P_KALAN + '", "' + P_D82 + '", "AYRIŞTIRILMADI"]; // 2.5.2 7. adım (BM-S7C-KAHIN): ayrı POS iadesi kaleminin Kalan\'ı ve d82 gerilemesi birleşik düzeltme turuna; ')
open(M, 'w', encoding='utf-8').write(m)
print('kayıt', len(k), dict(Counter(e['paket'] for e in k)))
