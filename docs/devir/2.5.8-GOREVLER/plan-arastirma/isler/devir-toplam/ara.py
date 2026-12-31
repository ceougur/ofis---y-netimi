import sys,glob
pats=sys.argv[1].split('|')
for f in sorted(glob.glob('/home/user/ofis---y-netimi/docs/devir/2.5.8-GOREVLER/plan-arastirma/tarama/T*-denetim.md')):
    for i,l in enumerate(open(f,encoding='utf-8'),1):
        if any(p in l for p in pats): print(f.split('/')[-1],i,l.strip()[:900])
