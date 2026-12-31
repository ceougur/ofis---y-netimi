import sys,glob
root='/home/user/ofis---y-netimi/docs/'
files=[root+'GECMIS-KARARLAR.md']+sorted(glob.glob(root+'devir/2.5.[3-8]-IS-LISTESI*.md'))+[root+'devir/DEVIR-MODULU.md',root+'devir/DEVIR-PLANI.md',root+'devir/C5C-ILKE-TASLAK.md']
n=int(sys.argv[1]); terms=[t.split('&') for t in sys.argv[2:]]
for f in files:
  try: L=open(f,encoding='utf8').read().split('\n')
  except: continue
  for i,l in enumerate(L,1):
    low=l.lower()
    for t in terms:
      if all(x.lower() in low for x in t):
        p=max(0,low.find(t[0].lower())-n//3)
        print(f"{f.split('/')[-1]}:{i}: {l[p:p+n]}"); break
