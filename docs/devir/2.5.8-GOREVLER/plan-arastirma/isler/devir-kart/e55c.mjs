// ekranın süzgeci: item.open > 0.004 && !planId (client/assets/hof-accounts.js openInvoiceOptions). Kart önce / tahsilat önce sıraları.
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const kok = process.argv[2]; const X = await import(`${kok}/test/fixtures/ikiz-255-ortak.mjs`); const { fatura, borcKarti, elle, kos, g, once, supheli } = X; const j = x => JSON.stringify(x);
const ekran = async (p, o) => { const r = await p.ok("s", p.api.get(p.w(`invoices?tab=all&status=issued&pay=open&side=sale&account=${o.C}&limit=200`))); const ham = (r.invoices || []).map(i => ({ no: i.displayNo, open: i.open, remaining: i.remaining, planId: i.planId || "", pay: i.payState || i.payment })); console.log("   sunucu:", j(ham), "→ ekranda seçilebilir:", ham.filter(i => !i.planId && i.open > 0.004).length); return r.invoices || []; };
const yaz = gun => once(elle(gun, async (p, o) => { const l = await ekran(p, o); const f = l[0]; const secilir = f && !f.planId && f.open > 0.004;
  const r = await p.api.post(p.w(`accounts/${o.C}/entries`), { kind: "in", amount: "200", date: g(gun), method: "cash", similarOk: true, cashForce: true, invoiceId: secilir ? f.id : "" }); console.log("   tahsilat", r.status, secilir ? "BAĞLI" : "bağsız (ekran sunmadı)", (r.data?.error || "").slice(0, 200)); }));
const tah=(gun,tutar)=>once(elle(gun,async(p,o)=>{const l=await ekran(p,o);const f=l.find(x=>x.id===o.f[0].id);const sec=f&&!f.planId&&f.open>0.004;const r=await p.api.post(p.w(`accounts/${o.C}/entries`),{kind:"in",amount:String(tutar),date:g(gun),method:"cash",similarOk:true,cashForce:true,invoiceId:sec?f.id:""});console.log("   tahsilat",tutar,r.status,sec?"BAĞLI":"bağsız",(r.error||"").slice(0,200));}));
const kart=(kayit,toplam,n)=>once(elle("04.01",async(p,o)=>{const r=await p.api.post(p.w("plans"),{name:"Kart",registeredOn:g(kayit),total:String(toplam),accountId:o.C,mode:"auto",count:String(n),firstDue:g("10.01"),coversBalance:true});console.log("   Ocak'ta açılan,",kayit,"tarihli kart",toplam,r.status,(r.error||"").slice(0,200));if(r.status<300)o.k.push(r.data.id??r.data.plan.id);}));
const S = {
  "iki fatura; tahsilat 200 birinciye bağlı; sonra 28.12 tarihli 1.200 kart": [fatura("01.12",900,"10.12"),fatura("15.12",500,"25.12"),supheli("20.12",300),tah("04.01",200),kart("28.12",1200,3)],
  "aynısı, şüphelisiz": [fatura("01.12",900,"10.12"),fatura("15.12",500,"25.12"),tah("04.01",200),kart("28.12",1200,3)],
  "kısmî kart 500, faturaya bağlı 600 tahsilat (fazla)": [fatura("01.12",900,"10.12"),borcKarti("02.12","02.12",500,2,"10.01"),supheli("20.12",300),tah("04.01",600)],
  "kısmî kart 500, şüpheli 600, bağlı 600": [fatura("01.12",900,"10.12"),borcKarti("02.12","02.12",500,2,"10.01"),supheli("20.12",600),tah("04.01",600)],
  "kartsız, şüpheli 300, bağlı 1.000 (fazla tahsilat)": [fatura("01.12",900,"10.12"),supheli("20.12",300),tah("04.01",1000)],
  "kısmî kart 800, şüpheli 300, bağlı 100": [fatura("01.12",900,"10.12"),borcKarti("02.12","02.12",800,2,"10.01"),supheli("20.12",300),tah("04.01",100)],
};
for (const [ad, adim] of Object.entries(S)) for (const devirli of [false, true]) { console.log("==", ad, devirli ? "DEVİRLİ" : "devirsiz");
  try { const r = await kos({ devirli, hucreler: { A: { adim } }, okumalar: ["2027-01-20"], raporlu: false }); const v = r["2027-01-20"].A; console.log("   bakiye", v.bakiye / 100, "gec", v.gecikmis / 100, "şüph", v.supheli / 100, "kart", j(v.kartlar[0]?.satirlar)); }
  catch (e) { console.log("   DURDU", String(e.message).slice(0, 700)); } }
process.exit(0);
