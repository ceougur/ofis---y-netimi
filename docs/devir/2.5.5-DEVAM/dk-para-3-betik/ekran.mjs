import { A, yurut, yenile, iste, oturum, islemler, al } from "./surucu.mjs";
import { chromium } from "/home/user/ofis---y-netimi/node_modules/playwright/index.mjs"; import { mkdirSync } from "node:fs";
const { ADMIN_PASSWORD } = await al("test/helpers.mjs"); const OUT = "/root/destek-ortam/dk-para-3/ekran"; mkdirSync(OUT, { recursive: true });
const tf = (gun, tutar, n, ilk) => A.fatura(gun, tutar, "", { taksit: n, ilk });
const H = {
  E1: [tf("10.11", 600, 3, "10.01"), A.iade("08.01", 0, 200), A.iade("09.01", 0, 50), A.iadeIptal("12.01", 0)],
  E2: [tf("10.11", 600, 3, "10.01"), A.iade("03.01", 0, 200), A.iadeIptal("08.01", 0), A.kartAd("09.01", 0, "Ayşe Hanım Kartı")],
  E3: [tf("10.11", 600, 3, "10.01"), A.karttan("10.12", 0, 3, 200), A.iade("12.01", 0, 100)],
};
const d = await yurut({ devirli: true, hucreler: H, okumalar: [], son: async ({ side, company, p, O, s }) => {
  s.gun("2027-01-20"); const port = side.server.port ?? side.app.server?.address?.().port ?? new URL(side.server.base || side.server.baseUrl || side.server.url).port; const B = `http://127.0.0.1:${port}`;
  const br = await chromium.launch(); const cx = await br.newContext({ viewport: { width: 1366, height: 900 }, locale: "tr-TR" }); await cx.clock.setFixedTime(new Date("2027-01-20T10:00:00")); const pg = await cx.newPage(); const hatalar = []; pg.on("pageerror", e => hatalar.push(e.message));
  const cek = async ad => { await pg.waitForTimeout(700); await pg.screenshot({ path: `${OUT}/${ad}.png` }); };
  const M = ".hof-modal-backdrop.is-visible", T = `${M}:nth-last-child(1 of ${M})`; const yaz = async sel => (await pg.$eval(sel, n => n.innerText).catch(e => `YOK ${e.message.slice(0, 80)}`)).replace(/\s+/g, " ").slice(0, 2600);
  try {
    await pg.goto(`${B}/`); await pg.fill("#hof-auth input[name=username]", "admin"); await pg.fill("#hof-auth input[name=password]", ADMIN_PASSWORD); await Promise.all([pg.waitForEvent("load"), pg.click('#hof-auth button[type="submit"]')]); await pg.waitForSelector("#hof-sidecard", { timeout: 60000 });
    console.log('şirket seçimi', await pg.evaluate(async id => (await fetch('/api/companies/select', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, company: id, companyId: id }) })).status, company)); await pg.goto(`${B}/`); await pg.waitForSelector("#hof-sidecard", { timeout: 60000 }); await cek("0-ana");
    for (const [no, k] of [["E3", 0], ["E1", 0]]) { await pg.evaluate(id => window.HOF.plans.open(id), O[no].k[k]); await pg.waitForSelector(T); await pg.waitForTimeout(900); await cek(`1-kart-${no}`); console.log(`KART ${no}`, await yaz(T));
      const dug = await pg.$$eval(`${T} button`, l => l.map(b => b.innerText.trim()).filter(Boolean)); console.log("düğmeler", dug.join(" | ")); 
      const tah = await pg.$(`${T} button:has-text("Tahsil")`); if (tah && no === "E3") { await tah.click(); await pg.waitForTimeout(600); await cek("2-tahsilat-formu"); console.log("FORM", await yaz(T), await pg.$eval(`${T} select[name=itemId]`, n => [...n.options].map(o => (o.selected ? "*" : "") + o.text).join(" | ")).catch(() => "-"), await pg.$eval(`${T} input[name=amount]`, n => n.value).catch(() => "-")); await pg.keyboard.press("Escape"); await pg.waitForTimeout(400); }
      for (let n = 0; n < 4 && (await pg.$(M)); n += 1) { await pg.keyboard.press("Escape"); await pg.waitForTimeout(400); } }
    console.log("YENILE", JSON.stringify(await yenile(side, company)));
    await pg.goto("about:blank"); await pg.goto(`${B}/`); await pg.waitForSelector("#hof-sidecard", { timeout: 60000 });
    for (const no of ["E1", "E2"]) { await pg.evaluate(id => window.HOF.plans.open(id), O[no].k[0]); await pg.waitForSelector(T); await cek(`3-yenileden-sonra-${no}`); console.log(`KART ${no} yenileden sonra`, await yaz(T)); for (let n = 0; n < 4 && (await pg.$(M)); n += 1) { await pg.keyboard.press("Escape"); await pg.waitForTimeout(400); } }
    // duran cümle: E2 kartı oturumda da değişir
    const b = await side.api.post("/api/admin/devir/yenile", { company, gerekce: "Aralık düzeltmesi", uyari: true, ikinciOnay: true }); let job = b.data; for (let n = 0; n < 200 && job.state !== "oturum"; n += 1) { await new Promise(r => setTimeout(r, 200)); job = (await side.api.get(`/api/admin/devir/yenile/${b.data.id}`)).data; }
    const q = islemler(side.api, company, url => oturum(url, company, job)); const k = await iste(q, "get", `plans/${O.E2.k[0]}`); await iste(q, "put", `plans/${O.E2.k[0]}`, { name: "İki Yerde", note: "", groupId: k.groupId || "" });
    await pg.goto(`${B}/?hofCompany=${company}&hofArchive=2026&yenile=${job.id}`); await pg.waitForSelector("#hof-archive-bar [data-renew-finish]", { timeout: 60000 }); await cek("4-oturum"); await pg.click("#hof-archive-bar [data-renew-finish]"); await pg.waitForSelector(`${T} [data-answer="yes"]`); await cek("5-bitir-onay"); await Promise.all([pg.waitForURL(/admin\.html/), pg.click(`${T} [data-answer="yes"]`)]);
    for (let n = 0; n < 150; n += 1) { const j = (await side.api.get(`/api/admin/devir/yenile/${job.id}`)).data; if (j.state !== "running") { console.log("SON DURUM", j.state, JSON.stringify(j.nedenler)); break; } await pg.waitForTimeout(500); }
    await pg.waitForTimeout(2500); await cek("6-durdu"); console.log("DURAN EKRAN", await yaz("#adm-devir")); await pg.screenshot({ path: `${OUT}/6b-durdu-tam.png`, fullPage: true });
    await side.api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {});
  } finally { console.log("sayfa hataları", hatalar.join(" | ")); await br.close(); }
} });
console.log(JSON.stringify(d.yanit));
