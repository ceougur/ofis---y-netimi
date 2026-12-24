// F1 + (b): v2.0.26 → v2.5.4 (gerçek kod, gerçek ekran) → DEPO. Her kullanıcı dokunmadan kaydedilir.
import fs, { cpSync, mkdtempSync } from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url"; import { chromium } from "playwright";
const YENI="/home/user/ofis---y-netimi/.claude/worktrees/agent-ab2c23ac32181d9f8", ESKI="/root/destek-ortam/dk-kucuk-e2/eski", K="/root/destek-ortam/dk-kucuk-e2";
const { bootVersion }=await import(`${YENI}/test/guvenilirlik/surumler.mjs`);
const out=`${K}/ekran-f1`; fs.mkdirSync(out,{recursive:true});
const root=mkdtempSync(`${K}/tmp/f1-`); const dirs=n=>({dataDir:path.join(root,n,"data"),backupDir:path.join(root,n,"backups")});
const P="Personel-Kisi-2026!";
const must=async(l,p)=>{const r=await p;if(r.status>=300)throw new Error(l+": "+r.status+" "+JSON.stringify(r.data).slice(0,300));return r.data;};
const b=await chromium.launch(); const hata=[];
async function yonetim(s,sf){const c=await b.newContext({viewport:{width:1366,height:900},locale:"tr-TR"});await c.addInitScript(()=>document.addEventListener("DOMContentLoaded",()=>document.head.appendChild(Object.assign(document.createElement("style"),{textContent:"#hof-license-bar,.hof-license-notice{display:none!important}"}))));
 const p=await c.newPage();p.setDefaultTimeout(20000);p.on("pageerror",e=>hata.push(e.message));await p.goto(s.base+"/");await p.fill("#hof-auth input[name=username]","admin");await p.fill("#hof-auth input[name=password]",sf);await Promise.all([p.waitForEvent("load"),p.click('#hof-auth button[type="submit"]')]);await p.waitForFunction(()=>window.HOF?.user);await p.goto(s.base+"/admin.html#users");await p.waitForSelector("#adm-users tr[data-id]");return p;}
const SF=(await import(`${YENI}/test/helpers.mjs`)).ADMIN_PASSWORD;
const kisi=(s,u)=>{const r=s.app.store.get("SELECT id,role,role_key,grants_json g FROM users WHERE username=?",u);return r;};
const etkili=async s=>{const a=await s.login();const d=await must("k",a.get("/api/admin/users"));return Object.fromEntries((d.users||d).map(u=>[u.username,{p:u.permissions,g:u.grants,rk:u.roleKey}]));};
async function kaydet(p,id,degis){await p.click(`#adm-users tr[data-id="${id}"] [data-perms]`);await p.waitForSelector(".adm-perm-panel [data-perm-save]");const ozet=(await p.textContent("[data-summary]")).trim();if(degis)await degis(p);const oz2=(await p.textContent("[data-summary]")).trim();
 await p.evaluate(()=>document.querySelectorAll(".hof-toast").forEach(n=>n.remove()));await p.click(".adm-perm-panel [data-perm-save]");await p.waitForFunction(()=>!document.querySelector(".adm-perm-panel"));await p.waitForTimeout(250);
 const t=await p.evaluate(()=>[...document.querySelectorAll(".hof-toast")].map(n=>n.textContent).join("|"));const hap=(await p.textContent(`#adm-users tr[data-id="${id}"] [data-perms]`)).replace(/\s+/g," ").trim();return {ozet,oz2,t:t.replace(/\s+/g," ").slice(0,110),hap};}
