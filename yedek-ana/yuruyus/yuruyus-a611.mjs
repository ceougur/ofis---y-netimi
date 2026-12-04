// 2.5.2 ana oturum — D4a TUR 6–11 birleşim ağacı EKRAN YÜRÜYÜŞÜ (anayasa 'kalite çıtası' + şikâyet 1). Bu dosya depoya girmez (not defteri).
// Devirsiz dosya (yaşlandırma testinin S1–S10 verisi + KDV'li satış / alış) ve programın KENDİ deviriyle kurulan devirli dosya ('Borç ve Alacakları Aktar')
// aynı Rapor Merkezi raporlarında, aynı dönem süzgeçleriyle ekrandan açılır; her ekranın görüntüsü + alt TOPLAM + satır sayısı + ekranın aldığı API yanıtının
// satır sayısı yazılır. Kullanım: ROOT=<kod kökü> OUT=<klasör> TZ=UTC node yuruyus-a611.mjs
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const ROOT = path.resolve(process.env.ROOT || "/dev/shm/ana-a611");
const OUT = path.resolve(process.env.OUT || "./yuruyus-cikti");
fs.mkdirSync(OUT, { recursive: true });
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
const { boot, must } = await imp("test/banka-210-ortak.mjs");
const { devirliKur } = await imp("test/fixtures/devir-d4a-yeni-yil.mjs");
const { ADMIN_PASSWORD, installPageClock } = await imp("test/helpers.mjs");
const { chromium } = createRequire(path.join(ROOT, "package.json"))("playwright");

const K = "2026-12-31";
const NOW = { time: "2027-01-05T10:00:00+03:00", fixed: true };
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const log = [];
const say = line => { console.log(line); log.push(line); };
const tl = text => {
  const s = String(text ?? "").replace(/[^\d,.-]/g, "");
  if (!/\d/.test(s)) return NaN;
  return Number(s.replace(/\./g, "").replace(",", "."));
};

