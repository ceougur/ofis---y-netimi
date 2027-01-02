# hesap.py <etiket yol> <json…>: programdan BAĞIMSIZ hesap. Satışsız / çeksiz, bütün ödemeleri işaretli kişi.
# Kural (kullanıcı): ödeme önce açık borcu kapatır; kalanı sonraki borca ve SONRA alınan paraya sayılır; önceden alınan para kapanmaz (S-255-37); hiçbirine gitmeyen kısım giderdir. Aynı gün: borç, alınan, ödeme.
import json,sys
def model(ops,opening):
    ev=[(o["date"],{"credit":0,"alis":0,"in":1,"out":2}[o["op"]],i,o) for i,o in enumerate(ops) if o["op"] in("credit","alis","in","out")]
    # havuz: önceden alınmış, henüz hiçbir ödemenin karşılamadığı para; duran: bir ödemenin karşıladığı ama gider yazıldığı için borç olarak duran para
    borc=round(opening["amount"]*100) if opening else 0; avans=0; havuz=0; duran=0
    for d,s,i,o in sorted(ev,key=lambda e:e[:3]):
        a=round(o["amount"]*100)
        if o["op"]=="out":
            k=min(a,borc); borc-=k; a-=k
            k=min(a,havuz); havuz-=k; duran+=k; avans+=a-k
        else:
            k=min(a,avans); avans-=k
            if o["op"]=="in": havuz+=a-k
            else: borc+=a-k
    return -(borc+havuz+duran)
yol=sys.argv[1]; top={"kişi":0,"bugün doğru":0,"yeni doğru":0,"düzelen":0,"bozulan":0,"yaklaşan":0,"uzaklaşan":0}; kotu=[]
for f in sys.argv[2:]:
    for r in json.load(open(f)):
        if r.get("hata"): continue
        ops=r["p"]["ops"]; pays=[o["key"] for o in ops if o["op"]=="out"]; op=r["p"].get("opening")
        if not pays or any(o["op"] in("satis","debt","yaz","cek") for o in ops) or (op and op["side"]=="debt") or not any(o["op"]=="in" for o in ops): continue
        if any(r["v"]["gider"].get(k) is None for k in pays): continue
        m=model(ops,op); e=r["v"]["bakiye"]; y=r["v"+yol]["bakiye"]; top["kişi"]+=1
        top["bugün doğru"]+=e==m; top["yeni doğru"]+=y==m
        if e!=m and y==m: top["düzelen"]+=1
        if e==m and y!=m: top["bozulan"]+=1
        if y!=m:
            kotu.append(f"{f.split('/')[-1]}#{r['i']}({m/100}|{e/100}→{y/100})")
            d=abs(y-m)-abs(e-m); top["yaklaşan"]+=d<0; top["uzaklaşan"]+=d>0
print(yol,json.dumps(top,ensure_ascii=False)); print("  "," ".join(kotu[:8]))
