// 2.5.2 Mİ-2 (d) — EKRAN: Rapor Merkezi'nde gruba göre rapor. Grup aç → cari → taksit → her yoldan tahsilat (programın kendi uçları) → Raporlar → Tüm Raporlar →
// "Grup Bazında Tahsilat ve Gecikme" (Bugün) → Cari Bazında Tahsilat / Geciken Taksitler / Taksit Tahsilatları'nda Grup / Alt Grup süzgeci → PDF / Excel → hatırlanan seçim
// → telefon genişliği (390 px) → klavye (Tab / Enter / ok tuşu).
// KULLANICI 27.11 (AYNEN): "… gruba göre bugün ne kadar kasaya giriş olmuş onu istiyor, yani A grubundaki öğrenciler bugün ne kadar ödeme yapmış gibi. cari gruplarına göre
// geciken taksitler, o gruptan toplam alınan ödemeler, o grubun carilerinden geciken geciken taksitler gibi çeşitli filtrelemeler yapılabilsin bu ekrandan. …"
// Tasarım: docs/devir/2.5.2-DEVAM/mi2d-tasarim.md. Sayılar VERİ TABANINDAN okunup ekranla karşılaştırılır (ders 3); beklenenler ELLE (ders 5):
//   A Grubu › 1. Sınıf: Ela — Nakit 100 + POS 200 (cari); Elif — Havale / EFT 300 (taksit); Elif'in kartı 3 × 1.000, ilk vade 20 gün önce → 1. taksit 700 kalan GECİKTİ.
//   A Grubu › 2. Sınıf: Ece — çek 400 + senet 500 = 900.  B Grubu: Can — nakit 70.  Grupsuz: Deniz — tahsilat yok.
//   TOPLAM Tahsilat 1.570 (5 cari: Elif, Ela, Ece, Can, Deniz); A Grubu 1.500; Geciken Taksit 1 / 700 (Elif).
// Tarihler koşu gününe göre (ders 13) ve süreç saati yerel sabah 06:00'dan akar (ders 22 — "bugün" bir kez okunur); lisans servisi yok (ders 30); pencere seçicisi en üstteki
// görünür pencere (ders 39); ders 57: yeni Grup / Alt Grup seçicileri aynı satırdaki komşularıyla yazı ailesi / punto / yükseklik / çerçeve bakımından aynı (hesaplanmış stil).
// Çalıştırma: node test/e2e/senaryo-grup-raporu-252.mjs   (eski kod: DEPO=<eski kök> node <bu dosya>)
import "../fixtures/surec-saati-sabah.mjs";
import fs, { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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
const { escClose } = await import(pathToFileURL(path.join(HERE, "esc-kapat.mjs")).href);
const { pdfText, xlsxRows } = await import(pathToFileURL(path.join(HERE, "..", "fixtures", "rapor-dosya-oku.mjs")).href);

const OUT = process.env.EKRAN_DIR || path.join(HERE, "artifacts", "senaryo-grup-raporu-252");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const PASS = "Prova-Admin-2026!";
const root = mkdtempSync(path.join(tmpdir(), "destekofis-mi2d-"));
const pad = n => String(n).padStart(2, "0");
const iso = (offset = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const TODAY = iso(0);
const startXlsx = path.join(root, "baslangic.xlsx");
writeFileSync(startXlsx, buildXlsx([{ name: "Kayıtlar", columns: ["Ad Soyad", "Telefon"], rows: [{ "Ad Soyad": "Örnek Kişi", Telefon: "0532 000 00 09" }] }], { title: "Kayıtlar" }));

const app = createApp({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" }, startLicenseTimers: false });
const { port } = await app.listen(0, "127.0.0.1");
const BASE = `http://127.0.0.1:${port}`;
const browser = await chromium.launch({ slowMo: 30 });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "tr-TR", acceptDownloads: true });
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
let passed = 0;
let failed = 0;
let shotNo = 0;
const ok = (cond, what) => {
  if (cond) passed += 1;
  else failed += 1;
  console.log(`  ${cond ? "✓" : "✗"} ${what}`);
  return Boolean(cond);
};
const shot = async name => {
  shotNo += 1;
  await page.screenshot({ path: path.join(OUT, `${pad(shotNo)}-${name}.png`) });
};
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const RC = `${TOP} [data-rc]`;
const api = (method, url, body) =>
  page.evaluate(
    async ([method, url, body]) => {
      const res = await fetch(url, { method, headers: { "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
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
const one = (sql, ...args) => app.store.get(sql, ...args);
const money = text => {
  const raw = String(text ?? "").replace(/−/g, "-");
  const value = Number(raw.replace(/[^\d,]/g, "").replace(",", ".")) || 0;
  return raw.trim().startsWith("-") ? -value : value;
};
// Veri tabanından (ekrandan bağımsız): bugünkü tahsilat, grup grup — cari girişi (in), alınan evrak (cariye alacak), taksit tahsilatı (in, açılış değil).
const dbGroupToday = groupName =>
  one(
    `SELECT ROUND(COALESCE(SUM(x.amount), 0), 2) AS s FROM (
       SELECT account_id AS acc, amount FROM account_entries WHERE kind = 'in' AND date = ?
       UNION ALL SELECT account_id, amount FROM account_entries WHERE source = 'cheque' AND kind = 'credit' AND date = ?
       UNION ALL SELECT p.account_id, e.amount FROM plan_entries e JOIN plans p ON p.id = e.plan_id AND p.deleted_at IS NULL WHERE e.kind = 'in' AND e.opening = 0 AND e.date = ?) x
     JOIN accounts a ON a.id = x.acc AND a.deleted_at IS NULL LEFT JOIN plan_groups g ON g.id = a.group_id WHERE COALESCE(g.name, '') = ?`,
    TODAY, TODAY, TODAY, groupName,
  ).s;
// Rapor tablosu (ekran): başlıklar, satırlar, TOPLAM.
const table = () =>
  page.evaluate(sel => {
    const box = document.querySelector(`${sel} .hof-rc-table table`);
    if (!box) return null;
    const cells = tr => [...tr.children].map(td => td.textContent.trim());
    return { heads: [...box.querySelectorAll("thead th")].map(th => th.textContent.trim()), rows: [...box.querySelectorAll("tbody tr")].map(cells).filter(row => row.length > 1), foot: [...box.querySelectorAll("tfoot tr")].map(cells), scope: document.querySelector(`${sel} .hof-rc-scope`)?.textContent.trim() || "" };
  }, RC);
// Tablo gelmediyse (istek reddedildi / hata) adım çökmez: ✗ ile ekrandaki iletiyi yazar (ders 38 — kırmızının nedeni okunur).
const tableOrWhy = async () => (await table()) || { heads: [], rows: [], foot: [], scope: `tablo yok — ekranda: ${await page.$eval(`${RC} [data-rc-result]`, node => node.textContent.trim().replace(/\s+/g, " ").slice(0, 160)).catch(() => "okunamadı")}` };
const settle = async () => {
  await page.waitForFunction(sel => document.querySelector(`${sel} [data-rc-main]`)?.getAttribute("aria-busy") === "false", RC, { timeout: 20000 });
  await page.waitForTimeout(250);
};
const openReport = async id => {
  await page.click(`${RC} [data-report="${id}"]`);
  await page.waitForFunction(([sel, id]) => document.querySelector(`${sel} [data-report="${id}"]`)?.classList.contains("is-on"), [RC, id]);
  await settle();
};
const cellOf = (t, row, head) => row?.[t.heads.indexOf(head)];
// Ders 57: aynı satırdaki görünür input / select'lerin hesaplanmış yazı ailesi, punto, yükseklik, çerçeve kalınlığı.
const paramStyles = () =>
  page.evaluate(sel => {
    const box = document.querySelector(`${sel} .hof-rc-params`);
    return [...box.querySelectorAll("input:not([type=checkbox]), select")]
      .filter(node => node.getBoundingClientRect().width > 0)
      .map(node => {
        const style = getComputedStyle(node);
        return { name: node.dataset.param || node.type, font: style.fontFamily, size: style.fontSize, weight: style.fontWeight, height: style.height, border: style.borderTopWidth, radius: style.borderTopLeftRadius };
      });
  }, RC);
const sameStyle = list => {
  const keys = ["font", "size", "height", "border"];
  return keys.every(key => new Set(list.map(item => item[key])).size === 1);
};

try {
  console.log("\n■ Kurulum: yönetici girer, başlangıç tablosu yüklenir");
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

  console.log("\n■ 1. Gruplar, cariler, taksit, her yoldan tahsilat (programın kendi uçları)");
  const group = async (name, parentId = "") => (await must(`grup ${name}`, api("POST", "/api/workspace/plans/groups", { name, ...(parentId ? { parentId } : {}) }))).id;
  const A = await group("A Grubu");
  const A1 = await group("1. Sınıf", A);
  const A2 = await group("2. Sınıf", A);
  const B = await group("B Grubu");
  const cari = (name, phone, extra = {}) => must(`cari ${name}`, api("POST", "/api/workspace/accounts", { name, type: "customer", registeredOn: iso(-90), phone, ...extra }));
  const elif = await cari("Elif Öğrenci", "0532 252 50 01", { groupId: A, subgroupId: A1 });
  const ela = await cari("Ela Öğrenci", "0532 252 50 05", { groupId: A, subgroupId: A1 });
  const ece = await cari("Ece Öğrenci", "0532 252 50 02", { groupId: A, subgroupId: A2 });
  const can = await cari("Can Öğrenci", "0532 252 50 03", { groupId: B });
  await cari("Deniz Grupsuz", "0532 252 50 04");
  const tahsil = (acc, amount, method) => must(`tahsilat ${acc.name}`, api("POST", `/api/workspace/accounts/${acc.id}/entries`, { kind: "in", amount: String(amount), method, date: TODAY, cashForce: true, similarOk: true }));
  const elifPlan = await must("Elif kartı", api("POST", "/api/workspace/plans", { name: "Elif Öğrenci", registeredOn: iso(-60), total: "3000", accountId: elif.id, mode: "auto", count: "3", firstDue: iso(-20), everyMonths: "1" }));
  await must("Elif taksit tahsilatı (Havale / EFT 300)", api("POST", `/api/workspace/plans/${elifPlan.id}/entries`, { kind: "in", amount: "300", method: "bank", date: TODAY, cashForce: true, similarOk: true }));
  await tahsil(ela, 100, "cash");
  await tahsil(ela, 200, "card");
  await must("Ece çek", api("POST", "/api/workspace/cheques", { direction: "in", instrument: "cheque", serialNo: "MI2D-C1", bank: "Akbank", drawer: "Ece Öğrenci", accountId: ece.id, amount: "400", issueDate: TODAY, dueDate: iso(60) }));
  await must("Ece senet", api("POST", "/api/workspace/cheques", { direction: "in", instrument: "note", serialNo: "MI2D-S1", bank: "", drawer: "Ece Öğrenci", accountId: ece.id, amount: "500", issueDate: TODAY, dueDate: iso(90) }));
  await tahsil(can, 70, "cash");
  const dbA = dbGroupToday("A Grubu");
  const dbB = dbGroupToday("B Grubu");
  const dbNone = dbGroupToday("");
  ok(dbA === 1500 && dbB === 70 && dbNone === 0, `veri tabanı bugün: A ${dbA}, B ${dbB}, Grupsuz ${dbNone} (beklenen 1.500 / 70 / 0)`);

  console.log("\n■ 2. Raporlar → Tüm Raporlar → 'Grup Bazında Tahsilat ve Gecikme' (Enter ile) → Bugün");
  await closeAll();
  await page.click('.hof-side-item[data-action="analytics"]');
  await page.waitForSelector(`${MODAL} .hof-rep .hof-rep-tabs`, { timeout: 10000 });
  await page.click(`${MODAL} .hof-rep [data-tab="all"]`);
  await page.waitForSelector(`${RC} [data-report="grup-tahsilat-gecikme"]`, { timeout: 15000 });
  await page.focus(`${RC} [data-report="grup-tahsilat-gecikme"]`);
  await page.keyboard.press("Enter");
  await page.waitForFunction(sel => document.querySelector(`${sel} [data-report="grup-tahsilat-gecikme"]`)?.classList.contains("is-on"), RC);
  await settle();
  const chips = await page.$$eval(`${RC} .hof-rc-range [data-preset]`, nodes => nodes.map(node => node.textContent.trim()));
  ok(chips.join("|") === "Bugün|Dün|Bu Hafta|Bu Ay|Geçen Ay|Son 30 Gün|Bu Yıl|Tüm Zamanlar", `dönem düğmeleri: ${chips.join(", ")}`);
  ok(await page.$eval(`${RC} .hof-rc-range [data-preset="thisYear"]`, node => node.classList.contains("is-on")), "ilk açılış Bu Yıl (kalıcı ürün kararı)");
  await page.click(`${RC} .hof-rc-range [data-preset="today"]`);
  await settle();
  const g = await table();
  const row = name => g.rows.find(r => r[0] === name);
  ok(g.heads.join("|") === "Grup|Cari|Net Bakiye|Taksitlerden Kalan|Gecikmiş Borç|Geciken Taksit|Geciken Taksit Tutarı|Tahsilat|Nakit|POS|Havale / EFT|Çek|Senet", `sütunlar: ${g.heads.join(", ")}`);
  ok(g.rows.map(r => r[0]).join("|") === "A Grubu|› 1. Sınıf|› 2. Sınıf|B Grubu|Grupsuz", `satırlar: ${g.rows.map(r => r[0]).join(", ")}`);
  ok(money(cellOf(g, row("A Grubu"), "Tahsilat")) === dbA && money(cellOf(g, row("A Grubu"), "Nakit")) === 100 && money(cellOf(g, row("A Grubu"), "POS")) === 200 && money(cellOf(g, row("A Grubu"), "Havale / EFT")) === 300 && money(cellOf(g, row("A Grubu"), "Çek")) === 400 && money(cellOf(g, row("A Grubu"), "Senet")) === 500, `A Grubu: ${JSON.stringify(row("A Grubu"))} (veri tabanı ${dbA})`);
  ok(money(cellOf(g, row("› 1. Sınıf"), "Tahsilat")) === 600 && money(cellOf(g, row("› 2. Sınıf"), "Tahsilat")) === 900, "alt gruplar 600 + 900 = A Grubu");
  ok(money(cellOf(g, row("B Grubu"), "Tahsilat")) === dbB && cellOf(g, row("Grupsuz"), "Cari") === "1", `B Grubu ${cellOf(g, row("B Grubu"), "Tahsilat")}, Grupsuz 1 cari`);
  ok(cellOf(g, row("A Grubu"), "Geciken Taksit") === "1" && money(cellOf(g, row("A Grubu"), "Geciken Taksit Tutarı")) === 700, `A Grubu geciken: ${cellOf(g, row("A Grubu"), "Geciken Taksit")} / ${cellOf(g, row("A Grubu"), "Geciken Taksit Tutarı")} (beklenen 1 / 700)`);
  const foot = g.foot[0] || [];
  ok(foot[0] === "TOPLAM" && money(foot[g.heads.indexOf("Tahsilat")]) === 1570 && foot[g.heads.indexOf("Cari")] === "5", `TOPLAM: ${JSON.stringify(foot)} (Tahsilat 1.570, Cari 5)`);
  const subIndent = await page.$$eval(`${RC} .hof-rc-table tbody .hof-rc-sub`, nodes => nodes.map(node => getComputedStyle(node).paddingLeft));
  ok(subIndent.length === 2 && subIndent.every(value => value === "18px"), `alt grup satırları girintili: ${subIndent.join(", ")}`);
  await shot("grup-raporu-bugun-masaustu");

  console.log("\n■ 3. Grup raporu PDF ve Excel: satır sayısı ve TOPLAM ekranla aynı");
  const pdfHref = await page.$eval(`${RC} .hof-rep-out.is-pdf`, node => node.getAttribute("href"));
  const pdfRes = await page.evaluate(async href => {
    const res = await fetch(href);
    return { status: res.status, bytes: [...new Uint8Array(await res.arrayBuffer())] };
  }, pdfHref);
  const pdf = pdfText(Buffer.from(pdfRes.bytes));
  ok(pdfRes.status === 200 && /TOPLAM/.test(pdf) && /A Grubu/.test(pdf) && /1\.570,00/.test(pdf), `PDF: TOPLAM ve 1.570,00 (${pdfRes.status})`);
  const [download] = await Promise.all([page.waitForEvent("download", { timeout: 20000 }), page.click(`${RC} .hof-rep-out.is-xlsx`)]);
  const file = path.join(root, "grup.xlsx");
  await download.saveAs(file);
  const rows = xlsxRows(readFileSync(file));
  const head = rows.findIndex(r => r[0] === "Grup");
  const body = rows.slice(head + 1).filter(r => r.some(cell => cell !== ""));
  const xTotal = body.find(r => r[0] === "TOPLAM");
  ok(head >= 0 && body.indexOf(xTotal) === g.rows.length && money(xTotal?.[rows[head].indexOf("Tahsilat")]) === 1570, `Excel: ${body.indexOf(xTotal)} satır (ekran ${g.rows.length}), TOPLAM Tahsilat ${xTotal?.[rows[head]?.indexOf("Tahsilat")]}`);

  console.log("\n■ 4. Cari Bazında Tahsilat: Grup (klavye: Tab + ok tuşu) → A Grubu; Alt Grup → 1. Sınıf; ders 57 stil");
  await openReport("cari-tahsilat");
  await page.click(`${RC} .hof-rc-range [data-preset="today"]`);
  await settle();
  const all = await table();
  ok(money(all.foot[0]?.[all.heads.indexOf("Toplam")]) === 1570 && !/Grup:/.test(all.scope), `Tüm Gruplar: Toplam ${all.foot[0]?.[all.heads.indexOf("Toplam")]} (= grup raporu TOPLAM 1.570)`);
  const labels = await page.$$eval(`${RC} .hof-rc-param > span`, nodes => nodes.map(node => node.textContent.trim()));
  ok(labels.includes("Grup") && labels.includes("Alt Grup"), `süzgeç adları: ${labels.join(", ")}`);
  ok(await page.$eval(`${RC} select[data-param="subgroup"]`, node => node.disabled), "grup seçilmeden Alt Grup pasif");
  await page.focus(`${RC} select[data-param="type"]`);
  await page.keyboard.press("Tab");
  const focused = await page.evaluate(() => document.activeElement?.dataset?.param || "");
  ok(focused === "group", `Tab ile Cari Türü'nden Grup'a geçildi (${focused})`);
  await page.keyboard.press("ArrowDown"); // Tüm Gruplar → A Grubu
  await settle();
  const a = await table();
  ok(a.rows.length === 3 && money(a.foot[0]?.[a.heads.indexOf("Toplam")]) === 1500 && /Grup: A Grubu/.test(a.scope), `A Grubu: ${a.rows.map(r => r[1]).join(", ")} · Toplam ${a.foot[0]?.[a.heads.indexOf("Toplam")]} · ${a.scope}`);
  const subOptions = await page.$$eval(`${RC} select[data-param="subgroup"] option`, nodes => nodes.map(node => node.textContent.trim()));
  ok(subOptions.join("|") === "Tüm Alt Gruplar|1. Sınıf|2. Sınıf|Alt Grupsuz", `Alt Grup seçenekleri A'nınkiler: ${subOptions.join(", ")}`);
  await page.selectOption(`${RC} select[data-param="subgroup"]`, A1);
  await settle();
  const a1 = await table();
  ok(a1.rows.length === 2 && a1.rows.map(r => r[1]).sort().join("|") === "Ela Öğrenci|Elif Öğrenci" && money(a1.foot[0]?.[a1.heads.indexOf("Toplam")]) === 600 && /Grup: A Grubu › 1\. Sınıf/.test(a1.scope), `A › 1. Sınıf: ${JSON.stringify(a1.rows)} · ${a1.scope}`);
  const styles = await paramStyles();
  ok(styles.length >= 4 && sameStyle(styles), `ders 57: aynı satırdaki kutular aynı (yazı ailesi / punto / yükseklik / çerçeve): ${JSON.stringify(styles.map(s => [s.name, s.size, s.height, s.border]))}`);
  await shot("cari-tahsilat-a-1-sinif");
  const xHref = await page.$eval(`${RC} .hof-rep-out.is-xlsx`, node => node.getAttribute("href"));
  ok(/group=/.test(xHref) && /subgroup=/.test(xHref), `Excel bağı seçili grubu taşır: ${xHref}`);

  console.log("\n■ 5. Geciken Taksitler: Grup B → boş; Grup A → Elif'in 1. taksiti; Grupsuz → boş");
  await openReport("geciken-taksitler");
  await page.selectOption(`${RC} select[data-param="group"]`, B);
  await settle();
  const lb = await table();
  ok(lb.rows.length === 0 && /Grup: B Grubu/.test(lb.scope), `B Grubu: geciken yok (${JSON.stringify(lb.rows)}) · ${lb.scope}`);
  await page.selectOption(`${RC} select[data-param="group"]`, A);
  await settle();
  const la = await table();
  ok(la.rows.length === 1 && cellOf(la, la.rows[0], "Cari") === "Elif Öğrenci" && cellOf(la, la.rows[0], "Taksit") === "1. taksit" && money(cellOf(la, la.rows[0], "Kalan")) === 700, `A Grubu: ${JSON.stringify(la.rows)}`);
  await shot("geciken-taksitler-a");

  console.log("\n■ 6. Taksit Tahsilatları (Bugün): Grupsuz → boş; A Grubu → Elif 300. Hatırlanan seçim: Cari Bazında Tahsilat'a dönünce A › 1. Sınıf seçili");
  await openReport("taksit-tahsilatlari");
  await page.click(`${RC} .hof-rc-range [data-preset="today"]`);
  await settle();
  await page.selectOption(`${RC} select[data-param="group"]`, "__none");
  await settle();
  const tn = await table();
  ok(tn.rows.length === 0 && /Grup: Grupsuz/.test(tn.scope), `Grupsuz: taksit tahsilatı yok (${tn.rows.length}) · ${tn.scope}`);
  await page.selectOption(`${RC} select[data-param="group"]`, A);
  await settle();
  const ta = await table();
  ok(ta.rows.length === 1 && cellOf(ta, ta.rows[0], "Cari") === "Elif Öğrenci" && money(cellOf(ta, ta.rows[0], "Tutar")) === 300 && money(ta.foot[0]?.[ta.heads.indexOf("Tutar")]) === 300, `A Grubu: ${JSON.stringify(ta.rows)}`);
  await openReport("cari-tahsilat");
  const kept = await page.evaluate(sel => [document.querySelector(`${sel} select[data-param="group"]`)?.selectedOptions[0]?.textContent.trim(), document.querySelector(`${sel} select[data-param="subgroup"]`)?.selectedOptions[0]?.textContent.trim()], RC);
  const keptTable = await table();
  ok(kept.join(" › ") === "A Grubu › 1. Sınıf" && /Grup: A Grubu › 1\. Sınıf/.test(keptTable.scope), `hatırlandı: ${kept.join(" › ")} · ${keptTable.scope}`);

  // 2.5.2 BKT-2 (Mİ-2 yaşayan mutantlar M09, M33, M32, M10): beklenenler elle (ders 5) — B Grubu bugün yalnız Can 70; Tüm Gruplar 1.570.
  const subState = () =>
    page.$eval(`${RC} select[data-param="subgroup"]`, node => ({ disabled: node.disabled, text: node.selectedOptions[0]?.textContent.trim() || "", options: [...node.options].map(option => option.textContent.trim()), title: node.getAttribute("title") || "" }));
  const xlsxHref = () => page.$eval(`${RC} .hof-rep-out.is-xlsx`, node => node.getAttribute("href"));
  const openCenter = async () => {
    await closeAll();
    await page.click('.hof-side-item[data-action="analytics"]');
    await page.waitForSelector(`${MODAL} .hof-rep .hof-rep-tabs`, { timeout: 10000 });
    await page.click(`${MODAL} .hof-rep [data-tab="all"]`);
    await page.waitForSelector(`${RC} [data-report="cari-tahsilat"]`, { timeout: 15000 });
  };
  // M33 (dar kontrolün mutantı seçicinin değişim anındaki pasifliğini bozar): yanıt gelince süzgeç çubuğu baştan çizildiği için ANLIK durum ayrıca okunur — ön izleme
  // yanıtı 1,5 sn geciktirilir, seçim değişir, 0,2 sn sonra (istek sürerken) seçici okunur.
  const PREVIEW = url => /^\/api\/workspace\/report-center\/[^/]+$/.test(new URL(url).pathname);
  const slowPreview = async route => {
    await new Promise(resolve => setTimeout(resolve, 1500));
    await route.continue().catch(() => {});
  };
  const groupWhileLoading = async value => {
    await page.route(PREVIEW, slowPreview);
    await page.selectOption(`${RC} select[data-param="group"]`, value);
    await page.waitForTimeout(200);
    const now = await subState();
    const busy = await page.evaluate(sel => document.querySelector(`${sel} [data-rc-main]`)?.getAttribute("aria-busy"), RC);
    await settle();
    await page.unroute(PREVIEW, slowPreview);
    return { ...now, busy };
  };
  console.log("\n■ 6b. M09 / M33: A › 1. Sınıf seçiliyken Grup → B Grubu: alt grup sıfırlanır (istek alt grupsuz), pasif seçici nedenini yazar");
  const subBNow = await groupWhileLoading(B);
  ok(subBNow.busy === "true" && subBNow.disabled && subBNow.text === "Alt Grubu Yok" && subBNow.title === "Seçilen grubun alt grubu yok.", `M33 (istek sürerken): B Grubu seçilir seçilmez Alt Grup pasif ve nedeni görünür: ${JSON.stringify(subBNow)}`);
  const toB = await tableOrWhy();
  const hrefB = await xlsxHref();
  ok(toB.rows.length === 1 && cellOf(toB, toB.rows[0], "Cari") === "Can Öğrenci" && money(toB.foot[0]?.[toB.heads.indexOf("Toplam")]) === 70 && /Grup: B Grubu/.test(toB.scope) && !/›/.test(toB.scope), `M09: B Grubu → ${JSON.stringify(toB.rows)} · Toplam ${toB.foot[0]?.[toB.heads.indexOf("Toplam")]} · ${toB.scope} (beklenen Can 70, alt grup yok)`);
  ok(/group=/.test(hrefB) && !/subgroup=/.test(hrefB), `M09: Excel bağında eski alt grup yok: ${hrefB}`);
  const subB = await subState();
  ok(subB.disabled && subB.text === "Alt Grubu Yok" && subB.options.length === 1 && subB.title === "Seçilen grubun alt grubu yok.", `M33: alt grubu olmayan grupta Alt Grup pasif ve nedeni görünür: ${JSON.stringify(subB)}`);
  await page.$eval(`${RC} .hof-rc-params`, node => node.scrollIntoView({ block: "start" }));
  await shot("alt-grup-pasif-nedeni-b-grubu");
  const subAllNow = await groupWhileLoading("");
  ok(subAllNow.busy === "true" && subAllNow.disabled && subAllNow.text === "Önce Grup Seçin" && subAllNow.title === "Alt grup seçmek için önce grubu seçin.", `M33 (istek sürerken): Tüm Gruplar seçilir seçilmez Alt Grup pasif ve nedeni görünür: ${JSON.stringify(subAllNow)}`);
  const subAll = await subState();
  ok(subAll.disabled && subAll.text === "Önce Grup Seçin" && subAll.title === "Alt grup seçmek için önce grubu seçin.", `M33: grup seçilmeden Alt Grup pasif ve nedeni görünür: ${JSON.stringify(subAll)}`);
  const subANow = await groupWhileLoading(A);
  ok(subANow.busy === "true" && !subANow.disabled && subANow.text === "Tüm Alt Gruplar" && !subANow.title, `M33 (istek sürerken): A Grubu seçilir seçilmez Alt Grup etkin: ${JSON.stringify(subANow)}`);
  const subA = await subState();
  ok(!subA.disabled && subA.text === "Tüm Alt Gruplar" && !subA.title, `M33: alt gruplu grupta Alt Grup etkin: ${JSON.stringify(subA)}`);
  const styles6b = await paramStyles();
  ok(sameStyle(styles6b), `ders 57: pasif / etkin Alt Grup komşularıyla aynı stil: ${JSON.stringify(styles6b.map(s => [s.name, s.size, s.height, s.border]))}`);

  console.log("\n■ 6c. M32: hatırlanan grup silinince rapor Tüm Gruplar'la açılır");
  const C = await group("C Grubu");
  await openCenter();
  await openReport("cari-tahsilat");
  await page.selectOption(`${RC} select[data-param="group"]`, C);
  await settle();
  const remembered = await page.evaluate(() => JSON.parse(localStorage.getItem("hof.rc.group.v1") || "{}")["cari-tahsilat"]);
  ok(remembered?.group === C, `C Grubu hatırlandı: ${JSON.stringify(remembered)}`);
  await closeAll();
  await must("C Grubu silinir", api("DELETE", `/api/workspace/plans/groups/${C}`));
  await openCenter();
  await openReport("cari-tahsilat");
  const afterDelete = await tableOrWhy();
  const groupValue = await page.$eval(`${RC} select[data-param="group"]`, node => [node.value, node.selectedOptions[0]?.textContent.trim()]);
  const hrefDel = await xlsxHref();
  ok(groupValue[0] === "" && groupValue[1] === "Tüm Gruplar" && !/group=/.test(hrefDel) && !/Grup:/.test(afterDelete.scope), `M32: silinmiş grup yerine Tüm Gruplar: seçici ${JSON.stringify(groupValue)} · ${hrefDel} · ${afterDelete.scope}`);
  await page.click(`${RC} .hof-rc-range [data-preset="today"]`);
  await settle();
  const todayAll = await table();
  ok(money(todayAll.foot[0]?.[todayAll.heads.indexOf("Toplam")]) === 1570, `M32: Tüm Gruplar bugün Toplam ${todayAll.foot[0]?.[todayAll.heads.indexOf("Toplam")]} (beklenen 1.570)`);

  console.log("\n■ 6d. M10: Bu Hafta = pazartesi–pazar (bugün; hafta başı, ay sonu, yıl sonu, pazar — tarayıcı saati sabitlenerek)");
  const isoUtc = (y, m, d) => new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10);
  const weekOf = day => {
    const [y, m, d] = day.split("-").map(Number);
    const wd = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
    return [isoUtc(y, m, d - wd), isoUtc(y, m, d - wd + 6)];
  };
  const weekBoxes = async target => {
    await target.click(`${RC} .hof-rc-range [data-preset="thisWeek"]`);
    await target.waitForFunction(sel => document.querySelector(`${sel} [data-rc-main]`)?.getAttribute("aria-busy") === "false", RC, { timeout: 20000 });
    return target.$eval(`${RC} .hof-rc-range`, node => [node.querySelector('[data-param="from"]').value, node.querySelector('[data-param="to"]').value]);
  };
  const nowWeek = await weekBoxes(page);
  ok(nowWeek.join("|") === weekOf(TODAY).join("|"), `bugün (${TODAY}) Bu Hafta: ${nowWeek.join(" – ")} (beklenen ${weekOf(TODAY).join(" – ")})`);
  // Elle beklenenler (takvimden): 28.12.2026 Pazartesi, 31.12.2026 Perşembe, 30.11.2026 Pazartesi, 03.01.2027 Pazar, 01.03.2026 Pazar.
  const CASES = [
    ["2026-12-28", "2026-12-28", "2027-01-03", "hafta başı (pazartesi), yıl dönümünü aşar"],
    ["2026-12-31", "2026-12-28", "2027-01-03", "yıl sonu (perşembe)"],
    ["2026-11-30", "2026-11-30", "2026-12-06", "ay sonu (pazartesi)"],
    ["2027-01-03", "2026-12-28", "2027-01-03", "pazar (yıl başı)"],
    ["2026-03-01", "2026-02-23", "2026-03-01", "ay başı pazar (şubat sonu)"],
  ];
  const clockPage = await context.newPage();
  clockPage.setDefaultTimeout(15000);
  clockPage.on("pageerror", error => errors.push(`pageerror (saat sayfası) ${error.message}`));
  const sayfaAni = Date.now(); // süreç saatiyle okunur, sayfaya gerçek Date ile yazılır
  await withRealDate(() => clockPage.clock.install({ time: sayfaAni }));
  await clockPage.goto(`${BASE}/`, { waitUntil: "load" });
  await clockPage.waitForSelector(".dynamic-table tbody tr", { timeout: 20000 });
  await clockPage.click('.hof-side-item[data-action="analytics"]');
  await clockPage.waitForSelector(`${MODAL} .hof-rep .hof-rep-tabs`, { timeout: 10000 });
  await clockPage.click(`${MODAL} .hof-rep [data-tab="all"]`);
  await clockPage.click(`${RC} [data-report="cari-tahsilat"]`);
  await clockPage.waitForFunction(sel => document.querySelector(`${sel} [data-report="cari-tahsilat"]`)?.classList.contains("is-on"), RC);
  for (const [day, from, to, why] of CASES) {
    const [y, m, d] = day.split("-").map(Number);
    await withRealDate(() => clockPage.clock.setFixedTime(new Date(y, m - 1, d, 10, 0, 0)));
    const got = await weekBoxes(clockPage);
    ok(got[0] === from && got[1] === to, `M10 ${why}: ${day} → ${got.join(" – ")} (beklenen ${from} – ${to})`);
  }
  await clockPage.close();

  console.log("\n■ 7. Telefon genişliği (390 px): sayfa yatay taşmaz; süzgeçler sığar");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(600);
  const overflow = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, win: window.innerWidth }));
  ok(overflow.doc <= overflow.win + 1, `yatay taşma yok: belge ${overflow.doc} px, pencere ${overflow.win} px`);
  const selects = await page.$$eval(`${RC} .hof-rc-params select`, nodes => nodes.map(node => Math.round(node.getBoundingClientRect().right)));
  ok(selects.every(right => right <= 390), `seçiciler ekranda: sağ kenarlar ${selects.join(", ")}`);
  await page.$eval(`${RC} .hof-rc-params`, node => node.scrollIntoView({ block: "start" }));
  await shot("cari-tahsilat-390px-suzgecler");
  await openReport("grup-tahsilat-gecikme");
  await page.$eval(`${RC} .hof-rc-table`, node => node.scrollIntoView({ block: "start" }));
  const subLines = await page.$$eval(`${RC} .hof-rc-sub`, nodes => nodes.map(node => Math.round(node.getBoundingClientRect().height)));
  const lineHeight = await page.$eval(`${RC} .hof-rc-table tbody td`, node => parseFloat(getComputedStyle(node).lineHeight) || 20);
  ok(subLines.length === 2 && subLines.every(h => h <= lineHeight * 1.5), `alt grup adı tek satırda (yükseklik ${subLines.join(", ")} px; satır ${lineHeight} px)`);
  await shot("grup-raporu-390px-tablo");
  await page.$eval(`${RC} .hof-rc-params`, node => node.scrollIntoView({ block: "start" }));
  await shot("grup-raporu-390px-suzgecler");
  await page.setViewportSize({ width: 1440, height: 1000 });
  await closeAll();

  const integrity = await api("GET", "/api/workspace/ledger/integrity");
  ok(integrity.data?.ok === true, `Mutabakat Testi tutarlı${integrity.data?.ok ? "" : `: ${JSON.stringify(integrity.data).slice(0, 300)}`}`);
  ok(!errors.length, `sayfada JavaScript hatası yok${errors.length ? `: ${errors.join(" ; ")}` : ""}`);
} catch (error) {
  failed += 1;
  console.log(`  ✗ beklenmeyen hata: ${error.stack || error.message}`);
  await shot("hata").catch(() => null);
} finally {
  await browser.close();
  await app.close();
  rmSync(root, { recursive: true, force: true });
}
console.log(`\nSenaryo Mİ-2 (d) (Rapor Merkezi gruba göre rapor): ${passed} geçti, ${failed} kaldı. Ekranlar: ${path.relative(process.cwd(), OUT)}`);
process.exit(failed ? 1 : 0);
