// 2. adım YENİ ağaçta: 2.5.7 ile devredilmiş dosyada teklif / sipariş yazılır, Devri Geri Al ön bilgisi ne sayıyor?
import path from "node:path"; import { rmSync, cpSync } from "node:fs";
const A=process.env.AGAC, B=import.meta.dirname;
const { startTestServer, loginAdmin } = await import(`${A}/test/helpers.mjs`);
const o = await import(`${A}/test/fixtures/devir-d4c1-ortak.mjs`);
const kok=path.join(B,"v258"); rmSync(kok,{recursive:true,force:true}); cpSync(path.join(B,"v257"),kok,{recursive:true});
const NOW={ time: "2027-02-20T10:00:00+03:00", fixed: true };
let server = await startTestServer({ dataDir:path.join(kok,"data"), backupDir:path.join(kok,"backups"), now:NOW });
const { apiOf } = await import(`${A}/test/banka-210-ortak.mjs`); let api = apiOf(await loginAdmin(server)); const s=server.app.store;
console.log("surum", s.get("PRAGMA user_version").user_version);
const info0=(await o.onBilgi(api)).data; console.log("önce", JSON.stringify(info0.sonrakiKayit), JSON.stringify(info0.nedenler));
const T="/api/workspace/offers"; const L=[{name:"Mutfak dolabı",qty:1,unit:"Adet",unitPrice:30000,vatRate:20}];
for (const ad of ["Yıldız İnşaat","Demir Mobilya","Ak Yapı"]) { const r=await api.post(T,{kind:"offer",party:{name:ad},lines:L}); console.log(ad,r.status,r.data.number); }
const c=(await api.get("/api/workspace/accounts?limit=5")).data.accounts?.[0];
const r=await api.post(T,{kind:"order",accountId:c.id,lines:L}); console.log("sipariş",r.status,r.data.number||JSON.stringify(r.data));
const info=(await o.onBilgi(api)).data; console.log("sonra", JSON.stringify(info.sonrakiKayit), JSON.stringify(info.nedenler));
const st=await o.startGeriAl(api,{kayitSayisi:info.sonrakiKayit?.toplam??0}); console.log("başlat",st.status);
const job=await o.waitUndo(api,st.data.id); console.log(job.state, JSON.stringify(job.sonrakiKayit), JSON.stringify(job.sonuc||job.nedenler).slice(0,900), JSON.stringify(job.uyarilar||[]).slice(0,600));
await server.app.close();
server = await startTestServer({ dataDir:path.join(kok,"data"), backupDir:path.join(kok,"backups"), now:NOW }); api=apiOf(await loginAdmin(server));
console.log("geri aldıktan sonra belge:", (await api.get(T)).data.counts, (await api.get(T+"?kind=order")).data.counts);
await server.app.close();