const norm=g=>{const o=JSON.parse(g||"{}");const a=Array.isArray(o)?{add:o,remove:[]}:o;return JSON.stringify({add:[...a.add].sort(),remove:[...a.remove].sort()});};
// 1) v2.0.26
let s=await bootVersion("v2.0.26",dirs("o")); let a=await s.login();
const rol=async(n,p)=>{const d=await must(n,a.post("/api/admin/roles",{name:n,description:"",permissions:p}));return d.id||d.role?.id||d.role?.key||d.key;};
const vez=await rol("Veznedar",["cash.view","cash.manage","accounts.view","accounts.collect"]); const sek=await rol("Sekreter",["records.create","accounts.view"]);
const u=(username,role,grants)=>a.post("/api/admin/users",{username,name:username.toUpperCase(),role,password:P,mustChangePassword:false,...(grants?{grants}:{})}).then(r=>must(username,r));
await u("avk1","avukat");await u("avk2","avukat",{add:[],remove:["cash.view"]});await u("per1","personel");await u("per2","personel",{add:["cash.manage","cash.view"],remove:["phones.create"]});await u("muh1","muhasebe");await u("muh2","muhasebe",{add:[],remove:["cheques.manage"]});
await u("vez1",vez);await u("vez2",vez,{add:["invoices.view"],remove:["cash.manage"]});await u("sek1",sek,{add:["cash.manage","cash.view"],remove:[]});
await s.close();
// 2) v2.5.4: göç + 2.5.4 ekranından dokunmadan kaydedilenler + yeni kullanıcı
s=await bootVersion("v2.5.4",dirs("o"));a=await s.login();let p=await yonetim(s,SF);
console.log("2.5.4 göç sonrası:");for(const x of ["avk1","per2","muh2","vez1","vez2","sek1"])console.log("  ",x,kisi(s,x).g);
await a.post("/api/admin/users",{username:"avk3",name:"AVK3",role:"avukat",password:P,mustChangePassword:false});await a.post("/api/admin/users",{username:"per3",name:"PER3",role:"personel",password:P,mustChangePassword:false});
await p.reload();await p.waitForSelector("#adm-users tr[data-id]");
for(const x of ["avk3","muh2","sek1","per3"]){const r=await kaydet(p,kisi(s,x).id);console.log("  2.5.4 ekranından dokunmadan",x,"→",kisi(s,x).g,"|",r.t);}
// ekranı taklit: gizli yetkilerin her birleşimi + bilinmeyen anahtar + eski dizi biçimi
const ek=[["giz1","avukat",{add:[],remove:["bank.statement"]}],["giz2","avukat",{add:[],remove:["bank.reconcile"]}],["giz3","personel",{add:["bank.statement"],remove:[]}],["giz4","personel",{add:["bank.reconcile"],remove:["notes.write"]}],["giz5","muhasebe",{add:["bank.statement"],remove:["bank.reconcile"]}],["giz6","personel",{add:["bank.statement","bank.reconcile"],remove:[]}],["giz7","personel",{add:[],remove:["bank.statement"]}]];
for(const [n,r,g] of ek)await u(n,r,g);
await u("bil","personel");s.app.store.run("UPDATE users SET grants_json=? WHERE username='bil'",JSON.stringify({add:["bank_v21","eski.yetki","tasks.create"],remove:["x.y"]}));
await u("dizi","personel");s.app.store.run("UPDATE users SET grants_json=? WHERE username='dizi'",JSON.stringify(["overview.view"]));
const once254=await etkili(s);await p.context().close();await s.close();
for(const n of ["yeni","eski"])cpSync(path.join(root,"o"),path.join(root,n),{recursive:true});
async function ac(ad){const D=ad==="yeni"?YENI:ESKI;const {createApp}=await import(pathToFileURL(`${D}/server/app.mjs`).href);const app=createApp({...dirs(ad),logLevel:"error",scheduleBackups:false,env:{HUKUK_ADMIN_PASSWORD:SF,HUKUK_DATASET_AUTOSYNC:"0"},license:{enforce:false}});const {port}=await app.listen(0,"127.0.0.1");const base=`http://127.0.0.1:${port}`;
 const {createClient}=await import(`${YENI}/test/helpers.mjs`);const {apiOf}=await import(`${YENI}/test/guvenilirlik/surumler.mjs`);return {app,base,close:()=>app.close(),login:async(u="admin",pw=SF)=>{const c=createClient(base);const r=await c.login(u,pw);if(r.status!==200)throw new Error("giriş "+r.status);return apiOf(c);}};}
