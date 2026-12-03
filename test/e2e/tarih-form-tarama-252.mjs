// 2.5.2 BKT-2 F3 — KOMŞU TARAMASI (ders 10): FORM KURUCUSUYLA açılan pencerelerin tarih alanlarına GERÇEK KLAVYEYLE gün.ay.yıl yazılır; yazım ORTASINDA
// (gün ve ay yazıldı, yıl yazılmadı) canlı yenileme ZORLA tetiklenir (eşitleme + para / Anlık Durum olayı — başka bilgisayardan kayıt gelmiş gibi), sonra yıl yazılır.
// Her alan için: (a) son değer 2026-06-15 mi, (b) odak hâlâ o alanda mı, (c) form açık mı (pencere kapanmadı / yeniden kurulmadı), (d) yeni hata bildirimi çıktı mı.
// BKT-1 taraması (tarih-elle-tarama-252) liste / süzgeç kutularını kapsar; bu dosya form içi alanları (Cari hareket, Cari kartı, Taksit, Personel, Stok, Vergi Ödemesi,
// Çek, Kasa formları). Açılamayan alan "AÇILAMADI" yazılır (ders 4 — boş sayılmaz). Sahte saat 20.06.2026 (sunucu + sayfa; ders 13); lisans servisi yok (ders 30).
// Çalıştırma: LANG=tr_TR.UTF-8 node test/e2e/tarih-form-tarama-252.mjs   (eski kod: DEPO=<eski kök> node <bu dosya>; SADECE=ad1,ad2 ile süzülür)
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const ROOT = process.env.DEPO ? path.resolve(process.env.DEPO) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const { createApp } = await import(pathToFileURL(path.join(ROOT, "server", "app.mjs")).href);
const { createClient, installPageClock } = await import(pathToFileURL(path.join(ROOT, "test", "helpers.mjs")).href);

const PASS = "Prova-Admin-2026!";
const NOW = "2026-06-20T10:00:00+03:00";
const root = mkdtempSync(path.join(tmpdir(), "destekofis-tarih-form-"));
const shots = process.env.EKRAN_DIR || "";
const app = createApp({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, now: NOW, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" }, startLicenseTimers: false });
const { port } = await app.listen(0, "127.0.0.1");
const BASE = `http://127.0.0.1:${port}`;
const api = createClient(BASE);
await api.login("admin", PASS);
const unwrap = r => (r.data && typeof r.data === "object" && "ok" in r.data ? (r.data.ok ? r.data.data : r.data) : r.data);
const must = async (label, promise) => {
  const res = await promise;
  if (res.status !== 200) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
  return unwrap(res);
};
await must("kurulum geç", api.post("/api/workspace/bank/setup/dismiss", {}));
const M = await must("müşteri", api.post("/api/workspace/accounts", { name: "Form Deneme Ltd", type: "customer", registeredOn: "2026-01-01" }));
await must("tahsilat", api.post(`/api/workspace/accounts/${M.id}/entries`, { kind: "in", amount: "250", date: "2026-06-10", method: "cash", similarOk: true, note: "Tahsilat" }));
const P = await must("taksit kartı", api.post("/api/workspace/plans", { name: "Form Deneme Ltd", registeredOn: "2026-01-01", total: "3000", accountId: M.id, mode: "auto", count: "3", firstDue: "2026-05-01", everyMonths: "1" }));
const S = await must("stok", api.post("/api/workspace/stock", { name: "Zımba Teli", unit: "Adet", minQty: "", unitPrice: "", openingQty: "", openingCash: false, openingDate: "" }));

const browser = await chromium.launch({ env: { ...process.env, LANG: "tr_TR.UTF-8" } });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, locale: "tr-TR" });
await context.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" }))));
const page = await context.newPage();
page.setDefaultTimeout(12000);
const errors = [];
page.on("pageerror", error => errors.push(error.message));
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const pause = ms => page.waitForTimeout(ms);
const closeModals = async () => {
  for (let i = 0; i < 8 && (await page.$(MODAL)); i += 1) {
    await page.keyboard.press("Escape");
    await pause(300);
    const discard = await page.$(`${TOP} [data-answer="discard"], ${TOP} [data-answer="no"]`);
    if (discard) await discard.click().catch(() => null);
  }
};
// Zorla canlı yenileme: tarayıcının canlı kanal olayları elle yayımlanır (eşitleme, Anlık Durum / para değişikliği, kayıt değişikliği) + başka oturumdan gerçek kayıt.
const forceLive = async () => {
  await page.evaluate(() => {
    window.HOF.emit("live:resync");
    window.HOF.emit("live:overview.changed", {});
    window.HOF.emit("live:workspace.changed", { kind: "accounts" });
    window.HOF.emit("live:workspace.changed", { kind: "cash" });
  });
  await api.post(`/api/workspace/accounts/${M.id}/entries`, { kind: "in", amount: "1", date: "2026-06-11", method: "cash", similarOk: true, note: "Canlı" }).catch(() => null);
};

