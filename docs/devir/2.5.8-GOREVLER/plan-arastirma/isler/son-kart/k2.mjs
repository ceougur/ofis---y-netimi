process.argv[1]="k2"; const { s, side, p, api, w } = await import("./k1.mjs");
const N={}; const ode=(x,m,g)=>api.post(w(`plans/${x.id}/entries`),{kind:"in",amount:String(m),date:g,method:"cash",similarOk:true,cashForce:true});
const pick=o=>Object.fromEntries(Object.entries(o||{}).filter(([k,v])=>/paid|open|remain|state|settle|status|netted/i.test(k)&&typeof v!=="object"));
const oku=async(x,ad)=>{const y=await p.ok("k",api.get(w(`plans/${x.id}`))),c=await p.ok("c",api.get(w(`accounts/${x.a}`))),f=await p.ok("f",api.get(w(`invoices/${x.f}`)));
 const l=await p.ok("l",api.get(w(`invoices?tab=all&limit=200&account=${x.a}`))); const r=(l.invoices||[]).find(z=>z.id===x.f);
 const lo=await p.ok("l",api.get(w(`invoices?tab=all&status=issued&pay=open&limit=200&account=${x.a}`)));
 const af=await p.rapor("acik-faturalar",`account=${x.a}`), ya=await p.rapor("alacak-yaslandirma"), mu=await p.rapor("cari-listesi");
 const du=await p.ok("d",api.get(w("dues"))); const v=du.items.filter(i=>JSON.stringify(i).includes(x.a)||JSON.stringify(i).includes(x.id)).map(i=>`${i.date||i.dueDate}:${i.amount}`).join(",");
 const t=(await p.ok("wa",api.post(w("whatsapp/targets"),{ids:[x.a]}))).recipients[0];
 console.log(`\n[${x.t}] ${ad}\n  KART Toplam ${y.totals.total} Tahsil ${y.totals.paid} AlacakYaz ${y.totals.nettedNote} Kalan ${y.totals.remaining} (${y.state}) | CARİ ${c.totals.balance} gecikmiş ${c.totals.overdueDebt}\n  FATURA kart ${JSON.stringify(pick(f))}\n  LİSTE satırı ${JSON.stringify(pick(r))} | liste özeti ${JSON.stringify(l.totals||l.summary||{}).slice(0,300)} | "Açık" süzgecinde ${lo.invoices.some(z=>z.id===x.f)?"VAR":"yok"}\n  AÇIK FATURALAR raporu: ${JSON.stringify(af.rows)} ${JSON.stringify(af.summary)}\n  YAŞLANDIRMA: ${JSON.stringify(ya.rows.filter(q=>q.some(h=>String(h).includes(x.t))))}\n  VADE TAKİP: ${v||"—"} | HATIRLATMA ${t?.overdue?.amount} bakiye ${t?.balance}`);
 return f; };
const L=[];
for(const [t,ek] of [["TAKSITLI",null],["PESINATLI",3000]]) { const a=await p.cari(t); const f=(await p.fatura(a,"2026-11-05",40,{cash:ek?[{amount:String(ek),method:"cash"}]:[],rest:"installments",installments:{count:6,firstDue:"2026-12-20",everyMonths:1}})).id; const id=(await p.ok("f",api.get(w(`invoices/${f}`)))).planId; L.push({t,a,f,id}); }
s.gun("2026-12-08"); const x=L[0]; await ode(x,2000,"2026-12-08"); 
let r=await api.post(w(`accounts/${x.a}/entries`),{kind:"credit",amount:"1200",date:"2026-12-08",note:"pazarlık indirimi",reason:"discount"}); console.log("Alacak Yaz",r.status,JSON.stringify(r.data).slice(0,200)); await oku(x,"1. taksit ödendi + 1.200 indirim");
r=await api.post(w(`accounts/${x.a}/entries`),{kind:"credit",amount:"100",date:"2026-12-08",note:"bağlı indirim",reason:"discount",invoiceId:x.f}); console.log("faturaya bağlı Alacak Yaz",r.status,JSON.stringify(r.data).slice(0,300)); if(r.status<300){ console.log(JSON.stringify(r.data)); }
r=await api.post(w(`accounts/${x.a}/entries`),{kind:"in",method:"cash",amount:"100",date:"2026-12-08",invoiceId:x.f}); console.log("Tahsilat + Kapatılacak Fatura",r.status,JSON.stringify(r.data).slice(0,300));
s.gun("2027-05-25"); r=await ode(x,8800,"2027-05-25"); console.log("8.800",r.status,r.data?.error||""); await oku(x,"kalan 8.800 de alındı (borç bitti)");
r=await api.get(w(`invoices/${x.f}/offsets`)); console.log("mahsup adayları",r.status,JSON.stringify(r.data).slice(0,300));
const c=await p.ok("c",api.get(w(`accounts/${x.a}`))); const e=c.ledger.find(z=>z.credit===1200); console.log(JSON.stringify(e).slice(0,300));
r=await api.post(w(`invoices/${x.f}/offsets`),{counterType:"entry",counterId:e.id,amount:"1200",date:"2027-05-25"}); console.log("Mahsup Et",r.status,r.data?.error);
r=await api.post(w(`plans/${x.id}/close`),{}); console.log("Kartı Kapat",r.status,r.data?.error||""); await oku(x,"Kartı Kapat denendi");
console.log("Mutabakat",(await p.ok("m",api.get(w("ledger/integrity")))).ok);
side.server.close(); process.exit(0);
