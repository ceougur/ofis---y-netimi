import sys,re
f=sys.argv[1]; pats=sys.argv[2].split('|'); w=int(sys.argv[3]) if len(sys.argv)>3 else 600
for i,l in enumerate(open(f,encoding='utf8'),1):
    for p in pats:
        k=l.find(p)
        if k>=0:
            a=max(0,k-w//2); print(f"{i} [{p}]: {l[a:a+w].strip()}\n"); break
