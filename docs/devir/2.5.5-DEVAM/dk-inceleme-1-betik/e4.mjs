import "../fixtures/surec-saati-sabah.mjs";
import fs, { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = process.env.DEPO ? path.resolve(process.env.DEPO) : path.resolve(HERE, "..", "..");
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
const { createApp } = await imp("server/app.mjs");
const { createClock } = await imp("server/lib/clock.mjs");
const { at, takas } = await imp("test/fixtures/devir-d4b2-ortak.mjs");
const { YIL, yenileBaslat } = await imp("test/fixtures/d4c2-yenile-ortak.mjs");

const OUT = process.env.EKRAN_DIR || path.join(HERE, "artifacts", "senaryo-kucuk-255");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const YALNIZ = (process.env.YALNIZ || "").split(",").filter(Boolean);
const PASS = "Prova-Admin-2026!";
const KISI = "Personel-Kisi-2026!";
const ONE = "sirket-001";
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const root = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "destekofis-kucuk-255-"));
const uyu = ms => new Promise(resolve => setTimeout(resolve, ms));
const tek = value => String(value ?? "").replace(/\s+/g, " ").trim();

let passed = 0;
let failed = 0;
const ok = (cond, label) => {
  if (cond) passed += 1;
  else failed += 1;
  console.log(`  ${cond ? "✓" : "✗"} ${label}`);
  return Boolean(cond);
};
let page = null; // hata görüntüsü için son sayfa
async function step(name, fn) {
  if (YALNIZ.length && !YALNIZ.some(item => name.startsWith(item))) return;
  console.log(`\n■ ${name}`);
  try {
    await fn();
  } catch (error) {
    ok(false, `adım yarıda kaldı: ${String(error?.message || error).split(/\r?\n/).slice(0, 4).join(" ")}`);
    await page?.screenshot({ path: path.join(OUT, `hata-${name.split(" ")[0].replace(/[^0-9a-z-]/gi, "")}.png`) }).catch(() => {});
  }
}
const shot = async (target, name) => {
  await uyu(300);
  await target.screenshot({ path: path.join(OUT, `${name}.png`) });
};

