# Bağımsız kâhin: karar metninden (K2-K6, K8) yazıldı; ürün kodunu çağırmaz. Rastgele veri üretir, beklenen satırları yazar.
import random, json, sys, calendar
from datetime import datetime, timedelta, date, timezone
IST=timezone(timedelta(hours=3)); r=random.Random(int(sys.argv[1]))
G={"license.stop_sent","check.unknown","license.rejected","license.not_found","trial.repeated"}; T=sorted(G)+["license.extended","trial.started","operator.login","license.created","license.deleted"]
def iki(d):
    y,m=(d.year,d.month+2) if d.month<11 else (d.year+1,d.month-10)
    return date(y,m,min(d.day,calendar.monthrange(y,m)[1]))
gun=lambda t:t.astimezone(IST).date()
iso=lambda t:t.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.")+"%03dZ"%(t.microsecond//1000)
out=[]
for k in range(400):
    now=datetime(r.choice([2026,2027,2028]),r.randint(1,12),1,tzinfo=IST)+timedelta(days=r.choice([0,26,27,28,29,30,r.randint(0,30)]),seconds=r.choice([0,1,86399,r.randint(0,86399)]))
    ev=[]
    for i in range(r.randint(0,40)):
        t=now-timedelta(days=r.choice([r.randint(0,20),r.randint(50,70),r.randint(0,130)]),seconds=r.choice([0,r.randint(0,86399)]))
        ty=r.choice(T); e={"id":i,"at":iso(t),"type":ty,"machine":r.choice([None,"a","b"]),"licenseId":r.choice([None,"L1","L2"]),"detail":r.choice([None,{},{"reason":"blocked"},{"reason":"expired"}])}
        ev.append((t,e))
    ev.sort(key=lambda x:x[0],reverse=True)
    def beklenen(pen):
        # eskiden yeniye yürü
        gr=[];son={}
        for idx in range(len(ev)-1,-1,-1):
            t,e=ev[idx]; key=None
            if e["type"] in G and e["machine"]: key=(e["type"],e["machine"],e["licenseId"],(e["detail"] or {}).get("reason"))
            if key and key in son and (gun(t)-gun(son[key][-1][0])).days<=7: son[key].append((t,e))
            else:
                g=[(t,e)]; gr.append(g)
                if key: son[key]=g
        s=[]
        for g in gr:
            kal=[x for x in g if not(pen and gun(now)>=iki(gun(x[0])))]
            if kal: s.append((kal[0][0],[sorted([x[1]["id"] for x in kal]),kal[0][1]["at"],kal[-1][1]["at"],len(kal)<len(g)]))
        s.sort(key=lambda x:x[0],reverse=True); return [x[1] for x in s]
    ins=[]
    for i in range(12):
        b=now-timedelta(days=r.choice([0,r.randint(55,66)]),seconds=r.randint(0,86399)); f=lambda:r.choice(["",""," ","",None,"x"])
        it={"machine":str(i),"state":r.choice(["trial_expired"]*6+["blocked","licensed","none"]),"officeName":f(),"contact":r.choice(["",None]),"phone":f(),"email":"","note":r.choice(["","","Kişisel bilgiler silindi (KVKK) · 01.10.2026","Kişisel bilgiler silindi (KVKK) · 01.10.2026 arandı","n"]),"trial":r.choice([{"expiresAt":iso(b)}]*5+[None])}
        n=it["note"]; giz=it["state"]=="trial_expired" and not any((it[a] or "").strip() for a in("officeName","contact","phone","email")) and (n=="" or n.endswith("01.10.2026")) and bool(it["trial"]) and gun(now)>=iki(gun(b))
        ins.append([it,giz])
    out.append({"now":iso(now),"ev":[e for _,e in ev],"pen":beklenen(True),"tam":beklenen(False),"ins":ins})
json.dump(out,sys.stdout)
