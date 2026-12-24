import json,sys,importlib.util,os
kok=sys.argv[1]; spec=importlib.util.spec_from_file_location("m",kok+"/model.py"); M=importlib.util.module_from_spec(spec); spec.loader.exec_module(M)
mut=0; dos=sys.argv[2:]
if dos and dos[0].startswith("--mut="): mut=int(dos.pop(0)[6:])
T=F=0
for p in dos:
    s=json.load(open(p,encoding="utf-8"))
    try: r=M.Model(s,mut,"2.5.0").kos()
    except BaseException as x: print("ÇÖKTÜ",os.path.basename(p),repr(x)[:300]); F+=1; T+=1; continue
    o=r["denetimler"]; n=os.path.basename(p)[:12]
    for k,v in s.get("elleBeklenen",{}).items():
        T+=1; g=o.get(k,{}).get("b","—")
        if g!=v: F+=1; print(n,k,"elle",v,"model",g)
    for k in s.get("elleYok",[]):
        T+=1
        if k in o: F+=1; print(n,"YOK olmalı",k,o[k]["b"])
    for b in s.get("elleBelirsiz",[]):
        T+=1
        if not any(all(x in y for x in b) for y in r["belirsiz"]): F+=1; print(n,"belirsiz yok",b)
print("denetim",T,"fark",F)
