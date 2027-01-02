# elle-olcu.py <dizi.json> <çıktı.json>: beklenen sayılar KARAR METİNLERİNDEN (programın kodundan değil): S-PG-3 (ödeme önce açık borcu kapatır), S-255-37 (alınan para borç olarak kalır),
# S-PG-6 (kutusu sonradan konan ödemede yalnız kalan kısım gider), S-258-136 tablosunun 4–5. satırı (arada alınan malı ilk ödeme kapatmıştır; yeni ödeme onu bir daha kapatmaz).
import json,sys
d=json.load(open(sys.argv[1]))
for x in d:
    mal=para=avans=0; gider=[]; ilk=None; isaret=False
    for g,t,n in x["olay"]:
        if t in "AC":
            u=min(avans,n) if ilk is not None and not isaret else 0
            avans-=u; mal+=n-u
        elif t=="T":
            u=min(avans,n) if ilk is not None and not isaret else 0
            avans-=u; para+=n-u
        elif t=="O":
            c=min(n,mal); mal-=c; verilen=min(n-c,para); avans=n-c-verilen; ilk=len(gider); gider.append(verilen)
        elif t=="Y": gider[ilk]+=avans; avans=0; isaret=True
        else: c=min(n,mal); mal-=c; gider.append(n-c)
    x["gider"]=[v*1000 for v in gider]; x["bakiye"]=-(para+mal)*1000
json.dump(d,open(sys.argv[2],"w")); print(len(d))
