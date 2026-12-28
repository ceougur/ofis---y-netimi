// 2.5.2 KTA-IADE (b) — EKRAN: devirden sonra geçen yılın faturasına iade (S-DKD2-3 = A — kullanıcı 10.12.2026 03:46 UTC; görev metni docs/devir/2.5.2-DEVAM/ktaiade-istem.txt).
// Akış: 2026'da satış (3 Adet, 1.800) + Aralık'ta 1 Adet iade → Yıl Sonu Devri (programın API'si; takaslı, borç-alacak) → program yeniden başlar → 2027'de bir satış daha →
//   Fatura › Satıştan İade: arama kutusuna KLAVYEYLE yazılır → listede 2027 faturası (canlı) ve ayrı grupta '2026 (Devredilmiş Yıl)' başlığı altında geçen yılın faturası (salt okunur) →
//   Tab ile geçen yılın faturasına gelinir, Enter ile seçilir → kalem miktarı (iade edilebilir 2) → 1 yazılır → Kaydet → veri tabanında iade: asıl faturanın devir kalemine bağlı,
//   arşiv başvurusu (yıl, belge no, tarih) yazılı; cari bakiyesi 1.200 → 600; arşiv dosyası bayt bayt aynı.
// Görünüm (ders 57): devredilmiş yılın satırı canlı satırla aynı yazı ailesi / punto / satır yüksekliğinde (yalnız çerçeve kesik çizgi); grup başlığı 'İade Edilen Fatura' etiketiyle aynı stil.
// Sayılar veri tabanından / API'den (ders 3); insan hızı + klavye (ders 12). Tarihler: sunucu ve tarayıcı saati sahte (ders 13). Lisans servisi yok (ders 30).
// DERS 59 — HANGİ YANLIŞ KOD BU TESTİ GEÇERDİ? (a) Arşivi listelemeyen kod (taban): grup başlığı / satır yok → kırmızı. (b) Arşiv iadelerini saymayan kod: kalem miktarı 3 (beklenen 2) →
//   kırmızı. (c) İadeyi bağsız yazan kod: original_id '' → kırmızı (açık kalemde devir kalemi beklenir). (d) Arşive yazan kod: arşiv özeti değişir → kırmızı.
// Çalıştırma: LANG=tr_TR.UTF-8 node test/e2e/senaryo-ktaiade-iade-devir-252.mjs   (EKRAN_DIR=<klasör> ekran görüntüleri için)
import "../fixtures/surec-saati-sabah.mjs";
import { createHash } from "node:crypto";
import fs, { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { withRealDate } from "../fixtures/gercek-saat.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = process.env.DEPO ? path.resolve(process.env.DEPO) : path.resolve(HERE, "..", "..");
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
const { createApp } = await imp("server/app.mjs");
const { buildXlsx } = await imp("server/lib/xlsx-write.mjs");

const OUT = process.env.EKRAN_DIR || path.join(HERE, "artifacts", "senaryo-ktaiade-iade-devir-252");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const PASS = "Prova-Admin-2026!";
const K = "2026-12-31";
const DEVIR_ISO = "2027-01-15T10:00:00+03:00";
const root = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "destekofis-ktaiade-"));
const startXlsx = path.join(root, "baslangic.xlsx");
writeFileSync(startXlsx, buildXlsx([{ name: "Kayıtlar", columns: ["Ad Soyad", "Telefon"], rows: [{ "Ad Soyad": "Örnek Kişi", Telefon: "0532 000 00 09" }] }], { title: "Kayıtlar" }));

const options = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, now: { time: "2026-12-01T10:00:00+03:00", fixed: true }, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcd43" } };
let app = null;
let port = 0;
let restarts = 0;
// Yeniden başlatma bitene (yeni sunucu dinleyene) kadar bekleyen söz: sayaç kapanıştan ÖNCE artar; yükte ekran yeni sunucu dinlemeden açılıyordu (ERR_CONNECTION_REFUSED, 10.12 komşu e2e).
let reopened = Promise.resolve();
async function open() {
  app = createApp({ ...options });
  app.onRestartRequest(async () => {
    restarts += 1;
    reopened = (async () => {
      await app.close();
      await open();
    })();
    await reopened;
  });
  ({ port } = await app.listen(port, "127.0.0.1"));
}
await open();
const BASE = `http://127.0.0.1:${port}`;

