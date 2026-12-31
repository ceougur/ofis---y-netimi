import sys,glob,re
pat=[p for p in sys.argv[1].split('|')]
w=int(sys.argv[2])
for f in sys.argv[3:]:
    for i,l in enumerate(open(f,encoding='utf8',errors='replace'),1):
        for p in pat:
            k=l.lower().find(p.lower())
            if k>=0:
                print(f"{f}:{i} [{p}] {l[max(0,k-w):k+w].strip()}")
                break
