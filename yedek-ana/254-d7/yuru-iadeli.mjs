// EKRAN YÜRÜYÜŞÜ (ana oturum; 2.5.4 Devri Yenile): yeni yılda iadesi olan fatura oturumda iptal edilir → Bitir durur, nedeni okunur; iletinin adımları AYNEN yürünür → yenileme biter.
// Kullanım: DEPO=<ağaç> EKRAN_DIR=<klasör> node yuru-iadeli.mjs     (tarayıcı: PLAYWRIGHT_BROWSERS_PATH)
import fs, { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const ROOT = path.resolve(process.env.DEPO);
const { chromium } = createRequire(path.join(ROOT, "package.json"))("playwright");
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
const { createApp } = await imp("server/app.mjs");
const { K, at, takas } = await imp("test/fixtures/devir-d4b2-ortak.mjs");
const { YIL } = await imp("test/fixtures/d4c2-yenile-ortak.mjs");
const OUT = path.resolve(process.env.EKRAN_DIR); fs.mkdirSync(OUT, { recursive: true });
const PASS = "Prova-Admin-2026!";
const saat = { time: "2026-12-20T10:00:00+03:00", fixed: true };
const root = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "yuru-iadeli-"));
const app = createApp({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, now: saat, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" }, startLicenseTimers: false });
const { port } = await app.listen(0, "127.0.0.1");
const BASE = `http://127.0.0.1:${port}`;
const browser = await chromium.launch({ env: { ...process.env, LANG: "tr_TR.UTF-8" } });
const context = await browser.newContext({ viewport: { width: 1366, height: 960 }, locale: "tr-TR", deviceScaleFactor: 1 });
await context.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" }))));
const MODAL = ".hof-modal-backdrop.is-visible"; const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const page = await context.newPage(); page.setDefaultTimeout(30000);
const hatalar = []; page.on("pageerror", e => hatalar.push(e.message));
let gecti = 0, kaldi = 0;
const ok = (c, l) => { c ? gecti++ : kaldi++; console.log(`  ${c ? "✓" : "✗"} ${l}`); };
const shot = async (ad, tam = false) => { await page.waitForTimeout(450); await page.screenshot({ path: path.join(OUT, `${ad}.png`), fullPage: tam }); };
const metin = sel => page.$eval(sel, n => n.textContent.replace(/\s+/g, " ").trim()).catch(() => "");
const istemci = async () => {
  const r = await fetch(`${BASE}/api/auth/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username: "admin", password: PASS }) });
  const cookie = r.headers.getSetCookie().map(x => x.split(";")[0]).join("; ");
  const call = async (method, url, body) => { const y = await fetch(`${BASE}${url}`, { method, headers: { cookie, ...(body ? { "content-type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined }); const j = await y.json().catch(() => null); if (!y.ok) throw new Error(`${method} ${url}: ${y.status} ${JSON.stringify(j).slice(0, 300)}`); return j && "ok" in j ? (j.data ?? j) : j; };
  return { get: u => call("GET", u), post: (u, b = {}) => call("POST", u, b), put: (u, b = {}) => call("PUT", u, b) };
};
try {
  await page.goto(`${BASE}/`); await page.fill("#hof-auth input[name=username]", "admin"); await page.fill("#hof-auth input[name=password]", PASS);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]); await page.waitForSelector("#hof-start, #hof-sidecard", { timeout: 60000 });
  let api = await istemci();
  const co = (await api.post("/api/companies", { name: "Örnek Ticaret" })).company.id; await api.post("/api/companies/select", { id: co });
  const w = u => at(`/api/workspace/${u}`, co);
  const bos = { cash: [], cheques: [], endorse: [] };
  const M = {};
  for (const [ad, odeme] of [["Açık Hesap Müşterisi", { ...bos, rest: "open", dueDate: "2027-01-15" }], ["Taksitli Müşteri", { ...bos, rest: "installments", installments: { count: 2, firstDue: "2027-01-15", everyMonths: 1 } }]]) {
    const C = (await api.post(w("accounts"), { name: ad, type: "customer" })).id;
    const f = await api.post(w("invoices"), { kind: "sale", accountId: C, issueDate: "2026-12-01", lines: [{ name: "Ofis Sandalyesi", qty: 10, unitPrice: 100, discountRate: 0, vatRate: 0 }], payment: odeme, force: true });
    M[ad] = { C, id: f.id, no: f.number, satir: (await api.get(w(`invoices/${f.id}`))).lines[0].id };
  }
  saat.time = "2027-01-05T10:00:00+03:00"; await context.clock.setFixedTime(new Date(saat.time)); api = await istemci();
  const sar = { get: async u => ({ status: 200, data: await api.get(u) }), post: async (u, b) => ({ status: 200, data: await api.post(u, b) }) };
  const { job } = await takas(sar, { company: co }); ok(job.state === "done", `devir ${job.state} ${JSON.stringify(job.nedenler || "").slice(0, 300)}`);
  saat.time = "2027-01-08T10:00:00+03:00"; await context.clock.setFixedTime(new Date(saat.time)); api = await istemci(); await api.post("/api/companies/select", { id: co });
  for (const x of Object.values(M)) x.iade = await api.post(w("invoices"), { kind: "sale_return", accountId: x.C, originalId: `arsiv:${YIL}:${x.id}`, issueDate: "2027-01-08", lines: [{ originLineId: x.satir, name: "Ofis Sandalyesi", qty: 3, unitPrice: 100, discountRate: 0, vatRate: 0 }], payment: { ...bos, rest: "open" }, force: true, cashForce: true });
  const bakiye = async () => Object.fromEntries(await Promise.all(Object.entries(M).map(async ([ad, x]) => [ad, (await api.get(w(`accounts/${x.C}`))).totals.balance])));
  ok(JSON.stringify(Object.values(await bakiye())) === "[700,700]", `yeni yılda 300 iade: bakiyeler ${JSON.stringify(await bakiye())}`);
  await page.goto(`${BASE}/`); await page.waitForSelector("#hof-start, #hof-sidecard", { timeout: 60000 });

  const oturumAc = async () => {
    await page.goto("about:blank"); await page.goto(`${BASE}/admin.html#devir`);
    await page.waitForSelector(`#adm-devir [data-devir-yenile="${YIL}"]`); await page.click(`#adm-devir [data-devir-yenile="${YIL}"]`);
    await page.waitForSelector(`${TOP} [data-devir-yenile-form]`); await page.click(`${TOP} textarea[name=gerekce]`); await page.keyboard.type("Aralık faturası yanlış kesilmiş", { delay: 20 }); await page.click(`${TOP} input[type=checkbox]`);
    await page.waitForSelector(`${TOP} [data-devir-yenile-onay]:not([disabled])`); await page.click(`${TOP} [data-devir-yenile-onay]`);
    await page.waitForSelector('#adm-devir [data-devir-yenile-durum="oturum"]', { timeout: 120000 });
    await Promise.all([page.waitForURL(/yenile=yenile-/), page.click("#adm-devir [data-devir-yenile-git]")]); await page.waitForSelector("#hof-archive-bar[data-renew-bar]");
  };
  const ekrandanIptal = async (id, neden) => {
    await page.evaluate(i => HOF.invoices.openDoc(i), id); await page.waitForSelector(`[data-act="cancel"]:not([disabled])`);
    await page.click(`[data-act="cancel"]`); await page.waitForSelector(`${TOP} form [name="reason"]`); await page.fill(`${TOP} form [name="reason"]`, neden);
    await page.click(`${TOP} form button[type="submit"]`); await page.waitForFunction(() => /İptal Edildi|iptal edildi/.test(document.body.textContent), null, { timeout: 15000 });
  };
  const kapat = async () => { for (let i = 0; i < 6 && (await page.$(MODAL)); i++) { await page.keyboard.press("Escape"); await page.waitForTimeout(250); } };
  const bitir = async durum => {
    await kapat(); await page.click("#hof-archive-bar [data-renew-finish]"); await page.waitForSelector(`${TOP} [data-answer="yes"]`);
    await Promise.all([page.waitForURL(/admin\.html/), page.click(`${TOP} [data-answer="yes"]`)]); await page.waitForSelector(durum, { timeout: 180000 });
  };
  // 1) Oturumda iki fatura iptal → Bitir durur
  await oturumAc(); for (const x of Object.values(M)) await ekrandanIptal(x.id, "Yanlış belge"); await shot("01-oturumda-iptal");
  await bitir("#adm-devir [data-devir-yenile-don]");
  await page.waitForFunction(() => document.querySelector("#adm-devir")?.textContent.includes("Yeni Yılda İadesi Olan Fatura Değişmiş"), null, { timeout: 60000 });
  const durma = await metin("#adm-devir");
  for (const x of Object.values(M)) ok(durma.includes(x.no), `ileti ${x.no} faturasını yazar`);
  ok(durma.includes("3 Adet “Ofis Sandalyesi”") && durma.includes("08.01.2027"), "iade: günü, miktarı, ürünü");
  ok(!durma.includes("Yeni Yıldaki Bağlı Kayıt Çakışıyor"), "aynı şeyi söyleyen ikinci ileti yok");
  await page.evaluate(() => [...document.querySelectorAll("#adm-devir *")].find(n => !n.children.length && n.textContent.includes("Yeni Yılda İadesi Olan"))?.scrollIntoView({ block: "start" }));
  await shot("02-durdu"); console.log("DURMA METNİ:", durma.slice(durma.indexOf("Yeni Yılda İadesi Olan"), durma.indexOf("Yeni Yılda İadesi Olan") + 1900));
  // 2) İletinin yolu: Vazgeç → yeni yıldaki iadeler ekrandan iptal → Devri Yenile yeniden → faturalar iptal → Bitir geçer
  await page.click("#adm-devir [data-devir-yenile-vazgec]"); await page.waitForSelector(`${TOP} [data-answer="yes"]`); await shot("03-vazgec-sorusu"); await page.click(`${TOP} [data-answer="yes"]`);
  await page.waitForFunction(() => !document.querySelector('#adm-devir [data-devir-yenile-durum="oturum"]') && !document.querySelector("#adm-devir [data-devir-yenile-don]"), null, { timeout: 60000 }); await shot("04-vazgecildi");
  await page.goto(`${BASE}/`); await page.waitForSelector("#hof-start, #hof-sidecard", { timeout: 60000 });
  for (const x of Object.values(M)) await ekrandanIptal(x.iade.id, "Aralık faturası düzeltilecek"); await shot("05-iade-iptal");
  ok(JSON.stringify(Object.values(await bakiye())) === "[1000,1000]", `iadeler iptal: ${JSON.stringify(await bakiye())}`);
  await oturumAc(); for (const x of Object.values(M)) await ekrandanIptal(x.id, "Yanlış belge");
  await bitir('#adm-devir [data-devir-yenile-durum="done"], #adm-devir [data-devir-yenile-don]');
  const bitti = Boolean(await page.$('#adm-devir [data-devir-yenile-durum="done"]')); ok(bitti, "iletinin adımları yürününce Bitir geçti"); await shot("06-bitti", true);
  if (!bitti) console.log("İKİNCİ DURMA:", (await metin("#adm-devir")).slice(0, 1500));
  ok(JSON.stringify(Object.values(await bakiye())) === "[0,0]", `iki müşterinin bakiyesi 0: ${JSON.stringify(await bakiye())}`);
  const m = await api.get(at("/api/workspace/ledger/integrity", co)); ok(m.ok, "Mutabakat Testi tutarlı");
  await page.goto(`${BASE}/`); await page.waitForSelector("#hof-start, #hof-sidecard", { timeout: 60000 });
  await page.evaluate(id => HOF.accounts.open(id), M["Açık Hesap Müşterisi"].C); await page.waitForSelector(TOP); await shot("07-cari"); await kapat();
  await page.evaluate(i => HOF.invoices.openDoc(i), M["Açık Hesap Müşterisi"].iade.id); await page.waitForTimeout(900); await shot("08-iptal-edilmis-iade");
  ok(!hatalar.length, `sayfa hatası yok ${hatalar.join(" | ").slice(0, 300)}`);
} catch (e) { kaldi++; console.log("  ✗ beklenmeyen hata:", (e?.stack || String(e)).slice(0, 900)); await shot("hata").catch(() => {}); }
finally { await browser.close().catch(() => {}); await app.close().catch(() => {}); fs.rmSync(root, { recursive: true, force: true }); }
console.log(`yuru-iadeli: ${gecti} denetim geçti, ${kaldi} başarısız`); process.exit(kaldi ? 1 : 0);
