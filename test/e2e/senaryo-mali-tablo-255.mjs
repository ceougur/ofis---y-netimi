// 2.5.5 tablo-m — EKRAN: Rapor Merkezi'nde Gelir Tablosu ve Bilanço (iş emri 3.3; M12, M16, M22, M24 ve M1 / M5'in ekrandaki hâli). Masaüstü 1440 ve telefon 390.
// Veri programın API'siyle: iş emri §5 "Örnek Ticaret" (fixtures/mali-tablo-255.mjs); BEKLENENLER ELLE (Dönem Net −200, Önceki 4.000; Aktif = Pasif 46.400). Saat sabit 31.12.2026 (sunucu +
// tarayıcı; ders 13 / 22). Lisans servisi yok (ders 30). Pencere seçicisi en üstteki görünür pencere (ders 39). Ekran görüntüleri EKRAN_DIR'e.
// Bölüm 7–12 (2.5.5 tablo-2; N1, N2, T1, D1, D2, K1, K2): beklenenler iş emri tablo2-girdi §5'ten. Eski kodda (1a52d95f9) kırmızı: mahsupta satır yok, hesap sürerken girilen kayıt uyarısız,
//   TOPLAM satırları üst üste, seçici bölmeden taşar, Kayda Git sütunu dışarıda, Kasa 'Bu Ay' açılır, cari seçiliyken 100 → 400.
// Çalıştırma: LANG=tr_TR.UTF-8 node test/e2e/senaryo-mali-tablo-255.mjs   (eski kod: DEPO=<eski kök> node <bu dosya> → raporlar listede yok)
import { processClock } from "../fixtures/surec-saati-sabah.mjs";
import fs, { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { ornekTicaret } from "../fixtures/mali-tablo-255.mjs";
import { installPageClock } from "../helpers.mjs";
import { escClose } from "./esc-kapat.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = process.env.DEPO ? path.resolve(process.env.DEPO) : path.resolve(HERE, "..", "..");
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
const { createApp } = await imp("server/app.mjs");
const { buildXlsx } = await imp("server/lib/xlsx-write.mjs");

const OUT = process.env.EKRAN_DIR || path.join(HERE, "artifacts", "senaryo-mali-tablo-255");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const PASS = "Prova-Admin-2026!";
const root = mkdtempSync(path.join(tmpdir(), "destekofis-mali-tablo-"));
const startXlsx = path.join(root, "baslangic.xlsx");
writeFileSync(startXlsx, buildXlsx([{ name: "Kayıtlar", columns: ["Ad Soyad", "Telefon"], rows: [{ "Ad Soyad": "Örnek Kişi", Telefon: "0532 000 00 09" }] }], { title: "Kayıtlar" }));
const app = createApp({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, now: { time: "2026-12-31T10:00:00+03:00", fixed: true }, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" }, startLicenseTimers: false });
const { port } = await app.listen(0, "127.0.0.1");
const BASE = `http://127.0.0.1:${port}`;
const browser = await chromium.launch({ env: { ...process.env, LANG: "tr_TR.UTF-8" } });

let passed = 0;
let failed = 0;
const ok = (cond, what) => {
  if (cond) passed += 1;
  else failed += 1;
  console.log(`  ${cond ? "✓" : "✗"} ${what}`);
  return Boolean(cond);
};
const same = (got, want, what) => ok(JSON.stringify(got) === JSON.stringify(want), `${what}${JSON.stringify(got) === JSON.stringify(want) ? "" : ` — görülen ${JSON.stringify(got)}, beklenen ${JSON.stringify(want)}`}`);
let shotNo = 0;
const errors = [];
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const RC = `${MODAL} .hof-rc`;

/** Bir kullanıcı ekranı: kendi tarayıcı bağlamı (kendi hafızası), rapor ve ayar istekleri kayıtlı. */
async function screenOf(viewport) {
  const context = await browser.newContext({ viewport, locale: "tr-TR", timezoneId: "Europe/Istanbul", deviceScaleFactor: 1 });
  await context.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" })));
  });
  const page = await context.newPage();
  // Playwright sayfa saatini Date.now() ile kurar. Süreç saati 06:00'dan aktığı için test 00:00–06:00 arasında koşunca sayfanın performance.now()'ı EKSİYE düşüyordu (gerçek tarayıcıda
  // olmaz) ve "Kayıtlar değişti" satırı haksız yere görünüyordu (CI #1220, 01:07 UTC). Kurulum anında gerçek Date geri verilir.
  const processDate = globalThis.Date;
  globalThis.Date = processClock.Before;
  try {
    await installPageClock(page, app.config.now);
  } finally {
    globalThis.Date = processDate;
  }
  const born = await page.evaluate(() => performance.now());
  if (!(born >= 0)) throw new Error(`sayfa saati eksi: ${born}`);
  page.setDefaultTimeout(20000);
  page.on("pageerror", error => errors.push(`pageerror ${error.message}`));
  page.on("console", message => {
    if (message.type() === "error" && !/api\/auth\/me|Failed to load resource/.test(`${message.location().url} ${message.text()}`)) errors.push(`${message.text()} @ ${message.location().url}`);
  });
  const previews = [];
  const settings = [];
  page.on("request", request => {
    const url = new URL(request.url());
    const match = /^\/api\/workspace\/report-center\/([^/]+)$/.exec(url.pathname);
    if (match && request.method() === "GET") previews.push({ id: match[1], ...Object.fromEntries(["from", "to", "preset", "glAccount", "account"].map(name => [name, url.searchParams.get(name) || ""])) });
    if (request.method() === "PUT" && url.pathname === "/api/workspace/invoices/settings") settings.push(request.postData());
  });
  const login = async (user = "admin", password = PASS) => {
    await page.goto(`${BASE}/`);
    await page.fill("#hof-auth input[name=username]", user);
    await page.fill("#hof-auth input[name=password]", password);
    await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  };
  const call = (method, url, body) =>
    page.evaluate(
      async ([method, url, body]) => {
        const res = await fetch(url, { method, headers: body ? { "content-type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined });
        const json = await res.json().catch(() => null);
        return { status: res.status, data: json && json.ok === true ? json.data : json };
      },
      [method, url, body],
    );
  const settle = async () => {
    await page.waitForFunction(sel => document.querySelector(`${sel} [data-rc-main]`)?.getAttribute("aria-busy") === "false", RC, { timeout: 30000 });
    await page.waitForTimeout(250);
  };
  const open = async id => {
    await page.evaluate(id => window.HOF.reportCenter.open(id), id);
    await page.waitForFunction(([sel, id]) => document.querySelector(`${sel} [data-report="${id}"]`)?.classList.contains("is-on"), [RC, id]);
    await settle();
  };
  const closeAll = async () => {
    for (let i = 0; i < 6 && (await page.$(MODAL)); i += 1) {
      await escClose(page);
      await page.waitForTimeout(250);
    }
  };
  const shot = async name => {
    shotNo += 1;
    await page.screenshot({ path: path.join(OUT, `${String(shotNo).padStart(2, "0")}-${name}.png`) });
  };
  /** Tablo: satırların türü, hücreleri ve "Kalem" yazısının girintisi (px). */
  const table = () =>
    page.evaluate(sel => {
      const box = document.querySelector(`${sel} .hof-rc-table table`);
      if (!box) return null;
      const read = tr => ({ mark: /is-(ara|kalem|hesap|alt)\b/.exec(tr.className)?.[1] || "", cells: [...tr.children].slice(0, 4).map(td => td.textContent.trim()), pad: parseFloat(getComputedStyle(tr.children[1]).paddingLeft), weight: Number(getComputedStyle(tr.children[1]).fontWeight), button: tr.querySelector("button")?.textContent.trim() || "" });
      return { dense: Boolean(box.closest(".is-dense")), rows: [...box.querySelectorAll("tbody tr")].filter(tr => tr.children.length > 1).map(read), foot: [...box.querySelectorAll("tfoot tr")].map(tr => [...tr.children].slice(0, 4).map(td => td.textContent.trim())) };
    }, RC);
  const text = sel => page.evaluate(sel => document.querySelector(sel)?.textContent.replace(/\s+/g, " ").trim() ?? null, sel);
  const chips = () => page.evaluate(sel => [...document.querySelectorAll(`${sel} .hof-rc-range [data-preset]`)].map(node => node.textContent.trim()), RC);
  const lit = () => page.evaluate(sel => document.querySelector(`${sel} .hof-rc-range [data-preset].is-on`)?.textContent.trim() || "", RC);
  const typed = async (name, value) => {
    await page.fill(`${RC} [data-param="${name}"]`, value);
    await page.dispatchEvent(`${RC} [data-param="${name}"]`, "change");
  };
  return { page, previews, settings, login, call, settle, open, closeAll, shot, table, text, chips, lit, typed };
}
const adapter = call => ({ get: url => call("GET", url), post: (url, body) => call("POST", url, body), put: (url, body) => call("PUT", url, body), del: url => call("DELETE", url) });
const num = value => Number(String(value).replace(/−/g, "-").replace(/[^\d,-]/g, "").replace(",", "."));

try {
  console.log("\n■ Kurulum: yönetici girer, başlangıç tablosu; Örnek Ticaret (Defter Türü seçilmemiş)");
  const main = await screenOf({ width: 1440, height: 1000 });
  const { page } = main;
  await main.login();
  await page.waitForSelector("#hof-start .hof-drop");
  await (await page.$("#hof-start .hof-drop input[type=file]")).setInputFiles(startXlsx);
  await page.waitForSelector(`${MODAL} .hof-mapping`, { timeout: 30000 });
  await Promise.all([page.waitForEvent("load", { timeout: 30000 }), page.click(`${MODAL} [data-mode="replace"]`)]);
  await page.waitForSelector(".hof-analysis-result:not([hidden])", { timeout: 20000 });
  await page.click(".hof-analysis-result [data-apply], .hof-analysis-result [data-done]").catch(() => escClose(page));
  await page.goto(`${BASE}/`, { waitUntil: "load" });
  await page.waitForSelector(".dynamic-table tbody tr", { timeout: 20000 });
  await ornekTicaret(adapter(main.call), { bookType: "" });

  console.log("\n■ 1. Raporlar → Tüm Raporlar → Gelir Tablosu: Defter Türü sorusu (M16)");
  await page.click('.hof-side-item[data-action="analytics"]');
  await page.waitForSelector(`${MODAL} .hof-rep .hof-rep-tabs`, { timeout: 10000 });
  await page.click(`${MODAL} .hof-rep [data-tab="all"]`);
  await page.waitForSelector(`${RC} [data-report="gelir-tablosu"]`, { timeout: 10000 });
  await page.click(`${RC} [data-report="gelir-tablosu"]`);
  const ASK = `${TOP} select[name="bookType"]`;
  await page.waitForSelector(ASK);
  same(await page.evaluate(sel => [document.querySelector(sel).value, ...[...document.querySelector(sel).options].map(option => option.textContent)], ASK), ["", "Seçin", "Bilanço Esası", "İşletme Hesabı Esası", "Serbest Meslek Kazanç Defteri"], "pencere: hiçbiri seçili değil, dört seçenek");
  await main.shot("defter-turu-sorusu");
  await page.click(`${TOP} button[type="submit"]`);
  await page.waitForFunction(() => document.body.textContent.includes("Defter türünü seçin."));
  ok(main.settings.length === 0, "seçmeden Kaydet: 'Defter türünü seçin.' ve ayar isteği gitmedi");
  await escClose(page);
  await page.waitForTimeout(400);
  ok(!(await page.$(ASK)), "Vazgeç: pencere kapandı");
  await main.closeAll();
  await main.open("gelir-tablosu");
  ok(!(await page.$(ASK)), "yeniden açılışta soru gelmiyor");
  ok((await main.text(RC)).includes("Defter Türü: Seçilmedi — Bilgi Amaçlı"), "alt başlıkta 'Defter Türü: Seçilmedi — Bilgi Amaçlı'");

  console.log("\n■ 2. Gelir Tablosu'nun görünümü ve sayıları (M1, M2)");
  const income = await main.table();
  same(await main.chips(), ["Bu Ay", "Geçen Ay", "Bu Çeyrek", "Geçen Çeyrek", "Bu Yıl", "Geçen Yıl"], "dönem düğmeleri ('Tüm Zamanlar' yok)");
  ok(await main.lit() === "Bu Yıl", "ilk açılış Bu Yıl");
  same(income.foot.map(row => [row[1], num(row[2]), num(row[3])]), [["Dönem Net Kârı (Zararı)", 4000, -200]], "son satır");
  const by = (list, name) => list.find(row => row.cells[1] === name);
  same(["Brüt Satışlar", "Net Satışlar", "Brüt Satış Kârı (Zararı)", "Faaliyet Kârı (Zararı)", "Olağan Kâr (Zarar)"].map(name => num(by(income.rows, name).cells[3])), [13000, 12000, 6500, 1500, -200], "ara toplamlar");
  ok(!income.dense, "sık düzene geçmiyor");
  const pads = Object.fromEntries(["kalem", "hesap", "alt"].map(mark => [mark, income.rows.find(row => row.mark === mark).pad]));
  ok(pads.kalem < pads.hesap && pads.hesap < pads.alt, `girinti kalem ${pads.kalem} < hesap ${pads.hesap} < alt ${pads.alt} px`);
  ok(income.rows.find(row => row.mark === "kalem").weight >= 600 && income.rows.find(row => row.mark === "hesap").weight < 600, "kalem kalın, hesap ince");
  same(income.rows.filter(row => row.button).map(row => [row.cells[0], row.button]).slice(0, 2), [["600", "Büyük Defter"], ["610", "Büyük Defter"]], "satırda 'Büyük Defter' düğmesi");
  ok((await main.text(`${RC} .hof-rc-dipnot`))?.startsWith("Dipnotlar"), "dipnotlar başlığıyla");
  await main.shot("gelir-tablosu");
  await page.evaluate(sel => document.querySelector(`${sel} .hof-rc-dipnot`)?.scrollIntoView({ block: "end" }), RC);
  await page.waitForTimeout(300);
  await main.shot("gelir-tablosu-alt");

  console.log("\n■ 3. İki yıla taşan ve boş aralık (M12): istek gitmez, nedeni yazılır; kayıtsız yıl (M14)");
  let count = main.previews.length;
  await main.typed("from", "2025-12-01");
  await main.typed("to", "2026-01-31");
  await page.click(`${RC} [data-rc-run]`);
  await page.waitForFunction(() => document.body.textContent.includes("Gelir Tablosu tek mali yıl içinde hazırlanır; başlangıç ve bitişi aynı yıldan seçin"));
  ok(main.previews.length === count, "iki yıla taşan aralıkta istek gitmedi");
  await main.shot("iki-yil");
  await main.typed("to", "");
  await page.click(`${RC} [data-rc-run]`);
  await page.waitForFunction(() => document.body.textContent.includes("Başlangıç ve bitiş tarihini yazın"));
  ok(main.previews.length === count, "boş kutuda istek gitmedi");
  await main.typed("from", "2024-01-01");
  await main.typed("to", "2024-12-31");
  await page.click(`${RC} [data-rc-run]`);
  await page.waitForFunction(() => document.body.textContent.includes("Bu dönemde deftere geçen kayıt yok. Başka bir dönem seçin."));
  await main.settle();
  ok(!(await main.text(`${RC} [data-rc-main]`)).includes("Tüm Zamanları Göster"), "kayıtsız yılda ipucu var, 'Tüm Zamanları Göster' yok");
  await main.shot("kayitsiz-yil");

  console.log("\n■ 4. 632 satırının 'Büyük Defter' düğmesi 770'i seçilen dönemle açar (M22)");
  await page.click(`${RC} .hof-rc-range [data-preset="thisYear"]`);
  await page.waitForFunction(sel => document.querySelector(`${sel} .hof-rc-table tfoot`)?.textContent.includes("200,00"), RC);
  await main.settle();
  await page.evaluate(sel => [...document.querySelectorAll(`${sel} .hof-rc-table tbody tr`)].find(tr => tr.children[0].textContent.trim() === "632").querySelector("button").click(), RC);
  await page.waitForFunction(sel => document.querySelector(`${sel} [data-report="buyuk-defter"]`)?.classList.contains("is-on"), RC);
  await main.settle();
  same(main.previews.at(-1), { id: "buyuk-defter", from: "2026-01-01", to: "2026-12-31", preset: "", glAccount: "770", account: "" }, "istek: hesap 770, seçilen dönem");
  ok(await main.lit() === "", "dönem düğmesi yanık değil");
  // Kısa tabloda alt satır bloğu kaydırma çubuğu çıkarmaz (dolgu tabloyu büyütmez).
  same(await page.evaluate(sel => { const box = document.querySelector(`${sel} .hof-rc-table`); return [box.scrollWidth - box.clientWidth, box.scrollHeight - box.clientHeight]; }, RC), [0, 0], "kısa Büyük Defter'de yana ve aşağı taşma 0");
  await main.shot("buyuk-defter-770");

  console.log("\n■ 5. Bilanço: tek Tarih kutusu, 46.400 = 46.400 (M5); başka oturumun kaydında yeniden hesaplanmaz (M24)");
  await page.click(`${RC} [data-report="bilanco"]`);
  await page.waitForFunction(sel => document.querySelector(`${sel} [data-report="bilanco"]`)?.classList.contains("is-on"), RC);
  await main.settle();
  same(await main.chips(), ["Bugün", "Geçen Ay Sonu", "Geçen Yıl Sonu"], "Bilanço düğmeleri");
  same(await page.evaluate(sel => [...document.querySelectorAll(`${sel} .hof-rc-range input`)].length, RC), 1, "tek tarih kutusu");
  const sheet = await main.table();
  same(sheet.foot.map(row => [row[1], num(row[2]), num(row[3])]), [["Aktif Toplamı", 4800, 46400], ["Pasif Toplamı", 4800, 46400]], "Aktif = Pasif");
  ok(!(await page.$(`${RC} .hof-rc-uyari`)), "eşit tabloda kırmızı uyarı yok");
  const rects = await page.evaluate(sel => {
    const box = document.querySelector(`${sel} .hof-rc-table`);
    const bottom = box.getBoundingClientRect().bottom;
    return [...box.querySelectorAll("tfoot tr")].map(tr => tr.children[1].getBoundingClientRect()).map(rect => [Math.round(rect.top), Math.round(rect.bottom), Math.round(bottom)]);
  }, RC);
  ok(rects[0][1] <= rects[1][0] + 1 && rects[1][1] <= rects[1][2] + 1, `kaydırmadan iki toplam da görünür, üst üste binmez (${JSON.stringify(rects)})`);
  const codeWidth = await page.evaluate(sel => document.querySelector(`${sel} .hof-rc-table th`).getBoundingClientRect().width, RC);
  ok(codeWidth <= 90, `Hesap kolonu yazısı kadar (${Math.round(codeWidth)} px)`);
  await main.shot("bilanco");
  await main.typed("to", "2026-06-30");
  await page.click(`${RC} [data-rc-run]`);
  await page.waitForFunction(sel => document.querySelector(`${sel} .hof-rc-table tfoot`)?.textContent.includes("46.600"), RC);
  await main.settle();
  ok(true, "geçmiş tarih yazılınca tablo o güne döner (46.600)");
  await page.click(`${RC} .hof-rc-range [data-preset="today"]`);
  await page.waitForFunction(sel => document.querySelector(`${sel} .hof-rc-table tfoot`)?.textContent.includes("46.400"), RC);
  await main.settle();
  const other = await screenOf({ width: 1200, height: 900 });
  await other.login();
  await other.page.waitForSelector(".dynamic-table tbody tr", { timeout: 20000 });
  count = main.previews.length;
  for (const amount of ["100", "150"]) {
    const res = await other.call("POST", "/api/workspace/cash", { kind: "in", amount, method: "cash", date: "2026-12-30", description: `Hurda ${amount}` });
    if (res.status !== 200) throw new Error(`Kasa: ${JSON.stringify(res)}`);
  }
  const CHANGED = "Kayıtlar değişti; yeni sayılar için Ön İzle'ye basın.";
  await page.waitForFunction(text => document.body.textContent.includes(text), CHANGED);
  await page.waitForTimeout(1500);
  same([main.previews.length - count, (await main.text(RC)).split(CHANGED).length - 1], [0, 1], "yeni istek yok, cümle bir kez");
  ok((await main.table()).foot[0][3].includes("46.400"), "ekrandaki sayı eskisi");
  await main.shot("kayitlar-degisti");
  await page.click(`${RC} [data-rc-run]`);
  await page.waitForFunction(sel => document.querySelector(`${sel} .hof-rc-table tfoot`)?.textContent.includes("46.650"), RC);
  await main.settle();
  ok(!(await main.text(RC)).includes(CHANGED), "Ön İzle'den sonra 46.650 ve cümle kalktı");

  console.log("\n■ 6. Telefon 390: soru başka tarayıcıda yine gelir; Kaydet yalnız { bookType } gönderir; taşma yok");
  const phone = await screenOf({ width: 390, height: 844 });
  await phone.login();
  await phone.page.waitForFunction(() => window.HOF?.reportCenter);
  await phone.page.waitForTimeout(1200);
  await phone.page.evaluate(() => window.HOF.reportCenter.open("gelir-tablosu"));
  await phone.page.waitForSelector(ASK);
  await phone.shot("telefon-defter-turu");
  await phone.page.selectOption(ASK, "balance");
  await phone.page.click(`${TOP} button[type="submit"]`);
  await phone.page.waitForFunction(ask => !document.querySelector(ask), ASK);
  await phone.settle();
  same(phone.settings.map(body => JSON.parse(body)), [{ bookType: "balance" }], "ayar isteği yalnız Defter Türü");
  await phone.page.waitForFunction(sel => !document.querySelector(sel)?.textContent.includes("Bilgi Amaçlı"), RC);
  ok(true, "Kaydet'ten sonra tablo yenilendi ('Bilgi Amaçlı' kalktı)");
  await phone.shot("telefon-gelir-tablosu");
  const wide = await phone.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  ok(wide <= 0, `sayfa yana taşmıyor (${wide} px)`);
  await phone.page.evaluate(sel => document.querySelector(`${sel} .hof-rc-table`)?.scrollIntoView({ block: "start" }), RC);
  await phone.page.waitForTimeout(300);
  await phone.shot("telefon-tablo");

  // ---------- 2.5.5 tablo-2 ----------
  const DEGISTI = `${RC} [data-rc-changed]`;
  const hasLine = () => page.evaluate(sel => document.querySelectorAll(sel).length, DEGISTI);
  const post = async (screen, url, body, label = url) => {
    const res = await screen.call("POST", `/api/workspace/${url}`, body);
    if (res.status !== 200) throw new Error(`${label}: ${JSON.stringify(res).slice(0, 400)}`);
    return res.data;
  };
  const cashOf = (screen, amount, date, description) => post(screen, "cash", { kind: "in", amount, method: "cash", date, description });
  const total = async () => (await main.table()).foot[0][3];
  const offsetsOf = async screen => (await screen.call("GET", "/api/workspace/tax/vat-offset?month=2026-07")).data.offsets;
  const reverseJuly = async screen => {
    const row = (await offsetsOf(screen)).find(item => item.month === "2026-07" && (item.status || "active") === "active");
    return post(screen, `tax/vat-offset/${row.id}/reverse`, {}, "mahsubu geri al");
  };
  const runTo = async want => {
    await page.click(`${RC} [data-rc-run]`);
    await page.waitForFunction(([sel, want]) => document.querySelector(`${sel} .hof-rc-table tfoot`)?.textContent.includes(want), [RC, want]);
    await main.settle();
  };

  console.log("\n■ 7. KDV mahsubu açık Bilanço'yu uyarır (N1)");
  const created = await main.call("POST", "/api/admin/users", { username: "ikinci", name: "İkinci Yönetici", role: "admin", password: "Ikinci-Prova-2026!", mustChangePassword: false });
  if (created.status !== 200) throw new Error(`kullanıcı: ${JSON.stringify(created)}`);
  const second = await screenOf({ width: 1200, height: 900 });
  await second.login("ikinci", "Ikinci-Prova-2026!");
  await second.page.waitForSelector(".dynamic-table tbody tr", { timeout: 20000 });
  await main.closeAll();
  await main.open("bilanco");
  ok((await hasLine()) === 0, "ön koşul: satır yok");
  const beforeTotal = await total();
  count = main.previews.length;
  await reverseJuly(second);
  const seen = await page.waitForSelector(DEGISTI, { timeout: 3000 }).then(() => true, () => false);
  ok(seen, "N1-1: başka kullanıcı mahsubu geri alınca 3 sn içinde 'Kayıtlar değişti…'");
  same([main.previews.length - count, await total()], [0, beforeTotal], "N1-1: Ön İzle'ye kadar yeni hesap yok, sayılar eski");
  await main.shot("mahsup-baska-kullanici");
  await page.click(`${RC} [data-rc-run]`);
  await main.settle();
  await page.waitForTimeout(900);
  ok((await hasLine()) === 0, "Ön İzle'den sonra satır kalktı");
  // Aynı ekranda: KDV Mahsup Fişi penceresinden yaz, sonra geri al (gerçek tıklama).
  await page.evaluate(() => window.HOF.vatOffset({ month: "2026-07" }));
  await page.waitForSelector(`${TOP} [data-vat-month]`);
  await page.selectOption(`${TOP} [data-vat-month]`, "2026-07");
  await page.waitForSelector(`${TOP} [data-vat-create]:not([disabled])`);
  await page.waitForTimeout(400);
  await page.click(`${TOP} [data-vat-create]`);
  await page.waitForTimeout(400);
  await page.click(`${TOP} .hof-actions button:last-child`);
  ok(await page.waitForSelector(DEGISTI, { state: "attached", timeout: 3000 }).then(() => true, () => false), "N1-2: aynı ekranda mahsup yapılınca satır");
  await page.waitForSelector(`${TOP} [data-vat-reverse]`);
  await escClose(page);
  await page.waitForTimeout(400);
  await page.click(`${RC} [data-rc-run]`);
  await main.settle();
  await page.waitForTimeout(900);
  ok((await hasLine()) === 0, "Ön İzle: satır kalktı");
  await page.evaluate(() => window.HOF.vatOffset({ month: "2026-07" }));
  await page.waitForSelector(`${TOP} [data-vat-reverse]`);
  await page.waitForTimeout(400);
  const newest = (await offsetsOf(main)).find(item => item.month === "2026-07" && (item.status || "active") === "active").id;
  await page.click(`${TOP} [data-vat-reverse="${newest}"]`);
  await page.waitForTimeout(400);
  await page.click(`${TOP} .hof-actions button:last-child`);
  ok(await page.waitForSelector(DEGISTI, { state: "attached", timeout: 3000 }).then(() => true, () => false), "N1-2: aynı ekranda geri alınınca satır");
  await page.waitForTimeout(500);
  await escClose(page);
  await page.waitForTimeout(400);
  await main.shot("mahsup-ayni-ekran");
  // Hafif rapor (Yevmiye) kendiliğinden yenilenir.
  await main.closeAll();
  await main.open("yevmiye");
  await main.typed("from", "2026-07-31");
  await main.typed("to", "2026-07-31");
  await page.click(`${RC} [data-rc-run]`);
  await main.settle();
  const vatRows = () => page.evaluate(sel => [...document.querySelectorAll(`${sel} .hof-rc-table tbody tr`)].filter(tr => /KDV Mahsup/.test(tr.textContent)).length, RC);
  const vatBefore = await vatRows();
  await post(second, "tax/vat-offset", { month: "2026-07" }, "mahsup");
  await page.waitForFunction(([sel, before]) => [...document.querySelectorAll(`${sel} .hof-rc-table tbody tr`)].filter(tr => /KDV Mahsup/.test(tr.textContent)).length !== before, [RC, vatBefore], { timeout: 6000 }).catch(() => {});
  ok((await vatRows()) > vatBefore && (await hasLine()) === 0, `N1-3: açık Yevmiye kendiliğinden yenilendi (KDV Mahsup satırı ${vatBefore} → ${await vatRows()})`);
  await page.evaluate(() => localStorage.removeItem("hof.rc.range.v1"));

  console.log("\n■ 8. Hesap sürerken girilen kayıt unutulmaz (N2) — yanıt sunucuda hesaplandıktan SONRA kayıt girilir, yanıt sonra bırakılır");
  const PATH = /\/api\/workspace\/report-center\/bilanco\?/;
  // Olayın bu ekrana VARDIĞI anlar: sabit bekleme yüklü makinede olaydan önce bitiyor, satır haksız yere eksik sayılıyordu (ders 20).
  await page.evaluate(() => {
    window.__olaylar = [];
    window.HOF.on("live:overview.changed", () => window.__olaylar.push(performance.now()));
  });
  const eventCount = () => page.evaluate(() => window.__olaylar.length);
  const eventAfter = count => page.waitForFunction(count => window.__olaylar.length > count, count, { timeout: 20000 });
  /** Sıradaki Bilanço yanıtını tutar: sunucu hesapladı → iş yapılır → olayı ekrana ulaşır → yanıt bırakılır. */
  const holdNext = async work => {
    await page.route(PATH, async route => {
      const response = await route.fetch();
      const count = await eventCount();
      await work();
      await eventAfter(count);
      await page.waitForTimeout(850); // olayları birleştiren yol (400 ms) satırı ESKİ sonuca yazmış olur; yeni sonucun satırını yanıtın kendisi çizmeli
      await route.fulfill({ response });
    }, { times: 1 });
  };
  await main.closeAll();
  await main.page.waitForTimeout(300);
  const base = num((await main.call("GET", "/api/workspace/report-center/bilanco?to=2026-12-31")).data.footers[0][3]);
  const money = value => value.toLocaleString("tr-TR", { minimumFractionDigits: 2 });
  await holdNext(() => cashOf(second, "1.234", "2026-12-30", "Hesap sürerken 1"));
  await main.open("bilanco");
  await page.waitForTimeout(150);
  same([num(await total()), await hasLine()], [base, 1], "N2-1: ilk açılışta tablo gelir gelmez satır görünür (sayı kayıttan öncekiler)");
  await main.shot("hesap-surerken-kayit");
  await runTo(money(base + 1234));
  await page.waitForTimeout(900);
  ok((await hasLine()) === 0, "N2-1: Ön İzle'den sonra satır kalktı, yeni sayı yazıldı");
  await holdNext(() => cashOf(second, "1.234", "2026-12-30", "Hesap sürerken 2"));
  await page.click(`${RC} [data-rc-run]`);
  await main.settle();
  same([num(await total()), await hasLine()], [base + 1234, 1], "N2-2: Ön İzle sürerken girilen kayıt");
  await runTo(money(base + 2468));
  // Ön koşul: kayıt → istek → olay; olay sunucunun 250 ms'sinden belirgin geç kalırsa (yüklü makine) deneme sayılmaz, yenisi yapılır.
  let expected = base + 2468;
  let formed = false;
  for (let turn = 1; turn <= 5 && !formed; turn += 1) {
    if (turn > 1) await runTo(money(expected));
    const count = await eventCount();
    await cashOf(second, "1.234", "2026-12-30", `İstekten önce ${turn}`);
    expected += 1234;
    await page.waitForTimeout(150);
    // Tıklama sayfanın içinden: isteğin anı tam ölçülür (dışarıdan tıklama 50–100 ms sürüyor, istek olaydan SONRAYA kayıp denemeyi dişsiz bırakıyordu).
    const asked = await page.evaluate(sel => {
      const at = performance.now();
      document.querySelector(sel).click();
      return at;
    }, `${RC} [data-rc-run]`);
    await main.settle();
    await eventAfter(count);
    const arrived = await page.evaluate(count => window.__olaylar[count], count);
    formed = arrived > asked + 20 && arrived - 250 <= asked;
    await page.waitForTimeout(1500);
  }
  ok(formed, "ön koşul: kayıt istekten önce, olayı istekten sonra geldi");
  same([num(await total()), await hasLine()], [expected, 0], "N2-3: istekten ÖNCE girilen kayıt satır doğurmaz");

  console.log("\n■ 9. Veri: uzun adlar, çok TOPLAM'lı raporlar");
  const LONG_NAME = "Anadolu Yapı İnşaat Taahhüt ve Ticaret Ltd Şt"; // 45 harf
  const LONG_NOTE = "Şantiye teslimatı için peşin alınan tutar; kalan bakiye ay sonunda ödenecek (ek)"; // 80 harf
  same([LONG_NAME.length, LONG_NOTE.length], [45, 80], "ön koşul: ad 45, açıklama 80 harf");
  const longId = (await post(main, "accounts", { name: LONG_NAME, type: "customer", registeredOn: "2026-01-02" })).id;
  await post(main, `accounts/${longId}/entries`, { kind: "debt", amount: "1.250.000", date: "2026-10-04", note: LONG_NOTE });
  await cashOf(main, "1.250.000", "2026-10-05", LONG_NOTE);
  await post(main, "bank/accounts", { bankName: "Türkiye Cumhuriyeti Ziraat Bankası Anonim Şirketi", name: "Merkez Şubesi Ticari Vadesiz Mevduat Hesabı", kind: "demand", currency: "TRY", opening: { date: "2026-01-01", balance: "0" } });
  const cheque = (direction, accountId, serialNo) => post(main, "cheques", { instrument: "cheque", direction, serialNo, bank: "Test Bankası", accountId, amount: "1.250.000", issueDate: "2026-11-08", dueDate: "2026-11-20" });
  await cheque("in", longId, "PO-1");
  await cheque("out", longId, "PO-2");
  const bounced = await cheque("in", longId, "PO-3");
  await post(main, `cheques/${bounced.id}/actions`, { action: "bounce", date: "2026-11-21" });
  await post(main, "stock", { name: "Açılışlı Mal", unit: "Adet", unitPrice: "10", openingQty: "3", openingDate: "2026-11-09" });

  console.log("\n■ 10. TOPLAM satırları üst üste binmez (T1); Büyük Defter sığar (D2); seçici telefonda taşmaz (D1)");
  const boxes = () =>
    page.evaluate(sel => {
      const box = document.querySelector(`${sel} .hof-rc-table`);
      const rect = node => node.getBoundingClientRect();
      const feet = () => [...box.querySelectorAll("tfoot tr")].map(tr => [rect(tr.children[0]).top, rect(tr.children[0]).bottom]);
      const clash = list => list.some((row, index) => index && row[0] < list[index - 1][1] - 1);
      // Tablonun başındayken (kaydırılmamış: yapışan satırlar) ve sonundayken.
      box.scrollTop = 0;
      const atTop = clash(feet());
      box.scrollTop = box.scrollHeight;
      const foot = feet();
      const last = rect([...box.querySelectorAll("tbody tr")].at(-1).children[0]);
      const free = box.classList.contains("is-foot-free");
      return { rows: foot.length, overlap: atTop || clash(foot), hidden: last.bottom > foot[0][0] + 1.5, free, bottom: foot.at(-1)[1] <= rect(box).bottom + 1.5 };
    }, RC);
  for (const [width, height] of [[1440, 900], [1366, 600], [390, 844]]) {
    await page.setViewportSize({ width, height });
    await main.closeAll();
    for (const id of ["stok-hareketleri", "cek-hareketleri", "cek-portfoy"]) {
      await main.open(id);
      const got = await boxes();
      ok(got.rows > 1 && !got.overlap && !got.hidden && got.bottom, `T1 ${id} ${width}×${height}: ${got.rows} TOPLAM satırı ayrı, son satır görünür${got.free ? " (blok serbest)" : ""} ${JSON.stringify(got)}`);
      await page.evaluate(sel => document.querySelector(`${sel} .hof-rc-table`).scrollIntoView({ block: "end" }), RC);
      await page.waitForTimeout(200);
      await main.shot(`toplam-${id}-${width}`);
    }
  }
  for (const id of ["buyuk-defter", "yevmiye", "banka-hareket"]) {
    await main.open(id);
    const got = await page.evaluate(sel => {
      const box = document.querySelector(`${sel} .hof-rc-params`).getBoundingClientRect();
      const selects = [...document.querySelectorAll(`${sel} .hof-rc-params select, ${sel} .hof-rc-params [data-acc-query]`)].map(node => Math.round(node.getBoundingClientRect().right - box.right));
      return { over: Math.max(...selects), sayi: selects.length, page: document.documentElement.scrollWidth - document.documentElement.clientWidth, modal: (m => m.scrollWidth - m.clientWidth)(document.querySelector(sel).closest(".hof-modal")) };
    }, RC);
    ok(got.sayi > 0 && got.over <= 0 && got.page <= 0 && got.modal <= 0, `D1 ${id} 390 px: seçiciler bölmenin içinde ${JSON.stringify(got)}`);
    await page.evaluate(sel => document.querySelector(`${sel} .hof-rc-params`).scrollIntoView({ block: "start" }), RC);
    await page.waitForTimeout(200);
    await main.shot(`secici-${id}-390`);
  }
  for (const [width, height] of [[1366, 768], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    await main.closeAll();
    await main.open("buyuk-defter");
    for (const code of ["100", "120", "102.01"]) {
      await page.selectOption(`${RC} [data-param="glAccount"]`, code);
      await page.waitForFunction(([sel, code]) => document.querySelector(`${sel} .hof-rc-main`)?.textContent.includes(`${code} `), [RC, code]);
      await main.settle();
      const got = await page.evaluate(sel => {
        const box = document.querySelector(`${sel} .hof-rc-table`);
        const link = box.querySelector("tbody td.hof-rc-link button")?.getBoundingClientRect();
        // Alt satırların etiketi ("Dönem Toplamı", "Dönem Sonu Bakiyesi") yanındaki boş hücrenin altında kalmaz: yazının sağ ucundaki öğe etiketin kendi hücresidir.
        const kesik = [...box.querySelectorAll("tfoot tr")].map(tr => tr.cells[0]).filter(cell => {
          const range = document.createRange();
          range.selectNodeContents(cell);
          const text = range.getBoundingClientRect();
          return document.elementFromPoint(text.right - 2, text.top + text.height / 2) !== cell;
        }).map(cell => cell.textContent);
        return { kesik, etiket: box.querySelectorAll("tfoot tr").length, over: box.scrollWidth - box.clientWidth, link: link ? Math.round(box.getBoundingClientRect().right - link.right) : null, widths: [...box.querySelectorAll("thead th")].map(th => Math.round(th.getBoundingClientRect().width)) };
      }, RC);
      ok(got.over <= 0 && got.link !== null && got.link >= 0, `D2 hesap ${code} ${width} px: yatay kaydırma yok, Kayda Git görünür ${JSON.stringify(got)}`);
      ok(got.etiket === 2 && !got.kesik.length, `D2 hesap ${code} ${width} px: alt satır etiketleri tam okunur ${JSON.stringify(got.kesik)}`);
      if (code !== "102.01") await main.shot(`buyuk-defter-${code}-${width}`);
    }
  }

  console.log("\n■ 11. Kayda Git Kasa'yı kaydın günüyle açar (K1)");
  const kasa = () =>
    page.evaluate(sel => {
      const top = document.querySelector(sel);
      return { baslik: top?.querySelector(".hof-modal-title")?.textContent.trim(), donem: top?.querySelector('[data-period][aria-pressed="true"]')?.textContent.trim(), from: top?.querySelector("[data-from]")?.value, to: top?.querySelector("[data-to]")?.value, kac: [...document.querySelectorAll(".hof-modal-backdrop.is-visible .hof-modal-title")].filter(node => node.textContent.trim() === "Kasa").length };
    }, TOP);
  const go = async date => {
    await page.evaluate(([sel, date]) => [...document.querySelectorAll(`${sel} .hof-rc-table tbody tr`)].find(tr => tr.children[0].textContent.trim() === date && tr.querySelector("button")).querySelector("button").scrollIntoView({ block: "center" }), [RC, date]);
    const at = await page.evaluate(([sel, date]) => [...document.querySelectorAll(`${sel} .hof-rc-table tbody tr`)].findIndex(tr => tr.children[0].textContent.trim() === date && tr.querySelector("button")), [RC, date]);
    await page.click(`${RC} .hof-rc-table tbody tr:nth-child(${at + 1}) button`);
    await page.waitForFunction(sel => document.querySelector(`${sel} .hof-modal-title`)?.textContent.trim() === "Kasa", TOP, { timeout: 5000 }).catch(() => {}); // açılmazsa / öne gelmezse aşağıdaki karşılaştırma kırmızıdır
    await page.waitForFunction(sel => !document.querySelector(`${sel} [data-list]`)?.textContent.includes("Yükleniyor"), TOP);
    await page.waitForTimeout(300);
  };
  await page.selectOption(`${RC} [data-param="glAccount"]`, "100");
  await main.settle();
  await go("05.10.2026");
  same(await kasa(), { baslik: "Kasa", donem: "Tarih Aralığı", from: "2026-10-05", to: "2026-10-05", kac: 1 }, "K1-1: Kasa 05.10.2026 – 05.10.2026 ile açıldı");
  ok(((await main.text(`${TOP} [data-list]`)) || "").includes(LONG_NOTE), "K1-1: kayıt listede");
  await main.shot("kasa-kaydin-gunu");
  await escClose(page);
  await page.waitForTimeout(400);
  ok(await page.evaluate(() => document.activeElement?.hasAttribute("data-rc-link") === true), "Kasa kapanınca odak basılan düğmede");
  await main.closeAll();
  await page.evaluate(() => window.HOF.workspace.openCash());
  await page.waitForSelector(`${TOP} [data-period]`);
  same((await kasa()).donem, "Bu Ay", "argümansız açılış 'Bu Ay'");
  await main.open("buyuk-defter");
  await go("30.04.2026");
  same(await kasa(), { baslik: "Kasa", donem: "Tarih Aralığı", from: "2026-04-30", to: "2026-04-30", kac: 1 }, "K1-2: Kasa zaten açıkken o güne geçti, tek pencere, en üstte");
  ok(((await main.text(`${TOP} [data-list]`)) || "").includes("Maaş"), "K1-2: kayıt listede");
  await main.shot("kasa-acikken");
  await escClose(page);
  await page.waitForTimeout(400);
  ok((await page.$(RC)) && (await kasa()).kac === 0, "Esc yalnız Kasa'yı kapatır, rapor yerinde");
  await main.closeAll();
  await page.click('#hof-sidecard [data-action="cash"]');
  await page.waitForSelector(`${TOP} [data-period]`);
  await page.waitForTimeout(300);
  same([(await kasa()).baslik, (await kasa()).donem], ["Kasa", "Bu Ay"], "K1-3: menüden Kasa 'Bu Ay'");
  await main.closeAll();

  console.log("\n■ 12. Büyük Defter'in cari kutusu yalnız cari hesaplarında (K2)");
  await main.open("buyuk-defter");
  await page.selectOption(`${RC} [data-param="glAccount"]`, "120");
  await page.waitForSelector(`${RC} [data-account-slot] [data-acc-query]`);
  await main.settle();
  await page.click(`${RC} [data-account-slot] [data-acc-query]`);
  await page.keyboard.type("Anadolu", { delay: 40 });
  await page.waitForSelector(`${RC} [data-account-slot] li[data-id="${longId}"]`);
  await page.click(`${RC} [data-account-slot] li[data-id="${longId}"]`);
  await page.waitForFunction(([sel, name]) => document.querySelector(`${sel} .hof-rc-main`)?.textContent.includes(`· ${name}`), [RC, LONG_NAME]);
  await main.settle();
  same([main.previews.at(-1).glAccount, main.previews.at(-1).account], ["120", longId], "ön koşul: 120 + cari");
  await main.shot("cari-secili-120");
  await page.selectOption(`${RC} [data-param="glAccount"]`, "100");
  await page.waitForTimeout(300);
  await main.settle();
  const href = kind => page.evaluate(([sel, kind]) => document.querySelector(`${sel} .hof-rep-out.is-${kind}`)?.getAttribute("href") || "", [RC, kind]);
  same([main.previews.at(-1).glAccount, main.previews.at(-1).account], ["100", ""], "K2-1: istekte cari yok");
  ok(!(await page.$(`${RC} [data-account-slot]`)) && (await page.$(`${RC} .hof-rc-table tbody tr button`)), "K2-1: kutu yok, 100'ün hareketleri geldi");
  const links = [await href("pdf"), await href("xlsx")];
  ok(links.every(link => link.includes("glAccount=100") && !/[?&]account=/.test(link)), `K2-1: PDF / Excel bağlantısında cari yok (${links[0]})`);
  await main.shot("cari-kutusu-yok-100");
  await page.selectOption(`${RC} [data-param="glAccount"]`, "120");
  await page.waitForSelector(`${RC} [data-account-slot] [data-acc-query]`);
  await main.settle();
  same([await page.inputValue(`${RC} [data-account-slot] [data-acc-query]`), main.previews.at(-1).account], ["", ""], "K2-2: 120'ye dönünce kutu gelir, boş");
  ok(errors.length === 0, `tarayıcı hatası yok${errors.length ? `: ${errors.slice(0, 3).join(" | ")}` : ""}`);
} catch (error) {
  failed += 1;
  console.log(`  ✗ yarıda kaldı: ${error.stack || error}`);
  for (const context of browser.contexts()) for (const page of context.pages()) await page.screenshot({ path: path.join(OUT, `hata-${(shotNo += 1)}.png`) }).catch(() => {});
} finally {
  await browser.close();
  await app.close();
  rmSync(root, { recursive: true, force: true });
}
console.log(`\nSONUÇ: ${passed} geçti, ${failed} kaldı · ekran görüntüleri ${OUT}`);
process.exit(failed ? 1 : 0);
