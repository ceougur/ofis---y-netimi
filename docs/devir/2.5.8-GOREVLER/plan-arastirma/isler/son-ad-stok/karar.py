import glob,re,sys
pats=sys.argv[1:]
fs=['docs/GECMIS-KARARLAR.md']+sorted(glob.glob('docs/devir/2.5.[3-8]-IS-LISTESI*.md'))+['docs/2.4.4-KULLANICI-KARARLARI.md']+glob.glob('docs/2.4*IS-LISTESI*.md')+glob.glob('docs/2.5.*.md')+glob.glob('docs/devir/2.4*IS*.md')
for f in fs:
    try: L=open(f).read().split('\n')
    except Exception as e: continue
    for i,l in enumerate(L,1):
        low=l.lower()
        for p in pats:
            ks=p.lower().split('+')
            if all(k in low for k in ks):
                j=low.find(ks[0]); print(f"[{p}] {f}:{i}: …{l[max(0,j-170):j+300]}"); break
