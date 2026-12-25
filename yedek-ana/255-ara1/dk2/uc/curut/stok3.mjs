import {ac,klasor,devret,vt,YENI,ESKI} from "./ortak.mjs";
const W="/api/workspace";
async function kos(root,ad,adim){
  const k=klasor("stok"); let a;
  try{
    a=await ac(root,"2026-12-10T10:00:00+03:00",k.dirs);
    const ted=(await a.p(W+"/accounts",{name:"Tedarikçi",type:"supplier"})).id;
    await a.p(W+"/cash/opening",{amount:"50000",date:"2026-01-01"});
    const urun=(name,x={})=>a.p(W+"/stock",{name,unit:"Adet",minQty:"",unitPrice:"50",openingQty:"",openingCash:false,openingDate:"",...x}).then(r=>r.id);
    const id={W:await urun("W faturasız"),V:await urun("V faturalı"),A:await urun("A açılış",{openingQty:"10",openingDate:"2026-06-01"}),Z:await urun("Z ocakta alınmadı")};
    for(const u of ["W","Z"]) await a.p(`${W}/stock/${id[u]}/moves`,{pay:"none",note:"giriş",kind:"in",qty:"10",unitPrice:"50",date:"2026-12-01"});
    let no=0; const alis=(us,f,t)=>a.p(W+"/invoices",{kind:"purchase",accountId:ted,number:"AL"+(++no),issueDate:t,pricesIncludeVat:false,lines:us.map(u=>({itemId:id[u],name:u,qty:u==="V"&&f===50?10:5,unitPrice:f,discountRate:0,vatRate:0})),payment:{cash:[],cheques:[],endorse:[]}});
    await alis(["V"],50,"2026-12-05");
    const fiyat=async(u,f)=>{const c=await a.g(`${W}/stock/${id[u]}`); const it=c.item||c; return a.p(`${W}/stock/${id[u]}`,{...(it.version!==undefined?{version:it.version}:{}),unitPrice:String(f)},"put");};
    const kilit=t=>a.p("/api/admin/period-lock",{lockedUntil:t,force:true},"put");
    const gun=t=>a.s.clock.set(t+"T10:00:00+03:00");
    await adim({a,alis,fiyat,kilit,gun});
    gun("2027-01-08");
    const kart=Object.fromEntries(vt(a,"SELECT name,unit_price p FROM stock_items ORDER BY name").map(r=>[r.name[0],r.p]));
    const d=await devret(a);
    const uy=[...new Set(JSON.stringify(d.onizleme.result).match(/"[^"]*([Ff]iyat)[^"]*"/g)||[])].slice(0,6);
    if(process.env.DOK){console.log(a.s.app.config.dbPath, JSON.stringify(vt(a,"SELECT * FROM stock_moves")).slice(0,1500)); console.log(JSON.stringify(d.onizleme).match(/.{300}[Ss]tok.{400}/g)?.slice(0,8).join("\n--\n")); console.log(JSON.stringify(d.is).slice(0,800)); process.exit(0)}
    await a.kapat(); a=await ac(root,"2027-01-08T10:00:00+03:00",k.dirs);
    const arsiv=(d.onizleme.result.plan.newYear||{}).stok||[];
    const ac2=Object.fromEntries(vt(a,"SELECT i.name, ROUND(SUM(m.amount),2) t FROM stock_moves m JOIN stock_items i ON i.id=m.item_id WHERE m.devir_run<>'' GROUP BY i.name").map(r=>[r.name[0],r.t]));
    console.log(root===YENI?"2.5.5":"2.5.4",ad,"kart(devirden önce)",JSON.stringify(kart),"AÇILIŞ",JSON.stringify(ac2),"önizleme fiyat metni",JSON.stringify(uy).slice(0,500));
  }catch(e){console.log("HATA",ad,e.message)} finally{await a?.kapat().catch(()=>{}); k.sil();}
}
const ocak=async x=>{x.gun("2027-01-04"); await x.alis(["W","V","A"],80,"2027-01-04");};
const H={
 "KASIM KİLİTLİ, ARALIK KİLİTSİZ":async x=>{x.gun("2026-12-10"); await x.kilit("2026-11-30"); await ocak(x);},
 "ARALIK KİLİTLİ > ocak alışı > KASIMA GERİ ALINDI":async x=>{x.gun("2027-01-02"); await x.kilit("2026-12-31"); await ocak(x); await x.kilit("2026-11-30");},
 "ocak alışı > ARALIK KİLİDİ > KASIMA GERİ ALINDI":async x=>{await ocak(x); await x.kilit("2026-12-31"); await x.kilit("2026-11-30");},
 "ocak alışı > ARALIK KİLİDİ > KİLİT TAMAMEN KALDIRILDI":async x=>{await ocak(x); await x.kilit("2026-12-31"); await x.kilit("");},
 "ELLE 80, KİLİTSİZ":async x=>{x.gun("2027-01-04"); await x.fiyat("W",80);},
 "ELLE 80 > ocak alışı 90, KİLİTSİZ":async x=>{x.gun("2027-01-04"); await x.fiyat("W",80); x.gun("2027-01-05"); await x.alis(["W","V","A"],90,"2027-01-05");},
};
const S=process.argv[2]||""; for(const r of [YENI,ESKI]) for(const [ad,f] of Object.entries(H)) if(ad.includes(S)) await kos(r,ad,f);
process.exit(0);