// ---------- Sunucular: "genel" (gün içi) ve "devir" (saat 05.01.2027) ----------
const acik = new Set(); // yarıda kalan adımın sunucusu sonda kapanır (yoksa süreç bitmez)
async function sunucu(ad, extra = {}) {
  const app = createApp({ dataDir: path.join(root, ad, "data"), backupDir: path.join(root, ad, "backups"), logLevel: "error", scheduleBackups: false, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false }, ...extra });
  acik.add(app);
  const { port } = await app.listen(0, "127.0.0.1");
  const base = `http://127.0.0.1:${port}`;
  const istemci = async (username, password) => {
    const res = await fetch(`${base}/api/auth/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username, password }) });
    const cookie = (res.headers.getSetCookie?.() || []).map(item => item.split(";")[0]).join("; ");
    if (!res.ok || !cookie) throw new Error(`istemci girişi ${username}: ${res.status}`);
    const call = async (method, url, body) => {
      const response = await fetch(`${base}${url}`, { method, headers: { cookie, ...(body ? { "content-type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined });
      const json = await response.json().catch(() => null);
      return { status: response.status, data: json && json.ok === true ? json.data : json, code: json?.code };
    };
    return { get: url => call("GET", url), post: (url, body = {}) => call("POST", url, body), put: (url, body = {}) => call("PUT", url, body), del: (url, body) => call("DELETE", url, body) };
  };
  return { app, base, istemci, api: await istemci("admin", PASS) };
}
const must = async (label, promise) => {
  const res = await promise;
  if (res.status !== 200) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
  return res.data;
};
const browser = await chromium.launch({ env: { ...process.env, LANG: "tr_TR.UTF-8" } });
const errors = [];
const gurultu = () => document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" })));
async function pencere({ width = 1366, height = 768, saat = null } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, locale: "tr-TR", deviceScaleFactor: 1 });
  if (saat) await context.clock.setFixedTime(new Date(saat));
  await context.addInitScript(gurultu);
  context.on("page", item => item.on("pageerror", error => errors.push(`pageerror ${error.message}`)));
  return context;
}
async function giris(s, username, password, options = {}) {
  const context = await pencere(options);
  page = await context.newPage();
  page.setDefaultTimeout(20000);
  await page.goto(`${s.base}/`);
  await page.fill("#hof-auth input[name=username]", username);
  await page.fill("#hof-auth input[name=password]", password);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForFunction(() => window.HOF?.user && (document.querySelector("#hof-sidecard, #hof-start") || document.querySelector("[data-no-company]")), null, { timeout: 60000 });
  return page;
}
const text = (target, sel) => target.$eval(sel, node => node.textContent).then(tek, () => "");
const stil = (target, sel) => target.$eval(sel, node => { const s = getComputedStyle(node); return { renk: s.color, zemin: s.backgroundColor, yazi: s.fontFamily, punto: s.fontSize, yukseklik: Math.round(node.getBoundingClientRect().height) }; });
/** Pencere içi yatay taşma (piksel): pencere, içindeki satır ve sayfa. yalnizSatir: pencerenin başka satırındaki taşma sayılmaz. */
const tasma = (target, sel, yalnizSatir = false) => target.evaluate(([top, satir, yalniz]) => {
  const box = document.querySelector(`${top} .hof-modal`);
  const row = document.querySelector(`${top} ${satir}`);
  if (yalniz) return Math.max(row.scrollWidth - row.clientWidth, Math.ceil(row.getBoundingClientRect().right - box.getBoundingClientRect().right));
  return Math.max(document.documentElement.scrollWidth - window.innerWidth, box.scrollWidth - box.clientWidth, row ? row.scrollWidth - row.clientWidth : 0, row ? Math.ceil(row.getBoundingClientRect().right - box.getBoundingClientRect().right) : 0);
}, [TOP, sel, yalnizSatir]);

const log = (...a) => console.log("   ", ...a.map(x => typeof x === "string" ? x : JSON.stringify(x)));
const YAVAS = /\/api\/workspace\/invoices\/items/;
await step("S", async () => {
  const s = await sunucu("s");
  const urun = (name, unit, openingQty, ek = {}) => must(`ürün ${name}`, s.api.post("/api/workspace/stock", { name, unit, openingQty, unitPrice: "20", ...ek }));
  const boru = await urun("Bakır Boru", "M", "12,5", { code: "BOR-2", vatRate: "10", salePrice: "25" });
  const boru15 = await urun("Bakır Boru 15 mm", "M", "50", { code: "BOR-15", vatRate: "20", salePrice: "99" });
  log("satış fiyatı", (await must("k", s.api.get("/api/workspace/invoices/items?q=Bak%C4%B1r"))).items.map(i => [i.name, i.salePrice, i.unitPrice, i.vatRate]));
  const alici = await must("cari", s.api.post("/api/workspace/accounts", { name: "Alıcı", type: "customer" }));
  const stok = async i => (await must("stok", s.api.get(`/api/workspace/stock/${i.id}`))).qty;
  const p = await giris(s, "admin", PASS); p.on("dialog", d => d.accept().catch(() => {}));
  const alan = (f, l = 0) => `${TOP} [data-l="${l}"][data-f="${f}"]`;
  const formAc = async (sen = "goods_sale") => {
    await p.goto(`${s.base}/`, { waitUntil: "load" }); await p.waitForFunction(() => window.HOF?.user && window.HOF.invoices && document.querySelector("#hof-sidecard, #hof-start"), null, { timeout: 60000 });
    await p.evaluate(a => window.HOF.invoices.newFor({ side: "sale", account: a }), { id: alici.id, name: "Alıcı" }); await p.waitForSelector(`${TOP} [data-scenario="${sen}"]`); await p.click(`${TOP} [data-scenario="${sen}"]`); await p.waitForSelector(`${TOP} [data-totals]`); await uyu(400);
  };
  const satir = (l = 0) => p.evaluate(([t, l]) => { const o = f => document.querySelector(`${t} [data-l="${l}"][data-f="${f}"]`); return { ad: o("name").value, kod: o("code").value, mik: o("qty").value, birim: o("unit").value, bagli: o("unit").readOnly, fiyat: o("unitPrice").value, kdv: o("vatRate").value, odak: `${document.activeElement?.dataset?.f || document.activeElement?.tagName}:${document.activeElement?.dataset?.l ?? ""}` }; }, [TOP, l]);
  const toplam = () => p.$eval(`${TOP} [data-totals]`, n => n.innerText.replace(/\s+/g, " ")).catch(() => "");
  const kaydet = async () => { const say = () => s.app.store.get("SELECT COUNT(*) AS n FROM invoices WHERE status='issued'").n; const once = say(); await p.click(`${TOP} [data-act="issue"]`); await p.waitForSelector(`${TOP} [data-answer="yes"]`, { timeout: 6000 }).catch(() => {}); const m = await p.$eval(`${TOP}`, n => n.innerText.replace(/\s+/g, " ").slice(0, 160)); await p.click(`${TOP} [data-answer="yes"]`).catch(() => log("onay yok:", m)); for (let i = 0; i < 40 && say() === once; i += 1) await uyu(100); const r = s.app.store.get("SELECT payable_total AS t FROM invoices ORDER BY rowid DESC LIMIT 1"); return `${say() - once} fatura, toplam ${r?.t}, stok boru ${await stok(boru)} / 15mm ${await stok(boru15)}`; };
  const yaz = (t, d = 45) => p.keyboard.type(t, { delay: d });
  const gecik = async ms => { await p.unroute(YAVAS); if (ms) await p.route(YAVAS, async r => { await uyu(ms); await r.continue().catch(() => {}); }); };
  // S-d: tıklamayla çıkış, yanıt gelmeden miktar kutusuna tıklama + satır silme / yeni satır
  await gecik(900); await formAc(); await p.click(alan("name")); await yaz("Bakır Boru"); await p.click(alan("qty")); await p.keyboard.press("Control+a"); await yaz("3"); const ekle = await p.$(`${TOP} [data-act="add-line"]`); if (ekle) { await ekle.click(); await p.click(alan("name", 1)); await yaz("Montaj"); } await uyu(1300); log("S-d 1. satır", await satir(0), "2. satır", ekle ? await satir(1) : "yok");
  // S-e: aynı sürede ilk satır silinir → 2. satır 1. olur, adı aynı değil / aynı
  await formAc(); await p.click(alan("name")); await yaz("Bakır Boru"); if (ekle) { await p.click(`${TOP} [data-act="add-line"]`); await p.click(`${TOP} [data-act="line-remove"][data-l="0"]`); await uyu(1300); log("S-e silinen satır", await satir(0)); }
  await p.context().close();
});
await step("N", async () => {
  const s = await sunucu("n");
  const staged = await must("yükleme", s.api.post("/api/workspace/dataset/stage", { kind: "excel", fileName: "not.xlsx", sheets: [{ name: "Takip", matrix: [["Dosya No", "Müvekkil", "AÇIKLAMA"], ["2026/21", "Ece Koç", "kapatıldı"], ["2026/22", "Can Aksoy", "derdest"]] }] }));
  await must("onay", s.api.post("/api/workspace/dataset/commit", { stageId: staged.stageId, mode: "replace", confirm: true }));
  const { sector } = await must("sektör", s.api.post("/api/workspace/sectors/custom", { name: "Takip Masası", record: "dosya", modules: { tahsilat: true, haciz: true } }));
  await must("sektör uygula", s.api.post("/api/workspace/insight/sector", { sectorId: sector.id, source: "manual" }));
  await must("Ayşe", s.api.post("/api/admin/users", { username: "ayse", name: "Ayşe Not", role: "personel", password: KISI, mustChangePassword: false }));
  const not = () => s.app.store.all("SELECT case_key, note FROM case_notes WHERE note LIKE '%' ORDER BY case_key").map(r => `${r.case_key}=${r.note}`).join(" | ");
  const KUTU = ".note-section textarea"; const DEG = ".hof-modal-backdrop.is-visible:has-text('Bu Kaydın Notu Değişti')";
  const kartAc = async (q, k = "2026/21") => { await q.waitForFunction(k => window.HOF?.data?.rows?.some(r => r.__hofKey === k), k, { timeout: 30000 }); await q.evaluate(k => window.HOF.revealRecord(k), k); await q.waitForSelector(KUTU); await uyu(400); };
  const bas = q => q.click(".note-section .save-note");
  const toast = q => q.evaluate(() => [...document.querySelectorAll("[data-sonner-toast], .hof-toast")].map(n => n.textContent.replace(/\s+/g, " ")).join(" | ")).then(t => t.slice(0, 300));
  const a = await giris(s, "admin", PASS, { height: 960 }); await kartAc(a); const b = await giris(s, "ayse", KISI, { height: 960 }); await kartAc(b);
  const put = []; for (const q of [a, b]) q.on("request", r => r.method() === "PUT" && /case-notes/.test(r.url()) && put.push([q === a ? "a" : "b", r.postData()?.slice(0, 160)]));
  const ikisi = async m => { await a.fill(KUTU, "x" + Math.random()); await must("not", s.api.put("/api/workspace/case-notes/2026%2F21", { note: m })); for (const q of [a, b]) { await q.reload({ waitUntil: "load" }); await kartAc(q); } put.length = 0; return [await a.inputValue(KUTU), await b.inputValue(KUTU)]; };
  for (const ms of [0, 60, 150, 300]) {
  // N-a: ağ yavaşken basıp yazmayı sürdüren (pencere açılmadan önce kutu değişir), sonra Birlikte, sonra yeniden Kaydet
  await ikisi("Temel"); await a.fill(KUTU, "Temel +Veli yazısı"); await bas(a); await uyu(700); await b.route(/case-notes\/2026/, async r => { await uyu(ms); await r.continue(); }); await b.fill(KUTU, "Temel +Ayşe"); await bas(b); await b.click(KUTU); await b.keyboard.press("Control+End"); await b.keyboard.type(" devamı", { delay: 40 }); await b.waitForSelector(DEG); await b.click(`${DEG} [data-answer="yes"]`); await uyu(2500); log("N-a birlikte:", not(), "· kutu:", await b.inputValue(KUTU)); await bas(b); await uyu(3500); const soru = Boolean(await b.$(DEG)); if (soru) { log("ikinci soru:", tek(await b.textContent(DEG))); await b.click(`${DEG} [data-answer="yes"]`); await uyu(2500); }
  ok(/Veli yazısı/.test(not()), `${ms} ms N-a Veli'nin yazısı duruyor mu (soru ${soru}): ${not()} · ${await toast(b)}`); await shot(b, "N-a"); await b.unroute(/case-notes\/2026/);
  }
  await a.context().close(); await b.context().close();
});
console.log("hatalar", errors); await browser.close(); for (const x of acik) await x.close?.().catch?.(() => {}); process.exit(0);
