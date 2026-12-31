import sys
fs=["docs/GECMIS-KARARLAR.md"]+[f"docs/devir/2.5.{n}-IS-LISTESI{s}.md" for n in (3,4,5,6,7) for s in ("","-KAYIT")]+["docs/erp/C7B-FATURA-TASARIM.md","docs/devir/2.5.2-DEVAM/IS-LISTESI.md"]
import os
grps=[g.split('&') for g in sys.argv[1].split('|')]; w=int(sys.argv[2]); n=0
for f in fs:
    if not os.path.exists(f): continue
    for i,l in enumerate(open(f,encoding='utf8'),1):
        for g in grps:
            if all(p.lower() in l.lower() for p in g):
                k=l.lower().find(g[0].lower()); a=max(0,k-w//2); print(f"{f}:{i} {g}: {l[a:a+w].strip()}"); n+=1; break
print(n)
