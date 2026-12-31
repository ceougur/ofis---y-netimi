import sys,glob,re
pats=sys.argv[1].split('||'); n=int(sys.argv[2]) if len(sys.argv)>2 else 500
R='/home/user/ofis---y-netimi/'
fs=[R+'docs/GECMIS-KARARLAR.md']+sorted(glob.glob(R+'docs/devir/2.5.*IS-LISTESI*.md'))+sorted(glob.glob(R+'docs/2.5.*DEGISIKLIKLER.md'))+[R+'CHANGELOG.md']+glob.glob(R+'client/kilavuz/*.html')+glob.glob(R+'docs/kilavuz/*.html')+glob.glob(R+'docs/devir/DEVIR-*.md')
for f in fs:
    for i,l in enumerate(open(f,encoding='utf-8'),1):
        if all(p in l for p in pats):
            k=l.find(pats[0]); a=max(0,k-n//2)
            print(f[len(R):],i,'…',l[a:a+n].strip()); print()
