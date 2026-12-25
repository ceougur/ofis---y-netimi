// §1.9: aynı caride iki bozuk Değersiz satırı; ret kodu ve kapının nedeni okunur.
import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os"; import path from "node:path";
import { boot, must } from "./banka-210-ortak.mjs"; import { saat } from "./fixtures/para-254-ortak.mjs"; import { removeTestDir } from "./helpers.mjs";
const W="/api/workspace"; const s=saat("2026-10-06"); const kok=mkdtempSync(path.join(tmpdir(),"yer19-")); let side, api;
const ac=async()=>{ side=await boot({now:s.now,dataDir:path.join(kok,"veri"),backupDir:path.join(kok,"yedek")}); api=side.api; };
await ac();
const cari=async(ad,borc)=>{ const {id}=await must("cari",api.post(`${W}/accounts`,{name:ad,type:"customer",registeredOn:"2026-09-01"})); await must("borç",api.post(`${W}/accounts/${id}/entries`,{kind:"debt",amount:String(borc),date:"2026-10-01",similarOk:true})); return id; };
const did=async(C,t)=>(await must("şüpheli",api.post(`${W}/accounts/${C}/doubtful`,{amount:String(t),date:"2026-10-06",reason:"other"}))).record.id;
const wo=async(C,d)=>{ await must("değersiz",api.post(`${W}/accounts/${C}/doubtful/${d}/write-off`,{amount:"50",date:"2026-10-25"})); };
const denetim=async()=>{ const r=await must("mt",api.get(`${W}/ledger/integrity`)); const c=r.checks.find(x=>x.code==="doubtful:records"); return {ok:c?.ok,count:c?.count,sample:c?.sample,hint:c?.hint,obur:r.failures?.map(f=>f.code+"|"+(f.difference||0)+"|"+(f.count||0))}; };
const boz=async(ids,t)=>{ for(const id of ids){ side.db.prepare("UPDATE account_entries SET amount=? WHERE id=?").run(t,id); side.db.prepare("UPDATE fin_events SET try_minor=? WHERE type='doubtful_writeoff' AND src_id=? AND status='active'").run(t*100,id);} await side.server.close(); await ac(); };
const satirlar=C=>side.db.prepare("SELECT id, source_id AS did, amount FROM account_entries WHERE account_id=? AND source='doubtful' ORDER BY rowid").all(C);
const hal=process.argv[2];
s.gun("2026-10-06");
if(hal==="ayni"){ // bir cari, iki şüpheli kayıt, birer Değersiz satırı
  const C=await cari("İki Kayıtlı",5000); const d1=await did(C,500), d2=await did(C,500); s.gun("2026-10-25"); await wo(C,d1); await wo(C,d2);
  const r=satirlar(C); await boz(r.map(x=>x.id),600); console.log("ÖNCE",JSON.stringify(await denetim(),null,1));
  for(const x of r){ const y=await api.del(`${W}/accounts/${C}/doubtful/${x.did}/write-offs/${x.id}`); console.log("SİL",y.status,y.code,JSON.stringify(y.data).slice(0,900)); }
  console.log("SONRA",JSON.stringify(await denetim()).slice(0,600));
}else if(hal==="tekkayit"){ // bir şüpheli kayıt, iki Değersiz satırı
  const C=await cari("Tek Kayıtlı",5000); const d1=await did(C,500); s.gun("2026-10-25"); await wo(C,d1); await wo(C,d1);
  const r=satirlar(C); await boz(r.map(x=>x.id),600); console.log("ÖNCE",JSON.stringify(await denetim(),null,1));
  for(const x of r){ const y=await api.del(`${W}/accounts/${C}/doubtful/${x.did}/write-offs/${x.id}`); console.log("SİL",y.status,y.code,JSON.stringify(y.data).slice(0,900)); }
  console.log("SONRA",JSON.stringify(await denetim()).slice(0,600));
}else{ const L=[]; for(const ad of ["Bir","İki"]){ const C=await cari(ad,5000); const d=await did(C,500); L.push([C,d]); } s.gun("2026-10-25"); for(const [C,d] of L) await wo(C,d);
  const r=L.map(([C])=>({C,...satirlar(C)[0]})); await boz(r.map(x=>x.id),600); console.log("ÖNCE",JSON.stringify(await denetim(),null,1));
  for(const x of r){ const y=await api.del(`${W}/accounts/${x.C}/doubtful/${x.did}/write-offs/${x.id}`); console.log("SİL",y.status,y.code,JSON.stringify(y.data).slice(0,900)); }
}
await side.server.close(); removeTestDir(kok);
