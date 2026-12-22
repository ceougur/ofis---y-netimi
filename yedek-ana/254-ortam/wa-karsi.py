import json,glob,collections
K="/root/destek-ortam/ana-yk/ek-tmp/"
def oku(d):
    f=glob.glob(K+d+"/karsilastirma-*.json"); return {x["ad"]:x for x in json.load(open(f[0],encoding="utf-8"))} if f else {}
kisa=lambda a:"-".join(a.split("-")[:2])
tum,vad,yen,eski=oku("wa-son-surucu"),oku("wa-vadeli-surucu"),oku("wa-yeniden"),oku("wa-eski-fark")
y={**tum,**vad,**yen}
F=lambda x:set(x.get("davranis_farki") or []) if x else None
durum=lambda x:"yok" if not x else "HATA" if x.get("hata") else "GEÇERSİZ" if x.get("gecersiz") else "tamam"
print("eski koşuda",len(eski),"senaryo; vadeli 60 dışında:",len([a for a in eski if a not in vad]))
ayni=[];yeni=[];kapanan=[]
for a in eski:
    if a in vad: continue
    fy,fe=F(y.get(a)),F(eski[a]); d=(durum(y.get(a)),durum(eski[a]))
    if d!=("tamam","tamam"): print("DURUM",kisa(a),"yeni/eski",d); 
    n=sorted((fy or set())-(fe or set())); k=sorted((fe or set())-(fy or set()))
    if not n and not k: ayni.append(kisa(a))
    elif n: yeni.append((kisa(a),n,k))
    else: kapanan.append((kisa(a),k))
print("aynı fark (yeni = eski):",len(ayni)); print("yalnız eskide olan fark (yenide kapandı):",len(kapanan)," ".join(a for a,_ in kapanan))
print("YENİDE olup ESKİDE olmayan:",len(yeni))
for a,n,k in yeni: print("  ",a,"yeni",len(n),"kapanan",len(k)," ¦ ".join(x[:140] for x in n[:5]))
bes=[a for a in y if (y[a].get("davranis_farki") or []) and a not in eski]
print("yenide farklı olup eskide koşulmayan:",len(bes)," ".join(map(kisa,bes)))
