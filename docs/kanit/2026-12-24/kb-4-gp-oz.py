# Yalnız Gider Ödemesi geçen senaryolar: elle tablo + adım adım saf çapraz denetim + mutantlar. gp-oz.py <kâhin klasörü>
import json,sys,os,glob,importlib.util
K=sys.argv[1]; sys.argv=[sys.argv[0]]
def al(ad,yol):
    sp=importlib.util.spec_from_file_location(ad,yol); m=importlib.util.module_from_spec(sp); sys.modules[ad]=m; sp.loader.exec_module(m); return m
sys.path.insert(0,K); O=al("oz",K+"/oz-test.py"); M=O.M
S=[]
for f in sorted(glob.glob(K+"/senaryolar/*.json")):
    s=json.load(open(f))
    if s.get("dil")==M.DIL and any(a.get("gider") or a["islem"] in("karsiligini_yaz","odeme_duzenle") for a in s["adimlar"]): S.append(s)
g=k=saf=0; taban={}
def den(ad,ok,ay=""):
    global g,k
    if ok: g+=1
    else: k+=1; print("  X",ad,ay)
def calis(s,mut=0):
    m=M.Model(s,mut,"2.5.0"); d=m.kos()["denetimler"]
    return m,({x["a"]:x for x in d} if isinstance(d,list) else d)
for s in S:
    m,o=calis(s); taban[s["ad"]]=o
    for a,b in s["elleBeklenen"].items(): den(s["ad"]+" "+a,o.get(a,{}).get("b")==b,(b,o.get(a,{}).get("b")))
    for i in range(1,len(s["adimlar"])+1):
        m,_=calis(dict(s,adimlar=s["adimlar"][:i]))
        for c in m.cariler:
            if not m._net_uygun(c)[0] or not O.yalin_saf(m,c): continue
            N=m.net250(c)
            if not N["birlik"]: continue
            sk,sa,sb,_=O.saf_net(m,c); saf+=1
            den("%s@%d %s saf"%(s["ad"],i,c),sb==m.bakiye(c) and N["avans"]==sa and all(N["kalan"].get(x)==v for x,v in sk.items()),(sk,N["kalan"],sa,N["avans"],sb,m.bakiye(c)))
print("senaryo %d, saf denetim %d, geçen %d, kalan %d"%(len(S),saf,g,k))
if k==0 and 530 in M.MUTASYONLAR:
    for n in [x for x in list(range(426,448))+[512,513,530,531,532,533,534] if x in M.MUTASYONLAR]:
        y=[]
        for s in S:
            try: o=calis(s,n)[1]
            except SystemExit as e: y.append((s["ad"][:4],"DUR",str(e)[:60])); continue
            y+=[(s["ad"][:4],a,"beklenen %s"%json.dumps(b,ensure_ascii=False)[:40],"mutant %s"%json.dumps(o.get(a,{}).get("b","YOK"),ensure_ascii=False)[:40]) for a,b in s["elleBeklenen"].items() if o.get(a,{}).get("b","YOK")!=b]
        print("mutant",n,len(y),"kırmızı",y[:1] if n<530 else y[:4])
        if n>=530 and not y: k+=1
print("# tests %d\n# pass %d\n# fail %d\n# cancelled 0\n# skipped 0\n# todo 0"%(g+k,g,k))
sys.exit(1 if k else 0)
