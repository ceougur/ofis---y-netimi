// 2.5.5 tablo-m — EKRAN: Rapor Merkezi'nde Gelir Tablosu ve Bilanço (iş emri 3.3; M12, M16, M22, M24 ve M1 / M5'in ekrandaki hâli). Masaüstü 1440 ve telefon 390.
// Veri programın API'siyle: iş emri §5 "Örnek Ticaret" (fixtures/mali-tablo-255.mjs); BEKLENENLER ELLE (Dönem Net −200, Önceki 4.000; Aktif = Pasif 46.400). Saat sabit 31.12.2026 (sunucu +
// tarayıcı; ders 13 / 22). Lisans servisi yok (ders 30). Pencere seçicisi en üstteki görünür pencere (ders 39). Ekran görüntüleri EKRAN_DIR'e.
// Çalıştırma: LANG=tr_TR.UTF-8 node test/e2e/senaryo-mali-tablo-255.mjs   (eski kod: DEPO=<eski kök> node <bu dosya> → raporlar listede yok)
import "../fixtures/surec-saati-sabah.mjs";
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
  await installPageClock(page, app.config.now);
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
    if (match && request.method() === "GET") previews.push({ id: match[1], ...Object.fromEntries(["from", "to", "preset", "glAccount"].map(name => [name, url.searchParams.get(name) || ""])) });
    if (request.method() === "PUT" && url.pathname === "/api/workspace/invoices/settings") settings.push(request.postData());
  });
  const login = async () => {
    await page.goto(`${BASE}/`);
    await page.fill("#hof-auth input[name=username]", "admin");
    await page.fill("#hof-auth input[name=password]", PASS);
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
  same(main.previews.at(-1), { id: "buyuk-defter", from: "2026-01-01", to: "2026-12-31", preset: "", glAccount: "770" }, "istek: hesap 770, seçilen dönem");
  ok(await main.lit() === "", "dönem düğmesi yanık değil");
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
