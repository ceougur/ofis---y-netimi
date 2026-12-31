// V5: vX ile yanlış fiyatla devredilmiş dosya 2.5.7'de. node v5.mjs <etiket>
process.env.HUKUK_LICENSE_URL="http://127.0.0.1:9";
const REPO="/home/user/ofis---y-netimi/test/fixtures/";const {ofis}=await import(REPO+"alis-fiyati-257.mjs");const {at}=await import(REPO+"devir-d4b2-ortak.mjs");const j=JSON.stringify;const [surum,mod]=process.argv.slice(2);
const {DatabaseSync}=await import("node:sqlite");const path=await import("node:path");
const o=await ofis({gun:"2026-12-03",sirket:true,surum});
const A=await o.urun("Halı A (iptal)"),B=await o.urun("Halı B (kalem çıkarıldı)"),C=await o.urun("Halı C (fiyat düzeltildi)"),T=await o.urun("Halı T (doğru)");
const gid={};for(const u of [A,B,C,T])gid[u]=await o.giris(u,100,"2026-12-02",{qty:20});
o.gun("2026-12-20");const cari=(await o.api.post(at("/api/workspace/accounts",o.co),{name:"Müşteri",type:"customer"}));
o.gun("2026-12-28");const fa=await o.alis([[A,1000]],"2026-12-28"),fb=await o.alis([[B,1000],[T,100]],"2026-12-28"),fc=await o.alis([[C,1000]],"2026-12-28");
o.gun("2026-12-29");await o.duzenle(fb,[[T,100]]);await o.duzenle(fc,[[C,110]]);
o.gun("2027-01-05");await o.iptal(fa);
const oku=async(ad,x)=>{const out=[];for(const [n,u] of [["A",A],["B",B],["C",C],["T",T]]){const k=await x.oku(u);const m=(k.moves||[]).filter(z=>z.devirRun||/evir|çılış/.test(z.note||z.reason||""));out.push(`${n}: kart ${k.unitPrice} miktar ${k.qty} değer ${k.value} açılış ${j(m.map(z=>[z.kind,z.qty,z.unitPrice,z.amount]))}`);}console.log(ad,"\n  "+out.join("\n  "));
 const f=await x.api.get(at("/api/workspace/report-center/stok-durumu",o.co));const mz=(await x.api.get(at("/api/workspace/ledger",o.co))).data;const h=c=>(mz.trial?.accounts||[]).find(r=>String(r.code)===c)?.balance;const bl=await x.api.get(at("/api/workspace/financial-statements/balance-sheet?date=2027-01-31",o.co));
 console.log("  Mizan 153",h("153"),"770",h("770"),"519",h("519"),"· Bilanço Aktif",bl.data?.toplamlar&&j(bl.data.toplamlar).slice(0,200),"Kesin Değil",j((bl.data?.kesinDegil||[]).map(z=>z.baslik)));};