// ---------- veri (test/devir-d4a11-yaslandirma.test.mjs ile aynı sınıflar + KDV'li belge) ----------
const devirsiz = await boot({ now: NOW });
const api = devirsiz.api;
const clock = devirsiz.server.clock;
await api.post("/api/workspace/bank/setup/dismiss", {});
clock.set("2026-08-01T10:00:00+03:00");
const acc = async (name, extra = {}) => (await must(name, api.post("/api/workspace/accounts", { name, type: "customer", ...extra }))).id;
const sale = (accountId, issueDate, amount, dueDate, vatRate = 0) => must(`fatura ${issueDate}`, api.post("/api/workspace/invoices", { kind: "sale", accountId, issueDate, lines: [{ name: "Hizmet", qty: 1, unitPrice: amount, discountRate: 0, vatRate }], payment: { ...pay, dueDate }, force: true }));
const tahsil = (accountId, amount, date) => must(`tahsilat ${date}`, api.post(`/api/workspace/accounts/${accountId}/entries`, { kind: "in", amount: String(amount), date, note: "Tahsilat", method: "cash", cashForce: true, similarOk: true }));
const borcYaz = (accountId, amount, date, dueDate = "") => must(`borç yaz ${date}`, api.post(`/api/workspace/accounts/${accountId}/entries`, { kind: "debt", amount: String(amount), date, note: "Borç Dekontu", ...(dueDate ? { dueDate } : {}), similarOk: true }));
await must("kasa açılışı", api.post("/api/workspace/cash/opening", { amount: "90000", date: "2026-01-01" }));
const ids = {};
ids.tam = await acc("S1 Tam Açık Fatura");
ids.kismi = await acc("S2 Kısmen Ödenmiş Fatura");
ids.iki = await acc("S3 İki Açık Fatura");
ids.acilis = await acc("S4 Açılış Borcu", { openingBalance: "2500", registeredOn: "2026-08-01" });
ids.dekont = await acc("S5 Borç Dekontu");
ids.alacakli = await acc("S6 Alacaklı Cari");
ids.kart = await acc("S7 Kartlı Cari");
ids.evrak = await acc("S8 Evraklı Cari");
ids.karma = await acc("S9 Fatura ve Dekont");
ids.vadeli = await acc("S10 Vadeli Borç Dekontu");
ids.kdv = await acc("S11 KDV'li Satış");
ids.tedarik = (await must("tedarikçi", api.post("/api/workspace/accounts", { name: "S12 Tedarikçi", type: "supplier" }))).id;
clock.set("2026-12-30T10:00:00+03:00");
await sale(ids.iki, "2026-09-01", 2000, "2026-10-15");
await sale(ids.tam, "2026-10-20", 3000, "2026-11-30");
await sale(ids.karma, "2026-11-01", 2000, "2026-11-25");
await sale(ids.kismi, "2026-11-10", 10000, "2026-11-30");
await sale(ids.iki, "2026-12-01", 1500, "2027-01-20");
await sale(ids.evrak, "2026-12-01", 1200, "2026-12-10");
await sale(ids.kdv, "2026-12-10", 5000, "2027-01-10", 20);
await must("KDV'li alış", api.post("/api/workspace/invoices", { kind: "purchase", accountId: ids.tedarik, number: "AL-1", issueDate: "2026-12-12", lines: [{ name: "Malzeme", qty: 1, unitPrice: 2000, discountRate: 0, vatRate: 20 }], payment: { ...pay, dueDate: "2027-01-12" }, force: true }));
await tahsil(ids.kismi, 4000, "2026-12-20");
await tahsil(ids.acilis, 500, "2026-11-15");
await borcYaz(ids.dekont, 1800, "2026-10-01");
await borcYaz(ids.dekont, 700, "2026-12-28");
await tahsil(ids.dekont, 300, "2026-12-29");
await must("alacak yaz", api.post(`/api/workspace/accounts/${ids.alacakli}/entries`, { kind: "credit", amount: "1000", date: "2026-11-05", note: "Alacak Dekontu", similarOk: true }));
const plan = (await must("kart", api.post("/api/workspace/plans", { name: "S7 Kartlı Cari", registeredOn: "2026-09-01", total: "6000", accountId: ids.kart, mode: "auto", count: "6", firstDue: "2026-10-01" }))).id;
await must("kart tahsilat", api.post(`/api/workspace/plans/${plan}/entries`, { kind: "in", amount: "1000", date: "2026-10-01", method: "cash", cashForce: true }));
await must("çek", api.post("/api/workspace/cheques", { direction: "in", instrument: "cheque", serialNo: "B4-1", bank: "Akbank", accountId: ids.evrak, amount: "800", issueDate: "2026-12-05", dueDate: "2027-03-04" }));
await borcYaz(ids.karma, 900, "2026-12-15");
await tahsil(ids.karma, 600, "2026-12-27");
await borcYaz(ids.vadeli, 1800, "2026-10-01");
await borcYaz(ids.vadeli, 700, "2026-12-28", "2027-02-10");
await tahsil(ids.vadeli, 300, "2026-12-29");
clock.set(NOW.time);
await tahsil(ids.kismi, 1000, "2027-01-02");
await tahsil(ids.dekont, 100, "2027-01-03");
await tahsil(ids.vadeli, 100, "2027-01-03");
say(`veri kuruldu · kod ${ROOT}`);
// Aralık 2026 KDV'li: mahsupsuz ay devri DURDURUR (S-D4A2-1 = A) — durdurma cümlesi programın kendi kuru koşusundan okunur (DEVİR NEDEN DURDU), sonra mahsup programın yoluyla.
const dur = await api.post("/api/admin/devir/uygula-dene", { company: "sirket-001", cutoff: K, option: "borc-alacak" });
say(`mahsupsuz kuru koşu: ${dur.status} · ${JSON.stringify(dur.data)}`);
await must("Aralık KDV mahsubu", api.post("/api/workspace/tax/vat-offset", { month: "2026-12" }));
say("Aralık 2026 KDV mahsubu yapıldı");
const devirli = await devirliKur(devirsiz, { K, option: "borc-alacak", now: NOW });
say(`devir bitti · run ${devirli.run}`);