const browser = await chromium.launch({ env: { ...process.env, LANG: "tr_TR.UTF-8" } });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "tr-TR", deviceScaleFactor: 1 });
await context.addInitScript(() => {
  document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" })));
});
const page = await context.newPage();
page.setDefaultTimeout(20000);
const setClock = async iso => {
  options.now = { time: iso, fixed: true };
  app.config.now.set(iso);
  await withRealDate(() => page.clock.setFixedTime(new Date(iso)));
};
await withRealDate(() => page.clock.install({ time: new Date(options.now.time) }));
await withRealDate(() => page.clock.setFixedTime(new Date(options.now.time)));
const MODAL = ".hof-modal-backdrop.is-visible";
const INV = ".hof-invoices-modal";
const api = (method, url, body) =>
  page.evaluate(
    async ([method, url, body]) => {
      const res = await fetch(url, { method, headers: body ? { "content-type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined });
      const json = await res.json().catch(() => null);
      return { status: res.status, data: json && "ok" in json ? (json.data ?? json) : json };
    },
    [method, url, body],
  );
const must = async (label, promise) => {
  const res = await promise;
  if (res.status !== 200) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
  return res.data;
};
let passed = 0;
let failed = 0;
const ok = (cond, label) => {
  if (cond) passed += 1;
  else failed += 1;
  console.log(`  ${cond ? "✓" : "✗"} ${label}`);
};
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const shot = name => page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: false });
const errors = [];
page.on("pageerror", error => errors.push(`pageerror ${error.message}`));
const waitJob = async url => {
  for (let i = 0; i < 2400; i += 1) {
    const job = (await api("GET", url)).data;
    if (job && job.state !== "running") return job;
    await sleep(50);
  }
  throw new Error(`iş bitmedi: ${url}`);
};
const sha = file => createHash("sha256").update(readFileSync(file)).digest("hex");
const style = sel =>
  page.$eval(sel, node => {
    const s = getComputedStyle(node);
    return { family: s.fontFamily, size: s.fontSize, weight: s.fontWeight, height: Math.round(node.getBoundingClientRect().height), border: s.borderTopWidth };
  });

try {
  // ---------- Başlangıç ----------
  await page.goto(`${BASE}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", PASS);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-start .hof-drop");
  await (await page.$("#hof-start .hof-drop input[type=file]")).setInputFiles(startXlsx);
  await page.waitForSelector(`${MODAL} .hof-mapping`, { timeout: 30000 });
  await Promise.all([page.waitForEvent("load", { timeout: 30000 }), page.click(`${MODAL} [data-mode="replace"]`)]);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });

  // ---------- 2026 verisi (programın API'si) ----------
  await api("POST", "/api/workspace/bank/setup/dismiss", {});
  const X = (await must("cari", api("POST", "/api/workspace/accounts", { name: "Ekran İade Carisi", type: "customer" }))).id;
  const U = (await must("ürün", api("POST", "/api/workspace/stock", { name: "Ekran Ürünü", unit: "Adet", minQty: "", unitPrice: "", openingQty: "", openingCash: false, openingDate: "" }))).id;
  await must("giriş", api("POST", `/api/workspace/stock/${U}/moves`, { pay: "none", note: "giriş", kind: "in", qty: "10", unitPrice: "100", date: "2026-06-01" }));
  await setClock("2026-12-20T10:00:00+03:00");
  const open = { cash: [], cheques: [], endorse: [], rest: "open" };
  const sale = await must("satış", api("POST", "/api/workspace/invoices", { kind: "sale", accountId: X, issueDate: "2026-12-10", lines: [{ itemId: U, name: "Ekran Ürünü", qty: 3, unitPrice: 500, discountRate: 0, vatRate: 20 }], payment: open, force: true }));
  const saleDet = await must("satış kartı", api("GET", `/api/workspace/invoices/${sale.id}`));
  await must("Aralık iadesi", api("POST", "/api/workspace/invoices", { kind: "sale_return", originalId: sale.id, issueDate: "2026-12-16", lines: [{ originLineId: saleDet.lines[0].id, qty: 1 }], payment: open, force: true }));

  // ---------- Yıl Sonu Devri (programın API'si; ekranı senaryo-d5-devir-252'de) ----------
  await setClock(DEVIR_ISO);
  await must("Aralık KDV mahsubu", api("POST", "/api/workspace/tax/vat-offset", { month: "2026-12" }));
  const preview = await must("ön izleme", api("POST", "/api/admin/devir/preview", { company: "sirket-001", cutoff: K, option: "borc-alacak" }));
  const pv = await waitJob(`/api/admin/devir/preview/${preview.id}`);
  ok(pv.state === "done", `ön izleme bitti (${pv.state})`);
  const dry = await must("kuru koşu", api("POST", "/api/admin/devir/uygula-dene", { company: "sirket-001", cutoff: K, option: "borc-alacak", previewId: preview.id }));
  const dj = await waitJob(`/api/admin/devir/uygula-dene/${dry.id}`);
  ok(dj.state === "done", `kuru koşu bitti (${dj.state})`);
  const preview2 = await must("ön izleme 2", api("POST", "/api/admin/devir/preview", { company: "sirket-001", cutoff: K, option: "borc-alacak" }));
  await waitJob(`/api/admin/devir/preview/${preview2.id}`);
  const started = await must("devir", api("POST", "/api/admin/devir/uygula", { company: "sirket-001", cutoff: K, option: "borc-alacak", previewId: preview2.id }));
  let job = null;
  for (let i = 0; i < 2400 && !(job && job.state !== "running"); i += 1) {
    job = (await api("GET", `/api/admin/devir/uygula/${started.id}`).catch(() => ({ data: null }))).data;
    await sleep(100);
  }
  for (let i = 0; i < 200 && restarts === 0; i += 1) await sleep(100);
  ok(restarts === 1, `program bir kez yeniden başladı (${restarts})`);
  await reopened;
  await page.goto(`${BASE}/`);
  if (await page.$("#hof-auth input[name=username]")) {
    await page.fill("#hof-auth input[name=username]", "admin");
    await page.fill("#hof-auth input[name=password]", PASS);
    await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  }
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
  await page.waitForFunction(() => window.HOF?.invoices?.open);
  ok((await api("GET", `/api/workspace/invoices/${sale.id}`)).status === 404, "devirden sonra geçen yılın faturası yeni yılda yok (arşivde)");
  const archiveFile = path.join(options.dataDir, "arsiv", "2026", "destekofis.sqlite");
  const shaBefore = sha(archiveFile);
  // 2027'de bir satış (canlı satır — görünüm karşılaştırması için).
  await must("2027 satışı", api("POST", "/api/workspace/invoices", { kind: "sale", accountId: X, issueDate: "2027-01-05", lines: [{ name: "Hizmet", qty: 1, unitPrice: 100, discountRate: 0, vatRate: 20 }], payment: open, force: true }));
  const balBefore = (await must("cari", api("GET", `/api/workspace/accounts/${X}`))).totals.balance;
  ok(Number(balBefore) === 1320, `ön koşul: cari bakiyesi 1.200 + 120 = 1.320 (${balBefore})`);

  // ---------- Fatura › Satıştan İade (klavye, insan hızı) ----------
  await page.evaluate(() => window.HOF.invoices.open({ scenario: "sale_return" }));
  await page.waitForSelector(`${INV} [data-return-q]`);
  await sleep(700);
  await page.focus(`${INV} [data-return-q]`);
  await page.keyboard.type("Ekran", { delay: 80 });
  await page.waitForSelector(`${INV} .hof-inv-return-group`, { timeout: 8000 }).catch(() => null);
  await sleep(600);
  const group = await page.$eval(`${INV} .hof-inv-return-group`, node => node.textContent.replace(/\s+/g, " ").trim()).catch(() => "");
  ok(/^2026 \(Devredilmiş Yıl\)/.test(group), `grup başlığı '2026 (Devredilmiş Yıl)' (${group.slice(0, 120)})`);
  const archivedLi = `${INV} li[data-original^="arsiv:2026:"]`;
  const liText = await page.$eval(archivedLi, node => node.innerText.replace(/\s+/g, " ").trim()).catch(() => "");
  ok(liText.includes(saleDet.number) && /1 kalem iade edilebilir: Ekran Ürünü \(2 Adet\)/.test(liText), `geçen yılın faturası: ${liText.slice(0, 160)}`);
  const liveLi = `${INV} li[data-original]:not([data-original^="arsiv:"])`;
  const sLive = await style(liveLi).catch(() => null);
  const sArch = await style(archivedLi).catch(() => null);
  ok(sLive && sArch && sLive.family === sArch.family && sLive.size === sArch.size && sLive.weight === sArch.weight && Math.abs(sLive.height - sArch.height) <= 2 && sLive.border === sArch.border, `görünüm (ders 57): canlı ${JSON.stringify(sLive)} ↔ devredilmiş ${JSON.stringify(sArch)}`);
  await shot("01-iade-penceresi-devredilmis-yil");
  // Klavye: Tab — canlı satır, Tab — (grup başlığı odak almaz) geçen yılın faturası, Enter.
  await page.keyboard.press("Tab");
  await sleep(250);
  await page.keyboard.press("Tab");
  await sleep(250);
  const focusId = await page.evaluate(() => document.activeElement?.getAttribute("data-original") || document.activeElement?.tagName || "");
  ok(focusId.startsWith("arsiv:2026:"), `Tab ile geçen yılın faturasına gelindi (${focusId})`);
  await page.keyboard.press("Enter");
  await page.waitForSelector(`${INV} [data-l="0"][data-f="qty"]`);
  await sleep(800);
  const qty = await page.$eval(`${INV} [data-l="0"][data-f="qty"]`, node => node.value);
  ok(qty === "2", `kalem miktarı iade edilebilir 2 (${qty})`);
  const chosen = await page.$eval(`${INV} .hof-inv-return-chosen`, node => node.textContent.replace(/\s+/g, " ").trim());
  ok(/2026 \(Devredilmiş Yıl\) — salt okunur/.test(chosen) && !(await page.$(`${INV} .hof-inv-return-chosen a[data-open-invoice]`)), `seçilen fatura salt okunur, bağlantısız (${chosen.slice(0, 160)})`);
  await page.focus(`${INV} [data-l="0"][data-f="qty"]`);
  await page.keyboard.press("Control+A");
  await page.keyboard.type("1", { delay: 90 });
  await sleep(500);
  await shot("02-iade-formu");
  await page.click(`${INV} [data-act="issue-now"], ${INV} [data-act="issue"]`);
  await sleep(1500);
  // Onay penceresi (ders 39: en üstteki pencere): "İadeyi Kaydet".
  const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
  await page.waitForSelector(`${TOP} button:has-text("İadeyi Kaydet")`, { timeout: 8000 });
  const confirmText = await page.$eval(TOP, node => node.textContent.replace(/\s+/g, " ").trim());
  ok(/600,00/.test(confirmText), `onay penceresi: ${confirmText.slice(0, 160)}`);
  await page.locator(`${TOP} button:has-text("İadeyi Kaydet")`).click();
  await sleep(2000);
  const ret = app.store.get("SELECT id, original_id AS o, try_payable AS t FROM invoices WHERE kind = 'sale_return' AND issue_date >= '2027-01-01' ORDER BY created_at DESC LIMIT 1");
  ok(Boolean(ret) && ret.o === `devir-2026-kalem-inv:${sale.id}` && Number(ret.t) === 600, `VERİ TABANI: iade 600, asıl faturanın devir kalemine bağlı (${JSON.stringify(ret)})`);
  const ref = ret ? app.store.get("SELECT year, doc_no AS no, doc_date AS d, archive_id AS a FROM archive_refs WHERE src_table = 'invoices' AND src_id = ?", ret.id) : null;
  ok(ref && ref.year === "2026" && ref.no === saleDet.number && ref.d === "2026-12-10" && ref.a === sale.id, `VERİ TABANI: arşiv başvurusu (${JSON.stringify(ref)})`);
  const balAfter = (await must("cari", api("GET", `/api/workspace/accounts/${X}`))).totals.balance;
  ok(Number(balAfter) === 720, `cari bakiyesi 1.320 − 600 = 720 (${balAfter})`);
  ok(sha(archiveFile) === shaBefore, "arşiv dosyası bayt bayt aynı");
  await shot("03-iade-kaydedildi");
  if (ret) {
    await page.evaluate(id => window.HOF.invoices.open({ id }), ret.id);
    await sleep(1500);
    const card = await page.$eval(INV, node => node.innerText.replace(/\s+/g, " ").trim()).catch(() => "");
    ok(card.includes(saleDet.number) && /2026 Arşivi/.test(card), "iade kartında asıl fatura (2026 Arşivi)");
    await shot("04-iade-karti");
  }
  const mut = await must("Mutabakat", api("GET", "/api/workspace/ledger/integrity"));
  ok(mut.ok === true, `Mutabakat Testi yeşil (${(mut.checks || []).filter(c => c.ok === false).map(c => c.code).join(", ") || "—"})`);
  ok(errors.length === 0, `sayfa hatası yok (${errors.join(" | ").slice(0, 300)})`);
} catch (error) {
  failed += 1;
  console.log(`  ✗ beklenmeyen: ${error.stack || error.message}`);
  await shot("hata").catch(() => {});
} finally {
  await browser.close();
  await app.close().catch(() => {});
  fs.rmSync(root, { recursive: true, force: true });
}
console.log(`\nsenaryo-ktaiade-iade-devir-252: ${passed} denetim geçti, ${failed} başarısız`);
process.exit(failed ? 1 : 0);
