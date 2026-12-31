process.argv[1]="k1b"; const { s, side, p, api, w } = await import("./k1.mjs");
const { takas } = await import(`${process.argv[2]}/test/fixtures/devir-d4b2-ortak.mjs`); const { islemler } = await import(`${process.argv[2]}/test/fixtures/para-254-ortak.mjs`);
const S = {}; S.devirli = islemler(api, (await api.post("/api/companies", { name: "devirli" })).data.company.id); S.ikiz = islemler(api, "sirket-001");
const gun=()=>s.now().toISOString().slice(0,10); const O={devirli:{},ikiz:{}};
const oku=async(p,x,ad)=>{const y=await p.ok("k",p.api.get(p.w(`plans/${x.id}`))),c=await p.ok("c",p.api.get(p.w(`accounts/${x.a}`))),l=await p.ok("l",p.api.get(p.w(`plans?limit=200&status=active`))); const r=(l.plans||l.rows||l.items||[]).find(z=>z.id===x.id); const o=(c.plans||[]).find(z=>z.id===x.id)||{}; console.log(`${ad}: pencere T${y.totals.total}/Tahsil ${y.totals.paid}/Kalan ${y.totals.remaining} | liste ${r?.totals?.paid}/${r?.totals?.remaining} | cari kartında ${o.totals?.paid??o.paid}/${o.totals?.remaining??o.remaining} | cari ${c.totals.balance} gecikmiş ${c.totals.overdueDebt} | ${y.items.map(i=>`${i.amount}:${i.remaining}`).join(" ")}${Math.abs(y.totals.remaining-c.totals.balance)>.001?"  <<FARK":""}`);};
const ode=(p,x,m)=>p.ok("öde",p.api.post(p.w(`plans/${x.id}/entries`),{kind:"in",amount:String(m),date:gun(),method:"cash",similarOk:true,cashForce:true}));
s.gun("2026-11-05");
for(const [ad,p] of Object.entries(S)) for(const t of ["FT","YB","MB"]){ const a=await p.cari(`${t}`); let id; if(t==="FT"){const f=await p.fatura(a,"2026-11-05",40,{cash:[],rest:"installments",installments:{count:6,firstDue:"2026-12-20",everyMonths:1}}); id=(await p.ok("f",p.api.get(p.w(`invoices/${f.id}`)))).planId;} else { if(t==="MB") await p.kayit(a,"debt",12000,"2026-11-05"); id=await p.kart(a,"2026-11-05",12000,6,"2026-12-20",t==="MB"); } O[ad][t]={a,id}; }
s.gun("2026-12-08");
for(const [ad,p] of Object.entries(S)) for(const [t,x] of Object.entries(O[ad])){ await ode(p,x,4000); const k=await p.ok("k",p.api.get(p.w(`plans/${x.id}`)));
 // taksitleri 1.000'e indir (3. ve sonrası)
 for(const i of k.items.slice(2)) await p.ok("put",p.api.put(p.w(`plans/${x.id}/items/${i.id}`),{amount:"500"})); await oku(p,x,`${ad} ${t} son 4 taksit 500'e indi`); await ode(p,x,3000); await oku(p,x,`${ad} ${t} +3.000 (7.000 alındı)`); }
if(process.argv[3]!=="devirsiz"){ s.gun("2027-01-05"); await takas(api,{company:S.devirli.company}); }
for(const [ad,p] of Object.entries(S)) for(const [t,x] of Object.entries(O[ad])) await oku(p,x,`${ad} ${t} devirden sonra`);
s.gun("2027-01-10");
for(const [ad,p] of Object.entries(S)) for(const [t,x] of Object.entries(O[ad])){ await ode(p,x,1000); await oku(p,x,`${ad} ${t} Ocak +1.000 (8.000 alındı)`); }
s.gun("2027-01-11");
for(const [ad,p] of Object.entries(S)) for(const [t,x] of Object.entries(O[ad])){ const r=await p.api.post(p.w(`plans/${x.id}/distribute`),{count:"4",firstDue:"2027-02-20",mode:"auto",everyMonths:1}); console.log(r.status,r.data?.error||""); await oku(p,x,`${ad} ${t} Otomatik Dağıt 4`); }
for(const [ad,p] of Object.entries(S)) console.log(ad,"Mutabakat",(await p.ok("m",p.api.get(p.w("ledger/integrity")))).ok);
side.server.close(); process.exit(0);
