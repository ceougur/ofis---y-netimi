// 2.5.2 KİLİT TUR 4b-3 — BM 2 ekranı (S-KS35-2 = A, KULLANICI 03.12.2026 14:12 UTC, AYNEN: "ÖNERİLERİNİ UYGULA" — "kilitten sonra yazılan bağlı iade kilitli dönemdeki taksitli faturanın KENDİ
// kartını da küçültmez; iade L itibarıyla açık kısmı en eski taksitten kapatır — ÖRNEK kart 900, taksit 3 300 açık vade 01.04, bakiye 300"): kararın örnek sayıları EKRANLARDA — taksit kartı,
// fatura kartı, Faturalar (Açık Faturalar), cari kartı, Vade Takip — ve veri tabanında.
// Veri (programın kendi API'siyle): F 01.12.2026 satış 900 (3 × 300; kendi kartı 01.02 / 01.03 / 01.04.2027) · 10.12 kart tahsilatı 300 · kilit 31.12 · 10.01.2027 F'ye bağlı iade 300 (1 adet).
// Bugün 15.01.2027 (sahte, sabit — ders 13, 22). Beklenen (ELLE, karardan): kart toplamı 900,00 (üç taksit 300,00); taksit 3 (01.04.2027) 300,00 açık; cari bakiyesi 300,00; fatura kalanı 300,00.
// TABAN (t252-k4b3-taban — DEPO=<kopya>) BEKLENEN NEDENLE KIRMIZI: kart 600,00'e küçülür (iki taksit).
// Gerçek tıklama yok — bu senaryo yalnız GÖRÜNTÜLER (yeni denetim yok; ders 57 uygulanmaz); pencere seçicisi son görünen pencere (ders 39); lisans servisi yok (ders 30).
// Çalıştırma: TZ=Europe/Istanbul node test/e2e/senaryo-kilit4b3-252.mjs [CIKTI=<klasör>] (CI listesine eklenecek — kilit tur 4b-3 raporu)
import "../fixtures/surec-saati-sabah.mjs";
import fs, { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = process.env.DEPO ? path.resolve(process.env.DEPO) : path.resolve(HERE, "..", "..");
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
const { createApp } = await imp("server/app.mjs");
const { createClient, installPageClock } = await imp("test/helpers.mjs");
const { escClose } = await imp("test/e2e/esc-kapat.mjs");

const OUT = process.env.CIKTI ? path.resolve(process.env.CIKTI) : path.join(HERE, "artifacts", "senaryo-kilit4b3-252");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const PASS = "Prova-Admin-2026!";
const NOW = "2027-01-15T10:00:00+03:00";
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const unwrap = r => (r.data && typeof r.data === "object" && "ok" in r.data ? (r.data.ok ? r.data.data : r.data) : r.data);
const must = async (label, p) => {
  const r = await p;
  if (r.status < 200 || r.status >= 300) throw new Error(`${label}: ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`);
  return unwrap(r);
};
let passed = 0;
let failed = 0;
const ok = (cond, what) => {
  if (cond) passed += 1;
  else failed += 1;
  console.log(`  ${cond ? "✓" : "✗"} ${what}`);
  return Boolean(cond);
};
const root = mkdtempSync(path.join(tmpdir(), "senaryo-kilit4b3-"));
const app = createApp({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, now: { time: NOW, fixed: true }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" }, startLicenseTimers: false, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0", HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
const { port } = await app.listen(0, "127.0.0.1");
const BASE = `http://127.0.0.1:${port}`;
const api = createClient(BASE);
const browser = await chromium.launch();
const errors = [];
let page = null;
let n = 0;
const shot = async name => {
  n += 1;
  await page.screenshot({ path: path.join(OUT, `${String(n).padStart(2, "0")}-${name}.png`), fullPage: false }).catch(() => null);
};
const closeAll = async () => {
  for (let i = 0; i < 6 && (await page.$(MODAL)); i += 1) {
    await escClose(page);
    await page.waitForTimeout(250);
  }
};
const texts = sel => page.$$eval(sel, ns => ns.map(x => x.textContent.replace(/\s+/g, " ").trim()));
const step = async (title, fn) => {
  console.log(`\n■ ${title}`);
  try {
    await fn();
  } catch (error) {
    failed += 1;
    console.log(`  ✗ beklenmeyen hata: ${String(error?.stack || error).split("\n").slice(0, 3).join(" ")}`);
    await shot("hata");
    await closeAll().catch(() => null);
  }
};
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
try {
  console.log(`TZ ${process.env.TZ || "(sistem)"} · kod ${ROOT}`);
  await api.login("admin", PASS);
  await must("banka", api.post("/api/workspace/bank/setup/dismiss", {}));
  const C = await must("cari", api.post("/api/workspace/accounts", { name: "Kart İade Kilit Ekran", type: "customer", registeredOn: "2026-10-01" }));
  const F = await must("taksitli fatura", api.post("/api/workspace/invoices", { kind: "sale", accountId: C.id, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true }));
  const planId = F.planId || F.plan?.id;
  const lineId = F.lines?.[0]?.id || (await must("fatura", api.get(`/api/workspace/invoices/${F.id}`))).lines[0].id;
  await must("kart tahsilatı", api.post(`/api/workspace/plans/${planId}/entries`, { kind: "in", amount: "300", method: "cash", date: "2026-12-10", cashForce: true }));
  // KİLİT TUR 4b-4 — S-K4B3-2 = B (KULLANICI 05.12.2026 07:14 UTC, AYNEN: "önerini uygula" — "kural YALNIZ iade kilit VARKEN yazıldıysa uygulanır; kilitsizken yazılan iade (sonradan kilit
  // konsa da) eskisi gibi kartı küçültür"): ikinci cari — aynı veri, iade kilit KONMADAN yazılır, kilit sonra, sonra kart tahsilatı 12.01 100 → 150 düzenlenir. Beklenen (ELLE, karardan):
  // kart 600,00 (iki taksit 300,00 — 01.02 ödendi, 01.04 kalan 150,00; 01.03 YOK), cari bakiyesi 150,00. TABAN (4b-3): kart 900,00 (01.02 300 · 01.04 600) — beklenen nedenle kırmızı.
  const C2 = await must("cari 2", api.post("/api/workspace/accounts", { name: "Kart İade Kilitsiz Ekran", type: "customer", registeredOn: "2026-10-01" }));
  const F2 = await must("taksitli fatura 2", api.post("/api/workspace/invoices", { kind: "sale", accountId: C2.id, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true }));
  const planId2 = F2.planId || F2.plan?.id;
  const lineId2 = F2.lines?.[0]?.id || (await must("fatura 2", api.get(`/api/workspace/invoices/${F2.id}`))).lines[0].id;
  await must("kart tahsilatı 2", api.post(`/api/workspace/plans/${planId2}/entries`, { kind: "in", amount: "300", method: "cash", date: "2026-12-10", cashForce: true }));
  const R2 = await must("iade 2 (kilitsiz)", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: C2.id, originalId: F2.id, issueDate: "2027-01-10", lines: [{ originLineId: lineId2, qty: 1 }], payment: {}, force: true }));
  await must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
  const e2 = await must("kart tahsilatı 2 (12.01)", api.post(`/api/workspace/plans/${planId2}/entries`, { kind: "in", amount: "100", method: "cash", date: "2027-01-12", cashForce: true }));
  await must("kart tahsilatı 2 düzenle", api.put(`/api/workspace/plans/${planId2}/entries/${e2.entryId}`, { kind: "in", amount: "150", method: "cash", date: "2027-01-12", note: "düzenlendi", cashForce: true }));
  const db2 = app.store.all("SELECT amount, due_date AS due FROM plan_items WHERE plan_id = ? ORDER BY due_date, seq", planId2).map(row => [row.due, Number(row.amount)]);
  ok(Number(app.store.get("SELECT total FROM plans WHERE id = ?", planId2)?.total) === 600 && JSON.stringify(db2) === JSON.stringify([["2027-02-01", 300], ["2027-04-01", 300]]), `veri tabanı (kilitsiz yazılan iade): kart 600, taksitler 01.02 300 · 01.04 300 (${JSON.stringify(db2)})`);
  ok(app.store.get("SELECT json_extract(payment_json, '$.lockAwareReturn') AS v FROM invoices WHERE id = ?", R2.id)?.v === 0, "veri tabanı: kilitsiz yazılan iadenin işareti false");
  const R = await must("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: C.id, originalId: F.id, issueDate: "2027-01-10", lines: [{ originLineId: lineId, qty: 1 }], payment: {}, force: true }));
  const dbTotal = Number(app.store.get("SELECT total FROM plans WHERE id = ?", planId)?.total);
  const dbItems = app.store.all("SELECT amount, due_date AS due FROM plan_items WHERE plan_id = ? ORDER BY due_date, seq", planId).map(row => [row.due, Number(row.amount)]);
  ok(dbTotal === 900 && dbItems.length === 3 && dbItems.every(([, amount]) => amount === 300), `veri tabanı: kart 900, üç taksit 300 (${dbTotal} · ${JSON.stringify(dbItems)})`);
  ok(app.store.get("SELECT json_extract(payment_json, '$.lockAwareReturn') AS v FROM invoices WHERE id = ?", R.id)?.v === 1, "veri tabanı: iade 2.5.2 işaretli");

  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "tr-TR", timezoneId: process.env.TZ || "Europe/Istanbul" });
  page = await context.newPage();
  await installPageClock(page, app.config.now);
  page.on("pageerror", error => errors.push(`pageerror ${error.message}`));
  await page.goto(`${BASE}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", PASS);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForFunction(() => Boolean(window.HOF?.plans?.open && window.HOF?.accounts?.open && window.HOF?.invoices?.openDoc && window.HOF?.overview?.openReports), null, { timeout: 60000 });
  await page.waitForTimeout(1000);
  await closeAll();

  await step("1 Taksit kartı (fatura F'nin kendi kartı)", async () => {
    await page.evaluate(id => window.HOF.plans.open(id), planId);
    await page.waitForSelector(`${TOP} tr[data-item]`, { timeout: 15000 });
    await page.waitForTimeout(600);
    const rows = await page.$$eval(`${TOP} tr[data-item]`, rs => rs.map(r => [...r.querySelectorAll("td")].map(td => td.textContent.replace(/\s+/g, " ").trim())));
    console.log(`  satırlar: ${JSON.stringify(rows)}`);
    const body = (await texts(TOP)).join(" ");
    await shot("taksit-karti");
    ok(rows.length === 3, `ekranda üç taksit (${rows.length})`);
    ok(rows.every(cells => /^₺?300,00( TL)?$/.test(cells[2] || "")), `her taksitin tutarı 300,00 (${rows.map(cells => cells[2]).join(" · ")})`);
    const last = rows[2] || [];
    ok(/01\.04\.2027/.test(last[1] || "") && /300,00/.test(last[4] || ""), `taksit 3 (01.04.2027) kalan 300,00 (${last[1]} · kalan ${last[4]})`);
    ok(/900,00/.test(body), "kart penceresinde 900,00 (kart toplamı) görünür");
    await closeAll();
  });
  await step("2 Fatura kartı", async () => {
    await page.evaluate(id => window.HOF.invoices.openDoc(id), F.id);
    await page.waitForTimeout(1500);
    const body = (await texts(TOP)).join(" ");
    await shot("fatura-karti");
    ok(/900,00/.test(body), "fatura kartında 900,00");
    const inv = await must("fatura", api.get(`/api/workspace/invoices/${F.id}`));
    console.log(`  API: açık ${inv.open} · kendi açığı ${inv.ownOpen ?? "-"}`);
    ok(Math.round(Number("ownOpen" in inv ? inv.ownOpen : inv.open) * 100) === 30000, `fatura kalanı 300,00 (API ${"ownOpen" in inv ? inv.ownOpen : inv.open})`);
    await closeAll();
  });
  await step("3 Faturalar (liste — Açık Faturalar)", async () => {
    await page.evaluate(() => window.HOF.invoices.open());
    await page.waitForTimeout(2000);
    const rows = (await texts(`${TOP} table tbody tr`)).filter(t => t.includes("Kart İade Kilit Ekran"));
    console.log(`  satırlar: ${JSON.stringify(rows.map(t => t.slice(0, 200)))}`);
    await shot("faturalar");
    const open = await must("Açık Faturalar", api.get("/api/workspace/invoices?pay=open&limit=50"));
    const list = (open.invoices || []).filter(row => row.id === F.id);
    console.log(`  API pay=open: ${JSON.stringify(list.map(row => ({ number: row.number, open: row.open, ownOpen: row.ownOpen, total: row.total })))}`);
    ok(list.length === 1, "fatura F Açık Faturalar'da (pay=open)");
    await closeAll();
  });
  await step("4 Cari kartı", async () => {
    await page.evaluate(id => window.HOF.accounts.open(id), C.id);
    await page.waitForSelector(`${MODAL} [data-acc-overdue]`, { timeout: 15000 }).catch(() => null);
    await page.waitForTimeout(800);
    const body = (await texts(TOP)).join(" ");
    await shot("cari-karti");
    const acc = await must("cari", api.get(`/api/workspace/accounts/${C.id}`));
    console.log(`  API: bakiye ${acc.totals?.balance} · gecikmiş ${acc.totals?.overdueDebt}`);
    ok(Math.round(Number(acc.totals?.balance) * 100) === 30000 && Math.round(Number(acc.totals?.overdueDebt) * 100) === 0, "cari bakiyesi 300,00, gecikmiş 0");
    ok(/300,00/.test(body), "cari kartında 300,00 görünür");
    await closeAll();
  });
  await step("5 Vade Takip", async () => {
    await page.evaluate(() => window.HOF.overview.openReports("vade"));
    await page.waitForTimeout(2500);
    // Varsayılan aralık 30 gün (15.01–14.02); taksit 3'ün vadesi 01.04 → 'Tüm Açık' (gerçek tıklama).
    await page.locator(`${TOP} button`, { hasText: "Tüm Açık" }).first().click();
    await page.waitForTimeout(2500);
    const body = (await texts(TOP)).join(" ");
    const at = body.indexOf("Kart İade Kilit Ekran");
    console.log(`  ekranda cari: ${at >= 0 ? body.slice(Math.max(0, at - 80), at + 160) : "YOK"}`);
    await shot("vade-takip");
    ok(at >= 0 && /300,00/.test(body), "Vade Takip ekranında cari ve 300,00");
    const v = await must("vade", api.get("/api/workspace/overview/vade-takip?preset=open"));
    const mine = (v.rows || []).filter(row => String(row.party || "").includes("Kart İade Kilit Ekran"));
    const sum = Math.round(mine.reduce((s, row) => s + Number(row.amount || 0), 0) * 100);
    console.log(`  API preset=open: ${JSON.stringify(mine.map(row => [row.dueDate || row.date, row.amount]))}`);
    ok(sum === 30000, `Vade Takip (açık): 300,00 (${sum / 100})`);
    await closeAll();
  });
  await step("6 Taksit kartı — iade KİLİTSİZKEN yazıldı, kilit sonra, tahsilat düzenlendi (S-K4B3-2 = B)", async () => {
    await page.evaluate(id => window.HOF.plans.open(id), planId2);
    await page.waitForSelector(`${TOP} tr[data-item]`, { timeout: 15000 });
    await page.waitForTimeout(600);
    const rows = await page.$$eval(`${TOP} tr[data-item]`, rs => rs.map(r => [...r.querySelectorAll("td")].map(td => td.textContent.replace(/\s+/g, " ").trim())));
    console.log(`  satırlar: ${JSON.stringify(rows)}`);
    const body = (await texts(TOP)).join(" ");
    await shot("taksit-karti-kilitsiz-iade");
    ok(rows.length === 2, `ekranda iki taksit (${rows.length})`);
    ok(rows.every(cells => /^₺?300,00( TL)?$/.test(cells[2] || "")), `her taksitin tutarı 300,00 (${rows.map(cells => cells[2]).join(" · ")})`);
    ok(!rows.some(cells => /01\.03\.2027/.test(cells[1] || "")), "01.03.2027 taksiti YOK (iade kesti, geri gelmedi)");
    const last = rows[1] || [];
    ok(/01\.04\.2027/.test(last[1] || "") && /150,00/.test(last[4] || ""), `taksit 2 (01.04.2027) kalan 150,00 (${last[1]} · kalan ${last[4]})`);
    ok(/600,00/.test(body) && !/900,00/.test(body), "kart penceresinde 600,00 görünür, 900,00 görünmez");
    const acc = await must("cari 2", api.get(`/api/workspace/accounts/${C2.id}`));
    ok(Math.round(Number(acc.totals?.balance) * 100) === 15000, `cari 2 bakiyesi 150,00 (${acc.totals?.balance})`);
    await closeAll();
  });
  await context.close();
} catch (error) {
  failed += 1;
  console.error("HATA:", error);
} finally {
  ok(!errors.length, `sayfa hatası yok${errors.length ? `: ${errors.slice(0, 5).join(" | ")}` : ""}`);
  await browser.close();
  await app.close();
  fs.rmSync(root, { recursive: true, force: true });
  console.log(`\n# tests ${passed + failed}\n# pass ${passed}\n# fail ${failed}`);
  console.log(`SONUÇ: ${passed} geçti, ${failed} kaldı · ekran görüntüleri ${OUT}`);
  process.exit(failed ? 1 : 0);
}
