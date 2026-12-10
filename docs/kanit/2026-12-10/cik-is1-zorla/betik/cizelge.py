import json, sys, os
d = sys.argv[1]
k = json.load(open(os.path.join(d, 'ya-eszamanli-kayit.json')))['kayit']
c = k.get('cizelge') or {}
print('giris', c.get('giris'), 'tutulan', c.get('tutulan'), 'dongu', c.get('olayDongusu'))
print('kod  askı  bas  gonderimBas gonderimBit yanit  oncesi sonrasi no')
for r in c.get('istekler', []):
    print(f"{r['kod']} {'ASKI' if r['askida'] else '-   '} {r['bas']!s:>4} {r['gonderimBas']!s:>6} {r['gonderimBit']!s:>6} {r['yanit']!s:>6} {r['gonderimOncesi']!s:>6} {r['gonderimSonrasi']!s:>6} {r['no']}")
print('baglanti', {k:v for k,v in c.get('baglantilar',{}).items() if k!='liste'}); print([ (x['bas'],x['sure']) for x in c.get('baglantilar',{}).get('liste',[]) if x['edm']])