for(const ad of ["eski","yeni"]){
 s=await ac(ad);const e0=await etkili(s);p=await yonetim(s,SF);let kotu=0;console.log(`\n=== ${ad}: dokunmadan kaydet`);
 for(const x of Object.keys(e0).filter(x=>e0[x].rk!=="admin")){const g0=kisi(s,x);const guncFark=JSON.stringify(once254[x].p)!==JSON.stringify(e0[x].p);const r=await kaydet(p,g0.id);const e1=(await etkili(s))[x];const g1=kisi(s,x).g;
  const et=JSON.stringify(e1.p)===JSON.stringify(e0[x].p), kf=JSON.stringify(e1.g)===JSON.stringify(e0[x].g), ham=norm(g0.g)===norm(g1);
  if(!et||!kf)kotu++;console.log(` ${et&&kf?"ok ":"!! "}${x} güncelleme-yetki-değişti=${guncFark} etkili=${et} fark=${kf} ham=${ham} | özet:${r.ozet} | hap:${r.hap} | ${r.t}${et&&kf&&ham?"":` | ${g0.g} → ${g1}`}`);}
 console.log(` ${ad}: değişen kullanıcı ${kotu}`);
 if(ad==="yeni"){
  await p.screenshot({path:out+"/liste.png",fullPage:true});
  const tikla=k=>async q=>{await q.locator(`.adm-perm-panel [data-perm="${k}"]`).scrollIntoViewIfNeeded();await q.click(`.adm-perm-panel [data-perm="${k}"]`);};
  const fark=(x,y)=>({arti:y.filter(k=>!x.includes(k)),eksi:x.filter(k=>!y.includes(k))});
  console.log("--- tek kutu değiştir");
  for(const [x,k] of [["avk1","bank.reconcile"],["avk3","bank.reconcile"],["giz1","cash.view"],["giz3","bank.reconcile"],["giz5","bank.reconcile"],["sek1","bank.reconcile"],["vez2","notes.write"],["muh2","cheques.manage"]]){const e=(await etkili(s))[x];const r=await kaydet(p,kisi(s,x).id,tikla(k));const f=(await etkili(s))[x];console.log("  ",x,k,JSON.stringify(fark(e.p,f.p)),"|",r.oz2,"|",r.hap,"|",r.t,"|",kisi(s,x).g);}
  // resim + klavye
  await p.click(`#adm-users tr[data-id="${kisi(s,"avk3").id}"] [data-perms]`);await p.locator('.adm-perm-panel [data-perm="bank.reconcile"]').scrollIntoViewIfNeeded();await p.focus('.adm-perm-panel [data-perm="bank.reconcile"]');await p.keyboard.press("Space");await p.waitForTimeout(200);await p.screenshot({path:out+"/panel.png"});
  console.log("   etiket:",(await p.textContent('.adm-perm:has([data-perm="bank.reconcile"])')).replace(/\s+/g," ").trim(),"| statement kutusu:",await p.locator('[data-perm="bank.statement"]').count());
  await p.click(".adm-perm-panel [data-perm-cancel]");
  console.log("--- Rol Varsayılanına Dön");
  for(const x of ["giz5","giz1","per2","sek1"]){const e=(await etkili(s))[x];const r=await kaydet(p,kisi(s,x).id,q=>q.click("[data-perm-reset]"));const f=(await etkili(s))[x];console.log("  ",x,JSON.stringify(fark(e.p,f.p)),"|",r.oz2,"|",r.hap,"|",r.t,"|",kisi(s,x).g);}
  console.log("--- Tümü (Banka)");{const x="per1";const e=(await etkili(s))[x];const r=await kaydet(p,kisi(s,x).id,q=>q.click('.adm-perm-group:has([data-perm="bank.view"]) [data-perm-all]'));const f=(await etkili(s))[x];console.log("  ",JSON.stringify(fark(e.p,f.p)),r.hap,r.t);}
  console.log("--- rol değiştir + dokunmadan kaydet");
  for(const [x,nr] of [["giz2","personel"],["giz3","avukat"],["giz4","muhasebe"],["avk1","muhasebe"],["giz7","avukat"],["vez2","avukat"]]){await p.selectOption(`#adm-users tr[data-id="${kisi(s,x).id}"] select.adm-role`,nr);await p.waitForTimeout(500);const e=(await etkili(s))[x];const g=kisi(s,x).g;const r=await kaydet(p,kisi(s,x).id);const f=(await etkili(s))[x];console.log("  ",x,"→",nr,"etkili aynı",JSON.stringify(e.p)===JSON.stringify(f.p),"|",g,"→",kisi(s,x).g,"|",r.hap,"|",r.t);}
  console.log("--- yönetici yapıp geri al");{const x="giz5";const g=kisi(s,x).g;await p.selectOption(`#adm-users tr[data-id="${kisi(s,x).id}"] select.adm-role`,"admin");await p.click('.hof-modal-backdrop.is-visible [data-answer="yes"]');await p.waitForTimeout(500);await p.selectOption(`#adm-users tr[data-id="${kisi(s,x).id}"] select.adm-role`,"muhasebe");await p.waitForTimeout(500);console.log("  ",g,"→",kisi(s,x).g);}
  console.log("--- yarış: panel açıkken başka yönetici değiştirir");{const x="muh1",id=kisi(s,x).id,ap=await s.login();await p.click(`#adm-users tr[data-id="${id}"] [data-perms]`);await p.waitForSelector(".adm-perm-panel");await must("öbür",ap.client.raw?ap.client.raw("PATCH",`/api/admin/users/${id}`,{body:JSON.stringify({grants:{add:[],remove:["bank.reconcile","bank.statement","cash.manage"]}}),headers:{"content-type":"application/json"}}):null);const arada=kisi(s,x).g;await p.waitForTimeout(1500);const acik=await p.locator(".adm-perm-panel").count();if(acik)await p.click(".adm-perm-panel [data-perm-save]");await p.waitForTimeout(500);console.log("   arada",arada,"| panel açık",acik,"| sonra",kisi(s,x).g);}
  console.log("--- yeni kullanıcı (ekrandan)");await p.reload();await p.waitForSelector("#adm-users tr[data-id]");
  for(const [un,r,degis] of [["yavk","avukat",null],["yper","personel","bank.reconcile"],["yvez",vez,null]]){await p.click('button:has-text("Yeni Kullanıcı")');const M=".hof-modal-backdrop.is-visible";await p.fill(`${M} [name=name]`,un+" Kişi");await p.fill(`${M} [name=username]`,un);await p.selectOption(`${M} [name=role]`,r);await p.fill(`${M} [name=password]`,P);if(degis){await p.click(`${M} details summary`);await p.locator(`${M} [data-perm="${degis}"]`).scrollIntoViewIfNeeded();await p.click(`${M} [data-perm="${degis}"]`);}await p.click(`${M} button[type=submit]`);await p.waitForTimeout(900);const f=(await etkili(s))[un];console.log("  ",un,r===vez?"Veznedar":r,kisi(s,un)?.g,"yetki",f?.p.length,"reconcile",f?.p.includes("bank.reconcile"),"statement",f?.p.includes("bank.statement"));}
  // sunucu: onay ucu
  console.log("--- onay ucu (sunucu)");const id=kisi(s,"yper").id;for(const tur of ["açık","kapalı"]){const k=await s.login("yper",P);const r=await k.post("/api/workspace/bank/pos/items/confirm",{posId:"yok",valueDate:"2026-01-01",amount:"1"});console.log("  ",tur,r.status,(r.data?.error||JSON.stringify(r.data)).slice(0,140));if(tur==="açık"){await p.reload();await p.waitForSelector("#adm-users tr[data-id]");await kaydet(p,id,tikla("bank.reconcile"));}}
  // özel rol: düzenle dokunmadan
  console.log("--- özel rol dokunmadan");const rg=()=>s.app.store.get("SELECT permissions_json g FROM roles WHERE id=?",vez).g;const r0=rg();await p.click(`[data-role="${vez}"] button:has-text("Düzenle")`);await p.click(".hof-modal-backdrop.is-visible button[type=submit]");await p.waitForTimeout(700);console.log("  ",r0,"→",rg());
 }
 await p.context().close();await s.close();
}
console.log("sayfa hatası",hata.length,hata.slice(0,3));await b.close();fs.rmSync(root,{recursive:true,force:true});process.exit(0);