if(mod.startsWith("devirsiz")){await oku(surum+" devirden önce",o);}
else{await o.devret();o.gun("2027-01-06");await oku(surum+" ile devredildi (2.5.7'den önce)",o);}
await o.kapat();
const y=await ofis({gun:"2027-01-10",onceki:o});y.co=o.co;
await oku("2.5.7 ile açıldı",y);
if(mod==="devirsiz"){await y.devret();await oku("2.5.7 ile devredildi",y);}
else if(mod==="yenile2"){
 const r=await y.yenile(async()=>{});console.log("DEVRİ YENİLE 1 (hiçbir şeye dokunmadan)",r.state,(r.nedenler||[]).filter(x=>!x.ozet).map(x=>x.neOldu).join("|").slice(0,900));await oku("Yenile 1'den sonra",y);
 const r2=await y.yenile(async q=>{await q.elle(B,100);});console.log("DEVRİ YENİLE 2 (oturumda B kartına 100 yazıldı)",r2.state,(r2.nedenler||[]).filter(x=>!x.ozet).map(x=>x.neOldu+" // "+j(x.neYapmali)).join("|").slice(0,900));await oku("Yenile 2'den sonra",y);
}else if(mod==="algila"){const {correctedPricesAt}=await import("/home/user/ofis---y-netimi/server/lib/stock-price.mjs");const {archiveFileOf}=await import("/home/user/ofis---y-netimi/server/lib/devir/archives.mjs");const {withArchiveDb}=await import("/home/user/ofis---y-netimi/server/lib/devir/archive-invoices.mjs");const dir=y.srv.app.companies.dirsOf(y.srv.app.companies.get(o.co)).dataDir;
 console.log("ARŞİVDEN ALGILAMA",j(withArchiveDb(archiveFileOf(dir,"2026"),db=>[...correctedPricesAt(db,"2026-12-31")].map(([id,f])=>[({[A]:"A",[B]:"B",[C]:"C",[T]:"T"})[id],f]))));
}else if(mod==="yenile3"){const r=await y.yenile(async q=>{await q.girisSil(B,gid[B]);await q.giris(B,100,"2026-12-02",{qty:20});});console.log("DEVRİ YENİLE (oturumda B'nin Aralık girişi silinip aynısı yeniden girildi)",r.state,(r.nedenler||[]).filter(x=>!x.ozet).map(x=>x.neOldu+" // "+j(x.neYapmali)).join("|").slice(0,900));await oku("sonra",y);
}else if(mod==="devirsiz3"){await y.girisSil(B,gid[B]);await y.giris(B,100,"2026-12-02",{qty:20});await y.devret();await oku("2.5.7'de B girişi silinip yeniden girildi, devredildi",y);
}else if(mod==="yenile4"){const r=await y.yenile(async q=>{await q.elle(B,100);await q.kilit("2026-12-30");await q.kilit("2026-12-31");});console.log("DEVRİ YENİLE (oturumda B elle 100, kilit 31.12 yeniden)",r.state,(r.nedenler||[]).filter(x=>!x.ozet).map(x=>x.neOldu+" // "+j(x.neYapmali)).join("|").slice(0,900));await oku("sonra",y);
}else if(mod==="yenile5"){const r=await y.yenile(async q=>{const f=await q.alis([[B,100]],"2026-12-31");});console.log("DEVRİ YENİLE (oturumda B'ye 31.12 tarihli 1 adet 100'lük alış)",r.state);await oku("sonra",y);
}else if(mod==="devirsiz4"){await y.elle(B,100);await y.kilit("2026-12-31");await y.devret();await oku("2.5.7'de B elle 100, Dönem Kilidi 31.12, devredildi",y);
}else if(mod==="devirsiz2"){await y.elle(B,100);await y.elle(A,100);await y.devret();await oku("2.5.7'de kartlar elle 100 yapılıp devredildi",y);
}else{
 const kk=await y.oku(A);const mv=(kk.moves||[]).find(z=>z.kind==="in");
 const e1=await y.api.put(at(`/api/workspace/stock/${A}`,o.co),{unitPrice:"100"});console.log("ÇARE 1: kartta Alış Fiyatı 100 yazıldı",e1.status);await oku("  sonra",y);
 const e2=await y.api.put(at(`/api/workspace/stock/${A}/moves/${mv?.id}`,o.co),{kind:"in",qty:"20",unitPrice:"100",date:mv?.date,note:mv?.note||"",force:true});console.log("ÇARE 2: açılış satırını düzelt",e2.status,e2.data?.error||e2.error||"");
 if(mod==="yenile"){const r=await y.yenile(async()=>{});console.log("DEVRİ YENİLE (düzeltmesiz)",r.state,(r.nedenler||[]).filter(x=>!x.ozet).map(x=>x.neOldu+" // "+j(x.neYapmali)).join("|").slice(0,900));await oku("Yenile'den sonra",y);
  if(r.state!=="done"){const l=(await y.api.get("/api/admin/devir/yenile"));}
 }}
await y.kapat();process.exit(0);
