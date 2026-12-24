import json,os,sys
eski,yeni=sys.argv[1:3]
def duz(x,p=""):
    if isinstance(x,dict):
        if not x: yield p,"{}"
        for k,v in x.items(): yield from duz(v,p+"/"+str(k))
    elif isinstance(x,list):
        if not x: yield p,"[]"
        for i,v in enumerate(x): yield from duz(v,f"{p}/{i}")
    else: yield p,x
top=0
adlar=sorted(set(os.listdir(yeni))|set(os.listdir(eski)))
for ad in adlar:
    a,b=os.path.join(eski,ad),os.path.join(yeni,ad)
    if not os.path.exists(a): print("YENİ",ad[:-5]); continue
    if not os.path.exists(b): print("KALKAN",ad[:-5]); continue
    x=dict(duz(json.load(open(a))["dallar"])); y=dict(duz(json.load(open(b))["dallar"]))
    f=[(k,x.get(k,"—"),y.get(k,"—")) for k in sorted(set(x)|set(y)) if x.get(k,"—")!=y.get(k,"—")]
    if f:
        top+=len(f); print("DEĞİŞEN",ad[:-5],len(f))
        for k,u,v in (f if len(f)<=(int(sys.argv[3]) if len(sys.argv)>3 else 8) else f[:8]): print("   ",k,":",u,"→",v)
print("toplam anahtar",top)
