import * as x from "./ortak.mjs"; import fs from "node:fs"; import path from "node:path"; import { sirket } from "./b3.mjs";
const { kes, sorgu, dokum, fark } = x; const ik = await import(`file://${x.YENI}/test/fixtures/ikiz-255-ortak.mjs`); const { ROOT, restart, takas } = await x.al("test/fixtures/devir-d4b2-ortak.mjs");
const { __devirUygulamaTest: T } = await x.al("server/routes/devir.mjs");
const { fatura, parcaliFatura, kart, taksite, iade, cek, karsiliksiz, elle, once, tahsilat } = ik;
const gec = d => sorgu(d, "SELECT COUNT(*) n, COUNT(DISTINCT account_id) c, COUNT(DISTINCT run_id) r, group_concat(DISTINCT year) y FROM devir_history")[0];
const OT = j => u => `${u}${u.includes("?") ? "&" : "?"}hofArchive=2026&yenile=${j.id}`;
// 001
{ const s = x.saat("2026-12-01"); let side = await x.boot({ log: x.log, now: s.now }); let p = x.islemler(side.api, ROOT); const O = { R: { ad: "Cari R", k: [], f: [] }, P: { ad: "Cari P", k: [], f: [] } }; for (const o of Object.values(O)) o.C = await p.cari(o.ad);
  await parcaliFatura("01.12", 840, "20.01")[1](p, O.R); await kart("01.12", 3, 300, "01.02")[1](p, O.P); s.gun("2026-12-10"); await taksite("10.12", 0, 3, 300)[1](p, O.P); s.gun("2027-01-03"); await iade("03.01", 0, 210)[1](p, O.R); s.gun("2027-01-05");
  const { job } = await takas(side.api); console.log("001 devir", job.state); side = await restart(side, { now: s.now }); p = x.islemler(side.api, ROOT); s.gun("2027-01-08"); await p.iptal(O.R.i[0].id ?? O.R.i[0]);
  const dosya = path.join(side.server.dataDir, "destekofis.sqlite"); const oz = async () => { const g = await ik.gorunum(p, O, { raporlu: false }); return Object.entries(g).map(([n, r]) => `${n} ${r.bakiye / 100} | ${ik.ozet(r)}`).join("  "); };
  s.gun("2027-02-20"); console.log(await oz(), kes(gec(dosya)));
  { // ekranda durma nedenleri
    const { chromium } = await import(`file://${process.argv[2]}/node_modules/playwright/index.mjs`); const { ADMIN_PASSWORD } = await x.al("test/helpers.mjs");
    const j = await x.yenileBaslat(side.api, ROOT); const o = x.islemler(side.api, ROOT, OT(j)); await o.ok("kilit", side.api.put(OT(j)("/api/admin/period-lock"), { lockedUntil: "2026-10-31", force: true }));
    await o.kayit(O.P.C, "in", 500, "2027-01-05"); await o.ok("çek", o.api.post(o.w("cheques"), { direction: "in", instrument: "cheque", accountId: O.P.C, amount: "50", issueDate: "2026-12-08", dueDate: "2027-03-15", serialNo: "123456", bank: "Ziraat" }));
    const son = await x.bitir(side.api, j); console.log("durma", son.state, (son.nedenler || []).map(n => n.neOldu));
    const br = await chromium.launch(); const c = await br.newContext({ viewport: { width: 1366, height: 1500 }, locale: "tr-TR" }); await c.clock.setFixedTime(s.now()); const pg = await c.newPage(); pg.setDefaultTimeout(15000);
    try { await pg.goto(`${side.server.base}/admin.html`); await pg.waitForTimeout(1500); if (await pg.$("input[name=password]")) { await pg.fill("input[name=username]:visible", "admin"); await pg.fill("input[name=password]:visible", ADMIN_PASSWORD); await pg.keyboard.press("Enter"); await pg.waitForTimeout(2500); }
      await pg.getByText("Yıl Sonu Devri", { exact: true }).first().click(); await pg.waitForTimeout(2500); await pg.screenshot({ path: "/root/destek-ortam/dk-para-devir/ekran-yeni/durma.png", fullPage: true }); console.log("ekran metni:", (await pg.$$eval("[data-devir-neden]", ns => ns.map(n => n.innerText.replace(/\s+/g, " ")))).join(" || ").slice(0, 1500));
    } catch (e) { console.log("ekran", e.message.slice(0, 200)); await pg.screenshot({ path: "/root/destek-ortam/dk-para-devir/ekran-yeni/durma-hata.png" }); } await br.close();
    await side.api.post(`/api/admin/devir/yenile/${j.id}/vazgec`, {}); }
  for (const ad of ["R faturası iptal", "boş"]) { const j = await x.yenileBaslat(side.api, ROOT); const o = x.islemler(side.api, ROOT, OT(j)); if (ad[0] === "R") { await o.ok("kilit", side.api.put(OT(j)("/api/admin/period-lock"), { lockedUntil: "2026-10-31", force: true })); await o.iptal(O.R.f[0].id); } const son = await x.bitir(side.api, j); console.log("001 yenile", ad, son.state, kes(son.nedenler, 500)); side = await restart(side, { now: s.now }); p = x.islemler(side.api, ROOT); console.log("  ", await oz(), kes(gec(dosya))); await p.mutabakat("001"); }
  await side.server.close?.(); }
const H = { P01: [kart("01.12", 3, 300, "01.02"), taksite("10.12", 0, 3, 300)], R: [parcaliFatura("01.12", 840, "20.01"), once(iade("03.01", 0, 210)), elle("08.01", (p, o) => p.iptal(o.i[0].id ?? o.i[0]))] };
await sirket("takas kesintisi", H, { sonra: async ({ dosya, oz, yenile }) => { for (const k of ["kapat", "eski-arsiv", "arsiv", "canli"]) { const d = dokum(dosya); T.takasKes = k; let r; try { r = await yenile(); } catch (e) { r = "HATA " + e.message.slice(0, 200); } finally { T.takasKes = ""; } console.log(k, "→", String(r).slice(0, 160), "| geçmiş", kes(gec(dosya)), "| fark", fark(d, dokum(dosya)).length, kes(await oz())); } console.log("sağlam", await yenile(), kes(gec(dosya)), await oz()); } });
process.exit(0);
