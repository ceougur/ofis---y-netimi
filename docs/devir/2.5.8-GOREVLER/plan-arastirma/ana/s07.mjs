// S07: Sadece Bakiyeyi Aktar ile devirde dönen taksit çeki ve iade (T2 örneğinden, yalnız bu devir seçeneği)
const R="/home/user/ofis---y-netimi";
const m=await import(`${R}/test/fixtures/ikiz-255-ortak.mjs`);
const {g,kos,fatura,parcaliFatura,taksitliFatura,alis,kart,borcKarti,borcYaz,tahsilat,iade,supheli,karsiliksiz,once,elle}=m;
const cekTaksite=(gun,no,tutar,vade)=>[g(gun),async(p,o)=>{const {items}=await p.ok("k",p.api.get(p.w(`plans/${o.k[0]}`)));o.c=[...(o.c||[]),(await p.ok("cek",p.api.post(p.w("cheques"),{direction:"in",instrument:"cheque",accountId:o.C,planId:o.k[0],itemId:items[no-1].id,amount:String(tutar),issueDate:g(gun),dueDate:g(vade),serialNo:`${o.ad}-1`,bank:"Ziraat"}))).id];}];
const degersiz=(gun,t)=>[g(gun),(p,o)=>p.degersiz(o.C,t,g(gun))];
const alisIade=(gun,sira)=>iade(gun,sira,0);
const alisT=(gun,t)=>[g(gun),async(p,o)=>{o.f.push(await p.fatura(o.C,g(gun),t/10,{rest:"open"},{kind:"purchase",fiyat:10}));}];
const kdvFatura=(gun)=>[g(gun),async(p,o)=>{const f=await p.ok("f",p.api.post(p.w("invoices"),{kind:"sale",accountId:o.C,issueDate:g(gun),lines:[{name:"H",qty:1,unitPrice:1000,discountRate:0,vatRate:20}],payment:{cash:[],cheques:[],endorse:[],rest:"open"},force:true}));o.f.push({id:f.id});}];
const gid=(gun,t)=>[g(gun),(p,o)=>p.kayit(o.C,"out",t,g(gun),{expense:true,expenseCode:"rent"})];
const odemeS=(gun,t)=>[g(gun),async(p,o)=>{await p.kayit(o.C,"out",t,g(gun));(o.od||=[]).push({t,gun});}];
const isaretle=(gun,i)=>[g(gun),async(p,o)=>{const e=o.od[i];const L=(await p.ok("c",p.api.get(p.w(`accounts/${o.C}`)))).ledger.filter(l=>l.date===g(e.gun)&&Number(l.debit)===e.t);e.id=L[0].entryId||L[0].id;if(!process.env.S){process.env.S=1;console.log(JSON.stringify(L[0]).slice(0,400));}await p.ok("isaretle",p.api.put(p.w(`accounts/${o.C}/entries/${e.id}`),{amount:String(e.t),date:g(e.gun),method:"cash",note:"x",cashForce:true,expense:true,expenseCode:"rent"}));}];
const ted=[g("01.09"),async(p,o)=>{const r=await p.api.put(p.w(`accounts/${o.C}`),{name:o.ad,type:"supplier"});if(r.status!==200)console.log("tur",r.status,JSON.stringify(r.data).slice(0,200));}];
const H={
 cekdonen:{adim:[kart("02.11",3,200,"01.12"),cekTaksite("05.11",1,200,"08.01"),karsiliksiz("10.01",0)]},
 aynigun:{adim:[borcYaz("01.11",500),tahsilat("05.11",100),supheli("05.11",400)]},
 tamiade:{adim:[alisT("02.11",12000),iade("05.11",0,12000),tahsilat("10.11",12000)]},
 tamiadesatis:{adim:[parcaliFatura("02.11",1200),iade("05.11",0,1200),[g("10.11"),(p,o)=>p.kayit(o.C,"out",1200,g("10.11"))]]},
 gecendegersiz:{adim:[borcYaz("01.11",1000),supheli("05.11",1000),degersiz("10.11",500)]},
 sup_toplam:{adim:[borcYaz("01.11",6000),tahsilat("03.11",700),supheli("05.11",3300)]},
 sontaksit:{adim:[parcaliFatura("01.11",900,"01.11"),kart("02.11",2,300,"10.11"),[g("20.12"),(p,o)=>p.karttan(o.C,300,g("20.12"),o.k[0])]]},
 h34:{adim:[taksitliFatura("02.09",600,3,"01.12"),[g("05.10"),p=>p.kilit("2026-09-30")],iade("10.10",0,200)]},
 b3:{adim:[ted,alisT("03.09",10000),tahsilat("05.09",16000),fatura("11.09",7000),gid("26.09",11000),fatura("26.09",6000)]},
 gsira:{adim:[ted,tahsilat("01.10",10000),alisT("05.10",6000),odemeS("10.10",8000),odemeS("20.10",4000),isaretle("25.10",0),isaretle("26.10",1)]},
 gters:{adim:[ted,tahsilat("01.10",10000),alisT("05.10",6000),odemeS("10.10",8000),odemeS("20.10",4000),isaretle("25.10",1),isaretle("26.10",0)]},
 KDV:{adim:[kdvFatura("01.11"),borcKarti("02.11","02.11",1200,2,"01.12"),supheli("10.12",1200)]},
};
const sonra=async({p,O})=>{const out={};for(const [ad,o] of Object.entries(O)){
 const c=await p.ok("c",p.api.get(p.w(`accounts/${o.C}`)));const t=c.totals;
 const af=await p.ok("af",p.api.get(p.w(`report-center/acik-faturalar?account=${o.C}`)));
 const d=(await p.ok("d",p.api.get(p.w(`accounts/${o.C}/doubtful`)))).records.map(r=>Object.fromEntries(Object.entries(r).filter(([k,v])=>/amount|collect|written|remaining|status|paid/i.test(k)&&typeof v!=="object")));
 const k=[];for(const id of o.k){const {totals:x}=await p.ok("k",p.api.get(p.w(`plans/${id}`)));k.push([x.total,x.paid,x.returned,x.remaining,x.overdue]);}
 const v={};if(ad==="KDV"&&d[0]){const rec=(await p.ok("d",p.api.get(p.w(`accounts/${o.C}/doubtful`)))).records[0];const w=await p.api.get(p.w(`accounts/${o.C}/doubtful/${rec.id}/write-off?date=2027-02-20&amount=1200`));v.wo=Object.fromEntries(Object.entries(w.data).filter(([k])=>/vat/i.test(k)));}
 out[ad]={bak:t.balance,gec:t.overdueDebt,debit:t.debit,credit:t.credit,sup:d,kart:k,af:af.rows.map(r=>r.map(String).join("|")),...v};}
 const sa=await p.api.get(p.w("report-center/supheli-alacaklar"));out.rapor={h:sa.data.headers,r:sa.data.rows};return out;};
const K={...H};delete H.KDV;
for(const [devirli,option] of [[true,"sadece-bakiye"]]){
 try{const r=await kos({devirli,option,hucreler:{cekdonen:H.cekdonen,h34:H.h34,sontaksit:H.sontaksit},raporlu:false,mutabakat:false,sonra});console.log("=====",devirli,option);for(const [k,v] of Object.entries(r.ek))console.log(k,JSON.stringify(v), k!=="rapor"?`ocakGec ${r[m.OCAK][k].gecikmis/100}`:"");}
 catch(e){console.log("HATA",devirli,option,String(e.message).slice(0,700));}
}
process.exit(0);
