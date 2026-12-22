# oku.py <etiket> <program harfleri> <hücre… | toplu [adlar]> : beklenen + ikizle karşılaştırma. Çıkış: TUTMAYAN sayısı.
import json, sys, importlib.util
D = '/root/destek-ortam/254-hazirlik/d1t2/'
sp = importlib.util.spec_from_file_location('hucreler', D + 'hucreler.py'); H = importlib.util.module_from_spec(sp); sp.loader.exec_module(H)
E, P = sys.argv[1], sys.argv[2]; adlar = sys.argv[3:]; toplu = adlar and adlar[0] == 'toplu'
if toplu: adlar = adlar[1:] or list(H.h)
if not adlar: adlar = list(H.h)
def yukle(ad, p):
    try: return json.load(open(f'{D}cikti/{E}-{"toplu" if toplu else ad}-{p}.json'))
    except Exception as e: return None
def tl(z): return round(float(z.replace('.', '').replace(',', '.').replace('TL', '').strip()), 2) if isinstance(z, str) else z
kotu = 0
for i, ad in enumerate(adlar):
    c = f'C{i}' if toplu else 'C0'; bek = H.h[ad][1]; ikiz = yukle(ad, 't')
    for p in P:
        d = yukle(ad, p)
        if d is None: print(ad, p, 'ÇIKTI YOK'); kotu += 1; continue
        red = [f'{k.split(" ",1)[1]}: {v[:200]}' for k, v in d['adim'].items() if k.split('#')[0] == c and not v.startswith('ok')]
        if d.get('hata'):
            ned = ((d.get('devir2') or d.get('devir') or {}).get('nedenler')) or []
            print(ad, p, 'DEVİR DURDU' if 'DEVİR' in d['hata'] else 'HATA ' + d['hata'][:300], '|', ' | '.join(str(n.get('neOldu', ''))[:330] for n in ned)); kotu += 1
            if 'DEVİR' not in d['hata']: continue
        for et, g in d['oku'].items():
            o = g.get(c)
            if not o: continue
            s = o['supheli'] / 100; b = o['bakiye'] / 100
            notlar = []
            if et == 'sonra':
                if bek['bakiye'] != b: notlar.append(f'bakiye beklenen {bek["bakiye"]} bulunan {b}')
                if bek['s'] is not None and bek['s'] != s: notlar.append(f'128 beklenen {bek["s"]} bulunan {s}')
                if bek['acik'] is not None:
                    ac = sorted(z.split('|')[-1] for z in o['af']); be = sorted(str(v * 100) for v in bek['acik'].values())
                    if ac != be: notlar.append(f'açık fatura beklenen {be} bulunan {ac}')
            if ikiz and p != 't' and et in ikiz['oku']:
                q = ikiz['oku'][et].get(c) or {}
                for f in ('bakiye', 'gecikmis', 'supheli', 'kart', 'af', 'secici', 'yas', 'vtS', 'dues'):
                    x, y = o.get(f), q.get(f)
                    if f == 'secici': x = [z for z in x if not z.endswith('|0')]; y = [z for z in y if not z.endswith('|0')]
                    if f in ('af', 'secici') and et == 'ikinci': continue
                    if x != y: notlar.append(f'İKİZDEN FARK {f}: ikiz {json.dumps(y, ensure_ascii=False)[:300]} · dosya {json.dumps(x, ensure_ascii=False)[:300]}')
            gm = d['genel'].get(et, {})
            if gm.get('mutabakat') is False: notlar.append('MUTABAKAT KIRMIZI ' + json.dumps(gm.get('bozuk'), ensure_ascii=False)[:300])
            kotu += bool(notlar)
            print(ad, p, et, 'TUTTU' if not notlar else 'TUTMADI', f'bakiye {b} · 128 {s} · 120 {round(b - s, 2)} · gecikmiş {o["gecikmis"]} · açık {o["afK"]}', *(['\n      ' + z for z in notlar]))
        if d.get('yenile'): print(ad, p, 'YENİLE', json.dumps(d['yenile'], ensure_ascii=False)[:700]); kotu += d['yenile'].get('state') != 'done'
        for r in red: print(ad, p, 'RED', r)
print('TUTMAYAN', kotu)
