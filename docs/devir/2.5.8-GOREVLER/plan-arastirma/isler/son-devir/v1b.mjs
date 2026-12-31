// V1b: oturumda ikinci (arsiv) satırdan TEK iade: iki açık fatura, taksitli fatura, iade sonrası asıl fatura iptali; sonra Bitir ve yeni yıl. node v1b.mjs <ağaç>
process.env.HUKUK_LICENSE_URL="http://127.0.0.1:9";
const [agac]=process.argv.slice(2);const R=agac+"/test/fixtures/";
const X=await import(R+"ikiz-255-ortak.mjs");const {parcaliFatura,taksitliFatura,elle,kos,g}=X;
const {yenileBaslat,bitir}=await import(R+"d4c2-yenile-ortak.mjs");const {islemler,kurus}=await import(R+"para-254-ortak.mjs");const {at}=await import(R+"devir-d4b2-ortak.mjs");
const j=x=>JSON.stringify(x);const bos={cash:[],cheques:[],endorse:[],rest:"open"};
const iki=[parcaliFatura("01.12",500,"10.01"),parcaliFatura("02.12",1000,"20.03")];
const mal=elle("01.12",async(p,o)=>{o.u=(await p.ok("ürün",p.api.post(p.w("stock"),{name:"Masa",unit:"Adet",minQty:"",unitPrice:"60",openingQty:"20",openingCash:false,openingDate:"2026-11-01"}))).id;
 const f=await p.ok("fatura",p.api.post(p.w("invoices"),{kind:"sale",accountId:o.C,issueDate:"2026-12-01",lines:[{itemId:o.u,name:"Masa",qty:10,unit:"Adet",unitPrice:100,discountRate:0,vatRate:0}],payment:{...bos,dueDate:"2027-03-20"},force:true,cashForce:true}));
 const d=await p.ok("oku",p.api.get(p.w("invoices/"+f.id)));o.f.push({id:f.id,line:d.lines[0].id,no:d.number});});
for(const mod of ["yasayan","arsiv"]) await kos({devirli:true,hucreler:{I:{adim:iki},T:{adim:[taksitliFatura("01.12",900,3,"10.01")]},P:{adim:[mal]}},okumalar:["2027-01-20"],raporlu:false,mutabakat:false,sonra:async({p,O,side,company})=>{
 const job=await yenileBaslat(side.api,company);const os=u=>`${at(u,company)}&hofArchive=2026&yenile=${job.id}`;const q=islemler(side.api,company,os);
 await q.ok("kilit",side.api.put(os("/api/admin/period-lock"),{lockedUntil:"2026-11-30",force:true}));
 const oz=async(ad,p)=>{for(const n of ["I","T","P"]){const o=O[n];const x=await p.oku(o.C);const a=(await p.acikFaturalar(o.C)).satirlar.map(r=>r.no.slice(-1)+": "+r.kalan/100);const s=o.u?(await p.api.get(p.w("stock/"+o.u))).data.qty:"";console.log("  "+ad,n,"borç",x.bakiye/100,"gecikmiş",x.gecikmis,"kart(toplam/ödenen/iade/kalan)",x.kart,"açık faturalar",j(a),s!==""?"stok "+s:"");}};
 console.log("=====",mod);await oz("oturum başı",q);
 const iade=async(o,sira,adet,fiyat)=>{const f=o.f[sira];const r=await side.api.post(q.w("invoices"),{kind:"sale_return",accountId:o.C,originalId:mod==="arsiv"?`arsiv:2026:${f.id}`:f.id,issueDate:"2026-12-20",lines:[{originLineId:f.line,...(o.u?{itemId:o.u}:{}),name:"Hizmet",unit:"Adet",qty:adet,unitPrice:fiyat,discountRate:0,vatRate:0}],payment:bos,force:true,cashForce:true});console.log("İade",f.no,adet*fiyat,r.status,r.error||"");};
 await iade(O.I,1,30,10);await iade(O.T,0,30,10);await iade(O.P,0,3,100);await oz("iadeden sonra",q);
 for(const [o,s] of [[O.P,0]]){const r=await side.api.post(q.w(`invoices/${o.f[s].id}/cancel`),{reason:"x",force:true,cashForce:true,stockForce:true});console.log("P asıl faturayı iptal",r.status,r.error||"");}
 await oz("iptalden sonra",q);const mt=await side.api.get(q.w("ledger/integrity"));console.log("  Mutabakat",mt.data.ok);
 await q.ok("kilit",side.api.put(os("/api/admin/period-lock"),{lockedUntil:"2026-12-31",force:true}));
 const b=await bitir(side.api,job);console.log("Bitir",b.state,(b.nedenler||[]).filter(x=>!x.ozet).map(x=>x.kod+": "+x.neOldu).join("|").slice(0,900));
 await oz("yeni yıl",p);console.log("  Mutabakat",(await side.api.get(p.w("ledger/integrity"))).data.ok);
}});
process.exit(0);
