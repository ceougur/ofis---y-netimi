# arasi.py <yol> <json…>: satışsız, çeksiz, bütün ödemeleri işaretli, para alınmış kişiler. Sonradan para alınmamışsa bakiye = bağımsız hesap; alınmışsa hesap ile "baştan işaretli" arasında.
import json,sys,re
src=open("hesap.py",encoding="utf-8").read(); exec(src[:src.index("yol=sys.argv[1]")])
yol=sys.argv[1]
for ad,anahtar in (("bugün","v"),("yeni","v"+yol)):
    s={"sonra para yok":0," doğru":0,"sonra para var":0," arada":0}; kotu=[]
    for f in sys.argv[2:]:
        for r in json.load(open(f)):
            if r.get("hata"): continue
            ops=[o for o in r["p"]["ops"] if o.get("date")]; op=r["p"].get("opening"); pays=[o for o in ops if o["op"]=="out"]
            if not pays or any(o["op"] in("satis","debt","cek") for o in ops) or any(o["op"]=="yaz" for o in r["p"]["ops"]) or (op and op["side"]=="debt"): continue
            if any(r["v"]["gider"].get(o["key"]) is None for o in pays) or not any(o["op"]=="in" for o in ops): continue
            m=model(ops,op); b=r["r2"]["bakiye"]; y=r[anahtar]["bakiye"]; ilk=min(o["date"] for o in pays)
            if any(o["op"]=="in" and o["date"]>ilk for o in ops):
                s["sonra para var"]+=1; ok=min(m,b)<=y<=max(m,b); s[" arada"]+=ok
            else: s["sonra para yok"]+=1; ok=y==m; s[" doğru"]+=ok
            if not ok: kotu.append(f"{f.split('/')[-1]}#{r['i']}({m/100}|{b/100}: {y/100})")
    print(ad,json.dumps(s,ensure_ascii=False)," ".join(kotu[:9]))
