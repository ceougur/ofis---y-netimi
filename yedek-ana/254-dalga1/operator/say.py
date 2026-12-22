# veri.mjs'teki verinin beklenen sayılarını karar metninden ayrı dilde sayar (betikteki elle sayımın sağlaması; program kodu değil).
import json, re, calendar
from datetime import datetime, timedelta, date
d=json.load(open("/root/destek-ortam/254-hazirlik/dalga1/operator/veri-dokum.json")) # önce: node -e "import(\"./veri.mjs\").then(v=>fs.writeFileSync(\"veri-dokum.json\",JSON.stringify({k:v.kurulumlar(),o:v.olaylar()})))"
g=lambda s:(datetime.strptime(s[:19],"%Y-%m-%dT%H:%M:%S")+timedelta(hours=3)).date()
def art(x,n):
    t=x.year*12+x.month-1+n; y,m=divmod(t,12); return date(y,m+1,min(x.day,calendar.monthrange(y,m+1)[1]))
B=date(2027,2,10); gecti=lambda s:B>=art(g(s),2)
K=re.compile(r"^Kişisel bilgiler silindi \(KVKK\) · \d\d\.\d\d\.\d{4}$")
giz=lambda i:i["state"]=="trial_expired" and not any(i[a] for a in("officeName","contact","phone","email")) and (not i["note"] or bool(K.match(i["note"]))) and gecti(i["trial"]["expiresAt"])
gor=[i for i in d["k"] if not giz(i)]
print("gizli",[i["machine"][-2:] for i in d["k"] if giz(i)],"görünen",len(gor),{s:sum(i["state"]==s for i in gor) for s in {i["state"] for i in gor}},"7 gün",sum((B-g(i["lastSeen"])).days<7 for i in gor))
T={"license.stop_sent","check.unknown","license.rejected","license.not_found","trial.repeated"}
def grup(o,pencere):
    s=[];a={}
    for e in sorted(o,key=lambda e:e["at"]):
        k=(e["type"],e["machine"],e["licenseId"],e["detail"].get("reason"))
        if e["type"] in T and e["machine"] and k in a and (g(e["at"])-g(a[k][-1]["at"])).days<=7: a[k].append(e); continue
        r=[e];s.append(r)
        if e["type"] in T: a[k]=r
    c=[]
    for r in s:
        q=[e for e in r if not(pencere and gecti(e["at"]))]
        if q: c.append((q[0]["at"],q[0]["type"],len(q),g(q[0]["at"]).isoformat(),g(q[-1]["at"]).isoformat(),len(q)<len(r),q[0]["actor"]))
    return sorted(c,reverse=True)
r=grup(d["o"],True); print("ham",len(d["o"]),"satır",len(r),"deneme",sum(x[1].startswith("trial.") for x in r),"lisans",sum(x[1].startswith(("license.","check.")) for x in r),"operatör",sum(x[6]=="operator" for x in r),"uyarı",sum(x[1]=="license.stop_sent" for x in r))
print([x[2:6] for x in r if x[1]=="license.stop_sent"])
print("özet",[(x[1],x[3]) for x in r if not x[1].startswith("operator.")][:12])
print("geçmiş 1",[x[1:4] for x in grup([e for e in d["o"] if e["licenseId"]=="LIS-1"],False)],"7",[x[1:6] for x in grup([e for e in d["o"] if e["licenseId"]=="LIS-7"],False)])
