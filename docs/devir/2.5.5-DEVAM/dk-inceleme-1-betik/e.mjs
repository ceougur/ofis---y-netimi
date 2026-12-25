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
  // S1
  await formAc(); await p.click(alan("name")); await yaz("Bakır Boru"); await p.keyboard.press("Tab"); await uyu(900); log("S1 Tab", await satir());
  log("S1 fiyat kutusu", (await satir()).fiyat); await p.fill(alan("qty"), "2"); await p.fill(alan("unitPrice"), "30"); await p.keyboard.press("Tab"); await uyu(700); await shot(p, "S1"); log("S1 toplam", await toplam()); log("S1 kayıt", await kaydet());
  // S-a: yavaş ağ, hızlı yazan: ad Tab miktar Tab(Birim) Tab fiyat — değişik gecikmeler, iki yazım hızı
  for (const ms of [0, 150, 300, 500, 700, 1000, 1400]) for (const hiz of [60, 130]) {
    await gecik(ms); await formAc(); await p.click(alan("name")); await yaz("Bakır Boru"); await p.keyboard.press("Tab");
    const o1 = (await satir()).odak; await p.keyboard.press("Control+a"); await yaz("12", hiz); await p.keyboard.press("Tab"); const o2 = (await satir()).odak; let n = 0; while ((await satir()).odak !== "unitPrice:0" && n < 4) { await p.keyboard.press("Tab"); n += 1; } await yaz("30,50", hiz); await uyu(ms + 700); const r = await satir();
    ok(r.mik === "12" && r.fiyat === "30,50" && r.bagli, `S-a gecikme ${ms} hız ${hiz}: ${JSON.stringify(r)} (odak ${o1} → ${o2})`);
  }
  // S-b: listeden başka ürünü insan hızında tıklama (yazılan ad başka ürünün tam adı)
  for (const ms of [0, 400]) { await gecik(ms); await formAc(); await p.click(alan("name")); await yaz("Bakır Boru"); await uyu(700 + ms); const li = await p.$(`${TOP} li[data-item="${boru15.id}"]`); const bx = li && await li.boundingBox(); if (!bx) { log("liste yok"); continue; } await p.mouse.move(bx.x + 20, bx.y + 6); await p.mouse.down(); await uyu(130); await p.mouse.up(); await uyu(900 + ms); const r = await satir(); ok(r.ad === "Bakır Boru 15 mm" && r.kdv === "20", `S-b listeden 15 mm (gecikme ${ms}): ${JSON.stringify(r)}`); }
  // S-c: kod yazılmış (bilinmeyen) satır
  await gecik(0); await formAc(); await p.click(alan("code")); await yaz("YOK-1"); await p.keyboard.press("Tab"); await uyu(500); await p.click(alan("name")); await yaz("Bakır Boru"); await p.keyboard.press("Tab"); await uyu(800); log("S-c kod yazılı", await satir());
  // S-d: tıklamayla çıkış, yanıt gelmeden miktar kutusuna tıklama + satır silme / yeni satır
  await gecik(900); await formAc(); await p.click(alan("name")); await yaz("Bakır Boru"); await p.click(alan("qty")); await p.keyboard.press("Control+a"); await yaz("3"); const ekle = await p.$(`${TOP} [data-act="line-add"]`); if (ekle) { await ekle.click(); await p.click(alan("name", 1)); await yaz("Montaj"); } await uyu(1300); log("S-d 1. satır", await satir(0), "2. satır", ekle ? await satir(1) : "yok");
  // S-e: aynı sürede ilk satır silinir → 2. satır 1. olur, adı aynı değil / aynı
  await formAc(); await p.click(alan("name")); await yaz("Bakır Boru"); if (ekle) { await p.click(`${TOP} [data-act="line-add"]`); await p.click(`${TOP} [data-act="line-remove"][data-l="0"]`); await uyu(1300); log("S-e silinen satır", await satir(0)); }
  // S-f: ad yazılıp hemen Taslak
  await formAc(); await p.fill(alan("qty"), "1"); await p.fill(alan("unitPrice"), "40"); await p.click(alan("name")); await yaz("Bakır Boru"); const t = await p.$(`${TOP} [data-act="draft"], ${TOP} [data-act="save-draft"]`); if (t) { await t.click(); await uyu(2600); log("S-f taslak satırı", s.app.store.get("SELECT status, (SELECT group_concat(name || '|' || COALESCE(item_id,'') || '|' || vat_rate) FROM invoice_lines l WHERE l.invoice_id = i.id) AS k FROM invoices i ORDER BY rowid DESC LIMIT 1")); } else log("taslak düğmesi yok", await p.$$eval(`${TOP} [data-act]`, n => n.map(x => x.dataset.act).join()));
  // S-g: yanıt gelmeden KDV elle seçilir
  await gecik(900); await formAc(); await p.click(alan("name")); await yaz("Bakır Boru"); await p.selectOption(alan("vatRate"), "1"); await uyu(1500); log("S-g KDV'yi 1 seçti", await satir());
  // S-h: adı değiştirip çıkma: bağlı ürünün adına ek yazma
  await gecik(0); await formAc(); await p.click(alan("name")); await yaz("Bakır Boru"); await p.keyboard.press("Tab"); await uyu(700); await p.click(alan("name")); await p.keyboard.press("End"); await yaz(" (kesilmiş)"); await p.keyboard.press("Tab"); await uyu(700); log("S-h ad eki", await satir());
  // S-i: Enter'la ilk (tam eşleşen) seçim
  await formAc(); await p.click(alan("name")); await yaz("Bakır Boru"); await uyu(700); await p.keyboard.press("Enter"); await uyu(600); log("S-i Enter", await satir());
  // S-j: ağ hatası
  await p.route(YAVAS, r => r.abort()); await formAc(); await p.click(alan("name")); await yaz("Bakır Boru"); await p.keyboard.press("Tab"); await uyu(800); log("S-j ağ kesik", await satir(), await p.$$eval(".hof-toast", n => n.map(x => x.innerText).join("|"))); await p.unroute(YAVAS);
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
  // N1
  log("ön", await ikisi("Not A")); await a.fill(KUTU, "Not A, cuma ödeyecek"); await bas(a); await uyu(900); await b.fill(KUTU, "Not A, telefonu kapalı"); await bas(b); await b.waitForSelector(DEG, { timeout: 8000 }); await shot(b, "N1"); log("N1 pencere:", tek(await b.textContent(DEG))); log("N1 kayıtlı", not());
  await b.click(`${DEG} [data-answer="yes"]`); await uyu(900); log("N1 birlikte", not(), "· kutu", await b.inputValue(KUTU), "· PUT", put.length); await bas(b); await uyu(600); log("yeniden bas", not(), await toast(b));
  // Vazgeç
  await ikisi("Not A"); await a.fill(KUTU, "Not A, cuma"); await bas(a); await uyu(700); await b.fill(KUTU, "Not A, kapalı"); await bas(b); await b.waitForSelector(DEG); await b.click(`${DEG} [data-answer="no"]`); await uyu(500); log("Vazgeç", not(), "· kutu", await b.inputValue(KUTU)); await bas(b); await uyu(800); log("yeniden bas", Boolean(await b.$(DEG)), not(), await toast(b)); if (await b.$(DEG)) await b.click(`${DEG} [data-answer="no"]`); await uyu(300);
  await kartAc(b, "2026/22"); await kartAc(b); log("öbür kayda gidip dönünce kutu", await b.inputValue(KUTU));
  // N-a: ağ yavaşken basıp yazmayı sürdüren (pencere açılmadan önce kutu değişir), sonra Birlikte, sonra yeniden Kaydet
  await ikisi("Temel"); await a.fill(KUTU, "Temel +Veli yazısı"); await bas(a); await uyu(700); await b.route(/case-notes\/2026/, async r => { await uyu(900); await r.continue(); }); await b.fill(KUTU, "Temel +Ayşe"); await bas(b); await b.click(KUTU); await b.keyboard.press("Control+End"); await b.keyboard.type(" devamı", { delay: 40 }); await b.waitForSelector(DEG); await b.click(`${DEG} [data-answer="yes"]`); await uyu(2500); log("N-a birlikte:", not(), "· kutu:", await b.inputValue(KUTU)); await bas(b); await uyu(3500); const soru = Boolean(await b.$(DEG)); if (soru) { log("ikinci soru:", tek(await b.textContent(DEG))); await b.click(`${DEG} [data-answer="yes"]`); await uyu(2500); }
  ok(/Veli yazısı/.test(not()), `N-a Veli'nin yazısı duruyor mu (soru ${soru}): ${not()} · ${await toast(b)}`); await shot(b, "N-a"); await b.unroute(/case-notes\/2026/);
  // N-b: bağlantı kesikken basış, arada başkası yazar, bağlantı gelince yazıyı değiştirip basar
  await ikisi("Temel2"); await b.route(/case-notes/, r => r.abort()); await b.fill(KUTU, "Temel2 +Ayşe kesik"); await bas(b); await uyu(700); await a.fill(KUTU, "Temel2 +Veli"); await bas(a); await uyu(700); await b.unroute(/case-notes/); await uyu(500); await b.fill(KUTU, "Temel2 +Ayşe kesik 2"); await bas(b); await uyu(1500); log("N-b soru", Boolean(await b.$(DEG)), not()); if (await b.$(DEG)) await b.click(`${DEG} [data-answer="yes"]`); await uyu(900); ok(/Veli/.test(not()) && /kesik 2/.test(not()), `N-b ${not()} · PUT ${put.length}`);
  // N-c: iki sekme aynı kişi
  await ikisi("Temel3"); const b2 = await b.context().newPage(); await b2.goto(`${s.base}/`); await kartAc(b2); await b.fill(KUTU, "Temel3 sekme1"); await bas(b); await uyu(700); await b2.fill(KUTU, "Temel3 sekme2"); await bas(b2); await uyu(1500); const s2 = Boolean(await b2.$(DEG)); if (s2) await b2.click(`${DEG} [data-answer="yes"]`); await uyu(900); ok(/sekme1/.test(not()) && /sekme2/.test(not()), `N-c iki sekme (soru ${s2}): ${not()}`); await b2.close();
  // N-d: uzun not: birleşim 10.000'i aşar; HTML'li not
  await ikisi("U"); await a.fill(KUTU, "V".repeat(6000) + "<img src=x onerror=alert(1)>"); await bas(a); await uyu(700); await b.fill(KUTU, "A".repeat(6000)); await bas(b); await b.waitForSelector(DEG); await shot(b, "N-uzun"); log("pencerede img", await b.$$eval(`${DEG} img`, n => n.length)); await b.click(`${DEG} [data-answer="yes"]`); await uyu(1200); const n1 = not().length; log("uzun: kayıtlı uzunluk", n1, "kutu", (await b.inputValue(KUTU)).length, await toast(b)); await b.fill(KUTU, "V kısaltıldı + A kısaltıldı"); await bas(b); await uyu(1200); log("kısaltıp basınca soru", Boolean(await b.$(DEG)), not().slice(0, 80)); if (await b.$(DEG)) await b.click(`${DEG} [data-answer="no"]`);
  // N-e: art arda hızlı iki basış (ilk yoldayken)
  await ikisi("Hız"); await b.route(/case-notes\/2026/, async r => { await uyu(500); await r.continue(); }); await b.fill(KUTU, "Hız 1"); await bas(b); await b.fill(KUTU, "Hız 2"); await bas(b); await uyu(2500); log("N-e", not(), "soru", Boolean(await b.$(DEG)), "PUT", put.length); await b.unroute(/case-notes\/2026/);
  // N-f: ikisi aynı anda basar, sonra Birlikte; o sırada A yine yazar
  await ikisi("Yarış"); await a.fill(KUTU, "Yarış A1"); await bas(a); await uyu(600); await b.fill(KUTU, "Yarış B1"); await bas(b); await b.waitForSelector(DEG); await a.fill(KUTU, "Yarış A2"); await bas(a); await uyu(700); await b.click(`${DEG} [data-answer="yes"]`); await uyu(1200); const s3 = Boolean(await b.$(DEG)); if (s3) { log("N-f ikinci pencere", tek(await b.textContent(DEG)).slice(0, 400)); await b.click(`${DEG} [data-answer="yes"]`); await uyu(900); } ok(/A2/.test(not()) && /B1/.test(not()), `N-f (ikinci soru ${s3}): ${not()}`);
  // N-g: not boşaltma
  await ikisi("Sil beni"); await a.fill(KUTU, ""); await bas(a); await uyu(700); await b.fill(KUTU, "Sil beni +B"); await bas(b); await uyu(1000); log("N-g A boşalttı, B yazdı:", not(), "soru", Boolean(await b.$(DEG)));
  await a.context().close(); await b.context().close();
});
console.log("hatalar", errors); await browser.close(); for (const x of acik) await x.close?.().catch?.(() => {}); process.exit(0);
