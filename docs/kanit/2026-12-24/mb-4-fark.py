# taban <-> bakım 26: beklenen dosyalarında değişen anahtarlar (üst düzey rapor adı + yol sayısı); kalkan / yeni dosyalar
import json,os,sys
E="/root/destek-ortam/mb-4/eski/test/bagimsiz/muhasebe/senaryolar"; Y=os.getcwd()+"/test/bagimsiz/muhasebe/senaryolar"
def ls(k): return {("beklenen/" if b else "")+f for b in (0,1) for f in os.listdir(k+("/beklenen" if b else "")) if f.endswith(".json")}
a,b=ls(E),ls(Y); print("taban",len(a),"yeni",len(b)); print("KALKAN",sorted(a-b)); print("YENİ",len(b-a),sorted(x for x in b-a if "/" not in x))
deg=[f for f in sorted(a&b) if open(E+"/"+f).read()!=open(Y+"/"+f).read()]; print("DEĞİŞEN",deg)
def yap(x,y,p=()):
    if x==y: return
    if isinstance(x,dict) and isinstance(y,dict):
        for k in sorted(set(x)|set(y)): yield from yap(x.get(k),y.get(k),p+(k,))
    else: yield p
for f in deg:
    if not f.startswith("beklenen/"): continue
    top={}
    for p in yap(json.load(open(E+"/"+f)),json.load(open(Y+"/"+f))):
        top.setdefault("/".join(p[2:4]),[]).append("/".join(map(str,p[4:])))
    print("==",f); [print("  ",k,len(v),v[:9]) for k,v in top.items()]
