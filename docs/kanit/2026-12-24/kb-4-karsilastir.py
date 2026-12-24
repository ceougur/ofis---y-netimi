# karsilastir.py <model.py> <senaryo>... [--mut N]: elle tablo ↔ model
import json,sys,importlib.util
ar=sys.argv[1:]; mut=0
if "--mut" in ar: i=ar.index("--mut"); mut=int(ar[i+1]); del ar[i:i+2]
sp=importlib.util.spec_from_file_location("m",ar[0]); M=importlib.util.module_from_spec(sp); sp.loader.exec_module(M)
kt=tp=0
for f in ar[1:]:
    s=json.load(open(f)); m=M.Model(s,mut,"2.5.0")
    try: r=m.kos()
    except SystemExit as e: print(s["ad"],"DUR",e); kt+=1; continue
    d=r["denetimler"]; d={x["a"]:x for x in d} if isinstance(d,list) else d
    tp+=len(s["elleBeklenen"])
    k=[(a,b,d.get(a,{}).get("b","YOK")) for a,b in s["elleBeklenen"].items() if d.get(a,{}).get("b","YOK")!=b]; kt+=len(k)
    print(s["ad"],len(s["elleBeklenen"]),"beklenen,",len(k),"kırmızı")
    for x in k: print("   %s elle %s · model %s"%x)
    for b in r.get("belirsiz",[]) or []: print("   BELİRSİZ",str(b)[:220]) if k else None
print("# tests %d\n# pass %d\n# fail %d\n# cancelled 0\n# skipped 0\n# todo 0"%(tp,tp-kt,kt))
sys.exit(1 if kt else 0)
