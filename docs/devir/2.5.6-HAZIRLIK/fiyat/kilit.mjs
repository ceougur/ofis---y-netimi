import {ac,klasor,devret,vt} from "./ortak.mjs";
const W="/api/workspace"; const root=process.argv[2], etiket=process.argv[3];
async function kos(ad,adim){
  const k=klasor("kilit"); let a;
  try{
    a=await ac(root,"2026-12-10T10:00:00+03:00",k.dirs); let t=Date.parse("2026-12-10T10:00:00+03:00"); const tik=()=>a.s.clock.set(new Date(t+=60e3).toISOString());
    const ted=(await a.p(W+"/accounts",{name:"Tedarikçi",type:"supplier"})).id;
    const u=(await a.p(W+"/stock",{name:"Halı",unit:"Adet",minQty:"",unitPrice:"100",openingQty:"",openingCash:false,openingDate:""})).id;
    tik(); await a.p(`${W}/stock/${u}/moves`,{pay:"none",note:"giriş",kind:"in",qty:"20",unitPrice:"100",date:"2026-12-01"});
    let no=0; const x={a,gun:g=>{t=Date.parse(g+"T10:00:00+03:00"); tik();},
      alis:async(f,g)=>{tik(); return (await a.p(W+"/invoices",{kind:"purchase",accountId:ted,number:"AL"+(++no),issueDate:g,pricesIncludeVat:false,lines:[{itemId:u,name:"Halı",qty:1,unitPrice:f,discountRate:0,vatRate:0}],payment:{cash:[],cheques:[],endorse:[]}})).id;},
      iptal:async id=>{tik(); await a.p(`${W}/invoices/${id}/cancel`,{reason:"yanlış",force:true,cashForce:true,stockForce:true});},
      elle:async f=>{tik(); await a.p(`${W}/stock/${u}`,{unitPrice:String(f)},"put");}, kilit:async g=>{tik(); await a.p("/api/admin/period-lock",{lockedUntil:g,force:true},"put");}};
    await adim(x); x.gun("2027-01-08");
    const kart=vt(a,"SELECT unit_price p FROM stock_items")[0].p, donmus=vt(a,"SELECT c.unit_price p FROM ledger_valuation_cards c ORDER BY run DESC LIMIT 1")[0]?.p??"-";
    await devret(a); await a.kapat(); a=await ac(root,"2027-01-08T10:30:00+03:00",k.dirs);
    console.log(etiket,"|",ad,"| kart",kart,"| donmuş",donmus,"| AÇILIŞ",vt(a,"SELECT ROUND(SUM(amount),2) t FROM stock_moves WHERE devir_run<>''")[0].t);
  }catch(e){console.log("HATA",etiket,ad,e.message.slice(0,400))} finally{await a?.kapat().catch(()=>{}); k.sil();}
}
const yanlis=async x=>{x.gun("2026-12-28"); const id=await x.alis(1000,"2026-12-28"); x.gun("2027-01-05"); await x.iptal(id);};
await kos("1 ocak alışı 180, sonra kilit",async x=>{x.gun("2027-01-04"); await x.alis(180,"2027-01-04"); await x.kilit("2026-12-31");});
await kos("2 ocak alışı 180, kilitsiz",async x=>{x.gun("2027-01-04"); await x.alis(180,"2027-01-04");});
await kos("3 yanlış 1.000 iptal, kilitsiz",yanlis);
await kos("4 yanlış 1.000 iptal, elle 100, kilit (kılavuzun yolu)",async x=>{await yanlis(x); await x.elle(100); await x.kilit("2026-12-31");});
await kos("5 yanlış 1.000 iptal, elle 100, kilitsiz",async x=>{await yanlis(x); await x.elle(100);});
await kos("6 yanlış 1.000 iptal, kilit",async x=>{await yanlis(x); await x.kilit("2026-12-31");});
process.exit(0);
