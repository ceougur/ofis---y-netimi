import json,sys
a=json.load(open(sys.argv[1])); b=json.load(open(sys.argv[2])) if len(sys.argv)>2 and sys.argv[2]!="-" else None
n=int(sys.argv[3]) if len(sys.argv)>3 else 6
if b:
    for f in ["kalan","gec","kart"]:
        d=[k for k in a if "atla" not in a[k] and k in b and "atla" not in b[k] and a[k][f] and not b[k][f]]; z=[k for k in a if "atla" not in a[k] and k in b and "atla" not in b[k] and not a[k][f] and b[k][f]]
        print(f, "düzelen",len(d),"BOZULAN",len(z),z[:12])
if b:
    d=[k for k in a if 'atla' not in a[k] and k in b and 'atla' not in b[k] and (a[k]['gecT'],a[k]['kartT'])!=(b[k]['gecT'],b[k]['kartT'])]; print('tam bölünmüş ikizde değişen', len(d), d[:9])
src=b or a; i=0
for k,v in src.items():
    if "atla" in v: continue
    if v["kalan"] or v["gec"] or v["kart"]:
        i+=1
        if i>n: break
        print(f"--{k} {'KALAN ' if v['kalan'] else ''}{'GEC ' if v['gec'] else ''}{'KART' if v['kart'] else ''} bak {v['bak']}\n  gec {v['gec1']} ikiz {v['gecT']}\n  K {v['kart1']}\n  T {v['kartT']}\n  {v['adim']}")
