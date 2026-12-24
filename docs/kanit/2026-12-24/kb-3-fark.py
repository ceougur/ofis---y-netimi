# eski kâhin (taban 6d722bb0c) ↔ yeni kâhin, tabandaki bütün senaryolar, kural kural; AYNI senaryo metniyle (taban hâli) ve yeni metinle
import sys,json,glob,os,importlib.util
E,Y=sys.argv[1:3]; sys.dont_write_bytecode=True
def yuk(k,ad):
    sp=importlib.util.spec_from_file_location(ad,k+"/model.py"); m=importlib.util.module_from_spec(sp); sys.modules[ad]=m; sp.loader.exec_module(m); return m
Me,My=yuk(E,"meski"),yuk(Y,"myeni"); BEK=("d62-c5","k49-04","k49-05","k50-02","k50-03","k50-04","k50-05")
def kos(M,s,k):
    try: o=M.Model(s,0,k).kos(); return {x:v["b"] for x,v in o["denetimler"].items()}
    except (Exception,SystemExit) as e: return {"HATA":repr(e)[:120]}
bekl=0; n=0
for p in sorted(glob.glob(E+"/senaryolar/*.json")):
    ad=os.path.basename(p); se=json.load(open(p,encoding="utf8")); sy=json.load(open(Y+"/senaryolar/"+ad,encoding="utf8")); n+=1
    for k in ("2.5.0","2.4.9","2.4.6","2.4.5","2.4.4"):
        a,b=kos(Me,se,k),kos(My,se,k)
        f=[x for x in sorted(set(a)|set(b)) if a.get(x,"—")!=b.get(x,"—")]
        if f:
            ok=k=="2.5.0" and ad[:6] in BEK; bekl+=not ok
            print("%s [%s] taban metniyle fark %d %s"%(ad,k,len(f),"" if ok else "BEKLENMEYEN"))
    if ad[:6] in BEK:
        a,b=kos(Me,se,"2.5.0"),kos(My,sy,"2.5.0")
        for x in sorted(set(a)|set(b)):
            if a.get(x,"—")!=b.get(x,"—"): print("   %s: %s → %s"%(x,a.get(x,"—"),b.get(x,"—")))
print("SENARYO %d, BEKLENMEYEN %d"%(n,bekl)); sys.exit(1 if bekl else 0)
