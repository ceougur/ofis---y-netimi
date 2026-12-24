import { sirket } from "./b3.mjs"; import * as x from "./ortak.mjs"; import { DatabaseSync } from "node:sqlite"; import fs from "node:fs"; import path from "node:path";
const { kes, sorgu, dokum, fark } = x; const ik = await import(`file://${x.YENI}/test/fixtures/ikiz-255-ortak.mjs`);
const { fatura, parcaliFatura, taksitliFatura, kart, taksite, tahsilat, iade, cek, karsiliksiz, once, elle, supheli, dagit } = ik;
const { __devirUygulamaTest: T } = await x.al("server/routes/devir.mjs");
const H = { P30B: [kart("01.12", 2, 300, "10.03"), fatura("05.12", 200, "20.03"), cek("28.12", 300, "11.01"), karsiliksiz("12.01", 0)],
  P01: [kart("01.12", 3, 300, "01.02"), taksite("10.12", 0, 3, 300)],
  R: [parcaliFatura("01.12", 840, "20.01"), once(iade("03.01", 0, 210)), elle("08.01", (p, o) => p.iptal(o.i[0].id ?? o.i[0]))] };
const gec = d => sorgu(d, "SELECT COUNT(*) n, COUNT(DISTINCT account_id) c, COUNT(DISTINCT run_id) r, group_concat(DISTINCT year) y FROM devir_history")[0];
const denetim = d => sorgu(d, "SELECT type, COUNT(*) n FROM audit_events WHERE type LIKE 'invoice.%' GROUP BY type").map(r => `${r.type}:${r.n}`).join(" ");
await sirket("kesinti, denetim izi, kök neden, sıfırla", H, { sonra: async ({ p, O, s, api, company, dosya, oz, yenile, side }) => {
  const d0 = dokum(dosya); const once0 = await oz();
  for (const [alan, deger] of [["kes", "yeni-yil"], ["diskDolu", "budama"], ["yenileKes", "yenile-yeni-yil"]]) {
    T[alan] = deger; let r; try { r = await yenile(); } catch (e) { r = "HATA " + e.message.slice(0, 300); } finally { T[alan] = ""; }
    console.log(`${alan}=${deger} →`, String(r).slice(0, 260), "| canlı farkı:", fark(d0, dokum(dosya)).length, "geçmiş", kes(gec(dosya)), "çalışma klasörü", fs.readdirSync(path.dirname(dosya)).filter(f => /devir|yenile|calis/i.test(f)));
  }
  console.log("denetim izi önce", denetim(dosya));
  console.log("sağlam yenile:", await yenile(), kes(gec(dosya)), "denetim izi sonra", denetim(dosya), "arşivde", denetim(path.join(path.dirname(dosya), "arsiv/2026/destekofis.sqlite")));
  // kök neden: devir anını geri koy + yeni yazım
  const db = new DatabaseSync(dosya); const v = JSON.parse(db.prepare("SELECT value v FROM settings WHERE key='devir.years'").get().v); console.log("yenileden sonra devir.years at", v[0].at, (await oz()).P30B); v[0].at = "2027-01-05T10:00:00.000Z"; db.prepare("UPDATE settings SET value=? WHERE key='devir.years'").run(JSON.stringify(v)); db.close();
  await p.kayit(O.P30B.C, "debt", 1, "2027-02-20"); await p.cari("Yeni Cari"); console.log("at 05.01'e konup 1 TL borç yazılınca", (await oz()).P30B);
  // Vazgeç izi
  const d1 = dokum(dosya); const job = await x.yenileBaslat(api, company); await api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {}); console.log("Vazgeç sonrası canlı farkı:", fark(d1, dokum(dosya)).length, kes(gec(dosya)));
  for (const mode of ["movements", "all"]) { const kod = (await api.get("/api/companies")).data.companies.find(c => c.id === company).code; const r = await api.post(`/api/companies/${company}/reset`, { mode, confirm: kod, password: (await x.al("test/helpers.mjs")).ADMIN_PASSWORD }); console.log("sıfırla", mode, r.status, r.status === 200 ? "" : kes(r.data, 250), kes(gec(dosya))); }
} });
// Yarım oturum: program kapanıp açılınca
{ const s = x.saat("2026-12-01"); const kok = x.tmp("yarim"); const dizin = { dataDir: `${kok}/d`, backupDir: `${kok}/b` }; let side = await x.boot({ log: x.log, now: s.now, ...dizin });
  const company = (await side.api.post("/api/companies", { name: "Yarım" })).data.company.id; let p = x.islemler(side.api, company); const o = { C: await p.cari("Bir"), k: [], f: [] };
  await parcaliFatura("01.12", 840, "20.01")[1](p, o); s.gun("2027-01-03"); await iade("03.01", 0, 210)[1](p, o); s.gun("2027-01-05"); console.log("\n### yarım oturum: devir", (await x.devret(side.api, company)).state); s.gun("2027-01-08"); await p.iptal(o.i[0].id ?? o.i[0]);
  const dosya = x.liveOf(side, company); const d0 = dokum(dosya); s.gun("2027-02-20"); await x.yenileBaslat(side.api, company); await side.server.app.close();
  side = await x.boot({ log: x.log, now: s.now, ...dizin }); console.log("açılıştan sonra canlı farkı", fark(d0, dokum(dosya)).length, "klasör", fs.readdirSync(path.dirname(dosya)));
  const w = await x.islemler(side.api, company).kayit(o.C, "in", 5, "2027-02-20").then(() => "200", e => e.message.slice(0, 200)); console.log("yazım", w);
  try { const j = await x.yenileBaslat(side.api, company); console.log("yeniden Yenile", (await x.bitir(side.api, j)).state, kes(gec(dosya))); } catch (e) { console.log("yeniden Yenile AÇILMADI", e.message.slice(0, 300)); } await side.server.app.close(); }
process.exit(0);
