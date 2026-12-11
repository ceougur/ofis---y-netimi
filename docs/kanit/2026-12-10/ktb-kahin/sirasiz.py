import json, gzip, os, sys, glob, re
# Sürücü çıktısı eski ↔ yeni: liste sırası, olay kimliği ve zamanlama dışarıda bırakılarak karşılaştırma (gerileme.py'nin KIMLIK / ATLA tanımlarıyla).
src = open('/home/user/ofis---y-netimi/.claude/worktrees/agent-a0d63a48de412f5ec/test/bagimsiz/muhasebe-surucu/gerileme.py', encoding='utf-8').read()
ns = {}
for line in src.splitlines():
    if line.startswith(('KIMLIK', 'ATLA')):
        exec(line, {'re': re}, ns)
KIMLIK = ns['KIMLIK']
ATLA = set(ns['ATLA']) | {'zamanlama', 'kimlik'}


def yukle(y):
    for p in (y, y + '.gz'):
        if os.path.exists(p):
            return json.load(gzip.open(p, 'rt', encoding='utf-8') if p.endswith('.gz') else open(p, encoding='utf-8'))


def c(x):
    if isinstance(x, dict):
        return {KIMLIK.sub('<id>', k): c(v) for k, v in x.items() if k not in ATLA}
    if isinstance(x, list):
        return sorted((c(v) for v in x), key=lambda v: json.dumps(v, sort_keys=True, ensure_ascii=False))
    if isinstance(x, str):
        return KIMLIK.sub('<id>', x)
    return x


E, Y = sys.argv[1], sys.argv[2]
tz = sys.argv[3] if len(sys.argv) > 3 else 'UTC'
ayni = fark = 0
for tur in ('program', 'fark'):
    for p in sorted(glob.glob(os.path.join(Y, tz, f'*.{tur}.json*'))):
        ad = os.path.basename(p).split(f'.{tur}.json')[0]
        a = yukle(os.path.join(E, tz, f'{ad}.{tur}.json'))
        b = yukle(os.path.join(Y, tz, f'{ad}.{tur}.json'))
        if json.dumps(c(a), sort_keys=True, ensure_ascii=False) == json.dumps(c(b), sort_keys=True, ensure_ascii=False):
            ayni += 1
        else:
            fark += 1
            print('FARKLI', tur, ad)
            ca, cb = c(a), c(b)
            out = []

            def f(x, y, yol=''):
                if type(x) != type(y):
                    out.append((yol, x, y)); return
                if isinstance(x, dict):
                    for k in sorted(set(x) | set(y)):
                        if k not in x or k not in y:
                            out.append((f'{yol}/{k}', x.get(k, '<yok>'), y.get(k, '<yok>')))
                        else:
                            f(x[k], y[k], f'{yol}/{k}')
                elif isinstance(x, list):
                    if len(x) != len(y):
                        sx = {json.dumps(v, sort_keys=True, ensure_ascii=False) for v in x}
                        sy = {json.dumps(v, sort_keys=True, ensure_ascii=False) for v in y}
                        out.append((f'{yol}[len]', len(x), len(y)))
                        for v in sorted(sx - sy)[:3]: out.append((f'{yol} YALNIZ ESKİ', v[:400], ''))
                        for v in sorted(sy - sx)[:3]: out.append((f'{yol} YALNIZ YENİ', '', v[:400]))
                        return
                    for i, (p1, p2) in enumerate(zip(x, y)):
                        f(p1, p2, f'{yol}[{i}]')
                elif x != y:
                    out.append((yol, x, y))
            f(ca, cb)
            for o in out[:int(os.environ.get('N', '6'))]:
                print('   ', o[0], '|', str(o[1])[:400], '→', str(o[2])[:400])
print(f'{tz}: sırasız + kimliksiz + zamanlamasız: aynı {ayni}, farklı {fark}')
