import json, sys, os
# kullanım: ozet.py <koşu klasörü> <koşul> <koşu no> <loadavg> <çıkış>
d, kosul, no, yuk, cikis = sys.argv[1:6]
satir = {'kosul': kosul, 'kosu': no, 'yuk': yuk, 'cikis': cikis}
try:
    k = json.load(open(os.path.join(d, 'ya-eszamanli-kayit.json')))['kayit']
    c = k.get('cizelge') or {}
    ist = c.get('istekler', [])
    tut = c.get('tutulan') or {}
    birak = tut.get('birakma')
    aski = [r['kod'] for r in ist if r['askida']]
    satir.update({
        'aski': len(aski), 'askiKodlar': aski,
        'tutulanNo': tut.get('no'), 'tutulanKod': next((r['kod'] for r in ist if tut.get('no') and r['no'] == tut.get('no')), None),
        'enCokYanitOburleri': max([r['yanit'] for r in ist if r['no'] != tut.get('no') and r['yanit'] is not None] or [None], key=lambda v: -1 if v is None else v),
        'birakmadanSonraYanitOburleri': (sum(1 for r in ist if r['no'] != tut.get('no') and r['yanit'] is not None and birak is not None and r['yanit'] >= birak) if birak is not None else None),
        'birakma': birak,
        'A01': next((r['yanit'] for r in ist if r['kod'] == 'A01'), None),
        'enCokB': max([r['yanit'] for r in ist if r['asama'] == 'B' and r['yanit'] is not None] or [0]),
        'enCokA': max([r['yanit'] for r in ist if r['asama'] == 'A' and r['no'] != tut.get('no') and r['yanit'] is not None] or [0]),
        'gonderimOncesiEnCok': max([r['gonderimOncesi'] for r in ist if r['gonderimOncesi'] is not None] or [0]),
        'gonderimSonrasiEnCok': max([r['gonderimSonrasi'] for r in ist if r['gonderimSonrasi'] is not None and r['no'] != tut.get('no')] or [0]),
        'giris': c.get('giris'), 'dongu': c.get('olayDongusu'),
        'edmYeniBaglanti': (c.get('baglantilar') or {}).get('edmYeni'),
    })
    fails = []
    for n in sorted(os.listdir(d)):
        if n.endswith('.json') and n[0].islower() and n not in ('ozet.json', 'bekci.json', 'kuru-edm-kaydi.json'):
            for ch in json.load(open(os.path.join(d, n))).get('denetimler', []):
                if not ch.get('gecti'):
                    fails.append(n[:-5] + ': ' + ch['denetim'][:160])
    satir['kalan'] = len(fails)
    satir['ilkIleti'] = fails[:2]
except Exception as e:
    satir['okunamadi'] = repr(e)
print(json.dumps(satir, ensure_ascii=False))
