import json
H="/root/destek-ortam/254-hazirlik/dalga2/ikikart/dk2/cikti/uc3-"
K=["ikiz","s253","onceki","yeni"]
D={}
for k in K:
    try: D[k]=json.load(open(H+k+".json"))
    except Exception as e: print(k,"YOK",e)
gun="2027-02-12"
for ad in D["ikiz"]["oku"][gun]["cari"]:
    print(ad)
    for k in K:
        if k not in D: continue
        c=D[k]["oku"][gun]["cari"][ad]; print("   %-7s bakiye %s gecikmiş %s (%s) şüpheli %s kart kalan %s açık fatura %s"%(k,c["bakiye"],c["gec"],c["gecAdet"],c["supheli"],c["kartKalan"],c["acikFat"]))
    A={k:D[k]["adim"][ad] for k in D}
    if len({json.dumps(v) for v in A.values()})>1: print("   ADIM FARKI",{k:v for k,v in A.items()})
print({k:D[k]["mutabakat"] for k in D})