async function typeDate(sel) {
  await page.waitForSelector(sel, { state: "visible", timeout: 8000 });
  await pause(600);
  const node = page.locator(sel).first();
  await node.scrollIntoViewIfNeeded();
  const box = await node.boundingBox();
  const seenToasts = await page.$$eval(".hof-toast-error", nodes => nodes.length);
  const dialogs = await page.$$eval(MODAL, nodes => nodes.length);
  await page.mouse.click(box.x + 14, box.y + box.height / 2);
  for (const ch of "1506") {
    await page.keyboard.type(ch);
    await pause(120);
  }
  await forceLive();
  await pause(900);
  for (const ch of "2026") {
    await page.keyboard.type(ch);
    await pause(120);
  }
  await pause(1500);
  const state = await page.evaluate(selector => {
    const input = document.querySelector(selector);
    const active = document.activeElement;
    return { value: input?.value ?? null, focused: Boolean(input) && active === input, active: active ? active.tagName.toLowerCase() + (active.getAttribute("name") ? `[name=${active.getAttribute("name")}]` : "") : "yok" };
  }, sel);
  const toasts = (await page.$$eval(".hof-toast-error", nodes => nodes.length)) - seenToasts;
  const open = (await page.$$eval(MODAL, nodes => nodes.length)) === dialogs;
  return { ...state, toasts, open };
}

const results = [];
async function check(name, file, open, sel) {
  if (process.env.SADECE && !process.env.SADECE.split(",").includes(name)) return;
  let result;
  try {
    // Her alan temiz sayfada (önceki formun "kaydedilmemiş değişiklik" sorusu sonrakini örtmesin).
    await closeModals();
    await page.goto(`${BASE}/`, { waitUntil: "load" });
    await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
    await open();
    result = await typeDate(sel);
    if (shots) await page.screenshot({ path: path.join(shots, `${name}.png`) }).catch(() => null);
  } catch (error) {
    result = { error: String(error.message || error).split("\n")[0].slice(0, 160) };
    if (shots) await page.screenshot({ path: path.join(shots, `${name}-acilamadi.png`) }).catch(() => null);
  }
  const broken = !result.error && (result.value !== "2026-06-15" || !result.focused || !result.open || result.toasts > 0);
  results.push({ name, file, sel, ...result, broken });
  console.log(result.error ? `  ? ${name} (${file}) ${sel}: AÇILAMADI — ${result.error}` : `  ${broken ? "✗" : "✓"} ${name} (${file}) ${sel}: değer ${result.value} · odak ${result.focused ? "alanda" : `KAYDI (${result.active})`} · form ${result.open ? "açık" : "KAPANDI"} · yeni hata ${result.toasts}`);
}
const run = (fn, arg) => page.evaluate(fn, arg);
const field = name => `${TOP} input[type=date][name="${name}"]`;

