// 2.5.2 ana oturum — (f) sınama ağacında Rapor Merkezi tarih kutularına ELLE YAZIM denetimi.
// KULLANICI 03.12.2026 ~03:50 UTC (AYNEN): "gezdiğin ekran görüntülerinde tarih süzgeçleri doğru çalışıyormu kontrol et. genelde tarih yazarken rerend ediyor".
// Neden ayrı betik: BKT-1'in tarama senaryosu (tarih-elle-tarama-252) Rapor Merkezi'nde yalnız Kasa Defteri'ni dener; Mİ-2'nin grup süzgeçli raporları BKT-1'den
// ayrı yazıldı, iki iş (f) birleşiminde aynı dosyada buluştu.
// Kullanım: node tarih-yazim-f.mjs <kod kökü> [ekran klasörü]   (ortam: TZ, PLAYWRIGHT_BROWSERS_PATH, HUKUK_LICENSE_URL=http://127.0.0.1:9)
// Ölçüt (tarih-elle-tarama-252 ile aynı; ders 12): kutunun gün bölümüne tıklanır, 8 rakam tuş başı 120 ms yazılır → (a) değer, (b) odak kutuda, (c) yazarken 0 yıllı
// (0002 / 0020 / 0202 …) istek gitmedi, (d) yeni hata bildirimi yok, (e) yazarken rapor isteği gitmedi (rapor yeniden hazırlanmadı). Sonra Ön İzle → (f) giden rapor
// isteği yazılan aralığı taşıyor, (g) sonuç geldikten sonra kutular yazılan tarihi gösteriyor.
// Grup süzgeçli raporlarda beklenen TOPLAM'lar ELLE (ders 5; programın kodundan değil) — veri aşağıda, tarihler farklı günlere dağılmış. Sayılar ekrandan okunur.
// GÖZLEM yolu: tarihler yazılıp Ön İzle'ye basılmadan Grup seçilince kutular ve uygulanan dönem ne olur (yalnız yazılır; sonuç ölçütü değil).
// Sahte saat 20.06.2026 10:00 (+03:00; sunucu + sayfa — ders 13); lisans servisi yok (ders 30); tarayıcı süreci tr_TR (gg.aa.yyyy bölüm sırası).
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const ROOT = path.resolve(process.argv[2] || ".");
const OUT = process.argv[3] || "";
if (OUT) mkdirSync(OUT, { recursive: true });
const { chromium } = createRequire(path.join(ROOT, "package.json"))("playwright");
const { createApp } = await import(pathToFileURL(path.join(ROOT, "server", "app.mjs")).href);
const { createClient, installPageClock } = await import(pathToFileURL(path.join(ROOT, "test", "helpers.mjs")).href);

