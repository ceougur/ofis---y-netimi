# bak.py <klasör> [cari…] : farklı carilerin işleri ve okumaları
import json,sys
K=sys.argv[1]; F=json.load(open(f"{K}/fark.json")); sec=set(map(int,sys.argv[2:]))
def s(x): return f"gec {x['gecikmis']:g} bak {x['bakiye']:g} | kart {' ; '.join(x['kartlar']) or '-'} | fat {x['fatura']}" if x and 'HATA' not in x else str(x)
for f in F:
    if sec and f['c'] not in sec: continue
    if 'red' in f: print(f"#{f['c']} RED {list(f['red'].values())[:2]}"); continue
    print(f"#{f['c']}"); 
    for o in f['ops']: print("  ",o['k'],o['gun'],o['tip'],*(f"{k}={v}" for k,v in o.items() if k not in('k','gun','tip')))
    for ad,k in (("2.5.7 28.12","eski"),("geçen 28.12","a1"),("baştan 28.12","b1"),("geçen 20.02","a2"),("baştan 20.02","b2")): print("   ",ad,s(f[k]))
