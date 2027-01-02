# dz-uret.py <tohum> <cari> <çıktı>: güncelleme gününün dar üreteci — 1-3 borç/fatura, 1-2 Mevcut Borç kartı (tutarı bir borca, toplama ya da serbest), sonra iade / fatura düzeltme / para / karttan para
import json,random,sys
from datetime import date,timedelta
r=random.Random(int(sys.argv[1])); N=int(sys.argv[2]); g=lambda n:(date(2026,9,5)+timedelta(days=n)).isoformat(); out=[]
for c in range(N):
    ops=[]; n=0; borc=[]; kart=[]; k=0
    def ek(tip,**e):
        global k_
        ops.append(dict(gun=g(n),tip=tip,k=len(ops),**e)); return len(ops)-1
    for _ in range(r.choice([1,2,2,3])):
        t=100*r.randint(2,12); tip=r.choice(["fatura","fatura","borc"]); borc.append((ek(tip,tutar=t,vade=g(n+r.randint(10,90))),tip,t)); n+=r.randint(1,8)
    for _ in range(r.choice([1,1,2])):
        kalan=sum(b[2] for b in borc)-sum(x[1] for x in kart)
        if kalan<200: break
        m=r.choice(["tek","tek","hepsi","serbest"]); t=min(kalan,r.choice(borc)[2] if m=="tek" else kalan if m=="hepsi" else 100*r.randint(2,max(2,kalan//100)))
        a=r.choice([2,3]); p=50*(t//a//50); ilk=r.randint(5,35)
        kart.append((ek("mevcut",toplam=t,taksitler=[[g(n+ilk+30*i),t-p*(a-1) if i==a-1 else p] for i in range(a)]),t)); n+=r.randint(1,10)
    fat=[b for b in borc if b[1]=="fatura"]
    for _ in range(r.choice([1,2,2,3])):
        tip=r.choice(["iade","iade","iade","fatDuzelt","para","karttan","borcDuzelt"])
        if tip in("iade","fatDuzelt"):
            if not fat: continue
            f=r.choice(fat); ek(tip,hedef=f[0],tutar=100*r.randint(1,max(1,f[2]//100-(1 if tip=="fatDuzelt" else 0))))
        elif tip=="borcDuzelt":
            b=[b for b in borc if b[1]=="borc"]
            if not b: continue
            f=r.choice(b); ek(tip,hedef=f[0],tutar=100*r.randint(1,f[2]//100))
        elif tip=="para": ek("para",tutar=50*r.randint(1,10))
        else: ek("karttan",hedef=r.choice(kart)[0],tutar=50*r.randint(1,6))
        n+=r.randint(1,10)
    out.append(ops)
json.dump(out,open(sys.argv[3],"w"))
