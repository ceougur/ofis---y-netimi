# esit-kiyas.py <sürüm…> [--liste=a,b] — eşit vadesi sık seri (cikti/esit-<tohum>-<sürüm>.json): devredilmemiş ikizden ayrılan okuma, Gecikmiş'i yanlış olan, müşteri; --liste: a'da yanlış b'de doğru ve tersi
import glob, json, os, sys
D = '/root/destek-ortam/254-hazirlik/dalga2/ikikart/dk2/cikti/'
sur = [a for a in sys.argv[1:] if not a.startswith('--')]
liste = next((a[8:].split(',') for a in sys.argv[1:] if a.startswith('--liste=')), None)
toh = sorted({os.path.basename(f).split("-")[1] for f in glob.glob(D + "esit-*-ikiz.json")} - set(os.environ.get("ATLA", "").split(",")))
top = {t: {'okuma': 0, 'gec': 0, 'kalan': 0, 'musteri': set(), 'gecmus': set(), 'mut': set()} for t in sur}; n = 0; yanit = set(); don = {'duzeldi': set(), 'bozuldu': set(), 'farkli': set()}
for x in toh:
    J = {t: json.load(open(f'{D}esit-{x}-{t}.json')) for t in ['ikiz'] + sur if os.path.exists(f'{D}esit-{x}-{t}.json')}
    for t in J:  # aynı gün vadeli iki faturanın sırası kimlikten gelir (rastgele) → sırasız karşılaştırılır
        for g in J[t]['oku']:
            for r in J[t]['oku'][g]['cari'].values(): r['acikFat'] = sorted(r['acikFat'])
    for t in sur: top[t]['mut'] |= set(J[t]['mutabakat'].values())
    for c in J['ikiz']['adim']:
        if any(J[t]['adim'][c] != J['ikiz']['adim'][c] for t in sur): yanit.add(c)
        for g in J['ikiz']['oku']:
            i = J['ikiz']['oku'][g]['cari'][c]; n += 1; f = {}
            for t in sur:
                r = J[t]['oku'][g]['cari'][c]; f[t] = {k for k in i if k != 'wa' and i[k] != r[k]}
                top[t]['okuma'] += bool(f[t]); top[t]['gec'] += 'gec' in f[t]; top[t]['kalan'] += 'kartKalan' in f[t]
                if f[t]: top[t]['musteri'].add(c)
                if 'gec' in f[t]: top[t]['gecmus'].add(c)
            if liste:
                a, b = liste
                for k in f[a] - f[b]: don['duzeldi'].add((c, k))
                for k in f[b] - f[a]: don['bozuldu'].add((c, g[5:], k))
                if any(J[a]['oku'][g]['cari'][c][k] != J[b]['oku'][g]['cari'][c][k] for k in f[a] & f[b]): don['farkli'].add(c)
print('okuma', n, '· müşteri', sum(1 for x in toh for _ in json.load(open(f'{D}esit-{x}-ikiz.json'))['adim']), '· yanıtı farklı müşteri', len(yanit))
for t in sur: print(f"{t:8} ayrılan okuma {top[t]['okuma']:4} · Gecikmiş yanlış {top[t]['gec']:3} ({len(top[t]['gecmus'])} müşteri) · kart kalanı yanlış {top[t]['kalan']:4} · müşteri {len(top[t]['musteri']):3} · mutabakat {sorted(top[t]['mut'])}")
if liste:
    print('düzelen müşteri', len({c for c, _ in don['duzeldi']}), '· bozulan müşteri', len({c for c, *_ in don['bozuldu']}), '· ikisinde de yanlış, değeri farklı', len(don['farkli']))
    for x in sorted(don['bozuldu'])[:40]: print('   BOZULAN', *x)
