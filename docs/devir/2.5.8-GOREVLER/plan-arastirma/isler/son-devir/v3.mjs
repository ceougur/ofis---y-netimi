// V3: Devri Yenile Aralık KDV'sini değiştirir; Ocak mahsubu eskir. KDV Özeti ↔ Bilanço nedenleri. node v3.mjs <ağaç> <artis|azalis>
process.env.HUKUK_LICENSE_URL="http://127.0.0.1:9";
const [agac]=process.argv.slice(2);const R=agac+"/test/fixtures/";const {islemler,saat}=await import(R+"para-254-ortak.mjs");const {boot}=await import(`${agac}/test/banka-210-ortak.mjs`);const {createLogger}=await import(`${agac}/server/lib/logger.mjs`);
const {devret}=await import(R+"ikiz-255-ortak.mjs");const {yenileBaslat,bitir}=await import(R+"d4c2-yenile-ortak.mjs");const {at}=await import(R+"devir-d4b2-ortak.mjs");const j=JSON.stringify;
const bos={cash:[],cheques:[],endorse:[],rest:"open"};
for(const mod of ["artis","azalis"]){const s=saat("2026-12-10");const side=await boot({log:createLogger("silent"),now:s.now});const company=(await side.api.post("/api/companies",{name:"Deneme"})).data.company.id;const p=islemler(side.api,company);
 const A=await p.cari("Müşteri"),B=await p.cari("Tedarikçi","supplier");let n=0;
 const f=async(q,kind,C,gun,tutar)=>(await q.ok(kind+gun,q.api.post(q.w("invoices"),{kind,accountId:C,issueDate:gun,...(kind==="purchase"?{number:"T"+(n+=1)}:{}),lines:[{name:"Hizmet",qty:1,unitPrice:tutar,discountRate:0,vatRate:20}],payment:bos,force:true,cashForce:true}))).id;
 const mahsup=(q,ay)=>q.ok("mahsup "+ay,q.api.post(q.w("tax/vat-offset"),{month:ay}));
 await f(p,"sale",A,"2026-12-05",1000);const pa=await f(p,"purchase",B,"2026-12-06",5000);const pb=await f(p,"purchase",B,"2026-12-07",1600);
 s.gun("2027-01-05");const m12=(await mahsup(p,"2026-12")).offset.id;await devret(side.api,company,"2026-12-31");
 s.gun("2027-01-15");await f(p,"sale",A,"2027-01-15",15000);s.gun("2027-02-03");await mahsup(p,"2027-01");
 const oku=async ad=>{const b=(await p.ok("bilanço",p.api.get(at("/api/workspace/financial-statements/balance-sheet?date=2027-01-31",company))));const k=await p.rapor("kdv-ozeti","from=2027-01-01&to=2027-01-31");
  const l=(await p.api.get(p.w("tax/vat-offsets"))).data;console.log(mod,ad,"191",await p.hesap("191")/100,"190",await p.hesap("190")/100,"391",await p.hesap("391")/100,"360",await p.hesap("360")/100);
  const bul=o=>{const out=[];const y=v=>{if(Array.isArray(v))v.forEach(y);else if(v&&typeof v==="object"){if(v.id&&v.title&&(v.items||v.text))out.push(v.title+": "+j(v.items||[]));Object.values(v).forEach(y);}};y(o);return [...new Set(out)];};
  console.log("   Bilanço anahtarları",Object.keys(b).join(","),"\n   Kesin Değil:",j(b.kesinDegil).slice(0,1500));console.log("   KDV Özeti",Object.keys(k).join(","),j(k.rows).slice(0,500),"\n   özet",j(k.summary).slice(0,700),"\n   not",j(k.notes||k.note||k.warnings||"").slice(0,1200));};
 await oku("Yenile'den önce");
 s.gun("2027-02-05");const job=await yenileBaslat(side.api,company);const os=u=>`${at(u,company)}&hofArchive=2026&yenile=${job.id}`;const q=islemler(side.api,company,os);
 await q.ok("mahsubu geri al",side.api.post(q.w(`tax/vat-offset/${m12}/reverse`),{}));await q.ok("kilit",side.api.put(os("/api/admin/period-lock"),{lockedUntil:"2026-11-30",force:true}));
 if(mod==="artis")await f(q,"purchase",B,"2026-12-20",1600);else await q.ok("iptal",side.api.post(q.w(`invoices/${pb}/cancel`),{reason:"x",force:true,cashForce:true,stockForce:true}));
 await mahsup(q,"2026-12");const b=await bitir(side.api,job);console.log(mod,"Bitir",b.state,(b.nedenler||[]).filter(x=>!x.ozet).map(x=>x.neOldu).join("|").slice(0,600));
 await oku("Yenile'den sonra");
 console.log("   vat-offset kimlikleri",j(((await p.api.get(p.w("ledger"))).data.entries||[]).filter(e=>String(e.id).includes("vat-offset")).map(e=>[e.id.slice(0,24),e.date])).slice(0,200));
 if(process.argv[3]==="subat"){s.gun("2027-02-15");await f(p,"sale",A,"2027-02-15",5000);s.gun("2027-03-03");await mahsup(p,"2027-02");console.log("   ŞUBAT mahsubundan sonra (Ocak yenilenmeden) 190",await p.hesap("190")/100,"360",await p.hesap("360")/100,"doğrusu",mod==="artis"?"190 0, 360 -2560":"190 0, 360 -3200");}
 else{const l=(await p.ok("m",p.api.get(p.w("tax/vat-offset?month=2027-01"))));const o=(l.offsets||l.list||[]).find(x=>x.month==="2027-01"&&x.status==="active");console.log("   mahsup listesi satırı",j(o).slice(0,500));const r=await p.api.post(p.w(`tax/vat-offset/${o?.id}/reverse`),{});await mahsup(p,"2027-01");console.log("   ÇARE geri al",r.status);await oku("çareden sonra");}
await side.server.close();}
process.exit(0);