const PASS = "Prova-Admin-2026!";
const NOW = "2026-06-20T10:00:00+03:00";
const root = mkdtempSync(path.join(tmpdir(), "destekofis-tarih-rm-"));
const app = createApp({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, now: NOW, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0", HUKUK_LICENSE_URL: "http://127.0.0.1:9" }, license: { enforce: false, machineId: "c3d4e5f60718293a4b5c6d7e8f617283" }, startLicenseTimers: false });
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

// VERİ (programın kendi uçlarından):
//   A Grubu › 1. Sınıf: Elif — 3 × 1.000 taksit (ilk vade 31.05.2026 → GECİKTİ), taksit tahsilatı Havale / EFT 300 (15.06); Ela — Nakit 100 (05.06), POS 200 (15.06)
//   A Grubu › 2. Sınıf: Ece — çek 400 (10.06), senet 500 (18.06)      B Grubu: Can — Nakit 70 (02.06)      Grupsuz: Deniz — Nakit 50 (20.05)
// BEKLENEN (elle): 10.06–15.06: A 900 (1. Sınıf 500 = POS 200 + Havale 300; 2. Sınıf 400 = çek), B 0, Grupsuz 0, TOPLAM 900 (Nakit 0 · POS 200 · Havale 300 · Çek 400 · Senet 0)
//                  01.06–20.06: A 1.500, B 70, Grupsuz 0, TOPLAM 1.570.   Bu Yıl (01.01–20.06): A 1.500, B 70, Grupsuz 50, TOPLAM 1.620.
await must("banka kurulumu geç", api.post("/api/workspace/bank/setup/dismiss", {}));
const group = async (name, parentId = "") => (await must(`grup ${name}`, api.post("/api/workspace/plans/groups", { name, ...(parentId ? { parentId } : {}) }))).id;
const A = await group("A Grubu");
const A1 = await group("1. Sınıf", A);
const A2 = await group("2. Sınıf", A);
const B = await group("B Grubu");
const cari = (name, phone, extra = {}) => must(`cari ${name}`, api.post("/api/workspace/accounts", { name, type: "customer", registeredOn: "2026-01-02", phone, ...extra }));
const elif = await cari("Elif Öğrenci", "0532 252 60 01", { groupId: A, subgroupId: A1 });
const ela = await cari("Ela Öğrenci", "0532 252 60 02", { groupId: A, subgroupId: A1 });
const ece = await cari("Ece Öğrenci", "0532 252 60 03", { groupId: A, subgroupId: A2 });
const can = await cari("Can Öğrenci", "0532 252 60 04", { groupId: B });
const deniz = await cari("Deniz Grupsuz", "0532 252 60 05");
const tahsil = (acc, amount, method, date) => must(`tahsilat ${acc.name} ${date}`, api.post(`/api/workspace/accounts/${acc.id}/entries`, { kind: "in", amount: String(amount), method, date, cashForce: true, similarOk: true }));
const plan = await must("Elif kartı", api.post("/api/workspace/plans", { name: "Elif Öğrenci", registeredOn: "2026-05-01", total: "3000", accountId: elif.id, mode: "auto", count: "3", firstDue: "2026-05-31", everyMonths: "1" }));
await must("Elif taksit tahsilatı", api.post(`/api/workspace/plans/${plan.id}/entries`, { kind: "in", amount: "300", method: "bank", date: "2026-06-15", cashForce: true, similarOk: true }));
await tahsil(ela, 100, "cash", "2026-06-05");
await tahsil(ela, 200, "card", "2026-06-15");
await must("Ece çek", api.post("/api/workspace/cheques", { direction: "in", instrument: "cheque", serialNo: "TY-C1", bank: "Akbank", drawer: "Ece Öğrenci", accountId: ece.id, amount: "400", issueDate: "2026-06-10", dueDate: "2026-08-10" }));
await must("Ece senet", api.post("/api/workspace/cheques", { direction: "in", instrument: "note", serialNo: "TY-S1", bank: "", drawer: "Ece Öğrenci", accountId: ece.id, amount: "500", issueDate: "2026-06-18", dueDate: "2026-09-18" }));
await tahsil(can, 70, "cash", "2026-06-02");
await tahsil(deniz, 50, "cash", "2026-05-20");

const browser = await chromium.launch({ env: { ...process.env, LANG: "tr_TR.UTF-8" } });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1, locale: "tr-TR" });
await context.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" }))));
const page = await context.newPage();
page.setDefaultTimeout(15000);
const pageErrors = [];
let where = "giriş";
page.on("pageerror", error => pageErrors.push(`${where}: ${error.message}`));
const requests = [];
page.on("request", request => requests.push(decodeURIComponent(request.url()).replace(BASE, "")));
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const RC = `${TOP} [data-rc]`;
const FROM = `${RC} input[type=date][data-param="from"]`;
const TO = `${RC} input[type=date][data-param="to"]`;
const ZERO_YEAR = /(^|[^\d])0\d{3}-\d{2}-\d{2}/;
const pause = ms => page.waitForTimeout(ms);
const money = text => {
  const raw = String(text ?? "").replace(/−/g, "-");
  const value = Number(raw.replace(/[^\d,]/g, "").replace(",", ".")) || 0;
  return raw.trim().startsWith("-") ? -value : value;
};
let failed = 0;
let passed = 0;
const ok = (cond, what) => {
  if (cond) passed += 1;
  else failed += 1;
  console.log(`  ${cond ? "✓" : "✗"} ${what}`);
  return Boolean(cond);
};
let shotNo = 0;
const shot = async name => {
  if (!OUT) return;
  shotNo += 1;
  await page.screenshot({ path: path.join(OUT, `${String(shotNo).padStart(2, "0")}-${name}.png`) }).catch(() => null);
};
const closeModals = async () => {
  for (let i = 0; i < 6 && (await page.$(MODAL)); i += 1) {
    await page.keyboard.press("Escape");
    await pause(300);
    const discard = await page.$(`${TOP} [data-answer="discard"], ${TOP} [data-answer="no"]`);
    if (discard) await discard.click().catch(() => null);
  }
};
const settle = async () => {
  await page.waitForFunction(sel => document.querySelector(`${sel} [data-rc-main]`)?.getAttribute("aria-busy") === "false", RC, { timeout: 20000 });
  await pause(300);
};
const table = () =>
  page.evaluate(sel => {
    const box = document.querySelector(`${sel} .hof-rc-table table`);
    const scope = document.querySelector(`${sel} .hof-rc-scope`)?.textContent.trim() || "";
    if (!box) return { heads: [], rows: [], foot: [], scope };
    const cells = tr => [...tr.children].map(td => td.textContent.trim());
    return { heads: [...box.querySelectorAll("thead th")].map(th => th.textContent.trim()), rows: [...box.querySelectorAll("tbody tr")].map(cells).filter(row => row.length > 1), foot: [...box.querySelectorAll("tfoot tr")].map(cells), scope };
  }, RC);
