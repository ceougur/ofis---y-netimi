// Ana oturumun ekran bakışı: Yıl Sonu Devri › Ön Denetim'de 'Karşılığı Girilmemiş Ödeme' satırı (S-PG-9 = B). Depoya girmez.
// Kullanım: DEPO=<ağaç> EKRAN_DIR=<klasör> node ekran-karsiliksiz.mjs
import fs, { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const ROOT = path.resolve(process.env.DEPO);
const { chromium } = createRequire(path.join(ROOT, "package.json"))("playwright");
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
await imp("test/fixtures/surec-saati-sabah.mjs");
const { createApp } = await imp("server/app.mjs");
const { createClock } = await imp("server/lib/clock.mjs");
const { at } = await imp("test/fixtures/devir-d4b2-ortak.mjs");
const OUT = process.env.EKRAN_DIR; fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const PASS = "Prova-Admin-2026!"; const NOW_ISO = "2027-01-05T10:00:00+03:00"; const ONE = "sirket-001";
const root = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "karsiliksiz-"));
const app = createApp({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "error", scheduleBackups: false, now: createClock({ time: NOW_ISO, fixed: true }), env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false } });
const { port } = await app.listen(0, "127.0.0.1"); const BASE = `http://127.0.0.1:${port}`;
const browser = await chromium.launch({ env: { ...process.env, LANG: "tr_TR.UTF-8" } });
const context = await browser.newContext({ viewport: { width: 1366, height: 960 }, locale: "tr-TR", deviceScaleFactor: 1 });
await context.clock.setFixedTime(new Date(NOW_ISO));
await context.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" }))));
const page = await context.newPage(); page.setDefaultTimeout(30000); const errors = []; page.on("pageerror", e => errors.push(e.message));
let gecti = 0, kaldi = 0; const ok = (c, m) => { c ? gecti++ : kaldi++; console.log(`  ${c ? "✓" : "✗"} ${m}`); };
const shot = n => page.screenshot({ path: path.join(OUT, `${n}.png`) }); const uyu = ms => new Promise(r => setTimeout(r, ms));
const text = (sel, p = page) => p.$eval(sel, n => n.textContent.replace(/\s+/g, " ").trim()).catch(() => "");
try {
  await page.goto(`${BASE}/`); await page.fill("#hof-auth input[name=username]", "admin"); await page.fill("#hof-auth input[name=password]", PASS);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-start, #hof-sidecard", { timeout: 60000 });
  const res = await fetch(`${BASE}/api/auth/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username: "admin", password: PASS }) });
  const cookie = res.headers.getSetCookie().map(c => c.split(";")[0]).join("; ");
  const post = async (url, body) => { const r = await fetch(`${BASE}${at(url, ONE)}`, { method: "POST", headers: { cookie, "content-type": "application/json" }, body: JSON.stringify(body) }); const j = await r.json(); if (r.status !== 200) throw new Error(`${url} ${r.status} ${JSON.stringify(j).slice(0, 300)}`); return j.data ?? j; };
  await post("/api/workspace/cash/opening", { amount: "50000", date: "2026-01-01" });
  const m = (await post("/api/workspace/accounts", { name: "Deniz Yapı", type: "customer" })).id;
  await post(`/api/workspace/accounts/${m}/entries`, { kind: "debt", amount: "1000", date: "2026-12-10", note: "Aralık" });
  const a = (await post("/api/workspace/accounts", { name: "Ahmet Yılmaz", type: "other" })).id;
  const odeme = await post(`/api/workspace/accounts/${a}/entries`, { kind: "out", amount: "9000", date: "2026-10-16", note: "Taşıma" });
  const ac = async () => {
    await page.goto("about:blank"); await page.goto(`${BASE}/admin.html#devir`); await page.waitForSelector("#adm-devir [data-devir-durum]", { timeout: 60000 });
    await page.click("#adm-devir [data-devir-basla]"); await page.waitForSelector('#adm-devir [data-devir-sihirbaz][data-adim="1"]');
  };
  await ac();
  await page.waitForSelector('#adm-devir [data-devir-sihirbaz][data-adim="1"] [data-devir-ileri]:not([disabled])'); await page.click("#adm-devir [data-devir-ileri]");
  await page.waitForSelector("#adm-devir [data-devir-on-denetim]", { timeout: 60000 });
  console.log(`  adım: ${await page.getAttribute("#adm-devir [data-devir-sihirbaz]", "data-adim")}`);
  const kart = page.locator('#adm-devir [data-devir-neden="uyarir"]', { hasText: "Karşılığı Girilmemiş Ödeme" });
  ok(await kart.count() === 1, "Uyarılar altında tek satır");
  if (await kart.count()) {
    await kart.scrollIntoViewIfNeeded(); await uyu(300);
    console.log("  METİN:", (await kart.innerText()).replace(/\n+/g, " | "));
    ok(await page.isEnabled("#adm-devir [data-devir-ileri]"), "İleri açık (devir durmaz)");
    await shot("01-on-denetim");
    const once = context.pages().length; const git = kart.locator("[data-devir-git]");
    ok(await git.count() === 1, `Nereye düğmesi: ${await git.innerText().catch(() => "")}`);
    const yeni = context.waitForEvent("page", { timeout: 8000 }).catch(() => null); await git.click(); const sekme = await yeni; const h = sekme || page;
    await h.waitForLoadState("load"); await uyu(2500);
    console.log(`  gidilen: ${h.url().replace(BASE, "")} (yeni sekme: ${Boolean(sekme)}, sayfa ${once} → ${context.pages().length})`);
    await h.screenshot({ path: path.join(OUT, "02-nereye.png") });
    const M = ".hof-modal-backdrop.is-visible"; const UST = `${M}:nth-last-child(1 of ${M})`;
    console.log(`  açılan pencere: ${await text(`${UST} .hof-modal-title`, h)}`);
    const satirlar = await h.$$eval(`${UST} [data-due-row]`, rows => rows.map(r => r.innerText.replace(/\s+/g, " ").trim())).catch(() => []);
    console.log("  Vade Takip satırları:", JSON.stringify(satirlar));
    ok(satirlar.some(t => t.includes("Ahmet Yılmaz") && t.includes("9.000,00")), "açılan listede Ahmet Yılmaz'ın 9.000,00 TL ödemesi var");
    // Kullanıcının yolu: listedeki Karşılığını Yaz → işaretle → tür → kaydet.
    await h.click(`${UST} [data-write-expense]`);
    await h.waitForSelector(`${UST} [data-expense-pick]`);
    await h.check(`${UST} [data-expense-pick="0"]`);
    const turler = await h.$$eval(`${UST} [data-expense-type="0"] option`, os => os.map(o => `${o.value}=${o.textContent.trim()}`));
    const nakliye = turler.find(t => /Nakliye|Taşıma/i.test(t)) || turler.find(t => /Kira/i.test(t)); console.log("  tür:", nakliye);
    await h.selectOption(`${UST} [data-expense-type="0"]`, nakliye.split("=")[0]);
    await uyu(300); await h.screenshot({ path: path.join(OUT, "02b-karsiligini-yaz.png") });
    await h.click(`${UST} button[type="submit"]`); await uyu(1500);
    await h.screenshot({ path: path.join(OUT, "02c-kaydedildi.png") });
    if (sekme) await sekme.close();
    // Sihirbaz açık kalmıştı: aynı ekrandaki Yeniden Denetle.
    await page.bringToFront();
    const yd = page.locator("#adm-devir button", { hasText: "Yeniden Denetle" }).first();
    await yd.click(); await page.waitForSelector("#adm-devir [data-devir-on-denetim]", { timeout: 60000 }); await uyu(1500);
    ok(await page.locator('#adm-devir [data-devir-neden="uyarir"]', { hasText: "Karşılığı Girilmemiş Ödeme" }).count() === 0, "karşılığı yazılıp Yeniden Denetle'ye basılınca satır kalkar");
    await shot("03-karsiligi-yazildi");
  }
  ok(errors.length === 0, `sayfa hatası yok ${errors.join(" | ").slice(0, 200)}`);
} catch (e) { kaldi++; console.log("  ✗ beklenmeyen hata:", e?.stack?.slice(0, 700)); await shot("hata").catch(() => {}); }
finally { await browser.close().catch(() => {}); await app.close().catch(() => {}); fs.rmSync(root, { recursive: true, force: true }); }
console.log(`ekran-karsiliksiz: ${gecti} denetim geçti, ${kaldi} başarısız`); process.exitCode = kaldi ? 1 : 0;
