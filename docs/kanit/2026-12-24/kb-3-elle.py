import sys,json,glob,importlib.util
kok=sys.argv[1]; des=sys.argv[2:]; sys.dont_write_bytecode=True
sp=importlib.util.spec_from_file_location("model",kok+"/model.py"); M=importlib.util.module_from_spec(sp); sys.modules["model"]=M; sp.loader.exec_module(M)
S="/home/user/ofis---y-netimi/.claude/worktrees/agent-a80e27c944056c2cb/test/bagimsiz/cari/senaryolar/"
tt=tk=0
for p in sorted(glob.glob(S+"*.json")):
    ad=p.split("/")[-1]
    if des and not any(ad.startswith(x) for x in des): continue
    d=json.load(open(p,encoding="utf8"))
    if d.get("dil")!="destekofis-cari/3" or not d.get("elleBeklenen"): continue
    try: m=M.Model(d,0,"2.5.0"); o=m.kos()
    except (Exception,SystemExit) as e: print(ad,"ÇÖKTÜ",repr(e)[:200]); tk+=1; tt+=1; continue
    o_,bel=o["denetimler"],o.get("belirsiz",[])
    k=[(x,v,o_.get(x,{}).get("b","YOK")) for x,v in d["elleBeklenen"].items() if o_.get(x,{}).get("b","YOK")!=v]
    k+=[(x,"YAZILMAZ",o_[x]["b"]) for x in d.get("elleYok") or [] if x in o_]
    k+=[(x,"SUS","yok") for x in d.get("elleBelirsiz") or [] if not any(all(y in b for y in (x if isinstance(x,list) else [x])) for b in bel)]
    n=len(d["elleBeklenen"])+len(d.get("elleYok") or [])+len(d.get("elleBelirsiz") or []); tt+=n; tk+=len(k)
    if k or des: print("%s denetim %d kırmızı %d"%(ad,n,len(k)))
    for x in k: print("   %s: elle %s ↔ model %s"%x)
print("TOPLAM denetim %d kırmızı %d"%(tt,tk)); sys.exit(1 if tk else 0)
