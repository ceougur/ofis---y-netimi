// DAR KONTROL H1 — KAPSAM (5): v2.5.2'nin GERÇEK koduyla (t253-taban) üretilen veri yeni kodla (t253-h1) açılınca eski kayıtlar değişiyor mu.
// FAZ=1 DEPO=<v252 kopyası> VERI=<klasör>: v2.5.2 ekranından Diğer Gelir → Diğer Gider (o sürümün 653 hatasıyla) kayıt + planlı işlem; API'den 653 / 770.
// FAZ=2 DEPO=<yeni> VERI=<kopya klasör>: mizan / İşlem Kartı satırları açmadan önce ve sonra; Düzelt kaydın kendi hesabıyla; plan Gerçekleştir.
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

const ROOT = path.resolve(process.env.DEPO);
const DATA = path.resolve(process.env.VERI);
const FAZ = process.env.FAZ;
const { createApp } = await import(pathToFileURL(path.join(ROOT, "server", "app.mjs")).href);
const { createClient, installPageClock } = await import(pathToFileURL(path.join(ROOT, "test", "helpers.mjs")).href);
const PASS = "Prova-Admin-2026!";
const NOW = FAZ === "1" ? "2026-03-18T12:00:00+03:00" : "2026-03-20T12:00:00+03:00";
const app = createApp({ dataDir: path.join(DATA, "data"), backupDir: path.join(DATA, "backups"), logLevel: "warn", scheduleBackups: false, now: NOW, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0", HUKUK_LICENSE_URL: "http://127.0.0.1:9" }, license: { enforce: false, machineId: "a1b2c3d4e5f60718293a4b5c6d7e8f46" }, startLicenseTimers: false });
const { port } = await app.listen(0, "127.0.0.1");
const BASE = `http://127.0.0.1:${port}`;
const unwrap = r => (r.data && typeof r.data === "object" && "ok" in r.data ? (r.data.ok ? r.data.data : r.data) : r.data);
const api = createClient(BASE);
await api.login("admin", PASS);
const must = async (label, promise) => {
  const res = await promise;
  if (res.status !== 200) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
  return unwrap(res);
};
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const dump = () => {
  const handle = new DatabaseSync(app.config.dbPath, { readOnly: true });
  try {
    return handle.prepare("SELECT e.no, e.type, e.status, e.description, l.role, l.gl, l.side, l.try_minor AS minor FROM fin_events e JOIN bank_lines l ON l.event_id = e.id WHERE e.type IN ('other_in','other_out') ORDER BY e.no, l.rowid").all().map(r => `${r.no}|${r.status}|${r.description}|${r.role}|${r.gl}|${r.side}|${r.minor}`);
  } finally {
    handle.close();
  }
};
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1360, height: 900 }, locale: "tr-TR" });
await context.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" }))));
const page = await context.newPage();
page.setDefaultTimeout(15000);
const errors = [];
page.on("pageerror", error => errors.push(error.message));
await installPageClock(page, app.config.now);
await page.goto(`${BASE}/`);
await page.fill("#hof-auth input[name=username]", "admin");
await page.fill("#hof-auth input[name=password]", PASS);
await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
const bankWin = ".hof-bank-modal";
const F = "form.hof-bank-voucher";
const openBank = async () => {
  if (!(await page.$(bankWin))) {
    await page.click('#hof-sidecard [data-action="bank"]');
    await page.waitForSelector(`${bankWin} .hof-bank-tabs`);
  }
  await page.click(`${bankWin} .hof-bank-tabs [data-tab="movements"]`);
  await page.waitForSelector(`${bankWin} [data-act="v-other"]`);
};
try {
  if (FAZ === "1") {
    await must("kurulum geç", api.post("/api/workspace/bank/setup/dismiss", {}));
    const acc = await must("hesap", api.post("/api/workspace/bank/accounts", { bankName: "Ziraat Bankası", name: "Ana TL Hesabı", kind: "demand", opening: { date: "2026-03-01", amount: "100.000", confirmed: true } }));
    await must("653", api.post("/api/workspace/bank/vouchers", { type: "other_out", accountId: acc.id, amount: "1.653", date: "2026-03-10", description: "Eski API 653", gl: "653" }));
    await must("770", api.post("/api/workspace/bank/vouchers", { type: "other_out", accountId: acc.id, amount: "1.770", date: "2026-03-11", description: "Eski API 770", gl: "770" }));
    await must("646", api.post("/api/workspace/bank/vouchers", { type: "other_in", accountId: acc.id, amount: "1.646", date: "2026-03-11", description: "Eski API 646", gl: "646" }));
    // v2.5.2 ekranından kira (o sürümde Diğer Gelir → Diğer Gider seçilince 653).
    await openBank();
    await page.click(`${bankWin} [data-act="v-other"]`);
    await page.waitForSelector(`${F} [name="type"]`);
    await sleep(300);
    await page.selectOption(`${F} [name="type"]`, "other_out");
    await page.fill(`${F} [name="amount"]`, "9.000");
    await page.fill(`${F} [name="description"]`, "Eski ekran kira");
    await page.click(`${F} button[type="submit"]`);
    await page.waitForSelector(F, { state: "detached", timeout: 10000 });
    // v2.5.2 ekranından planlı Diğer Gider (Gelir → Gider; 653 hatası plan yüküne).
    await page.click(`${bankWin} [data-act="plan-new"]`);
    await page.waitForSelector(`${F} [name="type"]`);
    await sleep(300);
    await page.selectOption(`${F} [name="type"]`, "other_in");
    await page.selectOption(`${F} [name="type"]`, "other_out");
    await page.selectOption(`${F} [name="accountId"]`, acc.id);
    await page.selectOption(`${F} [name="repeat"]`, "monthly");
    await page.fill(`${F} [name="plannedDate"]`, "2026-03-19");
    await page.fill(`${F} [name="amount"]`, "2.500");
    await page.fill(`${F} [name="description"]`, "Eski plan kira");
    await page.click(`${F} button[type="submit"]`);
    await page.waitForSelector(F, { state: "detached", timeout: 10000 });
    await sleep(500);
    const handle = new DatabaseSync(app.config.dbPath, { readOnly: true });
    const plan = handle.prepare("SELECT payload_json AS p FROM bank_plans WHERE description = ?").get("Eski plan kira");
    handle.close();
    console.log(`FAZ1 v2.5.2 kayıtları:\n${dump().join("\n")}\nplan yükü gl=${plan ? JSON.parse(plan.p).gl : "yok"}`);
  } else {
    const before = dump();
    const trialBefore = JSON.stringify((await must("mizan", api.get("/api/workspace/ledger"))).trial.accounts.filter(r => ["102", "642", "646", "649", "653", "659", "770"].includes(r.code)).map(r => [r.code, r.balance]));
    await openBank();
    // Hareketler listesi ve her eski kaydın İşlem Kartı açılır (yazım yok).
    await page.waitForSelector(`${bankWin} .hof-bank-moves tbody tr[data-event]`, { timeout: 10000 });
    await sleep(500);
    const ids = await page.$$eval(`${bankWin} .hof-bank-moves tbody tr[data-event]`, list => list.map(node => node.dataset.event));
    for (const id of ids) {
      await page.click(`${bankWin} .hof-bank-moves tbody tr[data-event="${id}"]`);
      await sleep(400);
      await page.click(`${bankWin} [data-act="back"]`).catch(() => null);
      await openBank();
    }
    const afterOpen = dump();
    const trialAfter = JSON.stringify((await must("mizan", api.get("/api/workspace/ledger"))).trial.accounts.filter(r => ["102", "642", "646", "649", "653", "659", "770"].includes(r.code)).map(r => [r.code, r.balance]));
    console.log(`${before.join() === afterOpen.join() ? "✓" : "✗"} ${ids.length} İşlem Kartı açıldı: satırlar ${before.join() === afterOpen.join() ? "AYNI" : "DEĞİŞTİ"}; mizan ${trialBefore === trialAfter ? "AYNI" : "DEĞİŞTİ"} ${trialAfter}`);
    console.log(`eski kayıtlar (yeni kodla açılınca):\n${afterOpen.join("\n")}`);
    // Eski ekran kirası (653) Düzelt: kaydın kendi hesabı (653) açılır — S-MMI-H1 yanıtı kullanıcıda; kayıt değişmez.
    const row = await page.$eval(`${bankWin} .hof-bank-moves tbody`, (tbody) => [...tbody.querySelectorAll("tr[data-event]")].find(tr => tr.textContent.includes("Eski ekran kira"))?.dataset.event || "");
    await page.click(`${bankWin} .hof-bank-moves tbody tr[data-event="${row}"]`);
    await page.waitForSelector(`${bankWin} [data-act="ev-correct"]:not([disabled])`, { timeout: 10000 });
    await page.click(`${bankWin} [data-act="ev-correct"]`);
    await page.waitForSelector(`${F} [name="gl"]`, { state: "attached" });
    await sleep(300);
    console.log(`Düzelt (v2.5.2 ekranından 653'e yazılmış kira): kutu ${await page.$eval(`${F} [name="gl"]`, n => n.value)}`);
    await page.keyboard.press("Escape");
    await sleep(500);
    // v2.5.2 ekranından kaydedilmiş AYLIK planlı Diğer Gider (yükünde 653) yeni kodla Gerçekleştir: formda hesap görünüyor mu, deftere ne gidiyor.
    await page.reload({ waitUntil: "load" });
    await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
    await openBank();
    const handle = new DatabaseSync(app.config.dbPath, { readOnly: true });
    const plan = handle.prepare("SELECT id, payload_json AS p FROM bank_plans WHERE description = ?").get("Eski plan kira");
    handle.close();
    await page.click(`${bankWin} [data-act="mv-planned"]`);
    await page.waitForSelector(`${bankWin} [data-act="plan-run"][data-plan="${plan.id}"]`, { timeout: 10000 });
    await page.click(`${bankWin} [data-act="plan-run"][data-plan="${plan.id}"]`);
    await page.waitForSelector(".hof-modal-backdrop.is-visible form [name='date']");
    await sleep(300);
    const formText = await page.$eval(".hof-modal-backdrop.is-visible:nth-last-child(1 of .hof-modal-backdrop.is-visible)", node => node.innerText.replace(/\s+/g, " ").trim());
    await page.screenshot({ path: path.join(path.dirname(new URL(import.meta.url).pathname), "ekran-yeni", "eski-plan-gerceklestir.png") });
    await page.click(".hof-modal-backdrop.is-visible:nth-last-child(1 of .hof-modal-backdrop.is-visible) form button[type='submit']");
    await sleep(1500);
    const h2 = new DatabaseSync(app.config.dbPath, { readOnly: true });
    const rows = h2.prepare("SELECT e.no, e.date, l.role, l.gl, l.side, l.try_minor AS minor FROM fin_events e JOIN bank_lines l ON l.event_id = e.id WHERE e.description = ? AND l.role = 'expense'").all("Eski plan kira").map(r => `${r.no} ${r.date} ${r.role} ${r.gl} ${r.side} ${r.minor}`);
    const next = h2.prepare("SELECT status, planned_date AS d, payload_json AS p FROM bank_plans WHERE id = ?").get(plan.id);
    h2.close();
    console.log(`Gerçekleştir formu metni: ${formText.slice(0, 400)}`);
    console.log(`${rows.some(r => r.includes(" 653 ")) ? "✗" : "✓"} v2.5.2 ekranından kaydedilmiş aylık plan yeni kodla Gerçekleştir → defter: ${rows.join(" ; ")}; plan sonraki: ${next?.status} ${next?.d} yük gl=${next ? JSON.parse(next.p).gl : "?"}`);
    console.log(`sayfa hatası: ${errors.join(" | ") || "yok"}`);
  }
} catch (error) {
  console.log(`✗ beklenmeyen: ${error.stack || error.message}`);
} finally {
  await browser.close();
  await app.close();
}
