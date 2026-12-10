import json, sys, os
d = sys.argv[1]
ya = json.load(open(os.path.join(d, 'ya-eszamanli-kayit.json')))
k = ya['kayit']
print('sureler', k.get('sureler'), 'sahte', k.get('sahteEdm'))
print(' '.join(f"{r['kod']}:{'ASKI' if r['askida'] else r['status']}:{r['sureMs']}" for r in k['istekler']))
fails = []
for n in sorted(os.listdir(d)):
    if n.endswith('.json') and n[0].islower() and n not in ('ozet.json', 'bekci.json', 'kuru-edm-kaydi.json'):
        for c in json.load(open(os.path.join(d, n))).get('denetimler', []):
            if not c.get('gecti'):
                fails.append(n + ': ' + c['denetim'][:200])
print('KALAN', len(fails))
print('\n'.join(fails))
