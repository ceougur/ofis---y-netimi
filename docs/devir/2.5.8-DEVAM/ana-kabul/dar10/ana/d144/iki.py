import importlib.util,sys
from datetime import date,timedelta
B="/tmp/claude-0/s/464153500745/scratchpad/kabul258/rapor4/test/bagimsiz/cari/model.py"
sys.dont_write_bytecode=True
s=importlib.util.spec_from_file_location("model",B); M=importlib.util.module_from_spec(s); s.loader.exec_module(M)
g=lambda n:(date(2026,8,1)+timedelta(days=n)).isoformat()
def h(olay):
    adim=[dict(id="z",islem="cari_ac",ad="X",isim="Hakem",tarih="2026-07-01",tur="diger")]; od=[]
    for i,(d,t,n) in enumerate(olay):
        k=dict(cari="X",tutar=str(n*1000),tarih=g(d))
        if t=="A": adim.append(dict(id=f"f{i}",islem="fatura",ad=f"F{i}",cari="X",tur="alis",tutar=str(n*1000),adet=n,tarih=g(d)))
        elif t=="T": adim.append(dict(id=f"t{i}",islem="tahsilat",**k))
        elif t[0]=="Y": adim.append(dict(id=f"y{i}",islem="odeme_duzenle",odeme=f"o{n}",gider=True))
        else: adim.append(dict(id=f"o{i}",islem="odeme",**k,**({"gider":True} if t=="G" else {}))); od.append((i,n))
    m=M.Model(dict(dil="destekofis-cari/3",ad="hakem",bugun="2026-12-20",adimlar=adim),0,"2.5.0"); m.kos()
    return [n*1000-(m.odemeler[f"o{i}"].get("acik") or 0)//100 for i,n in od], m.bakiye("X")//100
A2b=[(1,"T",7),(7,"O",9),(11,"A",2),(12,"Y",1)]
print("7 alındı, 9 ödendi, 2 mal, kutu; sonra 11 ödeme — baştan işaretli", h(A2b+[(25,"G",11)]))
print("  aynı, kutusu sonra konursa", h(A2b+[(25,"O",11),(25,"Y",4)]))
print("  ilk ödeme baştan işaretli (gider 9) + mal + 11 işaretli", h([(1,"T",7),(7,"G",9),(11,"A",2),(25,"G",11)]))
T=[(1,"T",10),(9,"O",50),(14,"A",30),(19,"O",20),(20,"Y",1),(20,"Y",3)]
print("136 tablosu 4-5", h(T)); print("  + 5 baştan işaretli", h(T+[(40,"G",5)])); print("  + 5 sonradan", h(T+[(40,"O",5),(40,"Y",6)]))
