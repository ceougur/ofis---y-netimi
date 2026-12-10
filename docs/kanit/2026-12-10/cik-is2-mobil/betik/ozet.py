#!/usr/bin/env python3
# CIK İŞ 2: mobil-iz.mjs çıktılarının tablosu. kullanım: ozet.py <klasör> [<klasör.txt>]
import json, os, sys
d = sys.argv[1]
yuk = {}
if len(sys.argv) > 2:
    for line in open(sys.argv[2], encoding='utf8'):
        p = line.split()
        if len(p) >= 4 and p[2] == 'yük':
            yuk[p[0]] = p[3] + (' ' + p[-1] if p[-1] in ('gecerli', 'GECERSIZ') else '')
for f in sorted(os.listdir(d)):
    if not f.endswith('.json'):
        continue
    ad = f[:-5]
    try:
        j = json.load(open(os.path.join(d, f), encoding='utf8'))
    except Exception as e:
        print(ad, 'OKUNAMADI', e)
        continue
    s = j['sonuclar']
    print(json.dumps({'kosu': ad, 'enj': j['enj'], 'yuk': yuk.get(ad, j['yuk']),
                      'toplamMs': [x['toplamMs'] for x in s], 'enUzunMs': [x['enUzunMs'] for x in s], 'oran': [x['oran'] for x in s],
                      'oran035Kirmizi': sum(1 for x in s if x['oran'] >= 0.35),
                      'toplamSorgu': [x.get('toplamSorgu') for x in s], 'enCokTurSorgu': [x.get('enCokTurSorgu') for x in s],
                      'turOrani': [x.get('turOrani') for x in s], 'enUzunIcinde': s[0]['enUzunIcindekiCagrilar']}, ensure_ascii=False))
