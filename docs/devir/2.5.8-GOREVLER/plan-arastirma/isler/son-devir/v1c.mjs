// V1c: oturumda (a) fatura 1.000→500 düzeltilir, (b) fatura iptal edilir; ardından listede duran 2026 satırından iade. node v1c.mjs <ağaç>
process.env.HUKUK_LICENSE_URL="http://127.0.0.1:9";
const [agac]=process.argv.slice(2);const R=agac+"/test/fixtures/";
const X=await import(R+"ikiz-255-ortak.mjs");const {parcaliFatura,kos}=X;
const {yenileBaslat,bitir}=await import(R+"d4c2-yenile-ortak.mjs");const {islemler}=await import(R+"para-254-ortak.mjs");const {at}=await import(R+"devir-d4b2-ortak.mjs");
const j=x=>JSON.stringify(x);const bos={cash:[],cheques:[],endorse:[],rest:"open"};
await kos({devirli:true,hucreler:{D:{adim:[parcaliFatura("01.12",1000,"20.03")]},C:{adim:[parcaliFatura("02.12",1000,"20.03")]}},okumalar:["2027-01-20"],raporlu:false,mutabakat:false,sonra:async({p,O,side,company})=>{
 const job=await yenileBaslat(side.api,company);const os=u=>`${at(u,company)}&hofArchive=2026&yenile=${job.id}`;const q=islemler(side.api,company,os);
 await q.ok("kilit",side.api.put(os("/api/admin/period-lock"),{lockedUntil:"2026-11-30",force:true}));
 const f=O.D.f[0];const d=await q.ok("oku",side.api.get(q.w("invoices/"+f.id)));
 await q.ok("düzenle",side.api.post(q.w(`invoices/${f.id}/edit`),{kind:"sale",accountId:O.D.C,issueDate:"2026-12-01",updatedAt:d.updatedAt,lines:[{name:"Hizmet",qty:50,unitPrice:10,discountRate:0,vatRate:0}],payment:{...bos,dueDate:"2027-03-20"},force:true,cashForce:true}));
 await q.iptal(O.C.f[0].id);
 for(const n of ["D","C"]){const o=O[n];console.log(n==="D"?"düzeltilen (1.000→500)":"iptal edilen",n,"borç",(await q.oku(o.C)).bakiye/100);const r=await side.api.get(q.w(`invoices/returnable?side=sale&account=${o.C}&q=`));console.log("  iade listesi",j((r.data.invoices||[]).map(x=>[x.id.slice(0,12),x.number,x.group||"",x.tryPayable,x.lines.map(l=>l.left)])));
  const i=await side.api.post(q.w("invoices"),{kind:"sale_return",accountId:o.C,originalId:`arsiv:2026:${o.f[0].id}`,issueDate:"2026-12-20",lines:[{originLineId:o.f[0].line,name:"Hizmet",qty:80,unitPrice:10,discountRate:0,vatRate:0}],payment:bos,force:true,cashForce:true});console.log("  2026 satırından 800'lük iade",i.status,i.error||"","borç",(await q.oku(o.C)).bakiye/100);}
 await q.ok("kilit",side.api.put(os("/api/admin/period-lock"),{lockedUntil:"2026-12-31",force:true}));
 const b=await bitir(side.api,job);console.log("Bitir",b.state,(b.nedenler||[]).filter(x=>!x.ozet).map(x=>x.kod+": "+x.neOldu).join("|").slice(0,900));
 for(const n of ["D","C"])console.log("yeni yıl",n,j(await p.oku(O[n].C)));
}});
process.exit(0);
