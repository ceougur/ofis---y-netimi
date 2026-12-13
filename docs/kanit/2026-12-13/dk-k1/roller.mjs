// DK-K1 (a) + (c): arşiv şeridindeki 'Devir Raporu - PDF' — roller (yönetici / Muhasebe / Muhasebe Finans Raporları kaldırılmış / Personel) × iki şirket (seçim 001'deyken 002'nin
// arşivi) × geri alınmış devir. Veri programın KENDİ API'sinden; gerçek tarayıcı (seritKur); PDF'in metni okunur (şirket / yıl). Lisans servisi yok.
// Kullanım: AGAC=<kod ağacı> OUT=<klasör> node roller.mjs
import path from "node:path";
import fs from "node:fs";
import { pathToFileURL } from "node:url";
const AGAC = path.resolve(process.env.AGAC);
const imp = rel => import(pathToFileURL(path.join(AGAC, rel)).href);
await imp("test/fixtures/surec-saati-sabah.mjs");
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const { chromium } = await import("playwright");
const { boot, must, pdfText, apiOf } = await imp("test/banka-210-ortak.mjs");
const { NOW } = await imp("test/fixtures/devir-d4b1-ortak.mjs");
const { ROOT, restart, takas, basicScenario } = await imp("test/fixtures/devir-d4b2-ortak.mjs");
const { geriAl } = await imp("test/fixtures/devir-d4c1-ortak.mjs");
const { ADMIN_PASSWORD } = await imp("test/helpers.mjs");
const OUT = process.env.OUT;
fs.mkdirSync(OUT, { recursive: true });
const log = (...a) => console.log(...a);
const first = await boot({ now: NOW });
await first.api.post("/api/workspace/bank/setup/dismiss", {});
await basicScenario(first.api);
const t1 = await takas(first.api, { company: ROOT });
log("001 devir", t1.job.state);
const side = await restart(first);
const api = side.api;
const created = (await must("002", api.post("/api/companies", { name: "İkinci & <Şirket> \"Ortakları\"" }))).company;
const co = created.id;
log("002", co, created.label);
await api.post(`/api/workspace/bank/setup/dismiss?hofCompany=${co}`, {});
await basicScenario(api, co);
const t2 = await takas(api, { company: co });
log("002 devir", t2.job.state);
await must("seçim 001", api.post("/api/companies/select", { id: ROOT }));
const PASS = "Rol-Deneme-2026!";
const users = {};
for (const [username, role] of [["muhasebe1", "muhasebe"], ["muhasebe2", "muhasebe"], ["personel1", "personel"]]) {
  const r = await must(username, api.post("/api/admin/users", { username, name: username, role, password: PASS, mustChangePassword: false }));
  const id = r.user?.id || r.id;
  users[username] = id;
  await must(`${username} erişim`, api.put(`/api/companies/access/${id}`, { companies: [ROOT, co] }));
}
await must("muhasebe2 Finans Raporları kaldır", api.client.patch(`/api/admin/users/${users.muhasebe2}`, { grants: { add: [], remove: ["overview.view"] } }).then(r => ({ status: r.status, data: r.data })));
const BASE = side.server.base;
const browser = await chromium.launch({ env: { ...process.env, LANG: "tr_TR.UTF-8" } });
const sonuc = [];
async function bak(page, kim, sirket, etiket) {
  await page.goto(`${BASE}/?arsiv=2026&sirket=${sirket}`);
  await page.waitForSelector("#hof-archive-bar", { timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(3000);
  const r = await page.evaluate(async sirket => {
    const bar = document.getElementById("hof-archive-bar");
    const links = bar ? [...bar.querySelectorAll("[data-archive-devir-rapor]")] : [];
    const l = links[0];
    const direkt = await fetch(`/api/admin/devir/rapor.pdf?company=${encodeURIComponent(sirket)}&year=2026`);
    const out = { serit: Boolean(bar), seritMetni: bar?.textContent.replace(/\s+/g, " ").trim() || "", adet: links.length, href: l?.getAttribute("href") || "", aria: l?.getAttribute("aria-label") || "", title: l?.getAttribute("title") || "", target: l?.getAttribute("target") || "", sinif: l?.className || "", direktDurum: direkt.status, hofCompany: window.HOF?.companyId || "" };
    if (l) {
      const res = await fetch(l.getAttribute("href"));
      out.linkDurum = res.status;
      out.linkTur = res.headers.get("content-type");
      const buf = new Uint8Array(await res.arrayBuffer());
      let s = ""; for (const b of buf) s += String.fromCharCode(b);
      out.pdf64 = btoa(s);
    } else if (direkt.status !== 200) out.direktGovde = (await direkt.text()).slice(0, 300);
    return out;
  }, sirket);
  if (r.pdf64) {
    const txt = pdfText(Buffer.from(r.pdf64, "base64")).replace(/\s+/g, " ");
    r.pdfMetni = txt.slice(0, 260);
    r.pdfSirket = /İkinci/.test(txt) ? "002" : /001 ·/.test(txt) ? "001" : "?";
    delete r.pdf64;
  }
  await page.screenshot({ path: path.join(OUT, `${etiket}.png`), clip: { x: 0, y: 0, width: 1366, height: 120 } });
  sonuc.push({ kim, sirket, etiket, ...r });
  log(JSON.stringify({ kim, sirket, ...r }));
}
async function oturum(kim, sifre) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, locale: "tr-TR" });
  await ctx.clock.setFixedTime(new Date(NOW.time));
  const page = await ctx.newPage();
  page.setDefaultTimeout(30000);
  const hatalar = [];
  page.on("pageerror", e => hatalar.push(e.message));
  await page.goto(`${BASE}/`);
  await page.fill("#hof-auth input[name=username]", kim);
  await page.fill("#hof-auth input[name=password]", sifre);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
  return { ctx, page, hatalar };
}
for (const [kim, sifre] of [["admin", ADMIN_PASSWORD], ["muhasebe1", PASS], ["muhasebe2", PASS], ["personel1", PASS]]) {
  const { ctx, page, hatalar } = await oturum(kim, sifre);
  await bak(page, kim, ROOT, `${kim}-001`);
  await bak(page, kim, co, `${kim}-002`);
  if (hatalar.length) log(`${kim} sayfa hatası: ${hatalar.join(" | ").slice(0, 300)}`);
  await ctx.close();
}
// Geri alınmış devir (002): arşiv kalkar; şeritte bağlantı ve adres?
const g = await geriAl(api, { company: co, code: "002" });
log("002 geri al", g.job?.state);
{
  const { ctx, page } = await oturum("admin", ADMIN_PASSWORD);
  await bak(page, "admin", co, "admin-002-geri-alinmis");
  await ctx.close();
}
await browser.close();
await side.server.close();
fs.writeFileSync(path.join(OUT, "roller.json"), JSON.stringify(sonuc, null, 1));
log("BİTTİ", sonuc.length);
process.exit(0);
