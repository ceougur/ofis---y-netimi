import json,glob,sys
K="/root/destek-ortam/ana-yk/ek-tmp/"
d,on=sys.argv[1],sys.argv[2]
s=json.load(open("/root/destek-ortam/ana-yk/wa-surucu-254/test/bagimsiz/whatsapp-248/kahin/senaryolar.json",encoding="utf-8"))
L=s if isinstance(s,list) else s.get("senaryolar") or list(s.values())[0]
x=[a for a in L if a["ad"].startswith(on)][0]; g=x["girdi"]
print(x["ad"]); print("AÇIKLAMA:",x.get("aciklama","")[:1500])
print("BAŞ",g["baslangic"],{k:v for k,v in g.items() if k not in("cariler","olaylar","meta_davranis","baslangic")})
for c in g["cariler"]: print(" cari",c["id"],"tel",c.get("telefon"),"bak",sum(float(h.get("borc") or 0)-float(h.get("alacak") or 0) for h in c.get("hareketler") or []),[(v["vade"],v["kalan"],"Ş" if v.get("supheli") else "") for v in c.get("vadeler") or []])
for o in g["olaylar"]: print(" olay",json.dumps(o,ensure_ascii=False)[:260])
print(" meta",json.dumps(g.get("meta_davranis"),ensure_ascii=False)[:700])
for e in x.get("elle") or []: print(" elle",json.dumps(e,ensure_ascii=False)[:900])
f=glob.glob(K+d+"/karsilastirma-*.json")[0]; r={a["ad"]:a for a in json.load(open(f,encoding="utf-8"))}[x["ad"]]
for a in (r.get("davranis_farki") or [])[:40]: print("  -",a[:200])
for n in r.get("notlar") or []:
    if "KANCA" not in n and "S-33" not in n: print("  not:",n[:260])
print(" gösterim",{k:v[:2] for k,v in (r.get("siniflar") or {}).items()})
