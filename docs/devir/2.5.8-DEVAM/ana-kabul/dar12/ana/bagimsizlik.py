# bagimsizlik.py <ajan.jsonl>: ajanın bütün araç çağrılarındaki yollar; server/, client/, sürücü, iş listesi geçenler ayrıca
import json,re,sys,collections
yasak=re.compile(r"(server/|client/|test/(?!bagimsiz/)[a-z0-9-]+\.(test\.)?mjs|surucu|IS-LISTESI|KAYIT\.md|SORULAR|GECMIS-KARAR|yapim-asama|git (log -p|show|diff))",re.I)
n=collections.Counter(); k=[]; model=set()
for s in open(sys.argv[1],encoding="utf-8"):
    try: j=json.loads(s)
    except ValueError: continue
    m=j.get("message") or {}
    if m.get("model"): model.add(m["model"])
    for c in (m.get("content") or []) if isinstance(m.get("content"),list) else []:
        if c.get("type")=="tool_use":
            n[c["name"]]+=1; g=json.dumps(c["input"],ensure_ascii=False)
            for e in yasak.finditer(g): k.append((c["name"],g[max(0,e.start()-70):e.end()+70]))
print(dict(n),model,"şüpheli",len(k)); [print("-",a,b.replace("\n"," ")) for a,b in k[:int(sys.argv[2]) if len(sys.argv)>2 else 40]]
