// 2.5.2 ana oturum — YENİDEN ÜRETİM (ders 6) ve ESKİ KODLA KARŞILAŞTIRMA: Rapor Merkezi'nde tarih yazılıp Ön İzle'ye basılmadan başka süzgeç
// (Cari Türü / Grup) değişince yazılan tarihler ne oluyor; canlı yenileme (live:resync, başka bilgisayarın değişikliği) yazım ORTASINDA zorla
// tetiklenince (ders 20) kutu ne oluyor. Kaynak: tarih-yazim-f.mjs'nin kurulum + yardımcı bölümü AYNEN (sahte saat, tr_TR); veri ve ana bölüm yeni.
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

// VERİ (programın kendi uçlarından; grup yok — eski kodda da aynı kurulum): Mert (Müşteri) — Nakit 100 (10.03.2026), Nakit 200 (12.06.2026).
await must("banka kurulumu geç", api.post("/api/workspace/bank/setup/dismiss", {}));
const mert = await must("cari Mert", api.post("/api/workspace/accounts", { name: "Mert Müşteri", type: "customer", registeredOn: "2026-01-02", phone: "0532 252 61 01" }));
for (const [amount, date] of [[100, "2026-03-10"], [200, "2026-06-12"]]) await must(`tahsilat ${date}`, api.post(`/api/workspace/accounts/${mert.id}/entries`, { kind: "in", amount: String(amount), method: "cash", date, cashForce: true, similarOk: true }));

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


const t0 = Date.now();
const log = [];
page.on("request", request => {
  const u = decodeURIComponent(request.url()).replace(BASE, "");
  if (u.startsWith("/api/workspace/report-center/") && !/\/(pdf|xlsx)\?/.test(u)) log.push(`+${Date.now() - t0} ms ${u.split("?")[0].replace("/api/workspace/report-center/", "")} ${rangeOf(u)}`);
});
const scopeText = () => page.evaluate(sel => document.querySelector(`${sel} .hof-rc-scope, ${sel} [data-rc-scope]`)?.textContent.trim().slice(0, 120) || "-", RC);
/** Yalnız kutuya yazar (Ön İzle YOK); isteğe bağlı olarak 4. rakamdan sonra canlı olay yayar. */
async function typeOnly(sel, digits, emitAfter4 = null) {
  await page.waitForSelector(sel, { state: "visible", timeout: 8000 });
  await pause(400);
  const node = page.locator(sel).first();
  await node.scrollIntoViewIfNeeded();
  const box = await node.boundingBox();
  await page.mouse.click(box.x + 14, box.y + box.height / 2);
  for (const [i, ch] of [...digits].entries()) {
    await page.keyboard.type(ch);
    await pause(120);
    if (i === 3 && emitAfter4) {
      await page.evaluate(([name, detail]) => window.HOF.emit(name, detail), emitAfter4);
      await pause(2600); // previewSoon: 400 ms + en çok 2 sn aralık — yenileme yazımın ORTASINA düşsün
    }
  }
  await pause(900);
  return page.evaluate(s => {
    const input = document.querySelector(s);
    const active = document.activeElement;
    return { value: input?.value ?? null, focused: Boolean(input) && active === input, active: active ? active.tagName.toLowerCase() + (active.dataset?.param ? `[${active.dataset.param}]` : "") : "yok" };
  }, sel);
}
try {
  await installPageClock(page, app.config.now);
  await page.goto(`${BASE}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", PASS);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
  const catalog = await page.evaluate(async () => window.HOF.api("/api/workspace/report-center"));
  const reports = Array.isArray(catalog) ? catalog : catalog.reports || [];
  const has = id => reports.some(r => r.id === id);

  console.log("■ A. Cari Mizanı — Bu Yıl açık; 10.06–15.06 YAZILIR, Ön İzle'ye BASILMADAN Cari Türü değiştirilir");
  await openReport("mizan");
  console.log(`  açılış kutuları ${JSON.stringify(await boxes())}`);
  const af = await typeOnly(FROM, "10062026");
  const at = await typeOnly(TO, "15062026");
  console.log(`  yazıldı: başlangıç ${af.value} (odak ${af.focused}), bitiş ${at.value} (odak ${at.focused}) · kutular ${JSON.stringify(await boxes())}`);
  const opts = await page.$$eval(`${RC} select[data-param="type"] option`, os => os.map(o => [o.value, o.textContent.trim()]));
  log.length = 0;
  await page.selectOption(`${RC} select[data-param="type"]`, opts[1][0]);
  await settle();
  console.log(`  Cari Türü = ${opts[1][1]} seçildi → giden istek(ler): ${log.join(" | ") || "yok"} · kutular şimdi ${JSON.stringify(await boxes())} · kapsam "${await scopeText()}"`);

  if (has("cari-tahsilat") || reports.some(r => r.title === "Cari Bazında Tahsilat" && r.params?.includes("group"))) {
    const ct = reports.find(r => r.title === "Cari Bazında Tahsilat");
    if (ct?.params?.includes("group")) {
      console.log("■ B. Cari Bazında Tahsilat — aynı yol, Grup seçicisiyle (yalnız yeni kod)");
      await openReport(ct.id);
      await typeOnly(FROM, "10062026");
      await typeOnly(TO, "15062026");
      const gopts = await page.$$eval(`${RC} select[data-param="group"] option`, os => os.map(o => [o.value, o.textContent.trim()]));
      log.length = 0;
      if (gopts.length > 1) await page.selectOption(`${RC} select[data-param="group"]`, gopts[1][0]);
      else console.log("  grup seçeneği yok (veride grup yok) — Grup seçimi atlandı");
      await settle();
      console.log(`  → giden istek(ler): ${log.join(" | ") || "yok"} · kutular ${JSON.stringify(await boxes())}`);
    }
  }

  for (const [label, emit] of [["canlı eşitleme (live:resync — sunucunun 5–6 dakikalık bağlantı yenilemesi)", ["live:resync", null]], ["başka bilgisayarın kasa değişikliği (ledger:changed)", ["ledger:changed", { kinds: ["cash"] }]]]) {
    console.log(`■ C. Kasa Hareketleri — Başlangıç yazılırken 4. rakamdan sonra ${label} ZORLA yayılır (ders 20)`);
    await openReport("kasa-hareketleri");
    log.length = 0;
    const r = await typeOnly(FROM, "01062026", emit);
    console.log(`  sonuç: değer ${r.value} (beklenen 2026-06-01) · odak ${r.focused ? "kutuda" : `KAYDI (${r.active})`} · yazım sırasında giden istek(ler): ${log.join(" | ") || "yok"}`);
    await closeModals();
  }
  console.log(`\nsayfa hatası: ${pageErrors.length ? pageErrors.join(" | ") : "yok"}`);
} finally {
  await browser.close().catch(() => null);
  await app.close?.().catch?.(() => null);
  rmSync(root, { recursive: true, force: true });
}
