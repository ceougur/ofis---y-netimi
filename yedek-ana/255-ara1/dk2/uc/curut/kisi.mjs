import {ac,klasor,devret,yenile,vt,YENI,ESKI} from "./ortak.mjs";
const A="/api/workspace/accounts";
async function kos(ad,{devirKodu,secenek,yen}){
  const k=klasor("kisi"); let a;
  try{
    a=await ac(devirKodu===ESKI?ESKI:YENI,"2027-01-05T10:00:00+03:00",k.dirs);
    await a.p("/api/workspace/cash/opening",{amount:"50000",date:"2026-01-01"});
    const id=(await a.p(A,{name:"Ahmet Yılmaz",type:"other",registeredOn:"2026-01-02"})).id;
    const y=(kind,amount,date,x={})=>a.p(`${A}/${id}/entries`,{cashForce:true,similarOk:true,method:"cash",kind,amount:String(amount),date,...x});
    await y("in",2000,"2026-10-10"); await y("credit",3000,"2026-11-10");
    if(devirKodu) await devret(a,secenek);
    const yeniden=async()=>{await a.kapat(); a=await ac(YENI,"2027-01-20T10:00:00+03:00",k.dirs);};
    if(devirKodu===ESKI){await a.kapat(); a=await ac(ESKI,"2027-01-06T10:00:00+03:00",k.dirs);} await yeniden();
    if(yen==="odemeden-once") {await yenile(a); await yeniden();}
    await y("out",2000,"2027-01-10");
    if(yen==="odemeden-sonra") {await yenile(a); await yeniden();}
    const o=await a.g(`${A}/${id}/open-payable?date=2027-01-15`);
    const g=await y("out",3000,"2027-01-15",{expense:true,expenseCode:"rent"});
    const kart=await a.g(`${A}/${id}`);
    const dev=vt(a,"SELECT kind,amount,devir_role r FROM account_entries WHERE account_id=? AND devir_run<>'' ORDER BY rowid",id).map(r=>`${r.kind} ${r.amount} ${r.r}`);
    console.log(ad,"| formun söylediği açık borç",JSON.stringify(o),"| gider",g.expenseWritten?.amount??0,"| bakiye",kart.totals.balance,"| devir satırları",JSON.stringify(dev));
  }catch(e){console.log("HATA",ad,e.message)} finally{await a?.kapat().catch(()=>{}); k.sil();}
}
await kos("devirsiz",{});
for(const [ks,kod] of [["2.5.4",ESKI],["2.5.5",YENI]]) for(const s of ["borc-alacak","sadece-bakiye"]) for(const yen of kod===ESKI?["","odemeden-sonra","odemeden-once"]:["","odemeden-sonra"]) await kos(`${ks} ${s} yenile:${yen||"yok"}`,{devirKodu:kod,secenek:s,yen});
process.exit(0);
