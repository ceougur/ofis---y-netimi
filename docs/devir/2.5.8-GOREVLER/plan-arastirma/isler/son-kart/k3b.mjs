process.argv[1]="k3b"; const { s, side, api } = await import("./k1.mjs"); const A=process.argv[2];
const { takas } = await import(`${A}/test/fixtures/devir-d4b2-ortak.mjs`); const { islemler } = await import(`${A}/test/fixtures/para-254-ortak.mjs`); const Y=await import(`${A}/test/fixtures/d4c2-yenile-ortak.mjs`);
const p=islemler(api,(await api.post("/api/companies",{name:"devirli"})).data.company.id); const O={}; const g=()=>s.now().toISOString().slice(0,10);
const oku=async ad=>{for(const [t,x] of Object.entries(O)){const c=await p.ok("c",api.get(p.w(`accounts/${x.a}`))),y=await p.ok("k",api.get(p.w(`plans/${x.id}`))); console.log(`${ad} ${t}: cari ${c.totals.balance} gecikmiş ${c.totals.overdueDebt} ${y.status} T${y.totals.total} tahsil ${y.totals.paid} kalan ${y.totals.remaining} {${y.items.map(i=>`${i.dueDate.slice(2)} ${i.amount}:${i.remaining}`).join(" ")}}`);} };
s.gun("2026-11-05"); for(const t of ["MB","YB"]){ const a=await p.cari(t); if(t==="MB") await p.kayit(a,"debt",12000,"2026-11-05"); O[t]={a,id:await p.kart(a,"2026-11-05",12000,6,"2026-11-20",t==="MB")}; }
s.gun("2026-12-08"); for(const x of Object.values(O)) await p.karttan(x.a,4000,"2026-12-08",x.id);
s.gun("2026-12-20"); for(const x of Object.values(O)) await p.ok("kapat",api.put(p.w(`plans/${x.id}`),{status:"closed"}));
s.gun("2027-01-05"); await takas(api,{company:p.company}); s.gun("2027-01-12");
for(const x of Object.values(O)){ const r=await api.put(p.w(`plans/${x.id}`),{status:"active"}); console.log("aç",r.status); await p.ok("dağıt",api.post(p.w(`plans/${x.id}/distribute`),{count:"4",firstDue:"2027-02-20",mode:"auto",everyMonths:1})); await p.karttan(x.a,1000,g(),x.id); } await oku("yeniden bölündü + 1.000");
const job=await Y.yenileBaslat(api,p.company); const son=await Y.bitir(api,job); console.log("Devri Yenile",son.state,JSON.stringify(son.nedenler||son.error||"").slice(0,900)); await oku("Devri Yenile sonrası");
console.log("Mutabakat",(await p.ok("m",api.get(p.w("ledger/integrity")))).ok); side.server.close(); process.exit(0);
