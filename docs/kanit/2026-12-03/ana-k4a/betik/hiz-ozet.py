import re, sys, glob, os, statistics as st
H = sys.argv[1]
rows = {}
for f in sorted(glob.glob(os.path.join(H, 'hiz*.out'))):
    b = os.path.basename(f)
    yan = 'yeni' if 'yeni' in b else 'taban'
    txt = open(f, encoding='utf-8').read()
    head = [l for l in txt.split('\n') if l.startswith('veri:') or l.startswith('kod ') or l.startswith('yük (sonda)')]
    print(b, '|', ' | '.join(head))
    for m in re.finditer(r'^\s+(.+?): (\d+) · ([\d.]+) ms · olay döngüsü en çok ([\d.]+) ms', txt, re.M):
        rows.setdefault((m.group(1), yan), []).append((b, float(m.group(3)), float(m.group(4)), m.group(2)))
ops = sorted(set(k[0] for k in rows))
for op in ops:
    for yan in ('taban', 'yeni'):
        v = rows.get((op, yan), [])
        if not v: continue
        ms = [x[1] for x in v]; ol = [x[2] for x in v]; kod = sorted(set(x[3] for x in v))
        print(f'{op:32s} {yan:5s} n={len(ms):2d} ort={st.mean(ms):8.1f} medyan={st.median(ms):8.1f} min={min(ms):8.1f} maks={max(ms):8.1f} olayMaks={max(ol):5.1f} kod={kod}')
    # per file means
for op in ops:
    line = op + ': '
    for (o, yan), v in sorted(rows.items()):
        if o != op: continue
    byf = {}
    for yan in ('taban','yeni'):
        for b, ms, ol, k in rows.get((op, yan), []):
            byf.setdefault(b, []).append(ms)
    print(op, ' · '.join(f'{b.replace(".out","")}={st.mean(v):.0f}' for b, v in sorted(byf.items())))
