// V2 / T2-81: Ocak'ta iadesi iptal edilen, taksit vadesi değişen kart: 1. ve 2. (düzeltmesiz) Devri Yenile'nin uyarısı, kart ve borç. node v2b.mjs <ağaç>
process.env.HUKUK_LICENSE_URL="http://127.0.0.1:9";
const [agac]=process.argv.slice(2);const R=agac+"/test/fixtures/";const X=await import(R+"ikiz-255-ortak.mjs");const {taksitliFatura,parcaliFatura,karttan,tahsilat,faturaya,iade,taksitVadesi,elle,kos,g}=X;
const {yenileBaslat,bitir}=await import(R+"d4c2-yenile-ortak.mjs");const {islemler}=await import(R+"para-254-ortak.mjs");const {at}=await import(R+"devir-d4b2-ortak.mjs");const j=JSON.stringify;
const once=a=>[a[0],a[1],{once:true}];
const iadeIptal=gun=>elle(gun,(p,o)=>p.iptal(o.i[0]));
const H={A:{adim:[taksitliFatura("01.12",600,3,"10.02"),once(iade("03.01",0,200)),iadeIptal("08.01"),taksitVadesi("09.01",0,1,"15.02")]},
 IAD:{adim:[parcaliFatura("01.12",500,"15.01"),iade("08.01",0,100)]}, S:{adim:[parcaliFatura("02.12",500,"15.01"),iade("08.01",0,100),iadeIptal("09.01")]}};
for(const devirli of [false,true]) await kos({devirli,hucreler:H,okumalar:["2027-01-20"],raporlu:false,mutabakat:false,sonra:async({p,O,side,company,s})=>{
 const oz=async n=>{const x=await p.oku(O[n].C);return `borç ${x.bakiye/100} kart(toplam/ödenen/iade/kalan) ${x.kart}`;};
 console.log(devirli?"devirli":"devredilmemiş","A:",await oz("A"));if(!devirli)return;
 for(let i=1;i<=3;i++){s.gun("2027-01-2"+i);const job=await yenileBaslat(side.api,company);const b=await bitir(side.api,job);console.log(`Yenile ${i}`,b.state,"uyarı:",(b.uyarilar||[]).map(u=>u.kod+" — "+u.neOldu+" // Ne yapmalı: "+j(u.neYapmali)).join("|").slice(0,900)||"YOK");console.log("   A:",await oz("A"));}
 // çare: eksik 200 için yeni kart
 const c=await side.api.post(p.w("plans"),{name:"Eksik Kısım",registeredOn:"2027-01-23",total:"200",accountId:O.A.C,mode:"auto",count:"1",firstDue:"2027-04-10",coversBalance:true});console.log("ÇARE: Eksik kısım kartı",c.status,await oz("A"));
 // T1-58 + T2-19 iletileri
 {const job=await yenileBaslat(side.api,company);const os=u=>`${at(u,company)}&hofArchive=2026&yenile=${job.id}`;const q=islemler(side.api,company,os);await q.ok("kilit",side.api.put(os("/api/admin/period-lock"),{lockedUntil:"2026-11-30",force:true}));
  const r=await side.api.post(q.w(`invoices/${O.S.f[0].id}/cancel`),{reason:"x",force:true,cashForce:true,stockForce:true});console.log("T2-19 iadesi İPTAL edilmiş faturayı oturumda iptal",r.status,r.error||"");
  await q.ok("tah",side.api.post(q.w(`accounts/${O.IAD.C}/entries`),{kind:"in",amount:"500",date:"2026-12-28",method:"cash",similarOk:true,cashForce:true,invoiceId:O.IAD.f[0].id}));
  const b=await bitir(side.api,job);console.log("T1-58",b.state,j((b.nedenler||[]).filter(x=>!x.ozet).map(({baslik,neOldu,neden,neYapmali,nereye})=>({baslik,neOldu,neden,neYapmali,nereye}))).slice(0,2200));await side.api.post(`/api/admin/devir/yenile/${job.id}/vazgec`,{});}
}});
process.exit(0);
