# ggsinif.py <klasör> <ağaç>: 2.5.7'den ayrılan cariler; E = kartının tutarı, kart açılırken var olan tek faturaya / borca eşit (S-258-81 = A, beklenen)
import json,sys
K,a=sys.argv[1:]; d=json.load(open(K+"/dizi.json")); s=json.load(open(K+"/durum.json"))["O"]; x=json.load(open(K+"/gun-eski.json")); y=json.load(open(f"{K}/gun-{a}.json"))
E=ayni=0; kalan=[]; iadeli=[0,0]
for c in s:
    ops=[o for o in d[int(c)] if o["k"] in s[c]["yapilan"]]
    fark=[(g,(x[g][c].get("bak"),x[g][c].get("gec")),(y[g][c].get("bak"),y[g][c].get("gec"),y[g][c].get("lgec"))) for g in x if {k:v for k,v in x[g][c].items() if k!="kart"}!={k:v for k,v in y[g][c].items() if k!="kart"}]
    ia=any(o["tip"] in("iade","fatDuzelt") for o in ops) and any(o["tip"]=="mevcut" for o in ops); iadeli[0]+=ia; iadeli[1]+=ia and bool(fark)
    if not fark: ayni+=1; continue
    e=False
    for m in ops:
        if m["tip"]=="mevcut": e|=sum(1 for o in ops if o["tip"] in("fatura","borc","taksitli") and o["k"]<m["k"] and o["tutar"]==m["toplam"])>=1
    if e and all(f[1][0]==f[2][0] for f in fark): E+=1; 
    else: kalan.append((c,fark,ops))
print(K[-6:],a,"aynı",ayni,"E",E,"okunacak",len(kalan),"· iadeli/düzeltilmiş kartlı cari",iadeli[0],"ayrılan",iadeli[1])
for c,f,ops in kalan[:6]:
    print("  #"+c,f[:3]); print("     ",[" ".join(str(v) for k,v in o.items() if k!="k") + f" ({o['k']})" for o in ops])
