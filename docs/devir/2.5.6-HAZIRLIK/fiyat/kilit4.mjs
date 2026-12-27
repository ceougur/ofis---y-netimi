// 2.5.6 soru 2 ve 3 (26.12.2026, ana oturum): node kilit4.mjs <program kopyası> <ad> <harfler>; harfler a–n (S nesnesi), her harf bir sıra. Beklenenler iş listesinin 1.1 ve 2.3 kartında.
process.env.HUKUK_LICENSE_URL ??= "http://127.0.0.1:9";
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
      elle:async f=>{tik(); await a.p(`${W}/stock/${u}`,{unitPrice:String(f)},"put");}, u,ted,
      duz:async(id,f)=>{tik(); const d=await a.g(`${W}/invoices/${id}`); await a.p(`${W}/invoices/${id}/edit`,{kind:"purchase",accountId:ted,number:d.number,issueDate:d.issueDate,updatedAt:d.updatedAt,force:true,pricesIncludeVat:false,lines:[{itemId:u,name:"Halı",qty:1,unitPrice:f,discountRate:0,vatRate:0}],payment:{cash:[],cheques:[],endorse:[]}});},
      gir:async(f,g)=>{tik(); const r=await a.p(`${W}/stock/${u}/moves`,{pay:"none",note:"g",kind:"in",qty:"1",unitPrice:String(f),date:g,similarOk:true}); return vt(a,"SELECT id FROM stock_moves ORDER BY rowid DESC LIMIT 1")[0].id;},
      hduz:async(id,f)=>{tik(); await a.p(`${W}/stock/${u}/moves/${id}`,{unitPrice:String(f)},"put");},
      sil:async id=>{tik(); const r=await a.ham("del",`${W}/stock/${u}/moves/${id}?force=1&cashForce=1`); if(r.status!==200) throw Error("sil "+r.status);},
      excel:async f=>{tik(); const m=[["Ürün","Birim","Birim Fiyat"],["Halı","Adet",String(f)]]; const p=await a.p(`${W}/stock/import/preview`,{matrix:m}); const r=await a.p(`${W}/stock/import`,{matrix:m,headerAt:p.headerAt,roles:p.roles,mode:"update"}); if(r.updated!==1) throw Error("excel "+JSON.stringify(r).slice(0,200));},
      kilit:async g=>{tik(); await a.p("/api/admin/period-lock",{lockedUntil:g,force:true},"put");}};
    await adim(x); x.gun("2027-01-08");
    const kart=vt(a,"SELECT unit_price p FROM stock_items")[0].p, donmus=vt(a,"SELECT c.unit_price p FROM ledger_valuation_cards c ORDER BY run DESC LIMIT 1")[0]?.p??"-";
    await devret(a); await a.kapat(); a=await ac(root,"2027-01-08T10:30:00+03:00",k.dirs);
    console.log(etiket,"|",ad,"| kart",kart,"| donmuş",donmus,"| AÇILIŞ",vt(a,"SELECT ROUND(SUM(amount),2) t FROM stock_moves WHERE devir_run<>''")[0].t);
  }catch(e){console.log("HATA",etiket,ad,e.message.slice(0,400))} finally{await a?.kapat().catch(()=>{}); k.sil();}
}

const sec=process.argv[4];
const S={
 k:()=>kos("2-3 ARALIK'ta karta ELLE yanlış 1.000, OCAK'ta elle 100, sonra 31.12 kilidi",async x=>{x.gun("2026-12-28"); await x.elle(1000); x.gun("2027-01-05"); await x.elle(100); await x.kilit("2026-12-31");}),
 l:()=>kos("2-4 aynısı, kilitsiz",async x=>{x.gun("2026-12-28"); await x.elle(1000); x.gun("2027-01-05"); await x.elle(100);}),
 m:()=>kos("2-5 OCAK'ta zam: elle 130, sonra 31.12 kilidi",async x=>{x.gun("2027-01-05"); await x.elle(130); await x.kilit("2026-12-31");}),
 n:()=>kos("2-6 ARALIK stok girişi 1.000, OCAK'ta elle 100, sonra 31.12 kilidi",async x=>{x.gun("2026-12-28"); await x.gir(1000,"2026-12-28"); x.gun("2027-01-05"); await x.elle(100); await x.kilit("2026-12-31");}),
 g:()=>kos("3b-4 ARALIK stok girişi 1.000, OCAK'ta giriş 110 yapılır",async x=>{x.gun("2026-12-28"); const id=await x.gir(1000,"2026-12-28"); x.gun("2027-01-05"); await x.hduz(id,110);}),
 h:()=>kos("3b-5 ARALIK stok girişi 1.000, OCAK'ta kart elle 110 (bugün kullanıcının yolu)",async x=>{x.gun("2026-12-28"); await x.gir(1000,"2026-12-28"); x.gun("2027-01-05"); await x.elle(110);}),
 i:()=>kos("2-1 OCAK'ta 180 alış, sonra 31.12 kilidi",async x=>{x.gun("2027-01-04"); await x.alis(180,"2027-01-04"); await x.kilit("2026-12-31");}),
 j:()=>kos("2-2 önce 31.12 kilidi, sonra OCAK'ta 180 alış",async x=>{x.gun("2027-01-02"); await x.kilit("2026-12-31"); x.gun("2027-01-04"); await x.alis(180,"2027-01-04");}),
 a:()=>kos("3b-1 Aralık faturası 1.000, OCAK'ta Düzenle 110",async x=>{x.gun("2026-12-28"); const id=await x.alis(1000,"2026-12-28"); x.gun("2027-01-05"); await x.duz(id,110);}),
 b:()=>kos("3b-2 Aralık faturası 1.000, ARALIK'ta Düzenle 110",async x=>{x.gun("2026-12-28"); const id=await x.alis(1000,"2026-12-28"); await x.duz(id,110);}),
 c:()=>kos("3b-3 Aralık faturası 1.000, Ocak'ta iptal + Aralık tarihiyle 110 yeniden",async x=>{x.gun("2026-12-28"); const id=await x.alis(1000,"2026-12-28"); x.gun("2027-01-05"); await x.iptal(id); await x.alis(110,"2026-12-28");}),
 d:()=>kos("3a-1 stok girişi 1.000, ARALIK'ta 110",async x=>{x.gun("2026-12-28"); const id=await x.gir(1000,"2026-12-28"); await x.hduz(id,110);}),
 e:()=>kos("3a-2 stok girişi 1.000, sonra alış 120, sonra giriş 110 yapılır",async x=>{x.gun("2026-12-28"); const id=await x.gir(1000,"2026-12-28"); x.gun("2026-12-29"); await x.alis(120,"2026-12-29"); await x.hduz(id,110);}),
 f:()=>kos("3a-3 FATURA 1.000, sonra alış 120, sonra ilk fatura 110 yapılır",async x=>{x.gun("2026-12-28"); const id=await x.alis(1000,"2026-12-28"); x.gun("2026-12-29"); await x.alis(120,"2026-12-29"); await x.duz(id,110);})};
for(const k of sec) await S[k](); process.exit(0);
