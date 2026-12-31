const [agac] = process.argv.slice(2); const { boot } = await import(`${agac}/test/banka-210-ortak.mjs`); const { islemler, saat } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`); const { createLogger } = await import(`${agac}/server/lib/logger.mjs`);
const s = saat("2026-11-05"); const side = await boot({ log: createLogger("silent"), now: s.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } }); const p = islemler(side.api, "sirket-001"), api = side.api, w = p.w;
let nn=0;
async function yeni(t, count){ const a = await p.cari(`${t}${++nn}`); let id,fid; if (t[0] === "F") { const f = await p.fatura(a, "2026-11-05", 40, { cash: [], rest: "installments", installments: { count, firstDue: "2026-12-20", everyMonths: 1 } }); fid=f.id; id = (await p.ok("f", api.get(w(`invoices/${f.id}`)))).planId; } else if (t[0]==="M") { await p.kayit(a,"debt",12000,"2026-11-05"); id=await p.kart(a,"2026-11-05",12000,count,"2026-12-20",true);} else id = await p.kart(a, "2026-11-05", 12000, count, "2026-12-20", false); return {t,a,id,fid}; }
const ode = (x, m, g, ek={}) => p.ok("öde", api.post(w(`plans/${x.id}/entries`), { kind: "in", amount: String(m), date: g, method: "cash", ...ek }));
const sil = async (x,n)=>{const k=await p.ok("k",api.get(w(`plans/${x.id}`))); for(const i of k.items.slice(-n)) await p.ok("sil",api.del(w(`plans/${x.id}/items/${i.id}`)));};
const yaz = async (x,ad)=>{ const y=await p.ok("k",api.get(w(`plans/${x.id}`))), c=await p.ok("c",api.get(w(`accounts/${x.a}`))); let f=""; if(x.fid){const i=await p.ok("f",api.get(w(`invoices/${x.fid}`))); f=` fatura kalan ${i.remaining??i.open??JSON.stringify(i.totals)} ödendi ${i.paid}`;}
 console.log(`${x.t} ${ad}: Toplam ${y.totals.total} Tahsil ${y.totals.paid} Kalan ${y.totals.remaining} cari ${c.totals.balance} gecikmiş ${c.totals.overdueDebt}${f} | ${y.items.map(i=>`${i.dueDate} ${i.amount}:${i.remaining}`).join(" ")}${y.totals.remaining!==c.totals.balance?"  <<FARK":""}`); return y; };
export { s, side, p, api, w, yeni, ode, sil, yaz };
if (process.argv[1].endsWith("k1.mjs")) {
s.gun("2026-12-08");
for (const t of ["FT","YB","MB"]) {
 let x=await yeni(t,6); s.gun("2026-12-08"); 
 await ode(x,2000,"2026-12-08"); await yaz(x,"1. ödeme"); await sil(x,5); await yaz(x,"5 sil"); await ode(x,2000,"2026-12-10".replace("10","08")); const y=await yaz(x,"2. ödeme"); if(t==="FT") console.log(JSON.stringify(y).slice(0,3500));
 x=await yeni(t,6); await sil(x,5); await yaz(x,"ödemesiz 5 sil"); await ode(x,2000,"2026-12-08"); await yaz(x,"+2000"); await ode(x,1000,"2026-12-08"); await yaz(x,"+1000"); await ode(x,3000,"2026-12-08"); await yaz(x,"+3000");
 x=await yeni(t,6); await ode(x,4000,"2026-12-08"); await sil(x,4); await yaz(x,"4000 ödendi 4 sil"); await ode(x,1000,"2026-12-08"); await yaz(x,"+1000");
 x=await yeni(t,6); await sil(x,4); await ode(x,2000,"2026-12-08"); await ode(x,2000,"2026-12-08"); await yaz(x,"4 sil +2000+2000"); await ode(x,2000,"2026-12-08"); await yaz(x,"+2000");
 x=await yeni(t,2); await sil(x,1); await ode(x,6000,"2026-12-08"); await yaz(x,"2 taksit 1 sil +6000"); await ode(x,1000,"2026-12-08"); await yaz(x,"+1000");
 x=await yeni(t,6); await sil(x,6); await yaz(x,"6 sil"); 
}
console.log("Mutabakat",(await p.ok("m",api.get(w("ledger/integrity")))).ok); side.server.close(); process.exit(0);
}
