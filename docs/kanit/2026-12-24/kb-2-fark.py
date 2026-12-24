import json,sys,glob,os,importlib.util,subprocess,collections
W="/home/user/ofis---y-netimi/.claude/worktrees/agent-ade9d1c75a523623a/test/bagimsiz/cari"; E="/root/destek-ortam/kb-2/eski/test/bagimsiz/cari"
def yuk(p,n):
    s=importlib.util.spec_from_file_location(n,p+"/model.py"); m=importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
Y,X=yuk(W,"y"),yuk(E,"x")
def kos(M,s,k):
    try: r=M.Model(json.loads(json.dumps(s)),0,k).kos(); return {a:b["b"] for a,b in r["denetimler"].items()},r["belirsiz"]
    except BaseException as e: return {"ÇÖKTÜ":repr(e)[:150]},[]
def karsi(s,k):
    a,ba=kos(X,s,k); b,bb=kos(Y,s,k)
    return [(q,a.get(q,"—"),b.get(q,"—")) for q in sorted(set(a)|set(b)) if a.get(q,"—")!=b.get(q,"—")],len(a),[x for x in bb if x not in ba],[x for x in ba if x not in bb]
if sys.argv[1]=="elle":
    for k in ("2.5.0","2.4.9","2.4.6","2.4.5","2.4.4"):
        n=d=t=0
        for p in sorted(glob.glob(E+"/senaryolar/*.json")):
            s=json.load(open(p,encoding="utf-8"))   # ESKİ senaryo metni, iki model
            f,c,yb,eb=karsi(s,k); n+=1; t+=c
            if f or yb or eb:
                d+=1; print("##",k,os.path.basename(p))
                for x in f: print("  %s : %s -> %s"%(x[0],json.dumps(x[1],ensure_ascii=False)[:70],json.dumps(x[2],ensure_ascii=False)[:70]))
                for x in yb: print("  + belirsiz",x[:200])
                for x in eb: print("  - belirsiz",x[:200])
        print("== kural",k,"senaryo",n,"denetim",t,"farklı senaryo",d)
else:
    a,b=int(sys.argv[2]),int(sys.argv[3]); n=d=0
    for tur in sys.argv[4:]:
        for t in range(a,b+1):
            r=subprocess.run([sys.executable,"-I",W+"/uretici.py","--tur",tur,"--tohum",str(t),"--islem","120"],capture_output=True)
            if r.returncode: print("üretilemedi",tur,t,r.stderr[-200:]); continue
            f,c,yb,eb=karsi(json.loads(r.stdout),"2.5.0"); n+=1
            if f or yb or eb:
                d+=1; print("##",tur,t,"fark",len(f)); [print("  ",*x) for x in f[:14]]; [print("  +",x[:260]) for x in yb[:5]]; [print("  -",x[:260]) for x in eb[:5]]
    print("== rastgele",n,"farklı",d)
