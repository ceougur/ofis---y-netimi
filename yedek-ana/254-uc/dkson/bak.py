import json,sys
s=sys.argv[1]; ks=sys.argv[2].split(',')
A={k:json.load(open(f'cikti/{s}-{k}.json',encoding='utf8')) for k in ks}
for no in A[ks[0]]['cari']:
    print('##',no,' · '.join(f"{a['gun'][5:]} {a['op']} {a.get('tutar','')}{'x'+str(a['adet']) if 'adet' in a else ''}{' o'+str(a['oran']) if a['op']=='supheli' else ''}" for a in A[ks[0]]['cari'][no]['adim']))
    for g in A[ks[0]]['cari'][no]['oku']:
        t=A[ks[0]]['cari'][no]['oku'][g]
        for k in ks:
            x=A[k]['cari'][no]['oku'][g]
            f=''.join('G' if x['gecikmis']!=t['gecikmis'] else '' ) + ('K' if x['kart']!=t['kart'] else '') + ('Y' if x['alacak-yaslandirma']!=t['alacak-yaslandirma'] else '')
            if k==ks[0] or f: print('  ',g[5:],f'{k:6}',f"gec {x['gecikmis']/100:g} bak {x['bakiye']/100:g} şüp {x['supheli']/100:g} kart {x['kart']}",f or '')
