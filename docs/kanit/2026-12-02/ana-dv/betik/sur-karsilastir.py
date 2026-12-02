# 2.5.2 ana oturum — devir sürücüsü yeniden koşusunu (sa-dv: çalışma dalı + kâhin 2–3 + sur + D4a-1 + D4b-1) sürücü raporunun SON koşusuyla (2.5.1, sur-devir-son-tablo.txt) senaryo senaryo karşılaştırır.
import re, sys, json, collections
K = '/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/k252-dv/kanit'
TAB = '/dev/shm/sa-dv/docs/kanit/2026-11-27/sur-devir-son-tablo.txt'
CAT = ['AYNI','U','P','K','R','SINIFLANMADI','ÖLÇÜLEMEDİ','SUSMA']
def oku(tz):
    d = {}
    pat = re.compile(r'^\s+(\S+) \[(\S+)\] öz denetim (\S+) · (.*)$')
    for line in open(f'{K}/dv-sur-devirli-{tz}.konsol', encoding='utf-8', errors='replace'):
        m = pat.match(line.rstrip('\n'))
        if not m: continue
        ad, z, oz, rest = m.groups()
        c = {}
        for cat in CAT:
            mm = re.search(r'(?:^|· )' + re.escape(cat) + r' (\d+)', rest)
            c[cat] = int(mm.group(1)) if mm else None
        mm = re.search(r'red farkı (\d+)', rest); c['red'] = int(mm.group(1))
        mm = re.search(r'adım farkı (\d+) \(sınıfsız (\d+)\)', rest); c['adim'] = int(mm.group(1)); c['adim_sinifsiz'] = int(mm.group(2))
        c['oz'] = oz
        d[ad] = c
    return d
utc, ist = oku('UTC'), oku('Istanbul')
taban = {}
for line in open(TAB, encoding='utf-8'):
    if not line.startswith('| ') or line.startswith('| Senaryo') : continue
    p = [x.strip() for x in line.strip().strip('|').split('|')]
    if len(p) < 11 or not p[1].isdigit(): continue
    taban[p[0]] = dict(AYNI=int(p[1]), U=int(p[2]), P=int(p[3]), K=int(p[4]), R=int(p[5]), SUSMA=int(p[6]), OLC=int(p[7]), SIN=int(p[8]), red=p[9], bekleyen=p[10], ist=p[11] if len(p) > 11 else '')
print('senaryo: UTC', len(utc), 'İST', len(ist), 'taban', len(taban))
tot = {tz: collections.Counter() for tz in ('UTC','IST')}
for tz, d in (('UTC', utc), ('IST', ist)):
    for ad, c in d.items():
        for cat in CAT + ['red','adim','adim_sinifsiz']: tot[tz][cat] += c[cat] or 0
print('TOPLAM UTC', dict(tot['UTC'])); print('TOPLAM İST', dict(tot['IST']))
print('öz denetim TAMAM olmayan:', [a for a,c in utc.items() if c['oz']!='TAMAM'], [a for a,c in ist.items() if c['oz']!='TAMAM'])
yeni = sorted(set(utc) - set(taban)); eksik = sorted(set(taban) - set(utc))
print('YENİ senaryo (tabanda yok):', len(yeni)); print('  ', ' '.join(yeni))
print('TABANDA olup burada olmayan:', eksik)
print('UTC ↔ İST farklı senaryolar:')
for ad in sorted(utc):
    a, b = utc[ad], ist.get(ad)
    if b is None: print('  İST YOK', ad); continue
    ka = {k: a[k] for k in CAT + ['red','adim','adim_sinifsiz']}; kb = {k: b[k] for k in CAT + ['red','adim','adim_sinifsiz']}
    if ka != kb: print('  ', ad, {k: (ka[k], kb[k]) for k in ka if ka[k] != kb[k]})
print('ESKİ senaryolarda taban ↔ yeni (UTC; AYNI / U / P / K / R / SUSMA / ÖLÇÜLEMEDİ / SINIFLANMADI):')
for ad in sorted(taban):
    if ad not in utc: continue
    t, c = taban[ad], utc[ad]
    tv = (t['AYNI'], t['U'], t['P'], t['K'], t['R'], t['SUSMA'], t['OLC'], t['SIN'])
    cv = (c['AYNI'], c['U'], c['P'], c['K'], c['R'], c['SUSMA'], c['ÖLÇÜLEMEDİ'], c['SINIFLANMADI'])
    if tv != cv: print('  ', ad, 'taban', tv, '→ yeni', cv, '| red', c['red'], 'adım', c['adim'], c['adim_sinifsiz'])
print('SINIFLANMADI > 0 ya da red / adım farkı olan (UTC):')
for ad, c in sorted(utc.items()):
    if (c['SINIFLANMADI'] or 0) or c['red'] or c['adim_sinifsiz']:
        print('  ', ad, 'SIN', c['SINIFLANMADI'], 'red', c['red'], 'adım', c['adim'], 'sınıfsız', c['adim_sinifsiz'], '| yeni' if ad in yeni else '| eski')
