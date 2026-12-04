// 2.5.2 BKT-2 F1 — EKRAN: Rapor Merkezi'nde tarih kutusuna GERÇEK KLAVYEYLE (tuş başı ~120 ms) yazılıp "Ön İzle"ye basılmadan BAŞKA süzgeç (seçim kutusu, onay
// kutusu, cari seçici, Sütunlar) değişince yazılan GEÇERLİ aralık Ön İzle'deki gibi alınır: istek dönemi = yazılan aralık, kutular korunur, dönem düğmesi söner.
// GEÇERSİZ aralıkta (yarım tarih, bitiş < başlangıç) rapor önceki dönemle hazırlanır ve nedeni kutuların altında yazılır; Ön İzle istek göndermez.
// Önce (2.5.1): yazılan aralık kayboluyor, istek eski dönemle (ör. Bu Yıl 01.01–31.12) gidiyor, kutular eski döneme dönüyordu.
// Kapsam: katalogdaki tarih aralıklı ve başka süzgeci olan BÜTÜN raporlar (katalogdan okunur; sayı yazdırılır). Sayılar elle (ders 5) ve veri tabanından (ders 3):
//   Ali Veli (A Grubu): nakit tahsilat 60 gün önce 100, 10 gün önce 250 → yazılan aralık (15 gün önce – 5 gün önce) Cari Bazında Tahsilat'ta Toplam 250.
// Tarihler koşu gününe göre (ders 13); "bugün" bir kez okunur (ders 22: süreç saati sabah); lisans servisi yok (ders 30); pencere seçicisi en üstteki görünür pencere (ders 39);
// ders 57: not kutuların altında, aynı satırdaki denetimlerin hesaplanmış stili değişmez.
// Çalıştırma: LANG=tr_TR.UTF-8 node test/e2e/senaryo-bkt2-rapor-merkezi-252.mjs   (eski kod: DEPO=<eski kök> node <bu dosya>)
import "../fixtures/surec-saati-sabah.mjs";
import fs, { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = process.env.DEPO ? path.resolve(process.env.DEPO) : path.resolve(HERE, "..", "..");
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
const { createApp } = await imp("server/app.mjs");
const { buildXlsx } = await imp("server/lib/xlsx-write.mjs");
const { escClose } = await import(pathToFileURL(path.join(HERE, "esc-kapat.mjs")).href);

const OUT = process.env.EKRAN_DIR || path.join(HERE, "artifacts", "senaryo-bkt2-rapor-merkezi-252");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const PASS = "Prova-Admin-2026!";
const root = mkdtempSync(path.join(tmpdir(), "destekofis-bkt2-rc-"));
const pad = n => String(n).padStart(2, "0");
const iso = (offset = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const dmy = value => value.split("-").reverse().join(".");
const keys = value => value.split("-").reverse().join(""); // gg aa yyyy (tr-TR kutusunun bölüm sırası)
const TYPED_FROM = iso(-15);
const TYPED_TO = iso(-5);
const startXlsx = path.join(root, "baslangic.xlsx");
writeFileSync(startXlsx, buildXlsx([{ name: "Kayıtlar", columns: ["Ad Soyad", "Telefon"], rows: [{ "Ad Soyad": "Örnek Kişi", Telefon: "0532 000 00 09" }] }], { title: "Kayıtlar" }));

const app = createApp({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" }, startLicenseTimers: false });
const { port } = await app.listen(0, "127.0.0.1");
const BASE = `http://127.0.0.1:${port}`;
const browser = await chromium.launch({ env: { ...process.env, LANG: "tr_TR.UTF-8" } });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "tr-TR", deviceScaleFactor: 1 });
await context.addInitScript(() => {
  document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" })));
});
const page = await context.newPage();
page.setDefaultTimeout(15000);
const errors = [];
page.on("pageerror", error => errors.push(`pageerror ${error.message}`));
page.on("console", message => {
  if (message.type() === "error" && !/api\/auth\/me|Failed to load resource/.test(`${message.location().url} ${message.text()}`)) errors.push(`${message.text()} @ ${message.location().url}`);
});
// Ön izleme istekleri (PDF / Excel değil): rapor kimliği ve dönem.
const previews = [];
page.on("request", request => {
  const url = new URL(request.url());
  const match = /^\/api\/workspace\/report-center\/([^/]+)$/.exec(url.pathname);
  if (match && request.method() === "GET") previews.push({ id: decodeURIComponent(match[1]), from: url.searchParams.get("from") || "", to: url.searchParams.get("to") || "", preset: url.searchParams.get("preset") || "", search: url.search });
});
let passed = 0;
let failed = 0;
const ok = (cond, what) => {
  if (cond) passed += 1;
  else failed += 1;
  console.log(`  ${cond ? "✓" : "✗"} ${what}`);
  return Boolean(cond);
};
let shotNo = 0;
const shot = async name => {
  shotNo += 1;
  await page.screenshot({ path: path.join(OUT, `${pad(shotNo)}-${name}.png`) });
};
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const RC = `${TOP} .hof-rc`;
const FROM = `${RC} [data-param="from"]`;
const TO = `${RC} [data-param="to"]`;
const pause = ms => page.waitForTimeout(ms);
const typeHuman = async text => {
  for (const ch of text) {
    await page.keyboard.type(ch);
    await pause(120);
  }
};
// Kutunun gün bölümüne kullanıcı gibi tıklanır (tr-TR: gg.aa.yyyy).
const clickDay = async sel => {
  // 2.5.2 BM-CI-3: rapor açılır açılmaz gelen arka plan yenilemesi odaksız süzgeç çubuğunu yeniden çizebilir (CI #1156); yeri bir kez okuyup
  // fareyle tıklamak eski kutuya düşüyordu. Locator tıklaması kutu değişirse yeniden bulup dener (ders 39); gün bölümüne tıklanır.
  const node = page.locator(sel).first();
  await node.waitFor({ state: "visible" });
  const height = await node.evaluate(el => el.getBoundingClientRect().height);
  await node.click({ position: { x: 14, y: height / 2 } });
};
const typeDate = async (sel, value) => {
  await clickDay(sel);
  await typeHuman(keys(value));
};
const api = (method, url, body) =>
  page.evaluate(
    async ([method, url, body]) => {
      const res = await fetch(url, { method, headers: body ? { "content-type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined });
      const json = await res.json().catch(() => null);
      return { status: res.status, data: json && "ok" in json ? json.data ?? json : json };
    },
    [method, url, body],
  );
const must = async (label, promise) => {
  const res = await promise;
  if (res.status !== 200) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
  return res.data;
};
const closeAll = async () => {
  for (let i = 0; i < 6 && (await page.$(MODAL)); i += 1) {
    await escClose(page);
    await page.waitForTimeout(250);
  }
};
const money = text => {
  const raw = String(text ?? "").replace(/−/g, "-");
  const value = Number(raw.replace(/[^\d,]/g, "").replace(",", ".")) || 0;
  return raw.trim().startsWith("-") ? -value : value;
};
const settle = async () => {
  await page.waitForFunction(sel => document.querySelector(`${sel} [data-rc-main]`)?.getAttribute("aria-busy") === "false", RC, { timeout: 20000 });
  await pause(250);
};
const openReport = async id => {
  await page.click(`${RC} [data-report="${id}"]`);
  await page.waitForFunction(([sel, id]) => document.querySelector(`${sel} [data-report="${id}"]`)?.classList.contains("is-on"), [RC, id]);
  await settle();
};
const boxes = () => page.evaluate(([from, to, rc]) => ({ from: document.querySelector(from)?.value ?? null, to: document.querySelector(to)?.value ?? null, chip: document.querySelector(`${rc} .hof-rc-range [data-preset].is-on`)?.dataset.preset || "", note: document.querySelector(`${rc} [data-rc-range-note]`)?.textContent.trim() || "", scope: document.querySelector(`${rc} .hof-rc-scope`)?.textContent.trim() || "" }), [FROM, TO, RC]);
const table = () =>
  page.evaluate(sel => {
    const box = document.querySelector(`${sel} .hof-rc-table table`);
    if (!box) return null;
    const cells = tr => [...tr.children].map(td => td.textContent.trim());
    return { heads: [...box.querySelectorAll("thead th")].map(th => th.textContent.trim()), rows: [...box.querySelectorAll("tbody tr")].map(cells).filter(row => row.length > 1), foot: [...box.querySelectorAll("tfoot tr")].map(cells) };
  }, RC);
const lastPreview = id => previews.filter(item => item.id === id).at(-1) || null;
const paramStyles = () =>
  page.evaluate(sel => {
    const box = document.querySelector(`${sel} .hof-rc-params`);
    return [...box.querySelectorAll("input:not([type=checkbox]), select")]
      .filter(node => node.getBoundingClientRect().width > 0)
      .map(node => {
        const style = getComputedStyle(node);
        return { name: node.dataset.param || node.type, font: style.fontFamily, size: style.fontSize, height: style.height, border: style.borderTopWidth };
      });
  }, RC);
const sameStyle = list => ["font", "size", "height", "border"].every(key => new Set(list.map(item => item[key])).size === 1);

try {
  console.log("\n■ Kurulum: yönetici girer, başlangıç tablosu; A Grubu, Ali Veli (60 gün önce 100, 10 gün önce 250 nakit tahsilat)");
  await page.goto(`${BASE}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", PASS);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-start .hof-drop");
  await (await page.$("#hof-start .hof-drop input[type=file]")).setInputFiles(startXlsx);
  await page.waitForSelector(`${MODAL} .hof-mapping`, { timeout: 30000 });
  await Promise.all([page.waitForEvent("load", { timeout: 30000 }), page.click(`${MODAL} [data-mode="replace"]`)]);
  await page.waitForSelector(".hof-analysis-result:not([hidden])", { timeout: 20000 });
  await page.click(".hof-analysis-result [data-apply], .hof-analysis-result [data-done]").catch(() => escClose(page));
  await page.goto(`${BASE}/`, { waitUntil: "load" });
  await page.waitForSelector(".dynamic-table tbody tr", { timeout: 20000 });
  await must("banka kurulumu geç", api("POST", "/api/workspace/bank/setup/dismiss", {}));
  // Banka raporlarının hesap seçicisinde ikinci seçenek olsun (Banka Masraf Raporu, Faturası Beklenen Komisyonlar yalnız onunla süzülür).
  const bankAcc = await must("banka hesabı", api("POST", "/api/workspace/bank/accounts", { bankName: "Ziraat Bankası", name: "Ana Hesap", kind: "demand", currency: "TRY", usePos: true }));
  await must("POS", api("POST", "/api/workspace/bank/pos", { name: "Mağaza POS", bankAccountId: bankAcc.id, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays: 2, installmentPayout: "monthly", provisionDays: 0, refundCommission: "none", validFrom: iso(-120), rates: [{ installments: 1, rate: "2,5" }] }));
  const A = (await must("A Grubu",api("POST", "/api/workspace/plans/groups", { name: "A Grubu" }))).id;
  const ali = await must("Ali Veli", api("POST", "/api/workspace/accounts", { name: "Ali Veli", type: "customer", registeredOn: iso(-90), phone: "0532 252 70 01", groupId: A }));
  const ayse = await must("Ayşe Kaya", api("POST", "/api/workspace/accounts", { name: "Ayşe Kaya", type: "customer", registeredOn: iso(-90), phone: "0532 252 70 02" }));
  for (const [amount, date] of [[100, iso(-60)], [250, iso(-10)]]) await must(`tahsilat ${amount}`, api("POST", `/api/workspace/accounts/${ali.id}/entries`, { kind: "in", amount: String(amount), method: "cash", date, cashForce: true, similarOk: true }));
  const dbAli = app.store.get("SELECT COALESCE(SUM(amount), 0) AS s FROM account_entries WHERE account_id = ? AND kind = 'in' AND date BETWEEN ? AND ?", ali.id, TYPED_FROM, TYPED_TO).s;
  ok(dbAli === 250, `veri tabanı: Ali'nin ${dmy(TYPED_FROM)} – ${dmy(TYPED_TO)} tahsilatı ${dbAli} (beklenen 250)`);
  const catalog = await must("katalog", api("GET", "/api/workspace/report-center"));
  const ranged = catalog.reports.filter(report => report.params.includes("range"));
  const withOther = ranged.filter(report => report.params.some(name => name !== "range" && name !== "category"));
  console.log(`  katalog: ${catalog.reports.length} rapor, tarih aralıklı ${ranged.length}, aralıkla birlikte başka süzgeci olan ${withOther.length} (yalnız aralık / kategori: ${ranged.length - withOther.length})`);

  console.log("\n■ 1. Raporlar → Tüm Raporlar");
  await page.click('.hof-side-item[data-action="analytics"]');
  await page.waitForSelector(`${MODAL} .hof-rep .hof-rep-tabs`, { timeout: 10000 });
  await page.click(`${MODAL} .hof-rep [data-tab="all"]`);
  await page.waitForSelector(`${RC} [data-report="cari-tahsilat"]`, { timeout: 15000 });

  console.log("\n■ 2. Cari Bazında Tahsilat: aralık yazılır (Ön İzle'ye basılmaz) → Grup: A Grubu → istek ve TOPLAM yazılan dönemle");
  await openReport("cari-tahsilat");
  const initial = await boxes();
  await typeDate(FROM, TYPED_FROM);
  await typeDate(TO, TYPED_TO);
  const beforeChange = previews.length;
  await page.selectOption(`${RC} select[data-param="group"]`, A);
  await settle();
  const req = lastPreview("cari-tahsilat");
  let b = await boxes();
  let t = await table();
  const toplam = money(t?.foot[0]?.[t.heads.indexOf("Toplam")]);
  const sumRows = (t?.rows || []).reduce((sum, row) => sum + money(row[t.heads.indexOf("Toplam")]), 0);
  ok(previews.length === beforeChange + 1 && req.from === TYPED_FROM && req.to === TYPED_TO && !req.preset, `istek dönemi ${req?.from} – ${req?.to}${req?.preset ? ` (preset ${req.preset})` : ""} (beklenen yazılan ${TYPED_FROM} – ${TYPED_TO}; önceki dönem ${initial.from} – ${initial.to}); yazım sırasında istek ${previews.length - beforeChange - 1}`);
  ok(b.from === TYPED_FROM && b.to === TYPED_TO && b.chip === "" && !b.note, `kutular korundu: ${b.from} – ${b.to}, seçili dönem düğmesi "${b.chip}", not "${b.note}"`);
  ok(toplam === 250 && sumRows === 250 && t.rows.length === 1, `TOPLAM ${toplam} = satırlar ${sumRows} = veri tabanı ${dbAli} (Ali; Bu Yıl olsaydı 350)`);
  ok(b.scope.includes(`${dmy(TYPED_FROM)} – ${dmy(TYPED_TO)}`) && /Grup: A Grubu/.test(b.scope), `rapor başlığı dönemi: ${b.scope}`);
  await shot("f1-gecerli-aralik-grup-degisti");

  console.log("\n■ 3. Geçersiz aralık: yarım tarih → Grup değişir → önceki dönem + neden kutuların altında; bitiş < başlangıç; Ön İzle istek göndermez; dönem düğmesi notu siler");
  const stylesBefore = await paramStyles();
  await clickDay(FROM);
  await typeHuman("0101");
  await page.keyboard.press("Backspace"); // yıl bölümü silindi: yarım tarih (gg.aa.____)
  await page.selectOption(`${RC} select[data-param="group"]`, "");
  await settle();
  let r = lastPreview("cari-tahsilat");
  b = await boxes();
  ok(r.from === TYPED_FROM && r.to === TYPED_TO, `yarım tarih: istek önceki dönemle ${r.from} – ${r.to}`);
  ok(b.note === `Tarih eksik ya da hatalı yazıldı; rapor önceki dönemle (${dmy(TYPED_FROM)} – ${dmy(TYPED_TO)}) gösteriliyor.`, `neden görünür: "${b.note}"`);
  ok(b.from === TYPED_FROM && b.to === TYPED_TO, `kutular rapordaki dönemi gösterir: ${b.from} – ${b.to}`);
  const stylesNote = await paramStyles();
  ok(sameStyle(stylesNote) && JSON.stringify(stylesNote) === JSON.stringify(stylesBefore), `ders 57: not varken denetimlerin stili aynı: ${JSON.stringify(stylesNote.map(s => [s.name, s.size, s.height]))}`);
  await page.$eval(`${RC} .hof-rc-params`, node => node.scrollIntoView({ block: "start" }));
  await shot("f1-yarim-tarih-notu-1440");
  await page.setViewportSize({ width: 390, height: 844 });
  await pause(500);
  const overflow = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, win: window.innerWidth }));
  const noteBox = await page.$eval(`${RC} [data-rc-range-note]`, node => Math.round(node.getBoundingClientRect().right)).catch(() => 9999);
  ok(overflow.doc <= overflow.win + 1 && noteBox <= 390, `390 px: yatay taşma yok (belge ${overflow.doc} / pencere ${overflow.win}), not sağ kenarı ${noteBox}`);
  await page.$eval(`${RC} [data-rc-range-note]`, node => node.scrollIntoView({ block: "center" })).catch(() => null);
  await shot("f1-yarim-tarih-notu-390");
  await page.setViewportSize({ width: 1440, height: 1000 });
  await pause(400);
  // Bitiş < başlangıç
  await typeDate(FROM, TYPED_TO);
  await typeDate(TO, TYPED_FROM);
  await page.selectOption(`${RC} select[data-param="group"]`, A);
  await settle();
  r = lastPreview("cari-tahsilat");
  b = await boxes();
  ok(r.from === TYPED_FROM && r.to === TYPED_TO && /Grup: A Grubu/.test(b.scope), `bitiş < başlangıç: istek önceki dönemle ${r.from} – ${r.to}, grup uygulandı (${b.scope})`);
  ok(b.note === `Başlangıç tarihi bitiş tarihinden sonra olamaz; rapor önceki dönemle (${dmy(TYPED_FROM)} – ${dmy(TYPED_TO)}) gösteriliyor.`, `neden: "${b.note}"`);
  // Ön İzle geçersiz aralıkta istek göndermez
  await typeDate(FROM, TYPED_TO);
  await typeDate(TO, TYPED_FROM);
  const beforeRun = previews.length;
  await page.click(`${RC} [data-rc-run]`);
  await pause(800);
  b = await boxes();
  const toast = await page.$$eval(".hof-toast", nodes => nodes.map(node => node.textContent.trim()).join(" | ")).catch(() => "");
  ok(previews.length === beforeRun && /Başlangıç tarihi bitiş tarihinden sonra olamaz/.test(b.note) && /Başlangıç tarihi bitiş tarihinden sonra olamaz\./.test(toast), `Ön İzle (bitiş < başlangıç): istek ${previews.length - beforeRun}, not "${b.note.slice(0, 60)}", bildirim "${toast.slice(0, 80)}"`);
  await clickDay(FROM);
  await typeHuman("0101");
  await page.keyboard.press("Backspace");
  const beforeRun2 = previews.length;
  await page.click(`${RC} [data-rc-run]`);
  await pause(800);
  b = await boxes();
  ok(previews.length === beforeRun2 && /^Tarih eksik ya da hatalı yazıldı/.test(b.note), `Ön İzle (yarım tarih): istek ${previews.length - beforeRun2} (önceden boş tarih sayılıp gidiyordu), not "${b.note.slice(0, 60)}"`);
  await page.click(`${RC} .hof-rc-range [data-preset="thisMonth"]`);
  await settle();
  b = await boxes();
  ok(!b.note && b.chip === "thisMonth", `dönem düğmesi (Bu Ay) notu sildi: not "${b.note}", düğme ${b.chip}`);
  // Ön İzle geçerli aralıkta eskisi gibi
  await typeDate(FROM, TYPED_FROM);
  await typeDate(TO, TYPED_TO);
  await page.click(`${RC} [data-rc-run]`);
  await settle();
  r = lastPreview("cari-tahsilat");
  b = await boxes();
  ok(r.from === TYPED_FROM && r.to === TYPED_TO && b.chip === "" && !b.note, `Ön İzle (geçerli): istek ${r.from} – ${r.to}, düğme "${b.chip}"`);

  console.log("\n■ 4. Canlı yenileme yazım sürerken: kutular korunur (arka plan yenilemesi yazılanı UYGULAMAZ), sonra süzgeç değişince yazılan alınır");
  await page.click(`${RC} .hof-rc-range [data-preset="thisYear"]`);
  await settle();
  const yearBoxes = await boxes();
  await typeDate(FROM, TYPED_FROM);
  await typeDate(TO, TYPED_TO);
  const beforeLive = previews.length;
  // Başka bilgisayardan kayıt: Ayşe'ye bugün 40 nakit (sunucu olayı → ön izleme sessizce tazelenir).
  await must("Ayşe tahsilat", api("POST", `/api/workspace/accounts/${ayse.id}/entries`, { kind: "in", amount: "40", method: "cash", date: iso(0), cashForce: true, similarOk: true }));
  await pause(3000);
  const live = previews.slice(beforeLive).filter(item => item.id === "cari-tahsilat");
  b = await boxes();
  ok(live.length >= 1 && live.every(item => item.from === yearBoxes.from && item.to === yearBoxes.to), `canlı yenileme: ${live.length} sessiz istek, dönemi ${live.map(item => `${item.from} – ${item.to}`).join(", ")} (uygulanmış dönem ${yearBoxes.from} – ${yearBoxes.to})`);
  ok(b.from === TYPED_FROM && b.to === TYPED_TO, `yazılan kutularda kaldı: ${b.from} – ${b.to}`);
  await page.selectOption(`${RC} select[data-param="type"]`, "customer");
  await settle();
  r = lastPreview("cari-tahsilat");
  ok(r.from === TYPED_FROM && r.to === TYPED_TO, `sonra Cari Türü değişti: istek ${r.from} – ${r.to}`);

  console.log("\n■ 5. Cari seçici ve Sütunlar yolları (onPick, sütun kaydı)");
  const pickReport = withOther.find(report => report.params.includes("account") && !report.accountRequired);
  if (pickReport) {
    await openReport(pickReport.id);
    await typeDate(FROM, TYPED_FROM);
    await typeDate(TO, TYPED_TO);
    await page.click(`${RC} [data-account-slot] [data-acc-query]`);
    await typeHuman("Ali");
    await page.waitForSelector(`${RC} [data-account-slot] li[data-id]`, { timeout: 10000 });
    await page.keyboard.press("Enter");
    await settle();
    r = lastPreview(pickReport.id);
    b = await boxes();
    ok(r.from === TYPED_FROM && r.to === TYPED_TO && /account=/.test(r.search) && b.from === TYPED_FROM, `${pickReport.title}: cari seçilince istek ${r.from} – ${r.to} (${r.search.slice(0, 100)})`);
  } else ok(false, "cari seçicili (isteğe bağlı) rapor katalogda yok");
  // Sütun seçimi yalnız Cari Ekstre'de (cari ister): önce cari, sonra aralık yazılır, sonra bir sütun gizlenir.
  await openReport("cari-ekstre");
  await page.click(`${RC} [data-account-slot] [data-acc-query]`);
  await typeHuman("Ali");
  await page.waitForSelector(`${RC} [data-account-slot] li[data-id]`, { timeout: 10000 });
  await page.keyboard.press("Enter");
  await settle();
  await page.click(`${RC} .hof-rc-range [data-preset="thisYear"]`);
  await settle();
  await page.click(`${RC} input[data-param="items"]`); // Fatura Kalemlerini Göster → Ayrıntılı Cari Ekstre (sütun seçimi onda)
  await settle();
  await typeDate(FROM, TYPED_FROM);
  await typeDate(TO, TYPED_TO);
  const colsOpen = () => page.$eval(`${RC} [data-rc-cols]`, node => node.open);
  if (!(await colsOpen())) await page.click(`${RC} [data-rc-cols] summary`);
  const col = await page.$eval(`${RC} [data-rc-cols] input[data-col]:checked`, node => node.dataset.col);
  await page.click(`${RC} [data-rc-cols] input[data-col="${col}"]`);
  await settle();
  r = lastPreview("cari-ekstre");
  b = await boxes();
  ok(r.from === TYPED_FROM && r.to === TYPED_TO && b.from === TYPED_FROM, `Cari Ekstre · Sütunlar (${col} gizlendi): istek ${r.from} – ${r.to}, kutular ${b.from} – ${b.to}`);
  if (!(await colsOpen())) await page.click(`${RC} [data-rc-cols] summary`);
  await page.click(`${RC} [data-rc-cols] input[data-col="${col}"]`);
  await settle();
  if (await colsOpen()) await page.click(`${RC} [data-rc-cols] summary`);

  console.log(`\n■ 6. Bütün tarih aralıklı ve başka süzgeçli raporlar (${withOther.length}): aralık klavyeyle yazılır → başka süzgeç değişir → istek dönemi = yazılan`);
  const rows = [];
  for (const report of withOther) {
    await openReport(report.id);
    if (report.accountRequired) {
      await page.click(`${RC} [data-account-slot] [data-acc-query]`);
      await typeHuman("Ali");
      await page.waitForSelector(`${RC} [data-account-slot] li[data-id]`, { timeout: 10000 });
      await page.keyboard.press("Enter");
      await settle();
    }
    const old = await boxes();
    await typeDate(FROM, TYPED_FROM);
    await typeDate(TO, TYPED_TO);
    // Değiştirilecek süzgeç: seçeneği iki ve üstü olan etkin seçim kutusu; yoksa onay kutusu; yoksa cari seçici.
    const target = await page.evaluate(sel => {
      const params = document.querySelector(`${sel} .hof-rc-params`);
      const select = [...params.querySelectorAll("select[data-param]")].find(node => !node.disabled && node.options.length > 1);
      if (select) return { kind: "select", name: select.dataset.param, value: select.options[(select.selectedIndex + 1) % select.options.length].value, label: select.closest("label")?.querySelector("span")?.textContent.trim() || select.dataset.param };
      const check = params.querySelector("input[type=checkbox][data-param]");
      if (check) return { kind: "check", name: check.dataset.param, label: check.closest("label")?.textContent.trim() || check.dataset.param };
      if (params.querySelector("[data-account-slot] [data-acc-query]")) return { kind: "account", name: "account", label: "Cari" };
      return null;
    }, RC);
    if (!target) {
      rows.push({ id: report.id, title: report.title, control: "—", old: `${old.from} – ${old.to}`, req: "denenmedi (değişecek süzgeç yok)" });
      ok(false, `${report.title}: değiştirilecek süzgeç bulunamadı`);
      continue;
    }
    const before = previews.length;
    if (target.kind === "select") await page.selectOption(`${RC} select[data-param="${target.name}"]`, target.value);
    else if (target.kind === "check") await page.click(`${RC} input[data-param="${target.name}"]`);
    else {
      await page.click(`${RC} [data-account-slot] [data-acc-query]`);
      await typeHuman("Ali");
      await page.waitForSelector(`${RC} [data-account-slot] li[data-id]`, { timeout: 10000 });
      await page.keyboard.press("Enter");
    }
    await settle();
    const got = lastPreview(report.id);
    b = await boxes();
    const sent = previews.length > before && got;
    rows.push({ id: report.id, title: report.title, control: `${target.label} (${target.kind})`, old: `${old.from} – ${old.to}`, req: sent ? `${got.from} – ${got.to}` : "istek yok" });
    ok(sent && got.from === TYPED_FROM && got.to === TYPED_TO && b.from === TYPED_FROM && b.to === TYPED_TO && !b.note, `${report.title} · ${target.label}: istek ${sent ? `${got.from} – ${got.to}` : "yok"} (önce ${old.from} – ${old.to}); kutular ${b.from} – ${b.to}`);
  }
  console.log("\n  F1 TABLOSU (rapor | değişen süzgeç | önceki dönem | istek dönemi):");
  for (const row of rows) console.log(`    ${row.title} | ${row.control} | ${row.old} | ${row.req}`);
  await shot("f1-son-rapor");
  ok(!errors.length, `sayfada JavaScript hatası yok${errors.length ? `: ${errors.slice(0, 3).join(" ; ")}` : ""}`);
} catch (error) {
  failed += 1;
  console.log(`  ✗ beklenmeyen hata: ${error.stack || error.message}`);
  await shot("hata").catch(() => null);
} finally {
  await browser.close();
  await app.close();
  rmSync(root, { recursive: true, force: true });
}
console.log(`\nSenaryo BKT-2 F1 (Rapor Merkezi yazılan tarih aralığı): ${passed} geçti, ${failed} kaldı. Ekranlar: ${path.relative(process.cwd(), OUT)}`);
process.exit(failed ? 1 : 0);
