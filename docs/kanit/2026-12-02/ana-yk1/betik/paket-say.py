# 2.5.2 ana oturum — YAPIM-ASAMASI.json paket sayımı + AYRIŞTIRILMADI kalanların dökümü.
import json, sys, collections
d = json.load(open(sys.argv[1], encoding='utf-8'))
print('kayıt', len(d['kayitlar']), '· paketler alanı', d['paketler'])
print(collections.Counter(r['paket'] for r in d['kayitlar']).most_common())
kalan = [r for r in d['kayitlar'] if r['paket'] == 'AYRIŞTIRILMADI']
print('AYRIŞTIRILMADI', len(kalan))
for r in kalan[:20]:
    print('  ', r['senaryo'], r['anahtar'], '·', str(r.get('not', ''))[:200])
print('not örnekleri (paket başına ilk):')
gor = set()
for r in d['kayitlar']:
    if r['paket'] not in gor:
        gor.add(r['paket']); print('  ', r['paket'], '·', r['senaryo'], r['anahtar'][:60], '·', str(r.get('not', ''))[:220])
