# hakem-uret.py <tohum> <adet> <çıktı.json> [gün aralığı 0-n]: gider-hakem-255 düzeninde yeni rastgele diziler; beklenen programı görmeyen cari modelinden
import importlib.util, json, random, sys
K="/tmp/claude-0/s/464153500745/scratchpad/kabul258/kurt/gs/agac2/test/fixtures/gider-hakem-255.py"
s=importlib.util.spec_from_file_location("h",K); H=importlib.util.module_from_spec(s); sys.dont_write_bytecode=True; s.loader.exec_module(H)
tohum,adet,cikti=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]; ara=int(sys.argv[4]) if len(sys.argv)>4 else 1
r=random.Random(tohum); out=[]; sustu=0
while len(out)<adet:
    gun=1; olay=[]
    for _ in range(r.randint(5,9)):
        t=r.choices("SABCTOGMI",[3,3,2,2,4,1,3,3,2])[0]
        if t=="I":
            acik=[i for i,o in enumerate(olay) if o[1]=="S"]
            if not acik: continue
            i=r.choice(acik); kal=olay[i][2]-sum(o[2] for o in olay if o[1]=="I" and o[3]==i)
            if kal<1: continue
            olay.append([gun,"I",r.randint(1,kal),i])
        elif t=="A" and any(o[0]==gun and o[1]=="A" for o in olay): continue
        else: olay.append([gun,t,r.randint(1,25)])
        gun+=r.randint(ara,4)
    if sum(1 for o in olay if o[1] in "GM")<2 or not any(o[1]=="T" for o in olay): continue
    try: h=H.hesapla(olay)
    except Exception as e: h=None
    if h is None: sustu+=1; continue
    yil=r.randint(2,len(olay)-1)
    while yil<len(olay) and olay[yil][0]==olay[yil-1][0]: yil+=1
    if yil>=len(olay): yil=len(olay)
    out.append(dict(olay=olay,yil=yil,gider=h[0],bakiye=h[1]))
json.dump(dict(diziler=out),open(cikti,"w")); print(len(out),"dizi; model sustu",sustu)
