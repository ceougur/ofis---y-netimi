# Kâhin ajanının araç çağrılarında yasak yol / komut arar (ders 5). Kullanım: python3 -I kahin-bagimsiz.py <ajan kimliği> <cari|muhasebe>
import glob
import json
import re
import sys

kim, tur = sys.argv[1], sys.argv[2]
yol = glob.glob(f'/root/.claude/projects/-home-user/*/subagents/**/agent-{kim}.jsonl', recursive=True)
assert yol, 'kayıt yok'
obur = 'muhasebe' if tur == 'cari' else 'cari'
YASAK = [
    (r'(?<![\w/.-])(server|client|bulut|packaging)/', 'program kodu'),
    (r'(?<![\w/.-])tools/(?!kanit\.mjs)', 'tools'),
    (r'test/(e2e|mutabakat|guvenilirlik|fixtures)/', 'program testleri'),
    (r'test/[\w.-]+\.test\.mjs', 'program testleri'),
    (rf'test/bagimsiz/{obur}', 'öbür kâhin'),
    (r'YAPIM-ASAMASI|BILINEN\.json|kos\.mjs', 'yapım listesi / sürücü'),
    (r'IS-LISTESI|DEGISIKLIKLER|DALGA-1|DURUM\.md|SON-ADAY', 'iş listesi / durum'),
    (r'/root/destek-ortam/(ana-|255-|254-|guvenlik|para-|dk-)', 'başka klasör'),
    (r'claude/ajan-255-(?!kb-|mb-)', 'başka yedek dalı'),
]
cagri = 0
vurus = {}
for s in open(yol[0], encoding='utf-8', errors='replace'):
    try:
        o = json.loads(s)
    except Exception:
        continue
    c = (o.get('message') or {}).get('content')
    if not isinstance(c, list):
        continue
    for b in c:
        if b.get('type') != 'tool_use':
            continue
        cagri += 1
        m = json.dumps(b.get('input') or {}, ensure_ascii=False)
        for k, ad in YASAK:
            for x in re.finditer(k, m):
                vurus.setdefault(ad, []).append((o.get('timestamp', '')[11:19], b.get('name'), m[max(0, x.start() - 70):x.end() + 70].replace('\\n', ' ')))
                break
print(kim, 'araç çağrısı', cagri, '· vuruş', {k: len(v) for k, v in vurus.items()})
for ad, v in vurus.items():
    for x in v[:6]:
        print(f'  [{ad}] {x[0]} {x[1]}: …{x[2]}…')
