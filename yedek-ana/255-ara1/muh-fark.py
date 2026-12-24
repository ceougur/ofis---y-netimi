# muh-fark.py <yeni joker> <eski joker> [senaryo öneki,…] : muhasebe sürücüsünün başarısız satırları; YENİ = yalnız yeni koşuda, ESKİ = yalnız eski, İKİ = ikisinde (aynı değer)
import json,glob,sys,collections,os
ENAZ=float(os.environ.get('ENAZ','0'))
KOTU={"SINIFLANMADI","P","K","R"}
def oku(j):
    out={}
    for f in glob.glob(j):
        if os.path.getmtime(f)<ENAZ: continue
        d=json.load(open(f,encoding="utf-8")); ad=f.split("/")[-1][:-10]; r={}
        for rn,rp in (d.get("raporlar") or {}).items():
            for s in (rp or {}).get("satirlar") or []:
                if s.get("sinif") in KOTU: r[(rn,s.get("alan"),str(s.get("anahtar")))]=(s.get("sinif"),s.get("kahin"),s.get("program"))
        for s in d.get("son") or []:
            if isinstance(s,dict) and s.get("sinif") in KOTU: r[("SON",s.get("alan"),str(s.get("anahtar")))]=(s.get("sinif"),s.get("kahin"),s.get("program"))
        for s in d.get("adim_farklari") or []:
            if s.get("sinif") in KOTU: r[("ADIM",str(s.get("no"))+" "+str(s.get("tur")),str(s.get("id")))]=(s.get("sinif"),json.dumps(s.get("degisim"),ensure_ascii=False),s.get("durum"))
        for s in d.get("redler") or []:
            r[("RED",str(s.get("no") if isinstance(s,dict) else s)[:20],"")]=("RED",json.dumps(s,ensure_ascii=False)[:200],"")
        out[ad]=(r,d["ozet"],d.get("uygulanamayan"))
    return out
if __name__=="__main__":
    Y=oku(sys.argv[1]); E=oku(sys.argv[2]); sec=(sys.argv[3].split(",") if len(sys.argv)>3 else None); N=int(sys.argv[4]) if len(sys.argv)>4 else 12
    top=collections.Counter()
    for ad in sorted(Y):
        y=Y[ad][0]; e=E.get(ad,({},{},None))[0]
        yn={k:v for k,v in y.items() if k not in e or e[k]!=v}; es={k:v for k,v in e.items() if k not in y}; iki=[k for k in y if k in e and e[k]==y[k]]
        top["yeni"]+=len(yn); top["eski"]+=len(es); top["iki"]+=len(iki)
        if sec and not any(ad.startswith(x) for x in sec): continue
        if yn or es or iki: print(f"## {ad}: YENİ {len(yn)} · yalnız eski {len(es)} · ikisinde {len(iki)}")
        if sec:
            for k,v in list(yn.items())[:N]: print("   Y",k,v, "· eskide", e.get(k))
            for k,v in list(es.items())[:N//2]: print("   E",k,v)
    print(dict(top))
