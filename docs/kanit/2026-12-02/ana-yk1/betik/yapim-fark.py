# 2.5.2 ana oturum — yapım aşaması listesi fark dökümü (docs/kanit/2026-11-14/c5a3c-betik/yapim-fark.py'nin AYNI karşılaştırması; yol argümanla).
import json, sys, collections
a = json.load(open(sys.argv[1], encoding='utf-8')); b = json.load(open(sys.argv[2], encoding='utf-8'))
print('üst alanlar', sorted(b.keys()))
print('alanlar', list(b['kayitlar'][0].keys()) if b['kayitlar'] else '[]')
def k(r):
    return json.dumps({x: r.get(x) for x in r if x not in ('program', 'kahin', 'deger', 'paket', 'not', 'neden')}, ensure_ascii=False, sort_keys=True)
ka = {k(r): r for r in a['kayitlar']}; kb = {k(r): r for r in b['kayitlar']}
print('eski', len(a['kayitlar']), len(ka), 'yeni', len(b['kayitlar']), len(kb))
yeni = [kb[x] for x in kb if x not in ka]; kap = [ka[x] for x in ka if x not in kb]
deg = [(ka[x], kb[x]) for x in ka if x in kb and ka[x] != kb[x]]
print('YENİ', len(yeni), 'KAPANAN', len(kap), 'DEĞİŞEN', len(deg))
print('eski paketler', collections.Counter(r.get('paket') for r in a['kayitlar']).most_common())
print('yeni paketler', collections.Counter(r.get('paket') for r in b['kayitlar']).most_common())
print('kapanan paketler', collections.Counter(r.get('paket') for r in kap).most_common())
print('yeni kayıt paketleri', collections.Counter(r.get('paket') for r in yeni).most_common())
for r in yeni[:12]: print('YENİ', json.dumps(r, ensure_ascii=False)[:420])
for o, n in deg[:12]:
    dd = {x: (o.get(x), n.get(x)) for x in set(o) | set(n) if o.get(x) != n.get(x)}
    print('DEĞİŞEN', json.dumps({x: o.get(x) for x in ('kural','senaryo','alan','id') if x in o}, ensure_ascii=False)[:200], json.dumps(dd, ensure_ascii=False)[:400])
