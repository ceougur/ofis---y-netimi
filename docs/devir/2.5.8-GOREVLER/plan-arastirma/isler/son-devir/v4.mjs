// V4: Mahsup Et'in kesilen kısmı — bütün ekranlar yan yana. Hücreler: kilitsiz mahsup / kilitli mahsup / devirli mahsup / mahsupsuz ikiz (eski alış durmadan, 400 ödeme). node v4.mjs <ağaç>
process.env.HUKUK_LICENSE_URL="http://127.0.0.1:9";
const [agac]=process.argv.slice(2);const {islemler,saat}=await import(`${agac}/test/fixtures/para-254-ortak.mjs`);const {boot}=await import(`${agac}/test/banka-210-ortak.mjs`);const {createLogger}=await import(`${agac}/server/lib/logger.mjs`);
const {devret}=await import(`${agac}/test/fixtures/ikiz-255-ortak.mjs`);const j=JSON.stringify;
for(const mod of (process.argv[4]||"kilitsiz,kilitli,sonradan-devir,kilitli-satış,ikiz-ödeme").split(",")){const s=saat("2026-12-05");const side=await boot({log:createLogger("silent"),now:s.now});const company=(await side.api.post("/api/companies",{name:"Deneme"})).data.company.id;const p=islemler(side.api,company);
 const C=await p.cari("Bir");let a;
 await p.fatura(C,"2026-12-05",1,{rest:"open"},{fiyat:400,vade:"2026-12-20"});s.gun("2026-12-10");a=await p.fatura(C,"2026-12-10",1,{rest:"open"},{kind:"purchase",fiyat:400,vade:"2026-12-20"});
 s.gun("2027-01-05");if(mod.startsWith("kilitli")||mod==="ikiz-ödeme")await p.kilit("2026-12-31");if(mod==="devirli")await devret(side.api,company,"2026-12-31");
 s.gun("2027-01-10");if(mod==="kilitli-satış"){const ff=await p.fatura(C,"2027-01-10",1,{rest:"open"},{kind:"purchase",fiyat:1000,vade:"2027-02-20"});const es=(await p.ok("l",p.api.get(p.w(`invoices?tab=all&status=issued&side=sale&account=${C}`)))).invoices[0];await p.mahsup(ff.id,"invoice",es.id,400,"2027-01-10");}
 const f=mod==="kilitli-satış"?null:await p.fatura(C,"2027-01-10",1,{rest:"open"},{fiyat:mod==="ikiz-ödeme"?600:1000,vade:"2027-02-20"});
 if(mod==="kilitli-satış");else if(mod==="ikiz-ödeme")await p.kayit(C,"out",400,"2027-01-10");
 else {let ct="invoice",id=a.id;if(mod==="devirli"){const r=await p.api.get(p.w(`invoices/${f.id}/offset-candidates`));const c=(r.data?.candidates||r.data?.items||[]);console.log("  devirli mahsup adayları",r.status,j(r.data).slice(0,300));
   const e=await p.api.get(p.w("accounts/"+C));console.log("  hareketler",j((e.data.ledger||[]).map(x=>[x.id?.slice(0,40)||x.entryId?.slice(0,40),x.note,x.debit,x.credit])).slice(0,500));const y=(e.data.ledger||[]).find(x=>/Alış/.test(x.note||""));if(!y){console.log("  devirde satır yok → mahsup yapılamaz");await side.server.close();continue;}ct="entry";id=y.id||y.entryId;}
  const r=await p.api.post(p.w(`invoices/${f.id}/offsets`),{counterType:ct,counterId:id,amount:"400",date:"2027-01-10"});if(r.status>=300){console.log("  mahsup",r.status,r.error);await side.server.close();continue;}}
 if(mod==="sonradan-devir"){s.gun("2027-01-12");await devret(side.api,company,"2026-12-31");}
 for(const g of ["2027-01-13","2027-01-25","2027-03-01"]){s.gun(g);const o=await p.oku(C);const w=(await p.api.get(p.w("overview/vade-takip?from=2026-01-01&to=2028-12-31"))).data;const x=await p.rapor("alacak-yaslandirma",`account=${C}`);const na=(await p.api.get(p.w("overview/nakit-akisi?from=2026-01-01&to=2028-12-31"))).data;const d=(await p.api.get(p.w("dues"))).data;const l=(await p.api.get(p.w("accounts?limit=50"))).data.accounts.find(q=>q.id===C);
  const wa=(await p.ok("cari",p.api.get(p.w("accounts/"+C)))).totals;const ov=(await p.api.get(p.w("overview"))).data;
  console.log(mod,g,"\n   kart bakiye",o.bakiye/100,"gecikmiş",o.gecikmis,"· Cari Listesi gecikmiş",l.overdueDebt??l.overdue,"· WhatsApp hatırlatma tutarı",wa.reminderDebt,"\n   Vade Takip",(w.rows||[]).map(q=>`${q.direction} ${q.date} ${q.amount} ${q.state} ${q.label}`).join(" | ")||"yok","\n   Zil/Takvim",(d.items||[]).map(q=>`${q.source} ${q.dueDate} ${q.amount} ${q.state} ${q.label}`).join(" | ")||"yok","\n   Yaşlandırma",j(x.rows.map(r=>r.slice(1))),"\n   Nakit Akışı",(na.overdue||[]).concat(na.rows||[]).map(q=>`${q.date} ${q.label} ${q.amount}`).join(" | ").slice(0,300),"\n   Ana sayfa",j(ov.counts||ov.cards||{}).slice(0,10),j(ov).match(/"overdue[^,}]*/g)?.slice(0,6)?.join(" "));}
 if(process.argv[3])console.log(j((await p.rapor("alacak-yaslandirma")).headers));
 await p.mutabakat(mod);await side.server.close();}
process.exit(0);