try {
  await installPageClock(page, app.config.now);
  await page.goto(`${BASE}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", PASS);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
  console.log("Form tarih alanlarına gerçek klavyeyle 15.06.2026; yazım ortasında zorla canlı yenileme:");

  // Cari hareket ve cari kartı (hof-accounts.js)
  const accountsOpen = async () => {
    await run(() => window.HOF.accounts.open());
    await page.waitForSelector(`${MODAL} [data-accounts]`);
  };
  await check("cari-tahsilat-tarih", "hof-accounts.js", async () => {
    await accountsOpen();
    await run(id => window.HOF.accounts.collect(id), M.id);
    // Açık taksit kartı olan caride önce yol sorulur: Taksit Dışı Tahsilat (carinin hesabına).
    await page.click(`${TOP} button[data-plain]`);
  }, field("date"));
  await check("cari-odeme-tarih", "hof-accounts.js", async () => {
    await accountsOpen();
    await run(id => window.HOF.accounts.pay(id), M.id);
  }, field("date"));
  await check("cari-kayit-tarihi", "hof-accounts.js", async () => {
    await accountsOpen();
    await run(() => window.HOF.accounts.newFor({}));
  }, field("registeredOn"));
  // Taksit (hof-plans.js)
  await check("taksit-yeni-kayit-tarihi", "hof-plans.js", () => run(() => window.HOF.plans.openNew()), field("registeredOn"));
  await check("taksit-tahsilat-tarih", "hof-plans.js", async () => {
    await run(() => window.HOF.plans.open());
    await run(async id => window.HOF.plans.collect(await window.HOF.api(`/api/workspace/plans/${encodeURIComponent(id)}`)), P.id);
  }, field("date"));
  // Personel (hof-staff.js)
  const staffNew = async () => {
    await run(() => window.HOF.staff.open());
    await page.click(`${TOP} button:has-text("+ Yeni Personel")`);
  };
  await check("personel-dogum-tarihi", "hof-staff.js", staffNew, field("birthDate"));
  await check("personel-ise-giris", "hof-staff.js", staffNew, field("hireDate"));
  await check("personel-ayrilis", "hof-staff.js", staffNew, field("leaveDate"));
  // Stok (hof-stock.js)
  await check("stok-giris-tarih", "hof-stock.js", async () => {
    await run(() => window.HOF.stock.open());
    await page.click(`${TOP} tr[data-item="${S.id}"]`);
    await page.click(`${TOP} [data-move="in"]`);
  }, field("date"));
  // Vergi Ödemesi (hof-tax.js)
  await check("vergi-odeme-tarih", "hof-tax.js", () => run(() => window.HOF.taxPayment({ way: "cash" })), field("date"));
  // Çek (hof-cheques.js)
  await check("cek-vade", "hof-cheques.js", () => run(() => window.HOF.cheques.newFor({ direction: "in" })), field("dueDate"));
  await check("cek-alis-tarihi", "hof-cheques.js", () => run(() => window.HOF.cheques.newFor({ direction: "in" })), field("issueDate"));
  // Kasa (hof-workspace.js)
  const cashOpen = async () => {
    await run(() => window.HOF.workspace.openCash());
    await page.waitForSelector(`${TOP} [data-add="in"]`, { state: "visible" });
  };
  await check("kasa-tahsilat-tarih", "hof-workspace.js", async () => {
    await cashOpen();
    await page.click(`${TOP} [data-add="in"]`);
  }, field("date"));
  await check("kasa-odeme-tarih", "hof-workspace.js", async () => {
    await cashOpen();
    await page.click(`${TOP} [data-add="out"]`);
  }, field("date"));
} finally {
  await browser.close().catch(() => null);
  await app.close?.().catch?.(() => null);
  rmSync(root, { recursive: true, force: true });
}
const broken = results.filter(item => item.broken);
const unopened = results.filter(item => item.error);
console.log(`\nÖZET: ${results.length} alan · bozuk ${broken.length}${broken.length ? ` (${broken.map(item => item.name).join(", ")})` : ""} · açılamadı ${unopened.length}${unopened.length ? ` (${unopened.map(item => item.name).join(", ")})` : ""} · sayfa hatası ${errors.length}${errors.length ? ` (${errors.slice(0, 2).join(" | ")})` : ""}`);
console.log(`${results.length - broken.length - unopened.length} geçti, ${broken.length + unopened.length + errors.length} kaldı`);
process.exit(broken.length || unopened.length || errors.length ? 1 : 0);
