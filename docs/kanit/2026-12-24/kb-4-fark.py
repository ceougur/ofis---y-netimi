# fark.py <eski model> <yeni model> <senaryo>...: bütün denetimler, eski ↔ yeni
import json,sys,importlib.util
def al(n,p):
    sp=importlib.util.spec_from_file_location(n,p); m=importlib.util.module_from_spec(sp); sp.loader.exec_module(m); return m
E,Y=al("e",sys.argv[1]),al("y",sys.argv[2]); t=0
def d(M,s):
    x=M.Model(s,0,"2.5.0").kos()["denetimler"]; return {q["a"]:q for q in x} if isinstance(x,list) else x
for f in sys.argv[3:]:
    s=json.load(open(f)); a,b=d(E,s),d(Y,s); L=[]
    for k in sorted(set(a)|set(b)):
        u,v=a.get(k,{}).get("b","YOK"),b.get(k,{}).get("b","YOK")
        if u!=v: L.append("   %-10s %s : %s -> %s"%("YENİ" if k not in a else "KALKAN" if k not in b else "DEĞİŞEN",k,json.dumps(u,ensure_ascii=False)[:150],json.dumps(v,ensure_ascii=False)[:150]))
    t+=len(L); print(s["ad"],"denetim",len(b),"fark",len(L)); print("\n".join(L)) if L else None
print("TOPLAM FARK",t)