// ---------- ekran ----------
const REPORTS = [
  ["alacak-yaslandirma", []],
  ["mizan", ["thisYear", "lastMonth", "all"]],
  ["hesap-mizani", ["thisYear", "lastMonth", "all"]],
  ["alt-hesap-mizani", ["thisYear", "all"]],
  ["kdv-ozeti", ["thisYear", "lastMonth", "all"]],
  ["cek-portfoy", []],
  ["cari-listesi", []],
  ["acik-faturalar", []],
  ["cari-tahsilat", ["thisYear", "all"]],
  ["yevmiye", ["thisYear"]],
];
const browser = await chromium.launch();
const result = {};
try {
  for (const [side, srv] of [["devirsiz", devirsiz.server], ["devirli", devirli.server]]) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "tr-TR" });
    await context.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" }))));
    const page = await context.newPage();
    page.setDefaultTimeout(30000);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    let lastApi = null;
    page.on("response", async response => {
      const url = response.url();
      if (!/\/api\/workspace\/report-center\/[a-z0-9-]+(\?|$)/.test(url)) return;
      try { const body = await response.json(); lastApi = { url: url.replace(srv.base, ""), status: response.status(), rows: body?.data?.rows?.length ?? body?.rows?.length, total: body?.data?.total ?? body?.total }; } catch { /* yok */ }
    });
    await installPageClock(page, srv.clock);
    await page.goto(`${srv.base}/`);
    await page.fill("#hof-auth input[name=username]", "admin");
    await page.fill("#hof-auth input[name=password]", ADMIN_PASSWORD);
    await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
    await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
    const ready = async () => {
      await page.waitForFunction(sel => {
        const main = document.querySelector(`${sel} [data-rc-main]`);
        return main && main.getAttribute("aria-busy") !== "true" && main.querySelector(".hof-rc-table, .hof-rc-summary, .hof-empty") && !/Rapor hazırlanıyor/.test(main.innerText);
      }, MODAL, { timeout: 60000 });
      await page.waitForTimeout(400);
    };
    const table = async () => {
      const cells = selector => page.$$eval(selector, rows => rows.map(row => [...row.querySelectorAll("td")].map(td => td.textContent.trim())));
      const body = await cells(`${MODAL} [data-rc-main] .hof-rc-table tbody tr`);
      const hint = body.length === 1 && body[0].length === 1;
      return { body: hint ? [] : body, foot: await cells(`${MODAL} [data-rc-main] .hof-rc-table tfoot tr`), hint: hint ? body[0][0] : "" };
    };
    for (const [id, presets] of REPORTS) {
      await page.goto(`${srv.base}/`, { waitUntil: "load" });
      await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
      await page.click('#hof-sidecard [data-action="analytics"]');
      await page.waitForSelector(`${MODAL} .hof-rep-tab[data-tab="all"]`);
      await page.click(`${MODAL} .hof-rep-tab[data-tab="all"]`);
      await page.waitForSelector(`${MODAL} [data-rc-list] [data-report="${id}"]`);
      await page.click(`${MODAL} [data-rc-list] [data-report="${id}"]`);
      await ready();
      const runs = presets.length ? presets : ["varsayilan"];
      for (const preset of runs) {
        if (preset !== "varsayilan") {
          lastApi = null;
          await page.click(`${MODAL} [data-rc-main] .hof-rc-range [data-preset="${preset}"]`);
          await ready();
        }
        const t = await table();
        // TOPLAM = satırlar: ilk alt satırdaki her sayısal sütun.
        const sums = [];
        const foot = t.foot[0] || [];
        foot.forEach((cell, index) => {
          if (index === 0 || !Number.isFinite(tl(cell)) || !/,\d{2}/.test(cell)) return;
          const sum = t.body.reduce((acc2, row) => acc2 + (Number.isFinite(tl(row[index])) ? tl(row[index]) : 0), 0);
          sums.push(`${index}:${Math.abs(sum - tl(cell)) < 0.005 ? "=" : `≠(${sum.toFixed(2)})`}`);
        });
        const file = `${side}-${id}-${preset}.png`;
        await page.locator(TOP).screenshot({ path: path.join(OUT, file) }).catch(async () => page.screenshot({ path: path.join(OUT, file) }));
        const key = `${id}|${preset}`;
        (result[key] ||= {})[side] = { rows: t.body.length, foot: t.foot, hint: t.hint, sums, api: lastApi, body: t.body };
        say(`${side.padEnd(8)} ${id} [${preset}] satır ${t.body.length}${t.hint ? ` (ipucu: ${t.hint})` : ""} · alt ${JSON.stringify(t.foot).slice(0, 260)} · TOPLAM=satırlar ${sums.join(" ") || "-"} · api ${JSON.stringify(lastApi)}`);
      }
      await page.keyboard.press("Escape").catch(() => {});
    }
    say(`${side}: sayfa hataları ${errors.length ? JSON.stringify(errors).slice(0, 600) : "yok"}`);
    await context.close();
  }
  // Karşılaştırma: devirli ↔ devirsiz satır satır.
  say("=== KARŞILAŞTIRMA (devirli ↔ devirsiz) ===");
  for (const [key, both] of Object.entries(result)) {
    const a = both.devirsiz;
    const b = both.devirli;
    if (!a || !b) { say(`${key}: bir taraf yok`); continue; }
    const same = JSON.stringify(a.body) === JSON.stringify(b.body) && JSON.stringify(a.foot) === JSON.stringify(b.foot);
    if (same) { say(`${key}: AYNI (satır ${a.rows})`); continue; }
    const setA = new Set(a.body.map(r => JSON.stringify(r)));
    const setB = new Set(b.body.map(r => JSON.stringify(r)));
    const onlyA = a.body.filter(r => !setB.has(JSON.stringify(r)));
    const onlyB = b.body.filter(r => !setA.has(JSON.stringify(r)));
    say(`${key}: FARKLI · satır ${a.rows} ↔ ${b.rows} · alt ${JSON.stringify(a.foot)} ↔ ${JSON.stringify(b.foot)}`);
    for (const r of onlyA.slice(0, 12)) say(`   yalnız devirsiz: ${JSON.stringify(r)}`);
    for (const r of onlyB.slice(0, 12)) say(`   yalnız devirli : ${JSON.stringify(r)}`);
  }
} finally {
  await browser.close();
  await devirli.server.close();
  await devirsiz.server.close();
  fs.writeFileSync(path.join(OUT, "sonuc.json"), JSON.stringify(result, null, 1));
  fs.writeFileSync(path.join(OUT, "gunluk.txt"), log.join("\n") + "\n");
}
