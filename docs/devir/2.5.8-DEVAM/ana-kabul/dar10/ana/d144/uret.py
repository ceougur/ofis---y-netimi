# uret.py <tohum> <adet> <çıktı>: programı GÖRMEYEN cari modelinden diziler — kutusu SONRADAN (arada mal / para yazıldıktan sonra) konan tek ödeme, ardından baştan işaretli yeni ödemeler.
# Kutu konurken daha yeni işaretli ödeme yoktur: S-258-136'nın yeniden ölçme kuralı (modelin bilmediği) hiç devreye girmez. olay: [gün, tür, bin TL] ; Y = sıradaki kutusuz ödemeye kutu konur.
import importlib.util, json, random, sys
from datetime import date, timedelta
B="/tmp/claude-0/s/464153500745/scratchpad/kabul258/rapor4/test/bagimsiz/cari/model.py"
sys.dont_write_bytecode=True
s=importlib.util.spec_from_file_location("model",B); M=importlib.util.module_from_spec(s); s.loader.exec_module(M)
g=lambda n:(date(2026,8,1)+timedelta(days=n)).isoformat()
tohum,adet,yol=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]
r=random.Random(tohum); diziler=[]; sus=0
while len(diziler)<adet:
    gun=1; olay=[]
    def ek(t,n): olay.append([gun,t,n])
    ek("T",r.choice([5,7,8,10,12])); gun+=r.randint(1,4)
    if r.random()<.5: ek("A",r.randint(2,8)); gun+=r.randint(1,4)
    ek("O",r.randint(4,16)); gun+=r.randint(1,4)
    for _ in range(r.randint(1,3)):
        ek(r.choice("AAACT"),r.randint(1,9)); gun+=r.randint(1,4)
    ek("Y",0)
    for _ in range(r.randint(1,4)):
        ek(r.choice("GGGAACT"),r.randint(1,12)); gun+=r.randint(1,4)
    if not any(x[1]=="G" for x in olay): continue
    adim=[dict(id="z",islem="cari_ac",ad="X",isim="Hakem",tarih="2026-07-01",tur="diger")]; odeme=[]; kutusuz=None
    for i,(d,t,n) in enumerate(olay):
        k=dict(cari="X",tutar=str(n*1000),tarih=g(d))
        if t=="A": adim.append(dict(id=f"f{i}",islem="fatura",ad=f"F{i}",cari="X",tur="alis",tutar=str(n*1000),adet=n,tarih=g(d)))
        elif t=="C": adim.append(dict(id=f"b{i}",islem="alacak",**k))
        elif t=="T": adim.append(dict(id=f"t{i}",islem="tahsilat",**k))
        elif t=="Y": adim.append(dict(id=f"y{i}",islem="odeme_duzenle",odeme=f"o{kutusuz}",gider=True))
        else:
            adim.append(dict(id=f"o{i}",islem="odeme",**k,**({"gider":True} if t=="G" else {}))); odeme.append((i,n))
            if t=="O": kutusuz=i
    m=M.Model(dict(dil="destekofis-cari/3",ad="hakem",bugun="2026-12-20",adimlar=adim),0,"2.5.0"); m.kos()
    if m.sus_dkm: sus+=1; continue
    diziler.append(dict(olay=olay,gider=[n*1000-(m.odemeler[f"o{i}"].get("acik") or 0)//100 for i,n in odeme],bakiye=m.bakiye("X")//100))
json.dump(diziler,open(yol,"w")); print(len(diziler),"dizi, modelin sustuğu",sus)
