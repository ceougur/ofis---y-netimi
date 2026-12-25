import sys; sys.path.insert(0,sys.argv[1])
import model as M, uretici as U
from collections import defaultdict
eski=lambda d,c,t,P: min(P,sum(a["kalan"] for a in d.acik_kalemler(c,t) if a["taraf"]=="a" and a["tur"]!="tahsilat"))
asil=M.Model._gider_dene
g0=M.Model._gider_A
top=defaultdict(int)
def yeni(d,c,tarih,P,kid=None):
    x=asil(d,c,tarih,P,kid); A=sum(r["n"] for r in x["tahsis"] if not r.get("alinan")); e=eski(d,c,tarih,P)
    q=d.kuyruk(c,tarih)
    # bagimsiz ölçü: açık borç + önceki günlerin bağsız netleşmesi (karşısı ödeme olmayan), hepsi mevcut (ödemesiz) kuyruktan
    L=d.kilit; geri=defaultdict(int); ib=0
    for a in q.ogeler:
        if a["taraf"]!="a": continue
        for r in a["tahsis"]:
            if r["rev"] and r["n"] and r["b"]["tur"] not in("odeme","devir_net") and r["t"]<tarih and not(L and r["t"]<=L) and a["tur"]!="tahsilat": geri[(a["tur"],r["b"]["tur"])]+=r["n"]
    acik=sum(q.borc_acik(a) for a in q.ogeler if a["taraf"]=="a")
    b=min(P,acik+sum(geri.values()))
    top["n"]+=1; top["eski=yeni"]+=(A==e); top["bağımsız="]+=(A==b)
    if A!=b or A!=e: print(d.ad,c,tarih,"P",P,"eski",e,"yeni",A,"bağımsız",b,dict(geri))
    return A
M.Model._gider_A=staticmethod(yeni)
M.kos(U.uret(int(sys.argv[2])))
print(dict(top))
