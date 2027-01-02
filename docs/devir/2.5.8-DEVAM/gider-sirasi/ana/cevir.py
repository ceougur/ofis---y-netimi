# cevir.py <dizi.json> <çıktı.json> <adet> [ters]: A ailesinin dizileri → bağımsız cari modelinin senaryosu. Kayıtlar tarih sırasıyla, kutular sonda eskiden yeniye (ters: yeniden eskiye).
import json,sys
src,out,n=sys.argv[1],sys.argv[2],int(sys.argv[3]); ters="ters" in sys.argv
rows=[]
elle=[{"i":"E7","p":{"ops":[{"op":"in","key":"k1","date":"2026-09-01","amount":1000},{"op":"out","key":"k2","date":"2026-09-10","amount":5000},{"op":"credit","key":"k3","date":"2026-09-15","amount":3000},{"op":"out","key":"k4","date":"2026-09-20","amount":2000}]},"v":{"gider":{"k2":1,"k4":1}}},
      {"i":"E1","p":{"ops":[{"op":"in","key":"k1","date":"2026-10-01","amount":10000},{"op":"alis","key":"k2","date":"2026-10-05","amount":6000},{"op":"out","key":"k3","date":"2026-10-10","amount":8000},{"op":"out","key":"k4","date":"2026-10-20","amount":4000}]},"v":{"gider":{"k3":1,"k4":1}}}]
for r in elle+json.load(open(src)):
    ops=[o for o in r["p"]["ops"] if o["op"] not in("mark","unmark")]
    if r.get("hata") or r["p"].get("opening") or any(o["op"] in("yaz","cek") for o in ops): continue
    if sum(1 for v in r["v"]["gider"].values() if v is not None)<2 or not any(o["op"]=="in" for o in ops): continue
    rows.append((r,ops))
rows=rows[:n]; adim=[]; son=[]; ac=[]
for c,(r,ops) in enumerate(rows):
    ad=f"K{r['i']}"; ac.append(dict(id=f"ac{c}",islem="cari_ac",ad=ad,isim=f"Kisi {chr(65+c//26)}{chr(97+c%26)}",tarih="2026-08-15",tur="diger"))
    for j,o in enumerate(ops):
        t=f"{o['amount']:.2f}".rstrip("0").rstrip(".").replace(".",","); i=f"{ad}-{o['key']}"
        a=dict(id=i,cari=ad,tutar=t,tarih=o["date"],islem={"in":"tahsilat","out":"odeme","credit":"alacak","debt":"borc","alis":"fatura","satis":"fatura"}[o["op"]])
        if o["op"] in("alis","satis"): a.update(ad=i+"F",tur=o["op"])
        adim.append((o["date"],c,j,a))
    for o in sorted([o for o in ops if o["op"]=="out" and r["v"]["gider"].get(o["key"]) is not None],key=lambda o:o["date"],reverse=ters): son.append(dict(id=f"z{ad}-{o['key']}",islem="odeme_duzenle",odeme=f"{ad}-{o['key']}",gider=True))
adim.sort(key=lambda x:x[:3])
json.dump(dict(dil="destekofis-cari/3",ad="gs",aciklama="gider sırası",dayanak="S-255-37, S-PG-3, S-PG-6",bugun="2026-12-20",adimlar=ac+[a for *_,a in adim]+son+[dict(id="k1",islem="kontrol",gecikmis=True)]),open(out,"w"),ensure_ascii=False,indent=0)
print(len(rows),"kişi")
