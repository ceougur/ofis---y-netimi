import json,glob,sys,collections
K="/root/destek-ortam/ana-yk/ek-tmp/"
def oku(d):
    f=glob.glob(K+d+"/karsilastirma-*.json"); return {x["ad"]:x for x in json.load(open(f[0],encoding="utf-8"))} if f else {}
r=oku(sys.argv[1]); kisa=lambda a:"-".join(a.split("-")[:2])
temiz=[a for a,x in r.items() if not x.get("hata") and not x.get("gecersiz") and not (x.get("davranis_farki") or [])]
gec=[a for a,x in r.items() if x.get("gecersiz")]; hata=[a for a,x in r.items() if x.get("hata")]
fark=[a for a,x in r.items() if (x.get("davranis_farki") or []) and not x.get("hata") and not x.get("gecersiz")]
print(len(r),"davranış farkı 0:",len(temiz),"| farklı",len(fark),"| geçersiz",len(gec),"| sürücü hatası",len(hata))
for a in gec: print("GEÇERSİZ",kisa(a),"; ".join(r[a]["gecersiz"])[:330])
for a in hata: print("HATA",kisa(a),str(r[a]["hata"]).split("\n")[0][:330])
yalniz=[a for a in fark if all("pencere_farkli_alici" in d for d in r[a]["davranis_farki"])]
print("yalnız günlük pencere sayacı:",len(yalniz)," ".join(map(kisa,yalniz)))
for a in fark:
    if a in yalniz: continue
    d=[x for x in r[a]["davranis_farki"] if "pencere_farkli_alici" not in x]; print("FARK",kisa(a),len(d)," ¦ ".join(x[:150] for x in d[:5]))
