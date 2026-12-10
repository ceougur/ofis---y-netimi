#!/usr/bin/env python3
# CIK İŞ 1: yeni kod (askı kapısı) zorla yavaşlatma koşularının hükmü — başarısız denetim sayısı ve metni, askıdaki istekler, bırakma nedeni,
# 3 sn'yi aşan (askıda olmayan) Kaydet ve Gönder sayısı. kullanım: ozet-yeni.py <runs klasörü> <ad önekleri...>
import json, os, sys
R = sys.argv[1]
for ad in sorted(os.listdir(R)):
    d = os.path.join(R, ad)
    if not os.path.isdir(d) or not ad.startswith(tuple(sys.argv[2:])):
        continue
    bas = []
    for f in sorted(os.listdir(d)):
        if f.endswith('.json') and f[0].islower() and f not in ('ozet.json', 'bekci.json', 'kuru-edm-kaydi.json'):
            try:
                j = json.load(open(os.path.join(d, f), encoding='utf8'))
            except Exception:
                continue
            for x in (j.get('denetimler') or []) if isinstance(j, dict) else []:
                if not x.get('gecti'):
                    bas.append(f[:-5] + ': ' + x['denetim'][:150])
    ya = json.load(open(os.path.join(d, 'ya-eszamanli-kayit.json'), encoding='utf8'))['kayit']
    ist = ya['istekler']
    askida = [r['kod'] for r in ist if r.get('askida')]
    yavas = [r['kod'] for r in ist if r['asama'] == 'A' and not r.get('askida') and r['sureMs'] > 3000]
    a = ya.get('aski') or {}
    print(json.dumps({'kosu': ad, 'basarisiz': len(bas), 'askida': askida, 'tutulanNo': a.get('no'), 'birakmaNedeni': a.get('birakmaNedeni'),
                      'birakmadanOnceYanit': len(a.get('birakmadanOnceYanit') or []), 'ucSnAsanAskisizA': len(yavas),
                      'enCokA': max(r['sureMs'] for r in ist if r['asama'] == 'A' and not r.get('askida')),
                      'enCokB': max(r['sureMs'] for r in ist if r['asama'] == 'B'), 'ileti': bas}, ensure_ascii=False))