const boxes = () => page.evaluate(([f, t]) => ({ from: document.querySelector(f)?.value ?? null, to: document.querySelector(t)?.value ?? null }), [FROM, TO]);
const reportRequests = () => requests.filter(url => url.startsWith("/api/workspace/report-center/") && !/\/(pdf|xlsx)\?/.test(url));
const rangeOf = url => {
  const q = new URLSearchParams(url.split("?")[1] || "");
  return `${q.get("from") || "-"}..${q.get("to") || "-"}${q.get("group") ? ` grup=${q.get("group").slice(0, 8)}` : ""}${q.get("subgroup") ? ` alt=${q.get("subgroup").slice(0, 8)}` : ""}`;
};
const iso2tr = iso => iso.split("-").reverse().join(".");

/** Kutuya gerçek klavyeyle yazar (gün bölümüne tıklayarak), sonucu okur. */
async function typeDate(sel, digits, expect) {
  await page.waitForSelector(sel, { state: "visible", timeout: 8000 });
  await pause(500);
  const node = page.locator(sel).first();
  await node.scrollIntoViewIfNeeded();
  const box = await node.boundingBox();
  const seenToasts = await page.$$eval(".hof-toast-error", nodes => nodes.length);
  requests.length = 0;
  await page.mouse.click(box.x + 14, box.y + box.height / 2);
  for (const ch of digits) {
    await page.keyboard.type(ch);
    await pause(120);
  }
  await pause(1200);
  const state = await page.evaluate(s => {
    const input = document.querySelector(s);
    const active = document.activeElement;
    return { value: input?.value ?? null, focused: Boolean(input) && active === input, active: active ? active.tagName.toLowerCase() + (active.dataset?.param ? `[${active.dataset.param}]` : "") : "yok" };
  }, sel);
  const zero = requests.filter(url => ZERO_YEAR.test(url));
  const during = reportRequests();
  const toasts = (await page.$$eval(".hof-toast-error", nodes => nodes.length)) - seenToasts;
  const good = state.value === expect && state.focused && !zero.length && !toasts && !during.length;
  return { ...state, zero: zero.length, during: during.length, toasts, good };
}
const describe = r => `değer ${r.value} · odak ${r.focused ? "kutuda" : `KAYDI (${r.active})`} · 0 yıllı istek ${r.zero} · yazarken rapor isteği ${r.during} · yeni hata bildirimi ${r.toasts}`;

