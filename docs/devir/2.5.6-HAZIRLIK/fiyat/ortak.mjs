import path from "node:path"; import { mkdtempSync, rmSync } from "node:fs"; import { pathToFileURL } from "node:url"; import { DatabaseSync } from "node:sqlite";
export const YENI="/root/destek-ortam/yer-fiyat-bul/yeni", ESKI="/root/destek-ortam/ana-yk/v254-agac";
const mods={}; const H=async r=>mods[r]??=await import(pathToFileURL(path.join(r,"test/helpers.mjs")));
export async function ac(root,time,dirs){
  const h=await H(root); const s=await h.startTestServer({now:{time,fixed:true},gateVerify:true,...(dirs||{})}); const c=s.client();
  const l=await h.loginAdmin(s); const f=async(m,u,b)=>{const r=m==="get"||m==="del"?await l[m](u):await l[m](u,b); return {status:r.status,d:r.data?.data??r.data};};
  const api={s,dirs:{dataDir:s.dataDir,backupDir:s.backupDir},ham:f,
    async g(u){const r=await f("get",u); if(r.status!==200) throw Error("GET "+u+" "+r.status+JSON.stringify(r.d).slice(0,400)); return r.d;},
    async p(u,b,m="post"){const r=await f(m,u,b); if(r.status!==200) throw Error(m+" "+u+" "+r.status+JSON.stringify(r.d).slice(0,500)); return r.d;}, kapat:()=>s.app.close()};
  return api;
}
export const klasor=ad=>{const r=mkdtempSync(path.join(process.env.TMPDIR,ad+"-")); return {r,dirs:{dataDir:path.join(r,"d"),backupDir:path.join(r,"b")},sil:()=>rmSync(r,{recursive:true,force:true})};};
const bekle=async(a,u,bit)=>{for(let i=0;i<6000;i++){const j=await a.g(u); if(bit(j)) return j; await new Promise(r=>setTimeout(r,30));} throw Error("süre "+u);};
export async function devret(a,option="borc-alacak"){
  const s=await a.p("/api/admin/devir/preview",{company:"sirket-001",cutoff:"2026-12-31",option});
  const o=await bekle(a,"/api/admin/devir/preview/"+s.id,j=>j.state!=="running");
  if(o.state!=="done") throw Error("önizleme "+JSON.stringify(o).slice(0,500));
  const r=await a.p("/api/admin/devir/uygula",{company:"sirket-001",cutoff:"2026-12-31",option,previewId:s.id});
  const j=await bekle(a,"/api/admin/devir/uygula/"+r.id,j=>j.state!=="running");
  if(j.state!=="done") throw Error("devir "+JSON.stringify(j.nedenler||j).slice(0,800)); return {onizleme:o,is:j};
}
export async function yenile(a){
  const s=await a.p("/api/admin/devir/yenile",{company:"sirket-001",gerekce:"sınama",uyari:true,ikinciOnay:true});
  const o=s.state==="oturum"?s:await bekle(a,"/api/admin/devir/yenile/"+s.id,j=>j.state!=="running");
  if(o.state!=="oturum") throw Error("oturum "+JSON.stringify(o.nedenler||o).slice(0,800));
  await a.p(`/api/admin/devir/yenile/${s.id}/bitir`,{});
  const j=await bekle(a,"/api/admin/devir/yenile/"+s.id,j=>j.state!=="running"&&j.state!=="oturum");
  if(j.state!=="done") throw Error("yenile "+JSON.stringify(j.nedenler||j).slice(0,800)); return j;
}
export const vt=(a,sql,...x)=>{const db=new DatabaseSync(a.s.app.config.dbPath,{readOnly:true}); try{return db.prepare(sql).all(...x).map(r=>({...r}))}finally{db.close()}};
