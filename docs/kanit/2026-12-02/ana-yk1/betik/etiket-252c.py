# 2.5.2 ana oturum — kâhin birleşiminin ikinci adımı (2.5.1 BM-KS-2): d71 IK (taksit kartı Toplam / Ödenen; 6 kayıt, etiket 'Ç7b')
# kilit paketi tur 2 kodunda yeniden koşuldu (02.12, kos6.sh, iki TZ bayt bayt aynı) — SÜRÜYOR → BM-KS-2 gereği etiket 'K1–K5 birleşik tur'.
# Ayrıca sürücünün etiket listesine 'K1–K5 birleşik tur' eklenir (kos.mjs YAPIM_PAKETLER) ve JSON'un 'paketler' alanı listeyle eşitlenir.
# Kullanım: python3 -I etiket-252c.py <YAPIM-ASAMASI.json> <kos.mjs>
import json, re, sys, collections
yol, kos = sys.argv[1], sys.argv[2]
YENI = 'K1–K5 birleşik tur'
k = open(kos, encoding='utf-8').read()
a = '"Cari kâhini 35", "AYRIŞTIRILMADI"];'
if f'"{YENI}"' not in k:
    assert k.count(a) == 1, ('etiket satırı', k.count(a))
    k = k.replace(a, f'"Cari kâhini 35", "{YENI}", "AYRIŞTIRILMADI"];')
    c = '"Cari kâhini 35" — BM-252-YA-2: SK-63 = C susması bakım 35\'te):'
    assert k.count(c) == 1, ('yorum', k.count(c))
    k = k.replace(c, '"Cari kâhini 35" — BM-252-YA-2: SK-63 = C susması bakım 35\'te; "K1–K5 birleşik tur" — 2.5.1 BM-KS-2: d71 taksit kartı Toplam / Ödenen kilit tur 2 kodunda da sürüyor):')
    open(kos, 'w', encoding='utf-8').write(k)
paketler = json.loads(re.search(r'^const YAPIM_PAKETLER = (\[[^\]]*\]);', k, re.M).group(1))
assert YENI in paketler
d = json.load(open(yol, encoding='utf-8'))
say = collections.Counter()
for x in d['kayitlar']:
    s, an = x['senaryo'], x['anahtar']
    if s == 'd71-c5c-mahsup-kilit-komsular' and re.fullmatch(r'k[123]:kart:KIK:(toplam|odenen)', an) and x['paket'] == 'Ç7b':
        x['paket'] = YENI
        x['not'] = ("2.5.2 ayrımı (2.5.1 BM-KS-2): kilit paketi tur 2 kodunda yeniden koşuldu (02.12, iki TZ bayt bayt aynı; kanıt docs/kanit/2026-12-02/ana-yk1/yk1-d71-kilit2-*) — "
                    "fark SÜRÜYOR (kapanan 0, yeni 0); kartın gösterdiği Toplam / Ödenen (Kalan iki tarafta aynı) → K1–K5 birleşik tur; para kuralı gerekirse ders 43 sorusu o turda. "
                    "Önceki not: " + x.get('not', ''))
        say['d71 IK → K1–K5 birleşik tur'] += 1
assert say['d71 IK → K1–K5 birleşik tur'] == 6, dict(say)
d['paketler'] = paketler
open(yol, 'w', encoding='utf8').write(json.dumps(d, ensure_ascii=False, indent=1) + "\n")
print(dict(say), '· paketler', paketler)
print(collections.Counter(x['paket'] for x in d['kayitlar']).most_common())