async function openReport(id) {
  where = id;
  await closeModals();
  await page.evaluate(rid => window.HOF.reportCenter.open(rid), id);
  await page.waitForFunction(([sel, rid]) => document.querySelector(`${sel} [data-report="${rid}"]`)?.classList.contains("is-on"), [RC, id], { timeout: 20000 });
  await settle();
}
/** İki kutuya yaz + Ön İzle; (a)–(g). */
async function typeRangeAndPreview(label, f, t) {
  const rf = await typeDate(FROM, f.split("-").reverse().join(""), f);
  ok(rf.good, `${label} · Başlangıç ${iso2tr(f)}: ${describe(rf)}`);
  const rt = await typeDate(TO, t.split("-").reverse().join(""), t);
  ok(rt.good, `${label} · Bitiş ${iso2tr(t)}: ${describe(rt)}`);
  requests.length = 0;
  await page.click(`${RC} [data-rc-run]`);
  await settle();
  const sent = reportRequests();
  const after = await boxes();
  return { sent, after, rf, rt };
}

const summary = [];
try {
  await installPageClock(page, app.config.now);
  await page.goto(`${BASE}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", PASS);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
  const catalog = await page.evaluate(async () => window.HOF.api("/api/workspace/report-center"));
  const reports = (Array.isArray(catalog) ? catalog : catalog.reports || []).filter(r => Array.isArray(r.params) && r.params.includes("range"));
  const byTitle = title => reports.find(r => r.title === title);
  const grupRapor = reports.find(r => r.id === "grup-tahsilat-gecikme");
  const cariTahsilat = byTitle("Cari Bazında Tahsilat");
  const taksitTahsilat = byTitle("Taksit Tahsilatları");
  console.log(`Rapor Merkezi: tarih aralıklı ${reports.length} rapor; grup süzgeçli: ${reports.filter(r => r.params.includes("group")).map(r => r.title).join(", ") || "yok"}`);

  console.log("\n■ 1. Grup Bazında Tahsilat ve Gecikme — 10.06.2026 – 15.06.2026 elle yazılır, Ön İzle; TOPLAM'lar elle beklenenle");
  ok(Boolean(grupRapor && cariTahsilat && taksitTahsilat), `raporlar katalogda: grup ${Boolean(grupRapor)}, cari tahsilat ${Boolean(cariTahsilat)}, taksit tahsilatları ${Boolean(taksitTahsilat)}`);
  await openReport(grupRapor.id);
  let r = await typeRangeAndPreview("Grup Bazında", "2026-06-10", "2026-06-15");
  ok(r.sent.length === 1 && rangeOf(r.sent[0]).startsWith("2026-06-10..2026-06-15"), `Ön İzle isteği yazılan aralıkla: ${r.sent.map(rangeOf).join(" | ") || "istek yok"}`);
  ok(r.after.from === "2026-06-10" && r.after.to === "2026-06-15", `sonuçtan sonra kutular: ${r.after.from} / ${r.after.to}`);
  let g = await table();
  const cell = (row, head) => row?.[g.heads.indexOf(head)];
  const row = name => g.rows.find(x => x[0] === name);
  ok(g.scope.includes("10.06.2026") && g.scope.includes("15.06.2026"), `kapsam satırı: ${g.scope}`);
  ok(money(cell(row("A Grubu"), "Tahsilat")) === 900 && money(cell(row("› 1. Sınıf"), "Tahsilat")) === 500 && money(cell(row("› 2. Sınıf"), "Tahsilat")) === 400, `A Grubu 900 (1. Sınıf 500 + 2. Sınıf 400): ${cell(row("A Grubu"), "Tahsilat")} / ${cell(row("› 1. Sınıf"), "Tahsilat")} / ${cell(row("› 2. Sınıf"), "Tahsilat")}`);
  ok(money(cell(row("B Grubu"), "Tahsilat")) === 0 && money(cell(row("Grupsuz"), "Tahsilat")) === 0, `B Grubu 0 (Can'ın 70'i 02.06'da), Grupsuz 0: ${cell(row("B Grubu"), "Tahsilat")} / ${cell(row("Grupsuz"), "Tahsilat")}`);
  const foot = g.foot[0] || [];
  const fv = head => money(foot[g.heads.indexOf(head)]);
  ok(foot[0] === "TOPLAM" && fv("Tahsilat") === 900 && fv("Nakit") === 0 && fv("POS") === 200 && fv("Havale / EFT") === 300 && fv("Çek") === 400 && fv("Senet") === 0, `TOPLAM 900 = Nakit 0 + POS 200 + Havale 300 + Çek 400 + Senet 0: ${JSON.stringify(foot)}`);
  await shot("grup-raporu-elle-10-15-haziran");
  r = await typeRangeAndPreview("Grup Bazında (ikinci aralık)", "2026-06-01", "2026-06-20");
  g = await table();
  const foot2 = g.foot[0] || [];
  ok(money(foot2[g.heads.indexOf("Tahsilat")]) === 1570 && money(g.rows.find(x => x[0] === "B Grubu")?.[g.heads.indexOf("Tahsilat")]) === 70, `01.06–20.06: TOPLAM Tahsilat ${foot2[g.heads.indexOf("Tahsilat")]} (beklenen 1.570), B Grubu 70`);

  console.log("\n■ 2. Cari Bazında Tahsilat — Bu Yıl → tarihler elle yazılır, Ön İzle'ye BASILMADAN Grup seçilir (GÖZLEM) → Ön İzle → Alt Grup");
  await openReport(cariTahsilat.id);
  await page.click(`${RC} .hof-rc-range [data-preset="thisYear"]`);
  await settle();
  const before = await boxes();
  const rf = await typeDate(FROM, "10062026", "2026-06-10");
  ok(rf.good, `Cari Bazında · Başlangıç 10.06.2026: ${describe(rf)}`);
  const rt = await typeDate(TO, "15062026", "2026-06-15");
  ok(rt.good, `Cari Bazında · Bitiş 15.06.2026: ${describe(rt)}`);
  requests.length = 0;
  await page.selectOption(`${RC} select[data-param="group"]`, { label: "A Grubu" });
  await settle();
  const gSent = reportRequests();
  const gBoxes = await boxes();
  let t = await table();
  const tot = tb => money((tb.foot[0] || [])[tb.heads.indexOf("Toplam")]);
  const kept = gBoxes.from === "2026-06-10" && gBoxes.to === "2026-06-15";
  const applied = gSent.length && rangeOf(gSent[0]).startsWith("2026-06-10..2026-06-15");
  console.log(`  GÖZLEM — Bu Yıl (${before.from} / ${before.to}) açıkken 10.06–15.06 YAZILDI, Ön İzle'ye basılmadan Grup = A Grubu seçildi: giden istek ${gSent.map(rangeOf).join(" | ") || "yok"} · kutular şimdi ${gBoxes.from} / ${gBoxes.to} (${kept ? "yazılan KALDI" : "yazılan GİTTİ — kutular eski döneme döndü"}) · kapsam "${t.scope}" · TOPLAM ${tot(t)} (yazılan aralık uygulansaydı 900, Bu Yıl ile 1.500)`);
  summary.push(`GÖZLEM (yaz → Ön İzle'siz Grup seç): istek ${applied ? "yazılan aralıkla" : "ESKİ dönemle"}; kutularda yazılan ${kept ? "kaldı" : "GİTTİ"}; TOPLAM ${tot(t)}`);
  await shot("cari-tahsilat-yaz-sonra-grup");
  r = await typeRangeAndPreview("Cari Bazında (Grup A)", "2026-06-10", "2026-06-15");
  t = await table();
  ok(r.sent.length === 1 && rangeOf(r.sent[0]).startsWith("2026-06-10..2026-06-15") && /grup=/.test(rangeOf(r.sent[0])), `Ön İzle isteği aralık + grup: ${r.sent.map(rangeOf).join(" | ") || "istek yok"}`);
  ok(tot(t) === 900, `A Grubu 10.06–15.06 TOPLAM ${tot(t)} (beklenen 900 = Ela POS 200 + Elif taksit 300 + Ece çek 400)`);
  requests.length = 0;
  await page.selectOption(`${RC} select[data-param="subgroup"]`, { label: "1. Sınıf" });
  await settle();
  t = await table();
  const sb = await boxes();
  ok(tot(t) === 500 && sb.from === "2026-06-10" && sb.to === "2026-06-15", `Alt Grup 1. Sınıf: TOPLAM ${tot(t)} (beklenen 500), kutular ${sb.from} / ${sb.to}, istek ${reportRequests().map(rangeOf).join(" | ")}`);
  await shot("cari-tahsilat-a-1-sinif-10-15-haziran");

  console.log("\n■ 3. Taksit Tahsilatları — Grup A, 10.06–15.06 elle");
  await openReport(taksitTahsilat.id);
  if (await page.$(`${RC} select[data-param="group"]`)) {
    await page.selectOption(`${RC} select[data-param="group"]`, { label: "A Grubu" });
    await settle();
  }
  r = await typeRangeAndPreview("Taksit Tahsilatları (Grup A)", "2026-06-10", "2026-06-15");
  t = await table();
  ok(t.rows.length === 1 && t.rows[0].some(c => c.includes("Elif")) && t.rows[0].some(c => money(c) === 300), `tek satır Elif 300: ${JSON.stringify(t.rows).slice(0, 240)}`);
  ok(r.after.from === "2026-06-10" && r.after.to === "2026-06-15", `sonuçtan sonra kutular: ${r.after.from} / ${r.after.to}`);

  console.log(`\n■ 4. Tarih aralıklı BÜTÜN raporlar (${reports.length}): 01.06.2026 – 20.06.2026 elle, Ön İzle`);
  for (const rep of reports) {
    try {
      await openReport(rep.id);
      const res = await typeRangeAndPreview(rep.title, "2026-06-01", "2026-06-20");
      const needsAccount = rep.accountRequired === true;
      if (needsAccount) ok(res.sent.length === 0, `${rep.title}: cari gerekli — istek gitmedi (beklenen), kutular ${res.after.from} / ${res.after.to}`);
      else ok(res.sent.length >= 1 && rangeOf(res.sent[res.sent.length - 1]).startsWith("2026-06-01..2026-06-20") && res.after.from === "2026-06-01" && res.after.to === "2026-06-20", `${rep.title}: Ön İzle isteği ${res.sent.map(rangeOf).join(" | ") || "yok"} · sonuçtan sonra kutular ${res.after.from} / ${res.after.to}`);
    } catch (error) {
      ok(false, `${rep.title}: AÇILAMADI / HATA — ${String(error.message || error).split("\n")[0].slice(0, 160)}`);
    }
  }
} finally {
  await browser.close().catch(() => null);
  await app.close?.().catch?.(() => null);
  rmSync(root, { recursive: true, force: true });
}
for (const line of summary) console.log(line);
ok(pageErrors.length === 0, `sayfa hatası: ${pageErrors.length ? pageErrors.slice(0, 3).join(" | ") : "yok"}`);
console.log(`\n${passed} geçti, ${failed} kaldı`);
process.exit(failed ? 1 : 0);
