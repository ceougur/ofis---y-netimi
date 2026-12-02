# 2.5.2 ana oturum — d75 (cari kâhini 34: kilit ileri zinciri) yapım aşaması kayıtlarının paketi, KİLİT PAKETİ TUR 2 kodundaki ölçümle (kos5.sh; UTC = İstanbul).
# Kullanım: python3 -I d75-etiket.py <YAPIM-ASAMASI.json> <kilit2 d75 fark.json> <kos.mjs>
# Kural: d75'in AYRIŞTIRILMADI ve 'Ç5-B tur 2' (üreticinin kural metninden verdiği) kayıtları → 'Kilit paketi' (zincirin kodu kilit paketinde: S-T4-1-K / S-T4-1-K-İ = A, SK-65 = A).
#   kilit tur 2 kodunda KAPANANLAR → not 'kapanıyor'; kilit tur 2 kodunda da FARKLI kalanlar → not 'kilit paketinin birleşiminde ele alınır'.
# Ayrıca JSON'un 'paketler' alanı sürücünün etiket listesiyle (kos.mjs YAPIM_PAKETLER) eşitlenir (üretici yazarken aynısını yazar).
import json, re, sys, collections
yol, kilit, kos = sys.argv[1], sys.argv[2], sys.argv[3]
d = json.load(open(yol, encoding='utf-8'))
f = json.load(open(kilit, encoding='utf-8'))
kapandi = {x['anahtar'] for x in f['farklar'] if x.get('sinif') == 'YAPIM AŞAMASI KAPANDI'}
suren = {x['anahtar'] for x in f['yapimAsamasi']}
m = re.search(r'^const YAPIM_PAKETLER = (\[[^\]]*\]);', open(kos, encoding='utf-8').read(), re.M)
paketler = json.loads(m.group(1))
say = collections.Counter(); bilinmeyen = []
for x in d['kayitlar']:
    if not x['senaryo'].startswith('d75-') or x['paket'] not in ('AYRIŞTIRILMADI', 'Ç5-B tur 2'):
        continue
    eski = x['paket']
    if x['anahtar'] in kapandi:
        x['paket'] = 'Kilit paketi'
        x['not'] = ("2.5.2 ayrımı: kilit zinciri (S-T4-1-K / S-T4-1-K-İ = A); kilit paketi tur 2 (t251-kilit-tur2) kodunda KAPANIYOR — "
                    "ölçüm d75 tek senaryo UTC + İstanbul (docs/kanit/2026-12-02/ana-yk1/d75-kilit2)" + (f"; önceki etiket '{eski}' (üreticinin kural metni)" if eski != 'AYRIŞTIRILMADI' else ''))
        say['Kilit paketi · kapanıyor'] += 1
    elif x['anahtar'] in suren:
        x['paket'] = 'Kilit paketi'
        x['not'] = ("2.5.2 ayrımı: kilit zinciri (S-T4-1-K / -İ = A, SK-65 = A, Y34-4); kilit paketi tur 2 kodunda da FARKLI — kilit paketinin birleşiminde kâhin "
                    "karşılaştırmasıyla ele alınır (sonraki kilit turu ya da soru; ölçüm docs/kanit/2026-12-02/ana-yk1/d75-kilit2)")
        say['Kilit paketi · tur 2 kodunda da farklı'] += 1
    else:
        bilinmeyen.append(x['anahtar'])
d['paketler'] = paketler
open(yol, 'w', encoding='utf8').write(json.dumps(d, ensure_ascii=False, indent=1) + "\n")
kalan = [x for x in d['kayitlar'] if x['paket'] == 'AYRIŞTIRILMADI']
print('d75 etiketlenen', dict(say), '· ölçümde bulunmayan', bilinmeyen, '· AYRIŞTIRILMADI kalan', len(kalan))
print('paket dağılımı', collections.Counter(x['paket'] for x in d['kayitlar']).most_common())
