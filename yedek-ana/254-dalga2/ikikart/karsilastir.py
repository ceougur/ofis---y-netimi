# python3 -I karsilastir.py <eski.json> <yeni.json> — taramanın iki ağaçtaki sonucu: devirli ≠ devirsiz müşteri sayısı, gerileme (eskide eşit, yenide farklı), devirsizin değişmediği.
import json,sys,re
from collections import Counter
e,y=[json.load(open(p,encoding="utf-8")) for p in sys.argv[1:3]]
PARA=["para","alacak-yaslandirma","geciken-taksitler"]
def kalan(s): return sorted(re.findall(r":(-?[\d.]+)\[",s))  # kart kalanları (iadeli kartın toplamı devirli dosyada ayrı gösterilir)
def fark(row):
    out=[]
    for g in row["siz"]:
        a,b=row["siz"][g],row["li"][g]
        for k in PARA:
            if a[k]!=b[k]: out.append(f"{g[5:]} {k}: {a[k]} → {b[k]}")
        ka=[x for x in kalan(a["kart"]) if float(x)]; kb=[x for x in kalan(b["kart"]) if float(x)]
        if ka!=kb: out.append(f"{g[5:]} kart kalanı: {ka} → {kb}")
    return out
print("mutabakat eski",e["mut"],"\nmutabakat yeni",y["mut"]); print("mizan aynı" if e["mizan"]==y["mizan"] else f"MİZAN FARKLI\n {e['mizan']}\n {y['mizan']}")
siz=[no for no in y["S"] if json.dumps(e["S"][no]["siz"],sort_keys=True)!=json.dumps(y["S"][no]["siz"],sort_keys=True)]; print("devirsizi değişen müşteri:",len(siz),siz[:5])
hata=[(no,y["S"][no]["hs"],y["S"][no]["hl"]) for no in y["S"] if y["S"][no]["hs"] or y["S"][no]["hl"]]; print("adımı reddedilen:",len(hata)); [print("  ",no,a[:120],"|",b[:120]) for no,a,b in hata if a[:60]!=b[:60]][:8]
fe={no:fark(e["S"][no]) for no in e["S"]}; fy={no:fark(y["S"][no]) for no in y["S"]}
print("devirli ≠ devirsiz: eski",sum(1 for v in fe.values() if v),"→ yeni",sum(1 for v in fy.values() if v)); ger=[no for no in fy if fy[no] and not fe[no]]; print("GERİLEME:",len(ger),ger[:10])
print("kalan farkların sınıfı:",Counter(y["S"][no]["sinif"].split(" · ")[2] for no in fy if fy[no]).most_common(12))
for no in ([n for n in ger]+[n for n in fy if fy[n]])[:int(sys.argv[3]) if len(sys.argv)>3 else 8]: print(no,y["S"][no]["sinif"],"\n   ","\n    ".join(fy[no][:4]))
