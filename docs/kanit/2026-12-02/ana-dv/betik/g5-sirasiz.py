# 2.5.2 ana oturum — G5 gerilemesinde FARKLI çıkan devirli senaryoları SIRADAN BAĞIMSIZ karşılaştırır (diziler içerikle sıralanır, rastgele kimlikler <id>).
# Kalan fark = taban (94aef13c) ↔ yeni (sa-dv 37893ab8) program çıktısında gerçek değer farkı. Ayrıca yalnız SIRA farkı olan dizilerin yolları sayılır.
import json, gzip, os, re, sys, glob, collections
D = '/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/k252-dv'
ATLA = {"ms", "olcum", "kilit", "mutabakat_denetimleri", "mutabakat_kodlari", "kilit_son", "program", "cari_kimlik", "saat_ms", "kimlik", "saat", "zamanlama"}
ID = re.compile(r"(?:[a-z]+[-_])?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|\b[a-z]+_[A-Za-z0-9]{10,}\b|\bev-[0-9a-z]+-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}\b")
def yukle(y):
    for p in (y, y + '.gz'):
        if os.path.exists(p): return json.load(gzip.open(p, 'rt', encoding='utf-8') if p.endswith('.gz') else open(p, encoding='utf-8'))
def norm(x):
    if isinstance(x, dict): return {ID.sub('<id>', k): norm(v) for k, v in x.items() if k not in ATLA}
    if isinstance(x, list): return [norm(v) for v in x]
    if isinstance(x, str): return ID.sub('<id>', x)
    return x
sira_yolu = collections.Counter()
def kanon(x, yol=''):
    if isinstance(x, dict): return {k: kanon(v, yol + '/' + k) for k, v in x.items()}
    if isinstance(x, list):
        el = [kanon(v, yol + '[]') for v in x]
        s = sorted(el, key=lambda v: json.dumps(v, sort_keys=True, ensure_ascii=False))
        return s
    return x
def sira_farki(a, b, yol=''):
    # aynı içerik farklı sıra olan dizileri say
    if isinstance(a, dict) and isinstance(b, dict):
        for k in set(a) & set(b): sira_farki(a[k], b[k], yol + '/' + k)
    elif isinstance(a, list) and isinstance(b, list) and len(a) == len(b):
        ka = [json.dumps(kanon(v), sort_keys=True, ensure_ascii=False) for v in a]; kb = [json.dumps(kanon(v), sort_keys=True, ensure_ascii=False) for v in b]
        if ka != kb and sorted(ka) == sorted(kb): sira_yolu[re.sub(r'devir\d*', 'devir', yol)] += 1
        for va, vb in zip(a, b): sira_farki(va, vb, yol + '[]')
def farklar(a, b, yol=''):
    if type(a) != type(b): yield (yol, a, b); return
    if isinstance(a, dict):
        for k in sorted(set(a) | set(b)):
            if k not in a or k not in b: yield (yol + '/' + k, a.get(k, '<yok>'), b.get(k, '<yok>'))
            else: yield from farklar(a[k], b[k], yol + '/' + k)
    elif isinstance(a, list):
        if len(a) != len(b): yield (yol + '#uzunluk', len(a), len(b))
        for i, (va, vb) in enumerate(zip(a, b)): yield from farklar(va, vb, f'{yol}[{i}]')
    elif a != b: yield (yol, a, b)
toplam_gercek = 0
for parca in ('P5a', 'P5b', 'P5c'):
    for p in sorted(glob.glob(f'{D}/g5-yeni-{parca}/UTC/*.program.json*')):
        ad = os.path.basename(p).split('.program.json')[0]
        y = yukle(f'{D}/g5-yeni-{parca}/UTC/{ad}.program.json'); t = yukle(f'{D}/g5-taban-{parca}/UTC/{ad}.program.json')
        if y is None or t is None: print('  OKUNAMADI', ad); continue
        ny, nt = norm(y), norm(t)
        if ny == nt: continue
        sira_farki(nt, ny)
        f = list(farklar(kanon(nt), kanon(ny)))
        if not f: print(f'  {ad}: yalnız SIRA farkı'); continue
        toplam_gercek += 1
        print(f'  {ad}: {len(f)} DEĞER farkı (sıradan bağımsız) — ilk 6:')
        for yol, a, b in f[:6]: print(f'      {yol}: {json.dumps(a, ensure_ascii=False)[:120]} → {json.dumps(b, ensure_ascii=False)[:120]}')
print('DEĞER farkı olan senaryo:', toplam_gercek)
print('SIRA farkı görülen dizi yolları (sayı):')
for k, v in sira_yolu.most_common(25): print(f'   {v:4d}  {k}')
