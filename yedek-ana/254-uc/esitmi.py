# esitmi.py <etiket A> <etiket B> <r klasörü A> <r klasörü B> — iki kod sürümünün saklı çıktıları alan alan AYNI mı (Açık Faturalar'ın aynı günlü satır sırası kimlikten gelir → sırasız)
import glob, json, os, sys
A, B, RA, RB = sys.argv[1:5]; D = os.path.dirname(os.path.abspath(__file__))
def ciftler():
    for f in sorted(glob.glob(f'{D}/cikti/*-{A}.json')): yield f, f[:-len(A) - 5] + B + '.json'
    for f in sorted(glob.glob(f'{D}/{RA}/*.json')): yield f, glob.glob(f"{D}/{RB}/{os.path.basename(f).split('-')[0]}-*.json")[0]
def norm(r):
    r = dict(r)
    if isinstance(r.get('acikFat'), list): r['acikFat'] = sorted(r['acikFat'], key=str)
    return r
top = [0, 0, 0]; mut = set(); eksik = []
for a, b in ciftler():
    if not os.path.exists(b): eksik.append(os.path.basename(b)); continue
    X, Y = json.load(open(a)), json.load(open(b)); n = d = 0; ornek = []
    if 'oku' not in X: continue
    mut |= {str(v)[:20] for v in X.get('mutabakat', {}).values()}
    if sorted(X['oku']) != sorted(Y['oku']): print('GÜNLER AYRI', os.path.basename(a), sorted(X['oku']), sorted(Y['oku']))
    for g in X['oku']:
        for c, r in X['oku'][g]['cari'].items():
            s = Y['oku'].get(g, {}).get('cari', {}).get(c)
            if s is None: ornek.append((g, c, 'yok')); d += 1; continue
            r, s = norm(r), norm(s); n += 1; f = [k for k in r if r[k] != s.get(k)]
            if f: d += 1; ornek.append((g, c, f[:4]))
    adim = X.get('adim') != Y.get('adim')
    top[0] += n; top[1] += d; top[2] += 1
    print(os.path.basename(a), 'okuma', n, 'ayrı', d, *(['ADIM YANITLARI AYRI'] if adim else []), *(ornek[:4]))
print('TOPLAM dosya', top[2], 'müşteri-gün', top[0], 'ayrı', top[1], 'mutabakat', sorted(mut), 'karşılığı olmayan', eksik)
