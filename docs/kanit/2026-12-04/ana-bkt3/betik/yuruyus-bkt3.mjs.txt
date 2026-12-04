// ANA OTURUM — BKT-3 EKRAN YÜRÜYÜŞÜ (anayasa 'kalite çıtası', şikâyet 1). Ajanın betiği KULLANILMAZ (yalnız seçici adları ondan).
// Beklenenler KARAR METNİNDEN (S-BKT2-1 = A, kullanıcı 03.12.2026 11:15 UTC): Cari Listesi'nin Tahsilat'ı (satır, kart, TOPLAM, N cari, 'Bu Dönemde Ödeme Yapanlar')
// Excel'den gelen açılışı (Önceden Ödenen) İÇERİR; yalnız açılışı olan cari 'Ödeme Yapanlar'da görünür; Grup Özeti satırı = süzülmüş Liste kartı (işaretli = işaretsiz TOPLAM).
// Veri (bugün): Excel Veli (A Grubu) Önceden Ödenen 300 + karttan 200 nakit; Nakit Naci (A Grubu) 100 nakit (+ dün 50 — Bugün'e girmez); Açılış Ayşe (Grupsuz) yalnız açılış 150.
// Beklenen (elle): Liste Bugün Tümü ₺750 · 3 cari; Veli 500, Naci 100, Ayşe 150; Ödeme Yapanlar 3 satır; Grup Özeti A 600, Grupsuz 150, TOPLAM 750 (işaretli = işaretsiz).
// Kullanım: ROOT=<kod kökü> OUT=<klasör> node yuruyus-bkt3.mjs
import fs, { mkdtempSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const ROOT = path.resolve(process.env.ROOT);
const OUT = path.resolve(process.env.OUT);
fs.mkdirSync(OUT, { recursive: true });
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
const { chromium } = createRequire(path.join(ROOT, "package.json"))("playwright");
const { createApp } = await imp("server/app.mjs");
const { buildXlsx } = await imp("server/lib/xlsx-write.mjs");
const { createClient } = await imp("test/helpers.mjs");
const { escClose } = await imp("test/e2e/esc-kapat.mjs");
const PASS = "Prova-Admin-2026!";
const pad = n => String(n).padStart(2, "0");
const d0 = new Date();
const TODAY = `${d0.getFullYear()}-${pad(d0.getMonth() + 1)}-${pad(d0.getDate())}`;
const y0 = new Date(d0.getTime() - 86400000);
const YESTERDAY = `${y0.getFullYear()}-${pad(y0.getMonth() + 1)}-${pad(y0.getDate())}`;
const root = mkdtempSync(path.join(tmpdir(), "ana-yuruyus-bkt3-"));
const startXlsx = path.join(root, "baslangic.xlsx");
writeFileSync(startXlsx, buildXlsx([{ name: "Kayıtlar", columns: ["Ad Soyad", "Telefon"], rows: [{ "Ad Soyad": "Örnek Kişi", Telefon: "0532 000 00 09" }] }], { title: "Kayıtlar" }));
const app = createApp({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0", HUKUK_LICENSE_URL: "http://127.0.0.1:9" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" }, startLicenseTimers: false, integrityScan: false, analysisWorker: false });
const { port } = await app.listen(0, "127.0.0.1");
const BASE = `http://127.0.0.1:${port}`;
const other = createClient(BASE);
const unwrap = r => (r.data && typeof r.data === "object" && "ok" in r.data ? (r.data.ok ? r.data.data : r.data) : r.data);
const must = async (label, p) => { const r = await p; if (r.status !== 200) throw new Error(`${label}: ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`); return unwrap(r); };
const browser = await chromium.launch({ env: { ...process.env, LANG: "tr_TR.UTF-8" } });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "tr-TR", deviceScaleFactor: 1 });
await context.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" }))));
const page = await context.newPage();
page.setDefaultTimeout(15000);
const errors = [];
page.on("pageerror", e => errors.push(e.message));
const MODAL = ".hof-modal-backdrop.is-visible";
const ACC = `${MODAL} [data-accounts]`;
const pause = ms => page.waitForTimeout(ms);
let n = 0; let pass = 0; let fail = 0;
const shot = async name => { n += 1; await page.screenshot({ path: path.join(OUT, `${pad(n)}-${name}.png`) }).catch(() => null); };
const ok = (c, what) => { if (c) pass += 1; else fail += 1; console.log(`  ${c ? "✓" : "✗"} ${what}`); };
// DÜZELTME 06:2x: hücrede birden çok tutar var (Tahsilat 500 + Nakit 200 + Önceden Ödenen 300) — İLK tutar okunur; başlıklar CSS ile BÜYÜK harf (innerText)
const money = t => { const m = String(t ?? "").replace(/−/g, "-").match(/-?\s*₺?\s*-?[\d.]+,\d{2}/); if (!m) return NaN; const raw = m[0].replace(/[\s₺]/g, ""); const v = Number(raw.replace(/-/g, "").replace(/\./g, "").replace(",", ".")); return raw.includes("-") ? -v : v; };
const hi = (heads, ad) => heads.findIndex(h => h.toLocaleUpperCase("tr") === ad.toLocaleUpperCase("tr"));
const kpi = () => page.$eval(`${ACC} [data-collected-kpi]`, node => node.innerText.replace(/\s+/g, " ").trim()).catch(() => null);
const table = () => page.evaluate(sel => {
  const t = [...document.querySelectorAll(`${sel} table`)].find(x => x.offsetParent !== null);
  if (!t) return null;
  const cells = tr => [...tr.children].map(td => td.innerText.replace(/\s+/g, " ").trim());
  return { heads: [...t.querySelectorAll("thead th")].map(th => th.innerText.replace(/\s+/g, " ").trim()), rows: [...t.querySelectorAll("tbody tr")].map(cells), foot: [...t.querySelectorAll("tfoot tr")].map(cells) };
}, ACC);
const liveEntry = async (acc, amount, date) => must("kayıt", other.post(`/api/workspace/accounts/${acc.id}/entries`, { kind: "in", amount, date, method: "cash", cashForce: true, similarOk: true }));
let code = 0;
try {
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
  await other.login("admin", PASS);
  await must("banka kurulumu geç", other.post("/api/workspace/bank/setup/dismiss", {}));
  const A = (await must("A Grubu", other.post("/api/workspace/plans/groups", { name: "A Grubu" }))).id;
  const excel = async (name, phone, total, count, paid) => {
    const matrix = [["Ad Soyad", "Telefon", "Toplam Tutar", "Taksit Sayısı", "İlk Vade", "Ödenen"], [name, phone, total, count, "05.11.2026", paid]];
    const pv = await must(`önizleme ${name}`, other.post("/api/workspace/plans/import/preview", { matrix }));
    await must(`içe aktarım ${name}`, other.post("/api/workspace/plans/import", { matrix, headerAt: pv.headerAt, roles: pv.roles, fileName: "taksit.xlsx" }));
    return app.store.get("SELECT id, phone FROM accounts WHERE name = ? AND deleted_at IS NULL", name);
  };
  const veli = await excel("Excel Veli", "0533 777 30 01", "1.200", "4", "300");
  await must("Veli → A", other.put(`/api/workspace/accounts/${veli.id}`, { name: "Excel Veli", type: "customer", registeredOn: "2026-01-05", phone: veli.phone, groupId: A }));
  const plan = app.store.get("SELECT id FROM plans WHERE account_id = ? AND deleted_at IS NULL", veli.id);
  await must("Veli kart 200", other.post(`/api/workspace/plans/${plan.id}/entries`, { kind: "in", amount: "200", method: "cash", date: TODAY, cashForce: true, similarOk: true }));
  const naci = await must("Nakit Naci", other.post("/api/workspace/accounts", { name: "Nakit Naci", type: "customer", registeredOn: "2026-01-05", phone: "0532 777 40 99", groupId: A }));
  await liveEntry(naci, "100", TODAY);
  await liveEntry(naci, "50", YESTERDAY);
  await excel("Açılış Ayşe", "0533 777 30 02", "600", "3", "150");
  const db = app.store.get("SELECT (SELECT COALESCE(SUM(amount),0) FROM plan_entries WHERE opening = 1 AND kind = 'in' AND date = ?) AS acilis, (SELECT COALESCE(SUM(amount),0) FROM plan_entries WHERE opening = 0 AND kind = 'in' AND date = ?) AS kart, (SELECT COALESCE(SUM(amount),0) FROM account_entries WHERE kind = 'in' AND date = ?) AS cari", TODAY, TODAY, TODAY);
  console.log(`veri: bugün ${TODAY}; veri tabanı (bugün) Excel açılışı ${db.acilis} (beklenen 450) · karttan nakit ${db.kart} (200) · cari nakit ${db.cari} (100)`);
  ok(db.acilis === 450 && db.kart === 200 && db.cari === 100, "ön koşul veri tabanından");

  console.log("\n■ 1. Cari Listesi → Tahsilat Dönemi Bugün");
  await page.goto(`${BASE}/`, { waitUntil: "load" });
  await page.waitForSelector("#hof-sidecard");
  await page.click('#hof-sidecard [data-action="accounts"]');
  await page.waitForSelector(`${ACC} select[data-period]`);
  await page.selectOption(`${ACC} select[data-period]`, "today");
  await page.waitForSelector(`${ACC} [data-collected-kpi]`);
  await pause(800);
  const k1 = await kpi();
  const t1 = await table();
  const ti = hi(t1.heads, "Tahsilat");
  const row = name => t1.rows.find(r => r.some(c => c.startsWith(name)));
  console.log(`  kart: ${k1}\n  başlıklar: ${t1.heads.join(" | ")}`);
  for (const r of [...t1.rows, ...t1.foot]) console.log(`  ${r.join(" | ").slice(0, 200)}`);
  ok(/750,00/.test(k1 || "") && /3 cari/.test(k1 || ""), `Tahsilat kartı ₺750,00 · 3 cari — ekranda "${k1}"`);
  ok(money(row("Excel Veli")?.[ti]) === 500, `Excel Veli Tahsilat 500 (Nakit 200 + Önceden Ödenen 300) — ekranda ${row("Excel Veli")?.[ti]}`);
  ok(money(row("Nakit Naci")?.[ti]) === 100, `Nakit Naci 100 (dünkü 50 Bugün'e girmez) — ekranda ${row("Nakit Naci")?.[ti]}`);
  ok(money(row("Açılış Ayşe")?.[ti]) === 150, `Açılış Ayşe 150 (yalnız açılış) — ekranda ${row("Açılış Ayşe")?.[ti]}`);
  // Cari Listesi ekranında TOPLAM satırı YOK (taban ve yeni aynı; BKT-3 değiştirmedi) — toplam Tahsilat kartında; satırların toplamı = kart
  const top1 = ["Excel Veli", "Nakit Naci", "Açılış Ayşe"].reduce((a, n) => a + (money(row(n)?.[ti]) || 0), 0);
  ok(top1 === 750 && /750,00/.test(k1 || ""), `satırların Tahsilat toplamı = kart (750) — satırlar ${top1}, kart "${k1}"`);
  await shot("liste-bugun-1440");
  // ders 57: Tahsilat kartı komşu kartla aynı görünüm
  const st = await page.evaluate(sel => {
    const k = document.querySelector(`${sel} [data-collected-kpi]`);
    const sib = k && [...k.parentElement.children].find(e => e !== k && e.offsetParent !== null);
    const cs = e => { if (!e) return null; const c = getComputedStyle(e); return { font: c.fontFamily.split(",")[0], size: c.fontSize, h: Math.round(e.getBoundingClientRect().height), border: c.borderTopWidth }; };
    return { kart: cs(k), komsu: cs(sib) };
  }, ACC);
  console.log(`  görünüm (ders 57): Tahsilat kartı ${JSON.stringify(st.kart)} · komşu ${JSON.stringify(st.komsu)}`);
  ok(st.kart && st.komsu && st.kart.font === st.komsu.font && st.kart.border === st.komsu.border && Math.abs(st.kart.h - st.komsu.h) <= 2, "Tahsilat kartı komşu kartla aynı yazı ailesi / çerçeve / yükseklik");

  console.log("\n■ 2. Bu Dönemde Ödeme Yapanlar işaretli");
  await page.click(`${ACC} input[data-paid]`); await pause(900);
  const k2 = await kpi(); const t2 = await table();
  const names2 = t2.rows.map(r => r.find(c => /Veli|Naci|Ayşe|Örnek/.test(c)) || r[0]);
  console.log(`  kart: ${k2} · satırlar: ${names2.join(" / ")}`);
  ok(t2.rows.length === 3 && names2.some(x => /Ayşe/.test(x)), `3 satır ve Açılış Ayşe görünür (yalnız açılışla ödemiş) — ${t2.rows.length} satır`);
  ok(/750,00/.test(k2 || ""), `işaretliyken kart yine ₺750,00 — ekranda "${k2}"`);
  await shot("liste-odeme-yapanlar");

  console.log("\n■ 3. Grup Özeti — işaretli ve işaretsiz TOPLAM aynı");
  await page.click(`${ACC} [data-display="groups"]`);
  await page.waitForSelector(`${ACC} table[data-groups]`); await pause(800);
  const g1 = await table(); const k3 = await kpi();
  const gi = hi(g1.heads, "Tahsilat");
  const gTop = t => [...t.rows, ...t.foot].find(r => (r[0] || "").toLocaleUpperCase("tr") === "TOPLAM");
  for (const r of [...g1.rows, ...g1.foot]) console.log(`  (işaretli) ${r.join(" | ").slice(0, 200)}`);
  const gA = g1.rows.find(r => r[0].startsWith("A Grubu")); const gG = g1.rows.find(r => r[0].startsWith("Grupsuz"));
  ok(money(gA?.[gi]) === 600, `A Grubu 600 — ekranda ${gA?.[gi]}`);
  ok(money(gG?.[gi]) === 150, `Grupsuz 150 (işaretliyken de görünür — ORTA-2) — ekranda ${gG?.[gi]}`);
  ok(money(gTop(g1)?.[gi]) === 750 && /750,00/.test(k3 || ""), `TOPLAM 750 = kart — ekranda ${gTop(g1)?.[gi]} · kart "${k3}"`);
  await shot("grup-ozeti-isaretli");
  await page.click(`${ACC} input[data-paid]`); await pause(900);
  const g2 = await table();
  ok(money(gTop(g2)?.[gi]) === 750, `işaretsiz TOPLAM 750 (= işaretli) — ekranda ${gTop(g2)?.[gi]}`);
  await shot("grup-ozeti-isaretsiz");

  console.log("\n■ 4. 390 px");
  await page.click(`${ACC} [data-display="list"]`).catch(() => null); await pause(500);
  await page.setViewportSize({ width: 390, height: 844 }); await pause(600);
  const tasma = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  ok(tasma <= 0, `390 px yatay taşma yok (${tasma})`);
  await shot("liste-390");
  await page.setViewportSize({ width: 1440, height: 1000 });
  ok(errors.length === 0, `sayfa hatası yok (${errors.length}) ${errors.slice(0, 3).join(" | ")}`);
} catch (e) {
  code = 1; console.log(`HATA ${String(e.stack || e).split("\n").slice(0, 3).join(" ")}`); await shot("hata");
} finally {
  console.log(`\nSONUÇ: ${pass} geçti, ${fail} başarısız${code ? " · YARIDA KALDI" : ""}`);
  await browser.close(); await app.close(); fs.rmSync(root, { recursive: true, force: true });
}
process.exit(code || (fail ? 1 : 0));
