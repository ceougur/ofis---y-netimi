import fs from "node:fs";import {YENI,ESKI,K,KISI,MODAL,TOP,uyu,tek,kok,hata,must,sunucu,b,giris,yukle,satirlar,adim} from "./ortak.mjs";
const E=K+"/ekran-f45";fs.mkdirSync(E,{recursive:true});
for(const [ad,D] of [["YENİ",YENI],["ESKİ",ESKI]]){
 console.log("\n========== "+ad);
 await adim("F4 tek sayfa, iki sekme, aynı No başka kişi",async()=>{
  const s=await sunucu(D,kok("f4"));const ben=(await must("me",s.api.get("/api/auth/me")));
  await yukle(s.api,"Dosyalar",null,"replace",[{name:"Dosyalar",matrix:[["Dosya No","Müvekkil","Durum"],["2026/12","Nil Er","Açık"],["2026/13","Can Tan","Açık"],["","Veli Dosyasız","Açık"]]},{name:"Arşiv",matrix:[["Dosya No","Müvekkil","Durum"],["2026/12","Mehmet Başka","Kapalı"],["2026/77","Arşiv Kişi","Kapalı"]]}]);
  const R=await satirlar(s.api);console.log("  satırlar",R.map(r=>`${r.__sheet}:${r["Müvekkil"]}:${r.__hofKey}`).join(" ; "));
  const veli=R.find(r=>r["Müvekkil"]==="Veli Dosyasız").__hofKey;
  const gorev=(title,caseKey)=>must(title,s.api.post("/api/workspace/tasks",{title,caseKey,assigneeId:ben.id||ben.user?.id,priority:"normal"}));
  const p=await giris(s);await p.waitForFunction(()=>window.HOF?.data?.rows?.length>=5&&window.HOF.plans?.recordLabel);
  // görev gerçekten Arşiv sekmesindeki Mehmet'in kartından
  await p.evaluate(()=>window.HOF.revealRecord("2026/12",{tab:"Arşiv"}));await uyu(600);console.log("  görev verilirken açık satır:",tek(await p.textContent("table tr.selected").catch(()=>"yok")));
  await gorev("Mehmet işi","2026/12");await gorev("Can işi","2026/13");await gorev("Veli işi",veli);await gorev("Arşiv işi","2026/77");
  await p.evaluate(()=>window.HOF.revealRecord("2026/13"));await uyu(500);
  const liste=async()=>{await p.evaluate(()=>{window.HOF.workspace.openTasks("mine");});await p.waitForSelector(`${TOP} [data-list] article`);await uyu(300);return p.$$eval(`${TOP} [data-list] article`,n=>n.map(x=>`${x.querySelector("b").textContent.trim()} → ${x.querySelector("small").textContent.replace(/\s+/g," ").trim()} [${x.querySelector("[data-go]")?"DÜĞME":"yok"}]`));};
  const git=async bas=>{await p.locator(`${TOP} [data-list] article:has-text("${bas}") [data-go]`).click();await uyu(1200);return tek(await p.textContent("table tr.selected").catch(()=>"SEÇİLİ YOK"))+" | bildirim: "+tek(await p.evaluate(()=>[...document.querySelectorAll(".hof-toast")].map(n=>n.textContent).join("|")));};
  for(const l of await liste())console.log("   ",l);await p.screenshot({path:`${E}/f4-${ad}.png`});
  console.log("  Mehmet işi →",await git("Mehmet işi"));for(const x of ["Can işi","Veli işi","Arşiv işi"]){await liste();console.log(`  ${x} →`,await git(x));}
  // kayıt silinmiş
  const del=await s.api.del("/api/workspace/records/"+encodeURIComponent("2026/13"),{});console.log("  silme ucu",del.status);
  await liste();const acikken=await p.locator(`${TOP} [data-list] article:has-text("Can işi") [data-go]`).count();console.log("  silindikten sonra düğme",acikken,acikken?await git("Can işi"):"");
  await p.keyboard.press("Escape");await p.reload();await p.waitForFunction(()=>window.HOF?.data?.rows?.length>=3);for(const l of await liste())console.log("    (yenilendi)",l);
  // ikinci sayfa eklenir, sonra ilk sayfa silinir: tek sayfa kalır, aynı No başka kişi
  await p.keyboard.press("Escape");await yukle(s.api,"Rehber",[["Dosya No","Müvekkil","Durum"],["2026/12","Rehber Kişi","Açık"],["2026/99","Lale Uz","Açık"]],"session");await p.reload();await p.waitForFunction(()=>window.HOF?.data?.rows?.length>=2);for(const l of await liste())console.log("    (iki sayfa)",l);
  await p.keyboard.press("Escape");const pg=await p.evaluate(()=>window.HOF.sessions.pages().map(x=>({k:x.key,n:x.name,c:x.current})));const dosya=pg.find(x=>/Dosyalar/.test(x.n));const x=await s.api.del("/api/workspace/sessions/"+encodeURIComponent(dosya?.k||"-"),{confirm:true});console.log("  ilk sayfayı sil",x.status,JSON.stringify(pg));
  await uyu(1200);await p.reload();await p.waitForFunction(()=>window.HOF?.data?.rows?.length>=2);for(const l of await liste())console.log("    (ilk sayfa silindi)",l);
  await p.context().close();await s.app.close();});
 await adim("F4 serbest sayfa",async()=>{
  const s=await sunucu(D,kok("f4s"));const ben=(await must("me",s.api.get("/api/auth/me")));await yukle(s.api,"Dosyalar",[["Dosya No","Müvekkil","Durum"],["2026/12","Nil Er","Açık"]]);
  const f=await s.api.post("/api/workspace/free",{name:"Notlar",columns:["Ad","Not"],rows:[["Zeki","a"]]});console.log("  serbest",f.status,JSON.stringify(f.data).slice(0,160));const R=await satirlar(s.api);const k=R.find(r=>r.__hofFree)?.__hofKey;console.log("  anahtar",k);
  const p=await giris(s);await p.waitForFunction(()=>window.HOF?.data?.rows?.length>=1);console.log("  sayfa sayısı",await p.evaluate(()=>window.HOF.sessions.pages().length));
  if(k){await must("g",s.api.post("/api/workspace/tasks",{title:"Serbest işi",caseKey:k,assigneeId:ben.id||ben.user?.id}));await p.evaluate(()=>{window.HOF.workspace.openTasks("mine");});await p.waitForSelector(`${TOP} [data-list] article`);console.log("  ",tek(await p.textContent(`${TOP} [data-list] article`)));}
  await p.context().close();await s.app.close();});
 await adim("F5 not kutusu",async()=>{
  const s=await sunucu(D,kok("f5"));const M=(x,y="arandı")=>[["Dosya No","Müvekkil","AÇIKLAMA"],["2026/21","Ece Koç",x],["2026/22","Can Aksoy",y],["2026/23","Boş Kişi",""]];await yukle(s.api,"Takip",M("tablo1"));
  const {sector}=await must("sektör",s.api.post("/api/workspace/sectors/custom",{name:"Takip Masası",record:"dosya",modules:{tahsilat:true,haciz:true}}));await must("uygula",s.api.post("/api/workspace/insight/sector",{sectorId:sector.id,source:"manual"}));
  const db=()=>JSON.stringify(s.app.store.all("SELECT case_key k,note,version v FROM case_notes ORDER BY case_key").map(r=>`${r.k}=${r.note}(v${r.v})`));const KUTU=".note-section textarea";
  const p=await giris(s);const ac=async k=>{await p.waitForFunction(q=>window.HOF?.data?.rows?.some(r=>r.__hofKey===q),k);await p.evaluate(q=>window.HOF.revealRecord(q),k);await p.waitForSelector(KUTU);await uyu(450);};
  const bild=()=>p.evaluate(()=>[...document.querySelectorAll("[data-sonner-toast],.hof-toast")].map(n=>n.textContent.replace(/\s+/g," ")).join(" || "));
  const kay=async()=>{await p.locator(KUTU).scrollIntoViewIfNeeded();const o=await bild();await p.click(".note-section .save-note");await uyu(700);const n=await bild();return n===o?"(yeni bildirim yok) "+n.slice(0,90):n.slice(0,170);};
  const yaz=async t=>{await p.click(KUTU);await p.keyboard.press("Control+A");await p.keyboard.press("Delete");if(t)await p.keyboard.type(t,{delay:15});};
  await ac("2026/21");console.log("  1 dokunmadan:",await kay(),db());
  await yaz("not bir");console.log("  2 yaz:",await kay(),db());console.log("  3 yeniden bas:",await kay(),db());
  await yaz("");console.log("  4 sil:",await kay(),db(),"kutu:",JSON.stringify(await p.inputValue(KUTU)));await ac("2026/22");await ac("2026/21");console.log("  4b dönünce kutu:",JSON.stringify(await p.inputValue(KUTU)));
  await yaz("tablo1");console.log("  5 tabloyla aynı yaz (silinmiş nottan sonra):",await kay(),db());
  await yaz("yarım kalan");await ac("2026/22");console.log("  6 kaydetmeden kart değiş: kutu",JSON.stringify(await p.inputValue(KUTU)),"kaydet:",await kay(),db());await yaz("can notu");console.log("  6b",await kay(),db());
  await ac("2026/21");console.log("  7 21'e dön kutu",JSON.stringify(await p.inputValue(KUTU)),await kay(),db());
  // tablo değişir, kart açıkken
  await ac("2026/23");await yaz("boşa not");await yukle(s.api,"Takip",[["Dosya No","Müvekkil","AÇIKLAMA"],["2026/21","Ece Koç","tablo2"],["2026/22","Can Aksoy","kapandı"],["2026/23","Boş Kişi","yeni açıklama"]]);await uyu(2500);
  console.log("  8 tablo değişti, yazılmış kutu:",JSON.stringify(await p.inputValue(KUTU).catch(()=>"?")),"kaydet:",await kay(),db());
  await p.reload();await ac("2026/23");console.log("  8b kutu",JSON.stringify(await p.inputValue(KUTU)));
  // sunucuya ulaşılamadı
  await ac("2026/22");await yaz("KAYIP OLMASIN");await p.route(/case-notes\//,r=>r.fulfill({status:500,contentType:"application/json",body:JSON.stringify({ok:false,error:"Sunucu işlemi tamamlayamadı."})}));console.log("  9 sunucu 500:",await kay(),db());await p.screenshot({path:`${E}/f5-500-${ad}.png`});await p.unroute(/case-notes\//);
  await uyu(6500);console.log("  9b sunucu düzeldi, yeniden bas:",await kay(),db());await p.screenshot({path:`${E}/f5-500-yeniden-${ad}.png`});await p.reload();await ac("2026/22");console.log("  9c yenileyince kutu:",JSON.stringify(await p.inputValue(KUTU)),db());
  // öbür bilgisayar yazdı, bizimki kendi eski notunu yeniden basar
  await yaz("bizim not");await kay();const o=await s.istemci();await must("öbür",o.put("/api/workspace/case-notes/"+encodeURIComponent("2026/22"),{note:"öbür not"}));await uyu(1500);console.log("  10 öbürü yazdı; biz yeniden bas:",await kay(),db());
  await p.context().close();await s.app.close();});
}
console.log("sayfa hatası",hata.length,hata.slice(0,3));await b.close();process.exit(0);
