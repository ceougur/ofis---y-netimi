# Rastgele: (1) baştan işaretli = işaretsiz + hemen işaretli; (2) korunum: 0<=A<=P; (3) işaretli ödeme açık borç dururken alınan para kapatmaz (yalın: saf hesapla)
import sys,random,importlib.util
K=sys.argv[1]; iade=sys.argv[2]=="1"; sys.argv=sys.argv[:1]; sys.path.insert(0,K)
sp=importlib.util.spec_from_file_location("oz",K+"/oz-test.py"); O=importlib.util.module_from_spec(sp); sp.loader.exec_module(O); M=O.M
fark=sus=n=sz=hata=0
for toh in range(400):
    r=random.Random(toh); ad=[{"id":"c","islem":"cari_ac","ad":"C","isim":"Rast Cari","tarih":"2026-08-01","tur":"diger"}]
    g=0
    for i in range(r.randint(2,7)):
        g+=r.choice([0,0,1,3]); t="2026-09-%02d"%(1+g); x=str(r.randint(1,9)*1000)
        tur=r.choice(["borc","alacak","tahsilat","odeme","tahsilat","gider"]+(["si","si"] if iade else []))
        if tur=="si": ad+=[{"id":"s%d"%i,"islem":"fatura","ad":"F%d"%i,"cari":"C","tutar":x,"tarih":t},{"id":"i%d"%i,"islem":"iade","ad":"R%d"%i,"fatura":"F%d"%i,"tarih":t}]; continue
        a={"id":"a%d"%i,"islem":"odeme" if tur=="gider" else tur,"cari":"C","tutar":x,"tarih":t}
        if tur=="gider": a["gider"]=True
        ad.append(a)
    g+=r.choice([0,1]); t="2026-09-%02d"%(1+g); P=r.randint(1,20)*1000
    son={"id":"p","islem":"odeme","cari":"C","tutar":str(P),"tarih":t}
    ko={"id":"k","islem":"kontrol","gecikmis":True}
    def cal(e):
        m=M.Model({"dil":M.DIL,"ad":"r","bugun":"2026-12-20","adimlar":ad+e+[ko]},0,"2.5.0"); d=m.kos()["denetimler"]; return m,({q["a"]:q for q in d} if isinstance(d,list) else d)
    try:
        m1,d1=cal([dict(son,gider=True)]); m2,d2=cal([son,{"id":"z","islem":"odeme_duzenle","odeme":"p","gider":True}])
    except SystemExit as e: hata+=1; print(toh,str(e)[:150]); continue
    n+=1; o1,o2=m1.odemeler["p"],m2.odemeler["p"]
    if not o2.get("gider"): sus+=1; continue
    if o1["gk"]!=o2["gk"] or not 0<=o1["gk"]<=P*100: fark+=1; print("FARK",toh,o1["gk"],o2["gk"],[(q["islem"],q.get("tutar"),q["tarih"][-2:],q.get("gider",False)) for q in ad[1:]],P,t)
    if m1._net_uygun("C")[0] and O.yalin_saf(m1,"C") and m1.net250("C")["birlik"]:
        sz+=1; sk,sa,sb,_=O.saf_net(m1,"C"); N=m1.net250("C")
        if any(N["kalan"].get(q)!=v for q,v in sk.items()) or N["avans"]!=sa: fark+=1; print("SAF",toh)
print("koşu %d fark %d sus %d saf %d hata %d"%(n,fark,sus,sz,hata))
print("# tests %d\n# pass %d\n# fail %d\n# cancelled 0\n# skipped 0\n# todo 0"%(n+hata,n-fark,fark+hata))
sys.exit(1 if fark+hata else 0)
