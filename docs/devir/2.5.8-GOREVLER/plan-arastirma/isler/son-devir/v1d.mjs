// V1 çaresi: oturumda ikinci satırdan yapılan yanlış iade; (a) aynı oturumda iptal + ilk satırdan yeniden, (b) Bitir'den sonra yeni Devri Yenile'de iptal + yeniden. node v1d.mjs <ağaç>
process.env.HUKUK_LICENSE_URL="http://127.0.0.1:9";const [agac]=process.argv.slice(2);const R=agac+"/test/fixtures/";const X=await import(R+"ikiz-255-ortak.mjs");const {parcaliFatura,kos}=X;
const {yenileBaslat,bitir}=await import(R+"d4c2-yenile-ortak.mjs");const {islemler}=await import(R+"para-254-ortak.mjs");const {at}=await import(R+"devir-d4b2-ortak.mjs");const bos={cash:[],cheques:[],endorse:[],rest:"open"};
const iki=[parcaliFatura("01.12",500,"10.01"),parcaliFatura("02.12",1000,"20.03")];
await kos({devirli:true,hucreler:{I:{adim:iki},J:{adim:iki}},okumalar:["2027-01-20"],raporlu:false,mutabakat:false,sonra:async({p,O,side,company})=>{
 const ac=async()=>{const job=await yenileBaslat(side.api,company);const os=u=>`${at(u,company)}&hofArchive=2026&yenile=${job.id}`;const q=islemler(side.api,company,os);await q.ok("kilit",side.api.put(os("/api/admin/period-lock"),{lockedUntil:"2026-11-30",force:true}));return {job,q};};
 const oz=async(ad,p)=>{for(const n of ["I","J"]){const x=await p.oku(O[n].C);console.log("  ",ad,n,"borç",x.bakiye/100,"gecikmiş",x.gecikmis,"açık",(await p.acikFaturalar(O[n].C)).satirlar.map(r=>r.no.slice(-1)+": "+r.kalan/100).join(", "));}};
 const iade=async(q,o,arsiv)=>{const f=o.f[1];const r=await side.api.post(q.w("invoices"),{kind:"sale_return",accountId:o.C,originalId:arsiv?`arsiv:2026:${f.id}`:f.id,issueDate:"2026-12-20",lines:[{originLineId:f.line,name:"Hizmet",qty:30,unitPrice:10,discountRate:0,vatRate:0}],payment:bos,force:true,cashForce:true});return r.data.id;};
 let {job,q}=await ac();const i1=await iade(q,O.I,true),i2=await iade(q,O.J,true);await oz("yanlış iadeden sonra (oturum)",q);await q.iptal(i1);await iade(q,O.I,false);await oz("(a) I iptal + ilk satırdan",q);console.log("Bitir",(await bitir(side.api,job)).state);await oz("yeni yıl",p);
 ({job,q}=await ac());await q.iptal(i2);await iade(q,O.J,false);const b=await bitir(side.api,job);console.log("2. Yenile Bitir",b.state);await oz("(b) 2. Yenile'den sonra",p);}});
process.exit(0);
