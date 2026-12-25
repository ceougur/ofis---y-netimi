# Taban (t255-taban) ↔ bakım 23 beklenenleri: senaryo senaryo değişen / yeni / kalkan anahtarlar
import json,os,sys
E="/root/destek-ortam/mb-1/eski/test/bagimsiz/muhasebe/senaryolar"; Y="/home/user/ofis---y-netimi/.claude/worktrees/agent-a9346bb34fb5cc999/test/bagimsiz/muhasebe/senaryolar"
def duz(x,p=""):
    if isinstance(x,dict):
        if not x: yield p,"{}"
        for k,v in x.items(): yield from duz(v,p+"/"+str(k))
    elif isinstance(x,list):
        if not x: yield p,"[]"
        for i,v in enumerate(x): yield from duz(v,f"{p}/{i}")
    else: yield p,x
ad=lambda d:{f for f in os.listdir(d) if f.endswith(".json")}
e,y=ad(E+"/beklenen"),ad(Y+"/beklenen")
print("kalkan senaryo",sorted(e-y)); print("yeni senaryo",len(y-e)); print("ortak",len(e&y))
n=0
for f in sorted(e&y):
    a=dict(duz(json.load(open(f"{E}/beklenen/{f}")))); b=dict(duz(json.load(open(f"{Y}/beklenen/{f}"))))
    d=[k for k in sorted(set(a)|set(b)) if a.get(k,"—")!=b.get(k,"—")]
    s=open(f"{E}/{f}").read()!=open(f"{Y}/{f}").read()
    if d or s:
        n+=1; print(f"## {f[:-5]} girdi_degisti={s} fark={len(d)}")
        for k in d[:int(sys.argv[1]) if len(sys.argv)>1 else 400]: print("  ",k,a.get(k,"—"),"→",b.get(k,"—"))
print("fark olan senaryo",n)
