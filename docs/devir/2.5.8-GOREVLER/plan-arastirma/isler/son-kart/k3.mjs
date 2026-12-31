process.argv[1]="k3"; const { s, side, p:p0, api } = await import("./k1.mjs");
const { takas } = await import(`${process.argv[2]}/test/fixtures/devir-d4b2-ortak.mjs`); const { islemler } = await import(`${process.argv[2]}/test/fixtures/para-254-ortak.mjs`);
const S={}; S.devirli=islemler(api,(await api.post("/api/companies",{name:"devirli"})).data.company.id); S.ikiz=islemler(api,"sirket-001"); const O={devirli:{},ikiz:{}};
const g=()=>s.now().toISOString().slice(0,10);
const oku=async(p,x,ad)=>{const c=await p.ok("c",api.get(p.w(`accounts/${x.a}`))); const k=[]; for(const q of c.plans||[]){const y=await p.ok("k",api.get(p.w(`plans/${q.id}`))); k.push(`${y.name}[${y.status}/${y.state}] T${y.totals.total} tahsil ${y.totals.paid} kalan ${y.totals.remaining} {${y.items.map(i=>`${i.dueDate.slice(5)} ${i.amount}:${i.remaining}`).join(" ")}}`);} const t=(await p.ok("wa",api.post(p.w("whatsapp/targets"),{ids:[x.a]}))).recipients[0]; console.log(`   ${ad}: cari ${c.totals.balance} gecikmiş ${c.totals.overdueDebt} hatırlatma ${t.overdue.amount} | ${k.join(" || ")}`); return c;};
s.gun("2026-11-05");
for(const [ad,p] of Object.entries(S)) for(const t of ["MB","YB","FT"]){ const a=await p.cari(t); let id; if(t==="FT"){const f=await p.fatura(a,"2026-11-05",40,{cash:[],rest:"installments",installments:{count:6,firstDue:"2026-11-20",everyMonths:1}}); id=(await p.ok("f",api.get(p.w(`invoices/${f.id}`)))).planId;} else { if(t==="MB") await p.kayit(a,"debt",12000,"2026-11-05"); id=await p.kart(a,"2026-11-05",12000,6,"2026-11-20",t==="MB"); } O[ad][t]={a,id}; }
s.gun("2026-12-08"); for(const [ad,p] of Object.entries(S)) for(const x of Object.values(O[ad])) await p.ok("öde",api.post(p.w(`plans/${x.id}/entries`),{kind:"in",amount:"4000",date:g(),method:"cash"}));
s.gun("2026-12-20"); for(const [ad,p] of Object.entries(S)) for(const [t,x] of Object.entries(O[ad])){ const r=await api.put(p.w(`plans/${x.id}`),{status:"closed"}); console.log(ad,t,"Kartı Kapat",r.status,r.data?.error||""); await oku(p,x,"kapandı"); }
s.gun("2027-01-05"); await takas(api,{company:S.devirli.company});
s.gun("2027-01-12");
for(const [ad,p] of Object.entries(S)) for(const [t,x] of Object.entries(O[ad])){ console.log(`== ${ad} ${t} Ocak`); await oku(p,x,"başta");
 let r=await api.put(p.w(`plans/${x.id}`),{status:"active"}); console.log("   Yeniden Aç",r.status,r.data?.error||"");
 if(r.status===200){ r=await api.post(p.w(`plans/${x.id}/distribute`),{count:"4",firstDue:"2027-02-20",mode:"auto",everyMonths:1}); console.log("   Otomatik Dağıt",r.status,r.data?.error||""); await oku(p,x,"yeniden bölündü"); continue; }
 for(const cb of [true,false]){ r=await api.post(p.w("plans"),{name:cb?"Yeni-Mevcut":"Yeni-YeniBorc",registeredOn:g(),total:"8000",accountId:x.a,mode:"auto",count:"4",firstDue:"2027-02-20",coversBalance:cb}); console.log(`   + Taksit Planı ${cb?"Carinin Mevcut Borcu":"Yeni Borç"} 8.000:`,r.status,r.data?.error||""); if(r.status<300){ await oku(p,x,"yeni kart"); const id=r.data.id??r.data.plan.id; const d=await api.del(p.w(`plans/${id}`)); console.log("   (yeni kart silindi)",d.status,d.data?.error||""); } }
 // çare denemesi: Alacak Yaz + Yeni Borç kart; tahsilat cariden
 r=await api.post(p.w(`accounts/${x.a}/entries`),{kind:"in",amount:"2000",date:g(),method:"cash",similarOk:true}); console.log("   cariden + Tahsilat 2.000",r.status); await oku(p,x,"2.000 alındı");
 r=await api.post(p.w(`accounts/${x.a}/entries`),{kind:"credit",reason:"discount",amount:"6000",date:g(),note:"yeni karta aktarıldı",similarOk:true}); console.log("   Alacak Yaz 6.000",r.status,r.data?.error||""); r=await api.post(p.w("plans"),{name:"Yeni2",registeredOn:g(),total:"6000",accountId:x.a,mode:"auto",count:"4",firstDue:"2027-02-20",coversBalance:false}); console.log("   Yeni Borç 6.000",r.status,r.data?.error||""); await oku(p,x,"Alacak Yaz + Yeni Borç kartı");
}
for(const [ad,p] of Object.entries(S)) console.log(ad,"Mutabakat",(await p.ok("m",api.get(p.w("ledger/integrity")))).ok);
side.server.close(); process.exit(0);
