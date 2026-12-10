# 10.12.2026 — KC-37 birleşimi: yeniden üretilmiş YAPIM-ASAMASI.json'da d81 kayıtlarına paket etiketi (BM-KC37-D81; YAPIM AŞAMASI LİSTESİ KURALI)
# Kullanım: python3 -I etiket.py <ağaç kökü>   (ağaçta --yapim-asamasi-yaz koşulmuş olmalı)
#   - d81 kayıtları TAM olarak beklenen 9 anahtar olmalı (yoksa DUR)
#   - 8 anahtar (2.5.1 = kâhin, bugün farklı: program hatası) → "KTA-2 — S-K4B3-2 = B borç sırası (d81)"
#   - k1:kart:KS:toplam (2.5.1 = bugün 600 ≠ kâhin 300: kâhin kalıntısı) → "KC-38 — d81 kart gösterimi"
#   - iki paket adı sürücünün YAPIM_PAKETLER listesine ve dosyanın "paketler" dizisine "AYRIŞTIRILMADI"dan önce eklenir
#   - dosya sürücünün biçimiyle yazılır (JSON.stringify(…, null, 1) + "\n"); önce gidiş-dönüş bayt eşitliği denetlenir
import json, sys, os
kok = sys.argv[1]
J = os.path.join(kok, 'test/bagimsiz/cari/YAPIM-ASAMASI.json')
M = os.path.join(kok, 'test/bagimsiz/cari/kos.mjs')
P_KTA2 = 'KTA-2 — S-K4B3-2 = B borç sırası (d81)'
P_KC38 = 'KC-38 — d81 kart gösterimi'
SEN = 'd81-c5c-s-k4b3-2-kilitsiz-iade-sonra-kilit'
BEK = {  # anahtar: (program, kâhin) — deneme koşusunun iki TZ çıktısından (yk-kc37-den-kahin-cari-*.out) ve d81 yeniden üretiminden
 'k1:cari:S:gecikmis': (0, 30000),
 'k1:fatura:SKF2:acik': (0, 30000),
 'k1:fatura:SKF2:gosterilen': (0, 30000),
 'k1:fatura:SKF2:liste:gosterilen': (0, 30000),
 'k1:fatura:SKF:acik': (60000, 30000),
 'k1:fatura:SKF:kartta': (60000, 30000),
 'k1:kart:KS:kalan': (60000, 30000),
 'k1:kart:KS:toplam': (60000, 30000),
 'k1:takvim:fatura:SKF2': ('yok', {'amount': 30000, 'direction': 'in'}),
}
ham = open(J, encoding='utf-8').read()
d = json.loads(ham)
yaz = lambda o: json.dumps(o, ensure_ascii=False, indent=1) + '\n'
assert yaz(d) == ham, 'gidiş-dönüş bayt eşitliği yok — biçim farklı, DUR'
k = d['kayitlar']
d81 = [e for e in k if e['senaryo'].startswith('d81-')]
assert {e['senaryo'] for e in d81} == {SEN}, ('d81 senaryo adı beklenmedik', {e['senaryo'] for e in d81})
assert sorted(e['anahtar'] for e in d81) == sorted(BEK), ('d81 anahtarları beklenmedik', sorted(e['anahtar'] for e in d81))
for e in d81:
    p, b = BEK[e['anahtar']]
    assert e['program'] == p and e['beklenen'] == b, ('değer beklenmedik', e['anahtar'], e['program'], e['beklenen'])
    once = e['paket']
    if e['anahtar'] == 'k1:kart:KS:toplam':
        e['paket'] = P_KC38
        e['not'] = 'BM-KC37-D81 SONUÇ 2: kâhin kalıntısı — 2.5.1 = bugün 600, kâhin 300 (kart toplamını küçültüyor); KC-38 iki önceden yazılmış metni okur (S-KLDK-2 BUGÜN cümlesi ↔ B seçeneği). Otomatik etiket: ' + once
    else:
        e['paket'] = P_KTA2
        e['not'] = 'BM-KC37-D81 SONUÇ 1: program hatası — kilitsizken yazılmış iadeye borç sırasında S-KLDK-2 dalı; 2.5.1 = kâhin; KTA-2 (a) düzeltir. Otomatik etiket: ' + once
    print('etiket', e['anahtar'], once, '→', e['paket'])
# ELLE ETİKET GERİ (YAPIM AŞAMASI LİSTESİ KURALI 'elle verilen paket etiketi korunur'): üretici, kural metni bir pakete işaret edince eski
# listedeki elle etiketi ezebiliyor (SE2 'GERİ KONDU' notlu iki d64 kaydı). Değeri (beklenen / program) AYNI kalan eski kayıtta paket / not
# eski listeden geri konur; değeri değişen kayıt olursa DUR (yeniden ayrıştırılmalı).
O = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'yapim-once.json')
eskiler = {(e['senaryo'], e['anahtar']): e for e in json.load(open(O, encoding='utf-8'))['kayitlar']}
for e in k:
    o = eskiler.get((e['senaryo'], e['anahtar']))
    if not o:
        continue
    assert o['beklenen'] == e['beklenen'] and o['program'] == e['program'], ('değeri değişen kayıt — DUR', e['senaryo'], e['anahtar'])
    if (o['paket'], o.get('not')) != (e['paket'], e.get('not')):
        print('elle etiket geri', e['senaryo'], e['anahtar'], e['paket'], '→', o['paket'])
        e['paket'] = o['paket']
        if 'not' in o:
            e['not'] = o['not']
        else:
            e.pop('not', None)
yeni_adlar = [(e['senaryo'], e['anahtar']) for e in k if (e['senaryo'], e['anahtar']) not in eskiler]
assert sorted(yeni_adlar) == sorted((SEN, a) for a in BEK), ('yeni kayıtlar yalnız d81 olmalı', yeni_adlar)
assert len(k) == len(eskiler) + len(BEK), ('kapanan kayıt var — DUR', len(k), len(eskiler))
pk = d['paketler']
assert pk[-1] == 'AYRIŞTIRILMADI' and P_KTA2 not in pk and P_KC38 not in pk, pk
d['paketler'] = pk[:-1] + [P_KTA2, P_KC38, 'AYRIŞTIRILMADI']
kalan_ayr = [e for e in k if e['paket'] == 'AYRIŞTIRILMADI']
assert not kalan_ayr, ('AYRIŞTIRILMADI kalan kayıt var', [(e['senaryo'], e['anahtar']) for e in kalan_ayr])
open(J, 'w', encoding='utf-8').write(yaz(d))
m = open(M, encoding='utf-8').read()
eski = '"Cari kâhini 36", "AYRIŞTIRILMADI"]; // '
assert m.count(eski) == 1, 'YAPIM_PAKETLER satırı beklenen biçimde değil'
m = m.replace(eski, '"Cari kâhini 36", "' + P_KTA2 + '", "' + P_KC38 + '", "AYRIŞTIRILMADI"]; // 2.5.2 KC-37 birleşimi (BM-KC37-D81): d81\'in iki paketi — program hatası KTA-2\'ye, kart toplamı kâhin kalıntısı KC-38\'e; ')
open(M, 'w', encoding='utf-8').write(m)
from collections import Counter
print('kayıt', len(k), dict(Counter(e['paket'] for e in k)))
