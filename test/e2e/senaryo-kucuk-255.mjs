// 2.5.5 kucuk-e — ekran küçükleri, WhatsApp cümleleri, şirket yetkisi; ARAYÜZDEN (iş emri docs/devir/2.5.5-DEVAM/kucuk-e-girdi.md §5). Sunucu hücreleri: test/kucuk-255.test.mjs.
// DERS 59 — HANGİ YANLIŞ KOD BU TESTİ GEÇERDİ?
//   E2 yalnız eklemeyi düzelten: silinen sütun öbür ekranda kalır. E3 şirketsiz adres: yeni sekme 001'i açar; çift dinleyici: 2 sekme. E9 yalnız 'nowrap': 390'da taşar.
//   E10 metni o anki açıklamayla karşılaştıran: açıklama değişince eskisini yazar. E12 yalnız sunucuyu düzelten: 'Sunucuya bağlanılamadı'. E13 yalnız 'satir:'a bakan: 'case-…' kalır;
//   anahtarı hep gizleyen: 2026/12 de silinir. E16 yalnız kartı düzelten: oturum penceresinde 'Neden Duruyor' kalır. E17 rengi hep kaldıran: 1 neden varken de nötr.
//   F1 yalnız `add`i taşıyan: kişi iki yetki kazanır; hapı bütün listeden sayan: '−2'; gizli olanı da silen: remove [].
//   F4 bütün düğmeleri kaldıran: Dosya No'suz kaydın düğmesi yok; okunamayan listeyi 'tek' sayan: F4-4 düğme çizer.
//   F2 sayfanın şirketini açan: 001'in Yönetim'inde ?sirket=001 (002'nin kendi Yönetim'inde fark görünmez). F3 devirden önceki kilit gününü yazan: 15.12.2026 (31.12 olsaydı fark görünmezdi).
//   F5 yalnız kaydı olmayan notu koruyan (a92a40d50): ikinci kişinin kutusundaki tablo yazısı 'Not A'yı ezer.
//   E19 yalnız `remove` yarısını düzelten: göçün eklediği iki yetki silinir. W3 ön eki hep kaldıran: silinen carinin nedeni çıplak kalır.
// Çalıştırma: LANG=tr_TR.UTF-8 node test/e2e/senaryo-kucuk-255.mjs   (EKRAN_DIR=<klasör>; DEPO=<eski kod kopyası>; YALNIZ=E12,E13…)
import "../fixtures/surec-saati-sabah.mjs";
import fs, { mkdtempSync } from "node:fs";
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
  if (saat) await withRealDate(() => context.clock.setFixedTime(new Date(saat)));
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

const genel = await sunucu("genel");
const { api } = genel;
const kisi = async (username, name, role = "personel", grants = { add: [], remove: [] }) => {
  await must(name, api.post("/api/admin/users", { username, name, role, password: KISI, mustChangePassword: false, grants }));
  const list = await must("kullanıcılar", api.get("/api/admin/users"));
  return (list.users || list).find(user => user.username === username);
};
const cari = {};
let nilKey = "";
let canKey = "";
await step("Hazırlık", async () => {
  const matrix = [["Dosya No", "Müvekkil", "Kayıt Adı", "Durum"], ["2026/12", "Ayşe Kara", "", "Açık"], ["", "Nil Er", "", "Açık"], ["2026/13", "Burak Koç", "Lale Apartmanı 5", "Kapalı"]];
  const staged = await must("yükleme", api.post("/api/workspace/dataset/stage", { kind: "excel", fileName: "dosyalar.xlsx", sheets: [{ name: "Dosyalar", matrix }] }));
  await must("onay", api.post("/api/workspace/dataset/commit", { stageId: staged.stageId, mode: "replace", confirm: true }));
  canKey = (await must("Can Tan", api.post("/api/workspace/records", { values: { Müvekkil: "Can Tan", Durum: "Açık" }, sheet: "Dosyalar" }))).caseKey || "";
  const view = await fetch(`${genel.base}/api/health`).then(() => api.get(`/api/trpc/sheets.getRows?input=${encodeURIComponent(JSON.stringify({ json: {} }))}`));
  const rows = view.data.result.data.json.rows;
  nilKey = rows.find(row => row["Müvekkil"] === "Nil Er").__hofKey;
  canKey ||= rows.find(row => row["Müvekkil"] === "Can Tan").__hofKey;
  ok(nilKey.startsWith("satir:") && canKey.startsWith("case-"), `ön koşul: iç kodlar ${nilKey.slice(0, 12)}…, ${canKey.slice(0, 10)}…`);
  const bugun = new Date();
  const gun = fark => new Date(bugun.getTime() + fark * 86_400_000).toISOString().slice(0, 10);
  for (const [ad, phone] of [["Borçlu Bir", "0500 111 22 33"], ["Gecikmiş İki", "0500 111 22 44"], ["Alacaklı Üç", "0500 111 22 55"], ["Sıfır Dört", "0500 111 22 66"]]) cari[ad] = (await must(ad, api.post("/api/workspace/accounts", { name: ad, type: "customer", phone }))).id;
  const hareket = (ad, kind, amount, extra = {}) => must(`${ad} ${kind}`, api.post(`/api/workspace/accounts/${cari[ad]}/entries`, { kind, amount, date: gun(-20), note: "Deneme", ...extra }));
  await hareket("Borçlu Bir", "debt", "900", { dueDate: gun(20) });
  await hareket("Gecikmiş İki", "debt", "200", { dueDate: gun(-10) });
  await hareket("Gecikmiş İki", "debt", "300", { dueDate: gun(-5) });
  await hareket("Gecikmiş İki", "debt", "400", { dueDate: gun(20) });
  await hareket("Alacaklı Üç", "credit", "1250");
});

// ---------- E12: şirket yetkisi ----------
await step("E12-E yalnız 002'ye yetkili kişi, 002 silinince: açık cümle ve Çıkış Yap", async () => {
  const iki = (await must("002", api.post("/api/companies", { name: "İkinci Ofis" }))).company;
  const derya = await kisi("tek002", "Derya Dal", "personel", { add: ["accounts.view"], remove: [] });
  await must("yetki", api.put(`/api/companies/access/${derya.id}`, { companies: [iki.id] }));
  await must("001'e dön", api.post("/api/companies/select", { id: ONE }));
  const p = await giris(genel, "tek002", KISI);
  ok((await p.evaluate(() => window.HOF.user.company?.code)) === "002", "ön koşul: kişi 002'de çalışıyor");
  await must("002 silinir", api.del(`/api/companies/${iki.id}`, { confirm: "002", password: PASS }));
  await p.reload({ waitUntil: "load" });
  await p.waitForSelector(".hof-auth-card h1");
  await uyu(500);
  const kart = await text(p, ".hof-auth-card");
  ok((await text(p, ".hof-auth-card h1")) === "Şirket Yetkisi Yok" && kart.includes("Yetkili olduğunuz şirket yok; yöneticinize başvurun."), `kart: ${kart}`);
  ok(!/bağlanılamadı/i.test(kart) && !(await p.$("html.hof-booting")) && !(await p.$("#hof-splash:not([hidden])")), "'bağlanılamadı' denmez; açılış perdesi kalktı");
  ok(!(await p.evaluate(() => document.body.textContent.includes("Borçlu Bir"))), "001'in carisi görünmez");
  await shot(p, "e12-masaustu");
  await p.setViewportSize({ width: 390, height: 844 });
  await shot(p, "e12-dar");
  await p.setViewportSize({ width: 1366, height: 768 });
  await Promise.all([p.waitForEvent("load"), p.click("[data-no-company] [data-retry]")]);
  await p.waitForSelector("[data-no-company]");
  ok(true, "Tekrar Dene sayfayı yeniler, cümle yine görünür");
  await Promise.all([p.waitForEvent("load"), p.click("[data-no-company] [data-logout]")]);
  await p.waitForSelector("#hof-auth input[name=username]");
  ok(true, "Çıkış Yap giriş ekranını açar");
  // Mobil sayfa, aynı kişi.
  const m = await (await pencere({ width: 390, height: 844 })).newPage();
  page = m;
  await m.goto(`${genel.base}/mobil/`);
  await m.waitForSelector("#login-form #username", { state: "visible", timeout: 15000 });
  await m.fill("#username", "tek002");
  await m.fill("#password", KISI);
  await m.click("#login-submit");
  await m.waitForSelector("#content [data-no-company]", { timeout: 15000 });
  ok((await text(m, "#content")) === "Yetkili olduğunuz şirket yok; yöneticinize başvurun.", `mobil: ${await text(m, "#content")}`);
  const istek = [];
  m.on("request", request => /\/api\/mobil\//.test(request.url()) && istek.push(request.url()));
  await uyu(2500);
  ok(istek.length === 0, `mobilde sürekli deneme yok (${istek.length} istek)`);
  await shot(m, "e12-mobil");
  await must("001 işaretlenir", api.put(`/api/companies/access/${derya.id}`, { companies: [ONE] }));
  await m.click('[data-action="refresh"]');
  await m.waitForSelector('#content [data-stat="accounts"]', { timeout: 15000 });
  ok((await text(m, '#content [data-stat="accounts"] .metric-value')) === "4", "yetki verilince ↻ ile açılır (4 cari)");
  await m.context().close();
  await p.context().close();
});

// ---------- E2: iki kullanıcı ----------
await step("E2 yönetici 'Not 2' sütununu ekler, sonra siler; öbür kullanıcının açık tablosu yenilenir", async () => {
  await kisi("mehmet", "Mehmet Er");
  const p = await giris(genel, "mehmet", KISI);
  await p.waitForFunction(() => window.HOF?.data?.rows?.length === 4, null, { timeout: 30000 });
  const sutun = var1 => p.waitForFunction(beklenen => [...document.querySelectorAll("table thead th")].some(th => /not 2/i.test(th.textContent)) === beklenen, var1, { timeout: 6000 }).then(() => true, () => false);
  ok(!(await p.$$eval("table thead th", list => list.some(th => /not 2/i.test(th.textContent)))), "ön koşul: sütun yok");
  await must("ekle", api.post("/api/workspace/columns/add", { tab: "Dosyalar", after: "Durum", name: "Not 2" }));
  ok(await sutun(true), "eklenen sütun 6 sn içinde görünür");
  await must("sil", api.post("/api/workspace/columns/hide", { tab: "Dosyalar", column: "Not 2" }));
  ok(await sutun(false), "silinen sütun 6 sn içinde kaybolur");
  await p.context().close();
});

// ---------- E1, E13: görevler ----------
await step("E13 görev satırında kaydın adı ve Kayda Git; Verdiğim Görevler", async () => {
  const users = await must("kullanıcılar", api.get("/api/admin/users"));
  const list = users.users || users;
  const admin = list.find(user => user.username === "admin");
  const gorev = (title, caseKey) => must(title, api.post("/api/workspace/tasks", { title, caseKey, assigneeId: admin.id, priority: "normal" }));
  await gorev("Excel kaydı", nilKey);
  await gorev("Programdan açılan", canKey);
  await gorev("Numaralı dosya", "2026/12");
  await gorev("Kaydı silinmiş", "case-0000-silinmis");
  const p = await giris(genel, "admin", PASS);
  await p.waitForFunction(() => window.HOF?.data?.rows?.length === 4 && window.HOF.plans?.recordLabel, null, { timeout: 30000 });
  await p.evaluate(() => window.HOF.workspace.openTasks("mine"));
  await p.waitForSelector(`${TOP} [data-list] article`);
  const satir = baslik => p.$$eval(`${TOP} [data-list] article`, (nodes, ad) => { const node = nodes.find(item => item.querySelector("b").textContent.trim() === ad); return { yazi: node.querySelector("small").textContent.replace(/\s+/g, " ").trim(), git: Boolean(node.querySelector("[data-go]")) }; }, baslik);
  const [nil, can, no, yok] = [await satir("Excel kaydı"), await satir("Programdan açılan"), await satir("Numaralı dosya"), await satir("Kaydı silinmiş")];
  ok(/ Nil Er /.test(nil.yazi) && nil.git, `Excel'den gelen: ${nil.yazi}`);
  ok(/ Can Tan /.test(can.yazi) && can.git, `programdan açılan: ${can.yazi}`);
  ok(/ 2026\/12 /.test(no.yazi) && no.git, `Dosya No'lu: ${no.yazi}`);
  ok(!yok.git && / · \p{L}+ · /u.test(yok.yazi), `kaydı silinmiş: ${yok.yazi}`);
  ok(!/satir:|case-/.test(await text(p, `${TOP} [data-list]`)), "iç kod hiçbir satırda yok");
  await shot(p, "e13-gorevler");
  await p.setViewportSize({ width: 390, height: 844 });
  ok((await tasma(p, "[data-list]")) <= 1, `390 pikselde taşma yok (${await tasma(p, "[data-list]")})`);
  await shot(p, "e13-gorevler-dar");
  await p.setViewportSize({ width: 1366, height: 768 });
  await p.click(`${TOP} [data-go="${nilKey}"]`);
  await p.waitForFunction(sel => !document.querySelector(sel), MODAL);
  await p.waitForFunction(() => /Nil Er/.test(document.querySelector("table tr.selected")?.textContent || ""), null, { timeout: 8000 });
  ok(true, "Kayda Git: pencere kapandı, 'Nil Er' satırı seçili");
  await shot(p, "e13-kayda-git");
  await p.context().close();
});

const tabloAc = async () => {
  const p = await giris(genel, "admin", PASS);
  await p.waitForFunction(() => window.HOF?.data?.rows?.length === 4 && window.HOF.plans?.recordLabel, null, { timeout: 30000 });
  return p;
};
await step("E14 silme onayı Kayıt Adı'nı söyler", async () => {
  const p = await tabloAc();
  const row = p.locator("table tbody tr", { hasText: "Burak Koç" }).first();
  await row.locator("td").nth(1).hover();
  await p.waitForSelector(".hof-float-delete", { state: "visible" });
  await p.click(".hof-float-delete");
  await p.waitForSelector(`${TOP} .hof-modal-text`);
  const onay = await text(p, `${TOP} .hof-modal-text`);
  ok(onay.startsWith('"Lale Apartmanı 5" kaydı'), `onay: ${onay}`);
  await shot(p, "e14-onay");
  await p.click(`${TOP} [data-answer="no"]`);
  await p.context().close();
});
await step("E15 reddedilen belgenin adı bildirimde", async () => {
  const p = await tabloAc();
  await p.evaluate(key => window.HOF.revealRecord(key), "2026/12");
  await p.waitForFunction(() => /Ayşe Kara/.test(document.querySelector("table tr.selected")?.textContent || ""));
  await p.evaluate(() => window.HOF.documents.open());
  await p.waitForSelector(`${TOP} input[type=file]`, { state: "attached" });
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
  await p.setInputFiles(`${TOP} input[type=file]`, [{ name: "saglam.png", mimeType: "image/png", buffer: png }, { name: "bozuk-tapu.jpg", mimeType: "image/jpeg", buffer: Buffer.from("bu bir resim değil") }]);
  await p.waitForFunction(() => /bozuk|görünmüyor/.test(document.querySelector(".hof-toasts, #hof-toasts")?.textContent || document.body.textContent), null, { timeout: 10000 });
  await uyu(400);
  const bildirim = tek(await p.evaluate(() => [...document.querySelectorAll('[class*="toast"]')].map(node => node.textContent).join(" | ")));
  ok(/bozuk-tapu\.jpg: .*gibi görünmüyor/.test(bildirim), `bildirim: ${bildirim.slice(0, 200)}`);
  await shot(p, "e15-bildirim");
  const belgeler = await must("belgeler", api.get(`/api/workspace/cases/${encodeURIComponent("2026/12")}/documents`));
  const adlar = JSON.stringify(belgeler);
  ok(adlar.includes("saglam.png") && !adlar.includes("bozuk-tapu"), "sağlam olan eklendi, bozuk eklenmedi");
  await p.context().close();
});

// ---------- E9 ----------
await step("E9 Kasa, Cari, Taksitler ve Stok üst satırı 1366 ve 390 pikselde", async () => {
  const p = await giris(genel, "admin", PASS);
  const AC = { kasa: () => window.HOF.workspace.openCash(), cari: () => window.HOF.accounts.open(), taksit: () => window.HOF.plans.open(), stok: () => window.HOF.stock.open() };
  for (const [ad, ac] of Object.entries(AC)) {
    for (const [width, height] of [[1366, 768], [390, 844]]) {
      await p.setViewportSize({ width, height });
      await p.evaluate(ac);
      await p.waitForSelector(`${TOP} .hof-cash-add`);
      await uyu(500);
      const dugmeler = await p.$$eval(`${TOP} .hof-cash-add .hof-button`, list => list.filter(node => node.offsetParent).map(node => { const r = document.createRange(); r.selectNodeContents(node); return { ad: node.textContent.trim(), h: Math.round(node.getBoundingClientRect().height), satir: new Set([...r.getClientRects()].filter(b => b.width > 1).map(b => Math.round(b.top / 8))).size }; }));
      // Taksitler 390: süzgeç sekmeleri (Devam Eden … Tümü) pencereden 7 piksel taşar; bu satırla ilgisi yok (2.5.4'te de var).
      const fazla = await tasma(p, ".hof-cash-add", ad === "taksit");
      ok(dugmeler.every(item => item.satir <= 1) && new Set(dugmeler.map(item => item.h)).size <= 1 && fazla <= 1, `${ad} ${width}: ${dugmeler.map(item => `${item.ad} ${item.h}px`).join(", ")}; taşma ${fazla}`);
      await shot(p, `e9-${ad}-${width}`);
      await p.keyboard.press("Escape");
      await p.waitForFunction(sel => !document.querySelector(sel), MODAL);
    }
  }
  await p.context().close();
});

// ---------- WhatsApp ----------
await step("W1, W2, W4 elle gönderilen hazır metinler", async () => {
  const p = await giris(genel, "admin", PASS);
  await p.evaluate(ids => window.HOF.whatsapp.open({ kind: "message", selection: { ids } }), Object.values(cari));
  await p.waitForSelector(`${TOP} [data-template]`);
  const metin = async (sablon, ad) => {
    await p.selectOption(`${TOP} [data-template]`, { label: sablon });
    await p.click(`${TOP} tr[data-preview="${cari[ad]}"] td:nth-child(2)`);
    await p.waitForFunction(([sel, name]) => (document.querySelector(`${sel} .hof-wa-bubble`)?.textContent || "").includes(name), [TOP, ad]);
    return text(p, `${TOP} .hof-wa-bubble`);
  };
  const m1 = await metin("Gecikmiş Borç", "Borçlu Bir");
  ok(m1.startsWith("Sayın Borçlu Bir, güncel borcunuz ₺900,00. Bilginize sunarız."), `W1 gecikmesi yok: ${m1}`);
  await shot(p, "w1-gecikme-yok");
  const m2 = await metin("Gecikmiş Borç", "Gecikmiş İki");
  ok(m2.startsWith("Sayın Gecikmiş İki, 2 kalem (₺500,00) vadesi geçmiş ödemeniz bulunmaktadır. Güncel borcunuz ₺900,00."), `W1 gecikmiş: ${m2}`);
  const m3 = await metin("Ödeme Hatırlatma", "Borçlu Bir");
  ok(m3.endsWith("güncel borcunuz ₺900,00. Ödemeniz için teşekkür ederiz."), `W4 borçlu: ${m3}`);
  const m4 = await metin("Ödeme Hatırlatma", "Alacaklı Üç");
  ok(m4.endsWith("güncel alacağınız ₺1.250,00. Bilginize sunarız."), `W4 alacaklı: ${m4}`);
  await shot(p, "w4-alacakli");
  const m5 = await metin("Ödeme Hatırlatma", "Sıfır Dört");
  ok(m5.endsWith("güncel bakiyeniz ₺0,00. Bilginize sunarız."), `W2 / W4 sıfır: ${m5}`);
  await p.context().close();
});
await step("W3 durdurulan gönderimin nedeni", async () => {
  // Sunucunun iki durma cümlesi (lib/whatsapp/queue.mjs) ekrana yanıt olarak verilir; ekranın ön eki sınanır.
  const NEDEN = { a: "Durduruldu (Devir): yıl sonu devri uygulandı; gönderilmemiş kişilere gönderilmedi. Gerekirse yeni gönderim başlatın.", b: "Bu cari silindi." };
  const p = await giris(genel, "admin", PASS);
  const is = id => ({ id, kind: "statement", kindLabel: "Ekstre", state: "stopped", stateLabel: "Durduruldu", pauseReason: NEDEN[id], total: 1, counts: { stopped: 1 }, jobs: [{ id: `j-${id}`, state: "stopped", stateLabel: "Durduruldu", name: "Borçlu Bir", phone: "905001112233", reason: "" }], createdAt: new Date().toISOString(), actorName: "Yönetici", period: null });
  await p.route(/\/whatsapp\/batches(\?|\/|$)/, route => { const url = new URL(route.request().url()); const id = /batches\/(\w)$/.exec(url.pathname)?.[1]; return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, data: id ? is(id) : ["a", "b"].map(is) }) }); });
  const goster = async id => {
    await p.evaluate(() => { document.querySelector("#w3")?.remove(); const el = document.body.appendChild(Object.assign(document.createElement("div"), { id: "w3" })); el.style.cssText = "position:fixed;inset:20px;z-index:9999;background:#fff;overflow:auto;padding:16px"; window.HOF.whatsappApi.mount(el, { kind: "statement", selection: { ids: [] }, info: { configured: true, api: true, writable: true, canSend: true, templates: { statement: { usable: true } } } }); });
    await p.click("#w3 [data-wa-api-list]");
    await p.click(`#w3 [data-wa-api-open="${id}"]`);
    await p.waitForFunction(yazi => document.querySelector("#w3")?.textContent.includes(yazi), NEDEN[id]);
    return tek(await p.$$eval("#w3 p.is-warn", list => list.map(node => node.textContent).join(" | ")));
  };
  const a = await goster("a");
  ok(a === NEDEN.a, `devir: ${a}`);
  await shot(p, "w3-devir");
  const b = await goster("b");
  ok(b === "Durduruldu: Bu cari silindi.", `cari: ${b}`);
  await p.context().close();
});

// ---------- Yönetim: E11, E18, E19, E3 ----------
await step("E11 kayıtlı değer okunmadan Ofis Adı, Eksi Bakiye ve Ağ kaydedilemez", async () => {
  await must("ofis adı", api.put("/api/admin/office", { name: "Çınar Ofis" }));
  await must("eksi bakiye", api.put("/api/admin/negative-policy", { cash: "block" }));
  await must("ağ", api.put("/api/admin/network", { mode: "none", address: "", username: "", password: "", bypass: "" }));
  const ayarlar = async () => [(await must("sistem", api.get("/api/admin/system"))).officeName, (await must("eksi", api.get("/api/admin/negative-policy"))).cash, (await must("ağ", api.get("/api/admin/network"))).mode];
  const p = await giris(genel, "admin", PASS);
  const UC = /\/api\/admin\/(system|negative-policy|network)(\?.*)?$/;
  const FORM = ["#adm-office", "#adm-negative", "#adm-network"];
  const durum = () => p.$$eval(FORM.join(","), nodes => nodes.map(node => ({ kapali: node.querySelector("[type=submit]").disabled, yazi: node.querySelector("[data-okunan]")?.hidden === false ? node.querySelector("[data-okunan]").textContent.trim() : "" })));
  const yazma = [];
  p.on("request", request => request.method() === "PUT" && yazma.push(request.url()));
  let kapi;
  let birak = new Promise(resolve => (kapi = resolve));
  let bozuk = false;
  await p.route(UC, async route => {
    if (route.request().method() !== "GET") return route.continue();
    await birak;
    return bozuk ? route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ ok: false, error: "Sunucu işlemi tamamlayamadı." }) }) : route.continue();
  });
  await p.goto(`${genel.base}/admin.html#system`);
  await p.waitForSelector("#adm-office-save", { state: "visible" });
  await uyu(400);
  let d = await durum();
  ok(d.every(item => item.kapali && item.yazi === "Kayıtlı değer okunuyor…"), `değerler gecikirken: ${JSON.stringify(d)}`);
  for (const form of FORM) await p.click(`${form}-save`, { force: true }).catch(() => {});
  await p.focus("#adm-office-name");
  await p.keyboard.press("Enter");
  await uyu(400);
  ok(yazma.length === 0 && JSON.stringify(await ayarlar()) === JSON.stringify(["Çınar Ofis", "block", "none"]), `üç Kaydet'e ve Enter'a basıldı: istek ${yazma.length}, ayarlar ${JSON.stringify(await ayarlar())}`);
  await shot(p, "e11-okunuyor");
  bozuk = true;
  kapi();
  await p.waitForFunction(() => /okunamadı/.test(document.querySelector("#adm-office [data-okunan]")?.textContent || ""));
  await uyu(500);
  d = await durum();
  ok(d.every(item => item.kapali && item.yazi === "Kayıtlı değer okunamadı; sayfayı yenileyin."), `okuma 500: ${JSON.stringify(d)}`);
  await p.$eval("#adm-network", node => node.scrollIntoView({ block: "end" }));
  await shot(p, "e11-okunamadi");
  bozuk = false;
  await p.click('.adm-tabs [data-tab="users"]');
  await p.click('.adm-tabs [data-tab="system"]');
  await p.waitForFunction(() => !document.querySelector("#adm-office-save").disabled && !document.querySelector("#adm-negative-save").disabled && !document.querySelector("#adm-network-save").disabled);
  d = await durum();
  ok(d.every(item => !item.kapali && !item.yazi) && (await p.inputValue("#adm-office-name")) === "Çınar Ofis" && (await p.inputValue("#adm-negative-cash")) === "block", "sekme yeniden açılıp okununca düğmeler açık, kutular dolu, satır gizli");
  bozuk = true;
  await p.click('.adm-tabs [data-tab="users"]');
  await p.click('.adm-tabs [data-tab="system"]');
  await uyu(900);
  ok((await durum()).every(item => !item.kapali && !item.yazi), "bir kez okunduktan sonra düşen yenileme düğmeyi kapatmaz");
  bozuk = false;
  await p.evaluate(() => document.activeElement?.blur());
  await shot(p, "e11-acik");
  // Değer gelmeden kutuya tıklayan kullanıcı: ilk değer yine yazılır (düğme boş kutuyla açılmaz).
  birak = new Promise(resolve => (kapi = resolve));
  await p.reload({ waitUntil: "load" });
  await p.click("#adm-office-name");
  kapi();
  await p.waitForFunction(() => !document.querySelector("#adm-office-save").disabled);
  ok((await p.inputValue("#adm-office-name")) === "Çınar Ofis", "kutu seçiliyken de kayıtlı ad yazılır");
  await p.setViewportSize({ width: 390, height: 844 });
  await shot(p, "e11-dar");
  await p.context().close();
});

await step("E18 Eksi Bakiye Denetimi cümlesinde 'Kurumsal' yok", async () => {
  const p = await giris(genel, "admin", PASS);
  await p.goto(`${genel.base}/admin.html#system`);
  const cumle = await text(p, "#adm-negative");
  ok(/Banka hesapları ve kredi kartları için denetim/.test(cumle) && !/kurumsal/i.test(cumle), `cümle: ${/Banka hesapları[^.]*/.exec(cumle)?.[0].slice(0, 90)}`);
  await p.context().close();
});

await step("E19 yetki farkı: ekranda olmayan yetki kaldırılmış sayılmaz, eklenmişse korunur", async () => {
  const eski = await kisi("goclu", "Göç Kişisi", "personel", { add: ["cash.manage", "bank.statement", "bank.reconcile"], remove: [] });
  const p = await giris(genel, "admin", PASS);
  await p.goto(`${genel.base}/admin.html#users`);
  const yeni = async (username, name, kaldir = "") => {
    await p.click("#adm-new-user");
    await p.fill(`${TOP} input[name=name]`, name);
    await p.fill(`${TOP} input[name=username]`, username);
    await p.fill(`${TOP} input[name=password]`, KISI);
    await p.selectOption(`${TOP} select[name=role]`, "muhasebe");
    if (kaldir) {
      await p.$eval(`${TOP} [data-perm="${kaldir}"]`, node => { for (let el = node.parentElement; el; el = el.parentElement) if (el.tagName === "DETAILS") el.open = true; });
      await p.locator(`${TOP} [data-perm="${kaldir}"]`).evaluate(node => node.click());
    }
    await p.click(`${TOP} button[type=submit]`);
    await p.waitForFunction(ad => [...document.querySelectorAll("#adm-users tr")].some(tr => tr.textContent.includes(ad)), name);
    const list = await must("kullanıcılar", api.get("/api/admin/users"));
    const user = (list.users || list).find(item => item.username === username);
    return { grants: user.grants, satir: tek(await p.$eval(`#adm-users tr[data-id="${user.id}"] [data-perms]`, node => node.textContent)) };
  };
  const a = await yeni("muh1", "Muhasebe Bir");
  ok(a.grants.add.length === 0 && a.grants.remove.length === 0 && !/[−-]\d/.test(a.satir), `dokunmadan: ${JSON.stringify(a.grants)}; listede '${a.satir}'`);
  const b = await yeni("muh2", "Muhasebe İki", "stock.manage");
  ok(b.grants.add.length === 0 && JSON.stringify(b.grants.remove) === '["stock.manage"]', `bir kutu kaldırıldı: ${JSON.stringify(b.grants)}; listede '${b.satir}'`);
  await shot(p, "e19-liste");
  await p.click(`#adm-users tr[data-id="${eski.id}"] [data-perms]`);
  await p.waitForSelector(`[data-perm-for="${eski.id}"] [data-perm-save]`);
  await shot(p, "e19-panel");
  await Promise.all([p.waitForResponse(res => res.request().method() === "PATCH"), p.click(`[data-perm-for="${eski.id}"] [data-perm-save]`)]);
  const list = await must("kullanıcılar", api.get("/api/admin/users"));
  const son = (list.users || list).find(item => item.id === eski.id).grants;
  ok(JSON.stringify([...son.add].sort()) === JSON.stringify([...eski.grants.add].sort()) && son.remove.length === 0 && son.add.length === 3, `E19b dokunmadan kaydet: ${JSON.stringify(son)}`);
  await p.context().close();
});

// 2.5.5 kucuk-e2 F1: yetki paneli dokunulmadan kaydedilince kimse yetki kazanmaz ya da kaybetmez.
await step("F1 kutusu olmayan yetkinin çıkarılmış hâli de korunur; POS Geçişini Onaylama kutusu", async () => {
  const GIZLI = ["bank.statement", "bank.reconcile"];
  const ONAY = "/api/workspace/bank/pos/items/confirm";
  const kayit = async id => { const list = await must("kullanıcılar", api.get("/api/admin/users")); return (list.users || list).find(user => user.id === id); };
  const muh = await kisi("eskimuh", "Eski Muhasebe", "muhasebe", { add: [], remove: GIZLI });
  const once = await kayit(muh.id);
  // Onay bekleyen gerçek bir POS geçişi: 'Elle Onay' olan POS'ta 20 gün önceki kart tahsilatı.
  const gun = fark => new Date(Date.now() + fark * 86_400_000).toISOString().slice(0, 10);
  const hesap = await must("banka hesabı", api.post("/api/workspace/bank/accounts", { bankName: "Ziraat Bankası", name: "TL Vadesiz", kind: "demand", opening: { date: gun(-30), amount: "0" } }));
  await must("POS Kullan", api.put(`/api/workspace/bank/accounts/${hesap.id}`, { usePos: true }));
  await must("POS", api.post("/api/workspace/bank/pos", { name: "Mağaza POS", bankAccountId: hesap.id, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays: 2, installmentPayout: "monthly", provisionDays: 0, refundCommission: "none", validFrom: gun(-30), settleMode: "manual", rates: [{ installments: 1, rate: "2,5" }] }));
  await must("kart tahsilatı", api.post(`/api/workspace/accounts/${cari["Borçlu Bir"]}/entries`, { kind: "in", method: "card", amount: "100", date: gun(-20) }));
  const muhApi = await genel.istemci("eskimuh", KISI);
  const onayGor = async () => {
    const m = await giris(genel, "eskimuh", KISI);
    await m.evaluate(() => window.HOF.bank.open({ tab: "pos" }));
    await m.click(`${TOP} [data-pos-sub="awaiting"]`);
    await m.waitForFunction(sel => /Mağaza POS/.test(document.querySelector(`${sel} [data-pos-body]`)?.textContent || ""), TOP);
    return m;
  };
  const m1 = await onayGor();
  ok((await text(m1, `${TOP} .hof-pos-why`)) === "Onay için POS Geçişini Onaylama yetkisi gerekir." && !(await m1.$(`${TOP} [data-pos-act="confirm"]`)), `yetkisi olmayan: ${await text(m1, `${TOP} .hof-pos-why`)}`);
  await shot(m1, "f1-pos-yetkisiz");
  await m1.context().close();

  const p = await giris(genel, "admin", PASS);
  await p.goto(`${genel.base}/admin.html#users`);
  const ac = async id => {
    await p.click(`#adm-users tr[data-id="${id}"] [data-perms]`);
    await p.waitForSelector(`[data-perm-for="${id}"] [data-perm-save]`);
  };
  const kaydet = async id => {
    await Promise.all([p.waitForResponse(res => res.request().method() === "PATCH"), p.click(`[data-perm-for="${id}"] [data-perm-save]`)]);
    await p.waitForSelector(`[data-perm-for="${id}"]`, { state: "detached" });
  };
  await p.waitForSelector(`#adm-users tr[data-id="${muh.id}"] [data-perms]`);
  const hap = id => text(p, `#adm-users tr[data-id="${id}"] .adm-perm-diff`);
  ok((await hap(muh.id)) === "−1", `F1-2 listedeki hap: '${await hap(muh.id)}'`);
  await ac(muh.id);
  const KUTU = `[data-perm-for="${muh.id}"] [data-perm="bank.reconcile"]`;
  const kutu = await p.$eval(KUTU, node => ({ isaretli: node.checked, etiket: node.closest("label").querySelector(".adm-perm-tag").textContent, ad: node.closest("label").querySelector("b").textContent, aciklama: node.closest("label").querySelector("small").textContent })).catch(() => null);
  ok(kutu && !kutu.isaretli && kutu.etiket === "kaldırıldı" && kutu.ad === "POS Geçişini Onaylama", `F1-2 kutu: ${JSON.stringify(kutu)}`);
  const ozet = await text(p, `[data-perm-for="${muh.id}"] [data-summary]`);
  ok(ozet === "Rolden farklı: 1 kaldırıldı", `F1-2 panel özeti: ${ozet}`);
  if (kutu) await p.locator(KUTU).scrollIntoViewIfNeeded();
  await shot(p, "f1-panel");
  await p.setViewportSize({ width: 390, height: 844 });
  if (kutu) await p.locator(KUTU).scrollIntoViewIfNeeded();
  await shot(p, "f1-panel-dar");
  await p.setViewportSize({ width: 1366, height: 768 });
  await kaydet(muh.id);
  const sonra = await kayit(muh.id);
  ok(JSON.stringify(sonra.grants) === JSON.stringify(once.grants) && sonra.grants.remove.length === 2 && JSON.stringify(sonra.permissions) === JSON.stringify(once.permissions), `F1-1 dokunmadan kaydet: ${JSON.stringify(sonra.grants)}, etkin ${once.permissions.length} → ${sonra.permissions.length}`);
  const red = await muhApi.post(ONAY, {});
  ok(red.status === 403, `F1-1 onay ucu ${red.status}`);
  await shot(p, "f1-kaydedildi");
  if (kutu) {
    await ac(muh.id);
    await p.click(KUTU);
    await kaydet(muh.id);
  }
  const acik = await kayit(muh.id);
  const kapi = await muhApi.post(ONAY, {});
  ok(JSON.stringify(acik.grants) === '{"add":[],"remove":["bank.statement"]}' && ![401, 403].includes(kapi.status), `F1-3 kutu işaretlenince: ${JSON.stringify(acik.grants)}, onay ucu ${kapi.status}`);
  ok((await hap(muh.id)) === "", `F1-3 kutusu olmayan fark hapta sayılmaz: '${await hap(muh.id)}'`);

  // F1-4 yeni kullanıcı, dokunmadan.
  await p.click("#adm-new-user");
  await p.fill(`${TOP} input[name=name]`, "Yeni Muhasebe");
  await p.fill(`${TOP} input[name=username]`, "yenimuh");
  await p.fill(`${TOP} input[name=password]`, KISI);
  await p.selectOption(`${TOP} select[name=role]`, "muhasebe");
  await p.uncheck(`${TOP} input[name=mustChangePassword]`);
  await p.click(`${TOP} button[type=submit]`);
  await p.waitForFunction(() => /Yeni Muhasebe/.test(document.querySelector("#adm-users").textContent));
  const list = await must("kullanıcılar", api.get("/api/admin/users"));
  const yeni = (list.users || list).find(user => user.username === "yenimuh");
  const yeniKapi = await (await genel.istemci("yenimuh", KISI)).post(ONAY, {});
  ok(JSON.stringify(yeni.grants) === '{"add":[],"remove":[]}' && ![401, 403].includes(yeniKapi.status), `F1-4 yeni kullanıcı: ${JSON.stringify(yeni.grants)}, onay ucu ${yeniKapi.status}`);
  ok((await hap(yeni.id)) === "", "F1-4 hapta fark yok");

  // F1-5 kutusu olan + olmayan eklenmişler.
  const EKLI = ["cash.manage", ...GIZLI];
  const ekli = await kisi("eklikisi", "Ekli Kişi", "personel", { add: EKLI, remove: [] });
  await p.reload({ waitUntil: "load" });
  await p.waitForSelector(`#adm-users tr[data-id="${ekli.id}"] [data-perms]`);
  const ekliHap = await hap(ekli.id);
  await ac(ekli.id);
  await kaydet(ekli.id);
  const ekliSon = (await kayit(ekli.id)).grants;
  ok(JSON.stringify([...ekliSon.add].sort()) === JSON.stringify([...EKLI].sort()) && ekliSon.remove.length === 0, `F1-5 eklenmişler: ${JSON.stringify(ekliSon)}; hap '${ekliHap}'`);

  // F1-6 özel rol.
  const rol = await must("rol", api.post("/api/admin/roles", { name: "Onaycı", description: "", permissions: ["bank.reconcile"] }));
  const rolYetki = async () => (await must("roller", api.get("/api/admin/roles"))).custom.find(item => item.key === rol.id).permissions;
  const rolOnce = await rolYetki();
  await p.reload({ waitUntil: "load" });
  await p.click(`#adm-role-list [data-role="${rol.id}"] [data-role-edit]`);
  await p.waitForSelector(`${TOP} [data-grid] [data-perm]`);
  const isaretli = await p.$$eval(`${TOP} [data-grid] [data-perm]:checked`, nodes => nodes.map(node => node.dataset.perm));
  await shot(p, "f1-rol");
  await Promise.all([p.waitForResponse(res => res.request().method() === "PATCH"), p.click(`${TOP} button[type=submit]`)]);
  await uyu(300);
  ok(JSON.stringify(await rolYetki()) === JSON.stringify(rolOnce) && rolOnce.includes("bank.reconcile"), `F1-6 rolün yetkileri: ${JSON.stringify(await rolYetki())}`);
  ok(isaretli.includes("bank.reconcile"), `F1-6 rol penceresinde işaretli: ${JSON.stringify(isaretli)}`);
  await p.context().close();

  // Yetkisi açılan kişi geçişi ekrandan onaylar.
  if (![401, 403].includes(kapi.status)) {
    const m2 = await onayGor();
    ok(Boolean(await m2.$(`${TOP} [data-pos-act="confirm"]`)), "yetki verilince Onayla düğmesi görünür");
    await shot(m2, "f1-pos-yetkili");
    await m2.click(`${TOP} [data-pos-act="confirm"]`);
    await m2.waitForSelector(`${TOP} input[name=netAmount]`);
    await shot(m2, "f1-pos-onay");
    await m2.click(`${TOP} button[type=submit]`);
    await m2.waitForFunction(() => /Onay bekleyen geçiş yok/.test(document.querySelector("[data-pos-body]")?.textContent || ""));
    const bakiye = (await must("hesap", api.get(`/api/workspace/bank/accounts/${hesap.id}`))).balanceMinor;
    ok(bakiye === 9750, `onaylanan net bankaya geçti: ${bakiye / 100} (100 − %2,5)`);
    await m2.context().close();
  }
});

await step("E3 Yönetim'de 'Şirket Bakımda' penceresinin Nereye düğmesi", async () => {
  const iki = (await must("002", api.post("/api/companies", { name: "Yeni İkinci" }))).company;
  await must("seçili 001", api.post("/api/companies/select", { id: ONE }));
  const p = await giris(genel, "admin", PASS);
  await p.goto(`${genel.base}/admin.html?sirket=${iki.id}#system`);
  await p.waitForFunction(() => !document.querySelector("#adm-company")?.hidden);
  await p.evaluate(() => window.HOF.emit("devir-maintenance", { error: "Şirket bakımda", ileti: { baslik: "Şirket Bakımda", neOldu: "Yıl sonu devri sürüyor", neden: "Kayıt yarım kalmasın", neYapmali: ["Devrin bitmesini bekleyin"], nereye: { ekran: "Yönetim › Yıl Sonu Devri", hedef: "devir:wizard" } } }));
  await p.waitForSelector(`${TOP} [data-devir-bakim] [data-devir-git]`);
  await shot(p, "e3-bakim");
  const adres = p.url();
  const sekmeler = [];
  p.context().on("page", item => sekmeler.push(item));
  await p.click(`${TOP} [data-devir-bakim] [data-devir-git]`);
  await uyu(2500);
  ok(sekmeler.length === 1, `yeni sekme sayısı ${sekmeler.length}`);
  if (sekmeler[0]) {
    await sekmeler[0].waitForFunction(() => /Şirket:/.test(document.querySelector("#adm-company")?.textContent || ""), null, { timeout: 20000 });
    ok(new URL(sekmeler[0].url()).hash === "#devir" && /Şirket: 002/.test(await text(sekmeler[0], "#adm-company")), `yeni sekme: ${new URL(sekmeler[0].url()).pathname}${new URL(sekmeler[0].url()).hash}, ${await text(sekmeler[0], "#adm-company")}`);
    await shot(sekmeler[0], "e3-yeni-sekme");
  }
  ok(p.url() === adres && Boolean(await p.$(`${MODAL} [data-devir-bakim]`)), "eski sayfa Sistem'de, pencere açık");
  await p.context().close();
});

// ---------- E10 ----------
await step("E10 dokunulmamış not kutusu not olarak yazılmaz", async () => {
  const matrix = [["Dosya No", "Müvekkil", "AÇIKLAMA"], ["2026/21", "Ece Koç", "kapatıldı"], ["2026/22", "Can Aksoy", "arandı"]];
  const staged = await must("yükleme", api.post("/api/workspace/dataset/stage", { kind: "excel", fileName: "not.xlsx", sheets: [{ name: "Takip", matrix }] }));
  await must("onay", api.post("/api/workspace/dataset/commit", { stageId: staged.stageId, mode: "replace", confirm: true }));
  const { sector } = await must("sektör", api.post("/api/workspace/sectors/custom", { name: "Takip Masası", record: "dosya", modules: { tahsilat: true, haciz: true } }));
  await must("sektör uygula", api.post("/api/workspace/insight/sector", { sectorId: sector.id, source: "manual" }));
  const notlar = () => genel.app.store.all("SELECT case_key, note FROM case_notes ORDER BY case_key").map(row => ({ ...row }));
  const p = await giris(genel, "admin", PASS, { height: 960 });
  const KUTU = ".note-section textarea";
  const sec = async no => {
    await p.waitForFunction(key => window.HOF?.data?.rows?.some(row => row.__hofKey === key), no, { timeout: 30000 });
    await p.evaluate(key => window.HOF.revealRecord(key), no);
    await p.waitForSelector(KUTU);
    await uyu(400);
  };
  const kaydet = async () => {
    await p.locator(KUTU).scrollIntoViewIfNeeded();
    await p.click(".note-section .save-note");
    await uyu(900);
  };
  await sec("2026/21");
  ok((await p.inputValue(KUTU)) === "kapatıldı", "ön koşul: kutu tablodaki açıklamayı gösterir");
  await kaydet();
  ok(notlar().length === 0, `dokunmadan Notu Kaydet: ${JSON.stringify(notlar())}`);
  await shot(p, "e10-dokunmadan");
  await must("açıklama", api.post("/api/workspace/overrides", { caseKey: "2026/21", field: "AÇIKLAMA", value: "yeniden açıldı" }));
  await p.reload({ waitUntil: "load" });
  await sec("2026/21");
  ok((await p.inputValue(KUTU)) === "yeniden açıldı", `kutuda: ${await p.inputValue(KUTU)}`);
  await p.fill(KUTU, "Evraklar kasada");
  await kaydet();
  ok(JSON.stringify(notlar()) === JSON.stringify([{ case_key: "2026/21", note: "Evraklar kasada" }]), `yazılan not: ${JSON.stringify(notlar())}`);
  await kaydet();
  ok(notlar()[0]?.note === "Evraklar kasada", "kayıtlı not dokunmadan aynı");
  await p.fill(KUTU, "");
  await kaydet();
  ok((notlar()[0]?.note || "") === "", `silinince: ${JSON.stringify(notlar())}`);
  await p.context().close();
});

// ---------- kucuk-e2 F4: aynı Dosya No iki sayfada ----------
await step("F4 Kayda Git yalnız kayıt kesin aynıysa: tek sayfa, iki sayfa, okunamayan sayfa listesi", async () => {
  const s = await sunucu("f4");
  const yukle = async (name, matrix, mode) => {
    const staged = await must(name, s.api.post("/api/workspace/dataset/stage", { kind: "excel", fileName: `${name}.xlsx`, sheets: [{ name, matrix }] }));
    await must(`${name} onayı`, s.api.post("/api/workspace/dataset/commit", { stageId: staged.stageId, mode, name, confirm: true }));
  };
  await yukle("Dosyalar", [["Dosya No", "Müvekkil", "Durum"], ["2026/12", "Nil Er", "Açık"], ["", "Veli Dosyasız", "Açık"]], "replace");
  const admin = await must("ben", s.api.get("/api/auth/me"));
  const rows = (await s.api.get(`/api/trpc/sheets.getRows?input=${encodeURIComponent(JSON.stringify({ json: {} }))}`)).data.result.data.json.rows;
  const veliKey = rows.find(row => row["Müvekkil"] === "Veli Dosyasız").__hofKey;
  for (const [title, caseKey] of [["Numaralı", "2026/12"], ["Dosyasız", veliKey]]) await must(title, s.api.post("/api/workspace/tasks", { title, caseKey, assigneeId: admin.id, priority: "normal" }));
  const p = await giris(s, "admin", PASS);
  const hazir = kisi => p.waitForFunction(ad => window.HOF?.data?.rows?.some(row => row["Müvekkil"] === ad) && window.HOF.plans?.recordLabel, kisi, { timeout: 30000 });
  // 2.5.7 1.8: görev sayfasını saklar; "eski" = 2.5.6 ve öncesinde yazılmış, sayfası boş görev (kural aynen).
  const eski = async is => { s.app.store.run("CREATE TEMP TABLE gorev_yer AS SELECT id, case_source, case_tab FROM tasks"); s.app.store.run("UPDATE tasks SET case_source = '', case_tab = ''"); try { return await is(); } finally { s.app.store.run("UPDATE tasks SET case_source = (SELECT y.case_source FROM gorev_yer y WHERE y.id = tasks.id), case_tab = (SELECT y.case_tab FROM gorev_yer y WHERE y.id = tasks.id)"); s.app.store.run("DROP TABLE gorev_yer"); } };
  const satir = baslik => p.$$eval(`${TOP} [data-list] article`, (nodes, ad) => { const node = nodes.find(item => item.querySelector("b").textContent.trim() === ad); return { yazi: node.querySelector("small").textContent.replace(/\s+/g, " ").trim(), git: Boolean(node.querySelector("[data-go]")) }; }, baslik);
  const gorevler = async () => {
    await p.evaluate(() => { window.HOF.workspace.openTasks("mine"); });
    await p.waitForSelector(`${TOP} [data-list] article`);
    return [await satir("Numaralı"), await satir("Dosyasız")];
  };
  const kart = async key => {
    await p.click(`${TOP} [data-go="${key}"]`);
    await p.waitForFunction(sel => !document.querySelector(sel), MODAL);
    await p.waitForSelector("table tr.selected", { timeout: 8000 });
    return text(p, "table tr.selected");
  };
  const kapat = async () => { await p.keyboard.press("Escape"); await p.waitForFunction(sel => !document.querySelector(sel), MODAL); };
  await hazir("Nil Er");
  let [no, veli] = await gorevler();
  ok(no.git && / 2026\/12 /.test(no.yazi) && veli.git, `F4-1 tek sayfa: ${JSON.stringify(no)}`);
  await shot(p, "f4-tek-sayfa");
  const acilan = await kart("2026/12");
  ok(/Nil Er/.test(acilan), `F4-1 açılan kart: ${acilan.slice(0, 60)}`);

  // Sayfa listesi gecikirse beklenir; okunamazsa 'tek' sayılmaz.
  const LISTE = /\/api\/workspace\/sessions(\?|$)/;
  await p.route(LISTE, async route => { await uyu(2500); await route.continue().catch(() => {}); });
  await p.reload({ waitUntil: "load" });
  await hazir("Nil Er");
  [no] = await gorevler();
  ok(no.git, "liste henüz okunmamışken okunması beklenir, düğme çizilir");
  await kapat();
  await p.unroute(LISTE);
  await p.route(LISTE, route => route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ ok: false, error: "Sunucu işlemi tamamlayamadı." }) }));
  await p.reload({ waitUntil: "load" });
  await hazir("Nil Er");
  [no] = await eski(gorevler);
  ok(!no.git && / 2026\/12 /.test(no.yazi), `F4-4 sayfa listesi 500, eski görev: pencere açık, düğme yok: ${no.yazi}`);
  await shot(p, "f4-liste-500");
  await kapat();
  [no] = await gorevler();
  ok(no.git, "F4-4 sayfası yazılı görev açık sayfadaysa sayfa listesine bakmaz, düğme çizilir");
  await p.unroute(LISTE);

  // İkinci sayfada aynı Dosya No başka kişinin.
  await yukle("Rehber", [["Dosya No", "Müvekkil", "Durum"], ["2026/12", "Mehmet Başka", "Açık"], ["2026/40", "Lale Uz", "Açık"]], "session");
  await p.reload({ waitUntil: "load" });
  await hazir("Mehmet Başka");
  [no] = await eski(gorevler);
  ok(!no.git && / 2026\/12 /.test(no.yazi), `F4-2 iki sayfa, Rehber açık, eski görev: ${no.yazi}; düğme ${no.git}`);
  await kapat();
  [no] = await gorevler();
  ok(no.git, `F4-6 iki sayfa, Rehber açık: Nil'in görevinde düğme var: ${no.yazi}`);
  await shot(p, "f4-iki-sayfa");
  await Promise.all([p.waitForEvent("load"), p.click(`${TOP} [data-go="2026/12"]`)]);
  await hazir("Nil Er");
  await p.waitForFunction(() => /Nil Er/.test(document.querySelector("table tr.selected")?.textContent || ""), null, { timeout: 15000 }).catch(() => {});
  ok(/Nil Er/.test(await text(p, "table tr.selected")), "F4-6 Kayda Git görevin sayfasına geçer ve Nil Er'i açar, Mehmet Başka'yı değil");
  [no, veli] = await gorevler();
  ok(no.git && veli.git && / Veli Dosyasız /.test(veli.yazi), `F4-3 iki sayfa, Dosyalar açık: numaralı ${no.git}, dosyasız ${JSON.stringify(veli)}`);
  await p.setViewportSize({ width: 390, height: 844 });
  await shot(p, "f4-iki-sayfa-dar");
  await p.setViewportSize({ width: 1366, height: 768 });
  const veliKart = await kart(veliKey);
  ok(/Veli Dosyasız/.test(veliKart), `F4-3 açılan kart: ${veliKart.slice(0, 60)}`);

  // Rehber'de Mehmet'e verilen görev, sayfası silinince başka kişiyi açmaz; düğmenin yerinde nedeni yazar.
  const rehber = (await must("sayfalar", s.api.get("/api/workspace/sessions"))).sessions.find(item => item.name === "Rehber").key;
  await must("Rehber'e geç", s.api.post("/api/workspace/sessions/select", { key: rehber }));
  await must("Mehmet'in görevi", s.api.post("/api/workspace/tasks", { title: "Numaralı 2", caseKey: "2026/12", assigneeId: admin.id, priority: "normal" }));
  await must("Rehber silinir", s.api.post("/api/workspace/sessions/delete", { key: rehber, confirm: true }));
  await p.reload({ waitUntil: "load" });
  await hazir("Nil Er");
  await gorevler();
  const silinmis = await satir("Numaralı 2");
  ok(!silinmis.git && /2026\/12 · sayfası silinmiş/.test(silinmis.yazi), `F4-7 silinmiş sayfanın görevi: ${JSON.stringify(silinmis)}`);
  await shot(p, "f4-sayfa-silinmis");
  await p.context().close();
  await s.app.close();
});
await step("F4 tek sayfa, çok sekmeli Excel: iki sekmede geçen Dosya No'da Kayda Git yok, tek sekmedekinde var", async () => {
  const s = await sunucu("f4s");
  const sheets = [
    { name: "Dosyalar", matrix: [["Dosya No", "Müvekkil", "Durum"], ["2026/12", "Nil Er", "Açık"], ["2026/40", "Lale Uz", "Açık"]] },
    { name: "Arşiv", matrix: [["Dosya No", "Müvekkil", "Durum"], ["2026/12", "Mehmet Başka", "Kapalı"], ["2026/41", "Can Ak", "Kapalı"]] },
  ];
  const staged = await must("çok sekmeli", s.api.post("/api/workspace/dataset/stage", { kind: "excel", fileName: "cok.xlsx", sheets }));
  await must("onay", s.api.post("/api/workspace/dataset/commit", { stageId: staged.stageId, mode: "replace", confirm: true }));
  const admin = await must("ben", s.api.get("/api/auth/me"));
  // Sekmesi yazılmamış görev (eski sayfa ya da mobil): iki sekmede geçen numaranın hangisi olduğu bilinmez, düğme çizilmez; sekmesi yazılanda çizilir ve o sekmeyi açar.
  await must("sekmeli", s.api.post("/api/workspace/tasks", { title: "Görev Mehmet", caseKey: "2026/12", caseTab: "Arşiv", assigneeId: admin.id, priority: "normal" }));
  for (const caseKey of ["2026/12", "2026/40", "2026/41"]) await must(caseKey, s.api.post("/api/workspace/tasks", { title: `Görev ${caseKey}`, caseKey, assigneeId: admin.id, priority: "normal" }));
  const p = await giris(s, "admin", PASS);
  await p.waitForFunction(() => window.HOF?.data?.rows?.filter(row => row.__hofKey === "2026/12").length === 2 && window.HOF.plans?.recordLabel, null, { timeout: 30000 });
  await p.evaluate(() => { window.HOF.workspace.openTasks("mine"); });
  await p.waitForSelector(`${TOP} [data-list] article`);
  const dugmeler = await p.$$eval(`${TOP} [data-list] article`, nodes => Object.fromEntries(nodes.map(node => [node.querySelector("b").textContent.trim(), Boolean(node.querySelector("[data-go]"))])));
  ok(JSON.stringify([dugmeler["Görev 2026/12"], dugmeler["Görev 2026/40"], dugmeler["Görev 2026/41"]]) === "[false,true,true]" && dugmeler["Görev Mehmet"], `F4-5 ${JSON.stringify(dugmeler)}`);
  await shot(p, "f4-iki-sekme");
  // Program açılışta ilk sekmenin ilk kaydını seçili getirir: seçili satır tıklamadan önce de vardır, aranan kişi beklenir.
  const once = await text(p, "table tr.selected");
  await p.click(`${TOP} [data-go="2026/41"]`);
  await p.waitForFunction(() => /Can Ak/.test(document.querySelector("table tr.selected")?.textContent || ""), null, { timeout: 8000 }).catch(() => {});
  const secili = await text(p, "table tr.selected");
  ok(!/Can Ak/.test(once) && /Can Ak/.test(secili), `F4-5 tek sekmedeki kayıt açılır: önce '${once}', sonra '${secili}'`);
  await p.evaluate(() => { window.HOF.workspace.openTasks("mine"); });
  await p.click(`${TOP} [data-go="2026/12"]`);
  await p.waitForFunction(() => /Mehmet Başka/.test(document.querySelector("table tr.selected")?.textContent || ""), null, { timeout: 8000 }).catch(() => {});
  ok(/Mehmet Başka/.test(await text(p, "table tr.selected")), "F4-8 görevin sekmesindeki kişi açılır, öbür sekmedeki değil");
  await p.context().close();
  await s.app.close();
});

// ---------- kucuk-e2 F5: iki bilgisayarda aynı kart ----------
await step("F5 kutusuna dokunmadan Notu Kaydet, öbür bilgisayarın notunu ezmez", async () => {
  const s = await sunucu("f5");
  const staged = await must("yükleme", s.api.post("/api/workspace/dataset/stage", { kind: "excel", fileName: "not.xlsx", sheets: [{ name: "Takip", matrix: [["Dosya No", "Müvekkil", "AÇIKLAMA"], ["2026/21", "Ece Koç", "kapatıldı"], ["2026/22", "Can Aksoy", "arandı"]] }] }));
  await must("onay", s.api.post("/api/workspace/dataset/commit", { stageId: staged.stageId, mode: "replace", confirm: true }));
  const { sector } = await must("sektör", s.api.post("/api/workspace/sectors/custom", { name: "Takip Masası", record: "dosya", modules: { tahsilat: true, haciz: true } }));
  await must("sektör uygula", s.api.post("/api/workspace/insight/sector", { sectorId: sector.id, source: "manual" }));
  await must("Ayşe", s.api.post("/api/admin/users", { username: "ayse", name: "Ayşe Not", role: "personel", password: KISI, mustChangePassword: false }));
  const not = () => s.app.store.all("SELECT note FROM case_notes").map(row => row.note).join(" | ");
  const KUTU = ".note-section textarea";
  const kartAc = async q => {
    await q.waitForFunction(() => window.HOF?.data?.rows?.some(row => row.__hofKey === "2026/21"), null, { timeout: 30000 });
    await q.evaluate(() => window.HOF.revealRecord("2026/21"));
    await q.waitForSelector(KUTU);
    await uyu(400);
  };
  const kaydet = async q => {
    await q.locator(KUTU).scrollIntoViewIfNeeded();
    await q.click(".note-section .save-note");
    await uyu(900);
    return tek(await q.evaluate(() => [...document.querySelectorAll("[data-sonner-toast], .hof-toast")].map(node => node.textContent).join(" | ")));
  };
  const a = await giris(s, "admin", PASS, { height: 960 });
  await kartAc(a);
  const b = await giris(s, "ayse", KISI, { height: 960 });
  await kartAc(b);
  ok((await a.inputValue(KUTU)) === "kapatıldı" && (await b.inputValue(KUTU)) === "kapatıldı", "ön koşul: iki oturumda da kutu tablodaki açıklamayı gösterir");
  await a.fill(KUTU, "Not A");
  const yazildi = await kaydet(a);
  ok(not() === "Not A" && /Görüşme notu kaydedildi/.test(yazildi), `ön koşul: birincinin notu ${not()} · ${yazildi}`);
  const bildirim = await kaydet(b);
  ok(not() === "Not A", `F5-1 öbürü dokunmadan kaydetti; kayıtlı not: ${not()}`);
  ok(/Not değişmedi/.test(bildirim), `F5-1 bildirim: ${bildirim}`);
  await shot(b, "f5-degismedi");
  for (const q of [a, b]) {
    await q.reload({ waitUntil: "load" });
    await kartAc(q);
  }
  ok((await a.inputValue(KUTU)) === "Not A" && (await b.inputValue(KUTU)) === "Not A", "F5-2 ön koşul: ikisi de 'Not A'yı görür");
  await a.fill(KUTU, "Not B");
  await kaydet(a);
  await kaydet(b);
  ok(not() === "Not B", `F5-2 öbürü dokunmadan kaydetti; kayıtlı not: ${not()}`);
  // Öbürü "Not B"yi görmeden yazınca sorulur (S-255-42; önceden sessizce üstüne yazılırdı, bak F5-9).
  const DEGISTI = ".hof-modal-backdrop.is-visible:has-text('Bu Kaydın Notu Değişti')";
  const birlikte = async q => {
    const cikti = await q.waitForSelector(DEGISTI, { timeout: 8000 }).then(() => true, () => false);
    if (cikti) await q.click(`${DEGISTI} [data-answer="yes"]`);
    await uyu(900);
    return cikti;
  };
  await b.fill(KUTU, "Not C");
  await b.click("button:has-text('Notu Kaydet')");
  ok((await birlikte(b)) && not() === "Not B\nNot C", `F5-2 öbürü yazınca sorulur, ikisi birlikte kaydedilir: ${JSON.stringify(not())}`);

  // F5-3: bağlantı kesikken kaydedilemeyen not, bağlantı gelince aynı kutuda yeniden basınca yazılır. (1) arada eşitleme dönmez, (2) döner ve tarayıcıya merkezdeki eski notu geri yazar.
  const NOTLAR = /\/api\/workspace\/case-notes/;
  const surum = () => s.app.store.get("SELECT version AS n FROM case_notes").n;
  for (const [metin, esitle] of [["Müvekkil 5.000 TL ödeyecek", false], ["Müvekkil 6.000 TL ödeyecek", true]]) {
    const onceki = not();
    await b.route(NOTLAR, route => route.abort());
    await b.waitForFunction(() => !document.querySelector(".hof-toast"), null, { timeout: 20000 });
    await b.fill(KUTU, metin);
    const kesikken = await kaydet(b);
    ok(not() === onceki && /Not merkezi sunucuya kaydedilemedi/.test(kesikken) && !/kaydedildi/.test(kesikken), `F5-3 bağlantı kesik, not yazılmadı (${not()}); yalnız kaydedilemediği söylenir: ${kesikken.slice(0, 160)}`);
    await b.unroute(NOTLAR);
    // Eşitleme merkezdeki eski notu tarayıcıya geri yazar (setItem'ı izleyen köprüye değmeden).
    if (esitle) await b.evaluate(([key, eski]) => { const map = JSON.parse(localStorage.getItem("hukuk-ofisi-notlar") || "{}"); map[key] = eski; localStorage["hukuk-ofisi-notlar"] = JSON.stringify(map); }, ["2026/21", onceki]);
    ok((await b.inputValue(KUTU)) === metin, "F5-3 yazılan kutuda durur");
    await kaydet(b);
    ok(not() === metin, `F5-3 ${esitle ? "eşitlemeden sonra " : ""}yeniden basınca yazıldı: ${not()}`);
    const n = surum();
    const son = await kaydet(b);
    ok(/Not değişmedi/.test(son) && surum() === n, `F5-3 yazıldıktan sonra bir daha basmak kayıt doğurmaz: ${son.slice(0, 80)}`);
  }

  // F5-4: kesikken gidemeyen yazıdan sonra kaydın notunu başkası yazar (dk-gunluk-2 B4). Kutusunda başkasının notu duran kişi dokunmadan basınca da, kendi gidemeyen yazısı duran kişi basınca da o not ezilmez.
  const kesik = async (q, metin) => {
    await q.route(NOTLAR, route => route.abort());
    await q.fill(KUTU, metin);
    await kaydet(q);
    await q.unroute(NOTLAR);
  };
  const oncekiYaz = async (q, metin) => {
    await tarayicida(q, not()); // yazan, merkezdeki son notu görerek yazar (görmeden yazan F5-9'da)
    await baskaKayit(q);
    await q.fill(KUTU, metin);
    await kaydet(q);
    ok(not() === metin, `F5-4 ön koşul: ${metin} yazıldı (${not()})`);
  };
  const baskaKayit = async q => {
    await q.evaluate(() => window.HOF.revealRecord("2026/22"));
    await uyu(400);
    await kartAc(q);
  };
  const tarayicida = (q, metin) => q.waitForFunction(([key, beklenen]) => JSON.parse(localStorage.getItem("hukuk-ofisi-notlar") || "{}")[key] === beklenen, ["2026/21", metin], { timeout: 20000 }).catch(async () => { throw new Error(`tarayıcıya "${metin}" gelmedi: ${await q.evaluate(() => localStorage.getItem("hukuk-ofisi-notlar"))}`); });
  await kesik(b, "Ayşe kesikken");
  await oncekiYaz(a, "Veli 2");
  await tarayicida(b, "Veli 2");
  const uyari = await kaydet(b);
  ok(not() === "Veli 2" && /Notunuz kaydedilmedi/.test(uyari) && /son nota ekleyin/.test(uyari), `F5-4 kutuda gidemeyen yazı, not başkasınca değişmiş: ezilmez, söylenir (${not()} · ${uyari.slice(0, 160)})`);
  await shot(b, "f5-baskasi-yazdi");
  await baskaKayit(b);
  ok((await b.inputValue(KUTU)) === "Veli 2", `F5-4 kayıt yeniden açılınca son not görünür: ${await b.inputValue(KUTU)}`);
  await oncekiYaz(a, "Veli 3: ödeme 5 Ocak'ta");
  await tarayicida(b, "Veli 3: ödeme 5 Ocak'ta");
  const sessiz = await kaydet(b);
  ok(not() === "Veli 3: ödeme 5 Ocak'ta" && /Not değişmedi/.test(sessiz), `F5-4 kutuya dokunmadan basınca başkasının notu durur: ${not()} · ${sessiz.slice(0, 80)}`);
  // F5-5: aynı tarayıcının iki sekmesi.
  const sekme = await b.context().newPage();
  await sekme.goto(b.url(), { waitUntil: "load" });
  await baskaKayit(b);
  await kesik(b, "Sekme bir kesikken");
  await kartAc(sekme);
  await sekme.fill(KUTU, "Sekme iki");
  await kaydet(sekme);
  ok(not() === "Sekme iki", `F5-5 ön koşul: ikinci sekme yazdı (${not()})`);
  await kaydet(b);
  ok(not() === "Sekme iki", `F5-5 birinci sekme dokunmadan basınca ikinci sekmenin notu durur: ${not()}`);

  // F5-6 (dk-gunluk-3 B3): birinci sekmenin gidemeyen yazısı tarayıcıda durur; ikinci sekmede AYNI yazı yazılıp basılınca da merkeze gider ("kaydedildi" ancak ondan sonra).
  const sakin = async q => {
    await q.evaluate(() => document.querySelectorAll(".hof-toast-close").forEach(button => button.click())); // uzun uyarı kapatılana kadar durur
    await q.waitForFunction(() => !document.querySelector(".hof-toast"), null, { timeout: 20000 });
  };
  const ikisiDe = async metin => {
    await oncekiYaz(a, metin);
    for (const q of [b, sekme]) {
      await tarayicida(q, metin);
      await baskaKayit(q);
      ok((await q.inputValue(KUTU)) === metin, `F5-6 ön koşul: kutuda ${metin}`);
      await sakin(q);
    }
  };
  await ikisiDe("Merkez 6");
  await kesik(b, "Ödeme 5 Ocak");
  await sekme.fill(KUTU, "Ödeme 5 Ocak");
  const ayniYazi = await kaydet(sekme);
  ok(not() === "Ödeme 5 Ocak" && /Görüşme notu kaydedildi/.test(ayniYazi), `F5-6 ikinci sekmede aynı yazı merkeze gitti: ${not()} · ${ayniYazi}`);

  // F5-7, F5-8 (dk-gunluk-3 B4): iki basış yoldayken (X, sonra Y) Y düşer; X de düşer ya da ulaşır. Sonucu son basış söyler; Y yeniden basınca gider.
  for (const [no, xUlasir] of [["F5-7", false], ["F5-8", true]]) {
    await ikisiDe(`Merkez ${no}`);
    const yolda = [];
    await b.route(NOTLAR, route => (route.request().method() === "PUT" ? void yolda.push(route) : route.continue()));
    await b.fill(KUTU, `${no} X`);
    await kaydet(b);
    await b.fill(KUTU, `${no} Y`);
    await kaydet(b);
    ok(yolda.length === 2, `${no} ön koşul: yolda iki istek (${yolda.length})`);
    await yolda[1].abort();
    await uyu(300);
    await (xUlasir ? yolda[0].continue() : yolda[0].abort());
    await uyu(700);
    const sonuc = tek(await b.evaluate(() => [...document.querySelectorAll(".hof-toast")].map(node => node.textContent).join(" | ")));
    ok(not() === (xUlasir ? `${no} X` : `Merkez ${no}`) && /Not merkezi sunucuya kaydedilemedi/.test(sonuc) && !/kaydedildi/.test(sonuc), `${no} kutudaki yazı gitmedi, yalnız o söylenir: ${not()} · ${sonuc.slice(0, 200)}`);
    await b.unroute(NOTLAR);
    if (xUlasir) await tarayicida(b, `${no} X`); // eşitleme merkezdeki notu tarayıcıya yazar; kutuda Y durur
    ok((await b.inputValue(KUTU)) === `${no} Y`, `${no} yazılan kutuda durur`);
    await sakin(b);
    const yeniden = await kaydet(b);
    ok(not() === `${no} Y` && /Görüşme notu kaydedildi/.test(yeniden), `${no} yeniden basınca gitti: ${not()} · ${yeniden}`);
  }
  // F5-9 (son inceleme Y-1): ikisi de aynı notu görürken A yazar, sonra B yazar. Yanlış kod: B'nin yazısı A'nınkini uyarısız siler (2.5.4 ve önceki aday). (1) birlikte kaydet, (2) vazgeç: A'nın notu
  // durur, B'nin yazısı kutuda kalır, yeniden basmak da ezmez. Eşitleme A'nın notunu B'nin tarayıcısına getirmiş olsa da kutu eskisini gösterir.
  for (const [no, esitlendi] of [["F5-9a", false], ["F5-9b", true]]) {
    await ikisiDe(`Merkez ${no}`);
    await a.fill(KUTU, `Merkez ${no} +A`);
    await kaydet(a);
    ok(not() === `Merkez ${no} +A`, `${no} ön koşul: A yazdı (${not()})`);
    if (esitlendi) await tarayicida(b, `Merkez ${no} +A`);
    await b.fill(KUTU, `Merkez ${no} +B`);
    await b.click("button:has-text('Notu Kaydet')");
    const cikti = await b.waitForSelector(DEGISTI, { timeout: 8000 }).then(() => true, () => false);
    const yazi = cikti ? tek(await b.textContent(DEGISTI)) : "";
    ok(cikti && yazi.includes(`Merkez ${no} +A`) && yazi.includes(`Merkez ${no} +B`) && not() === `Merkez ${no} +A`, `${no} B'ye sorulur, A'nın notu durur: ${yazi.slice(0, 260)} · ${not()}`);
    if (!cikti) continue;
    await shot(b, `${no}-degisti`);
    if (!esitlendi) {
      await b.click(`${DEGISTI} [data-answer="yes"]`);
      await uyu(900);
      ok(not() === `Merkez ${no} +A\nMerkez ${no} +B`, `${no} birlikte kaydedildi: ${JSON.stringify(not())}`);
      ok((await b.inputValue(KUTU)) === `Merkez ${no} +A\nMerkez ${no} +B`, `${no} kutuda iki yazı da var`);
    } else {
      await b.click(`${DEGISTI} [data-answer="no"]`);
      await uyu(500);
      ok(not() === `Merkez ${no} +A` && (await b.inputValue(KUTU)) === `Merkez ${no} +B`, `${no} vazgeçince A'nın notu durur, B'nin yazısı kutuda: ${not()}`);
      await b.click("button:has-text('Notu Kaydet')");
      await uyu(900);
      ok(not() === `Merkez ${no} +A`, `${no} yeniden basmak da ezmez: ${not()}`);
      const acik = await b.$(DEGISTI);
      if (acik) await b.click(`${DEGISTI} [data-answer="yes"]`);
      await uyu(900);
      ok(!acik || not() === `Merkez ${no} +A\nMerkez ${no} +B`, `${no} bu kez birlikte kaydedildi: ${JSON.stringify(not())}`);
    }
  }
  // F5-10 (dk-inceleme-1 N-1): yanıt gecikirken (1,2 sn) B yazmayı sürdürür. Yanlış kod: birleşik not kutuya girmez, ikinci basış A'nın yazısını sorusuz siler. (a) devamı sona yazılır,
  // (b) yazı baştan değişir (kutuya konamaz → yeniden sorulur), (c) not boşaltılıp basılır (A'nın notu durur, söylenir).
  const gec = async (q, is) => {
    await q.route(NOTLAR, async route => {
      if (route.request().method() === "PUT") await uyu(1200);
      await route.continue();
    });
    await is();
    await q.unroute(NOTLAR);
  };
  const Aninki = async no => {
    await ikisiDe(`Merkez ${no}`);
    await a.fill(KUTU, `Merkez ${no} +A`);
    await kaydet(a);
    ok(not() === `Merkez ${no} +A`, `${no} ön koşul: A yazdı (${not()})`);
  };
  await Aninki("F5-10a");
  await gec(b, async () => {
    await b.fill(KUTU, "Merkez F5-10a +B");
    await b.click("button:has-text('Notu Kaydet')");
    await b.click(KUTU);
    await b.keyboard.press("Control+End");
    await b.keyboard.type(" devamı", { delay: 30 });
    ok(await birlikte(b), "F5-10a yazı sürerken sorulur");
    await uyu(1300);
  });
  ok(not() === "Merkez F5-10a +A\nMerkez F5-10a +B" && (await b.inputValue(KUTU)) === "Merkez F5-10a +A\nMerkez F5-10a +B devamı", `F5-10a ikisi kayıtlı, kutuda devamıyla birlikte: ${JSON.stringify(not())} · ${JSON.stringify(await b.inputValue(KUTU))}`);
  await kaydet(b);
  ok(not() === "Merkez F5-10a +A\nMerkez F5-10a +B devamı", `F5-10a yeniden basınca A'nın yazısı durur: ${JSON.stringify(not())}`);
  await Aninki("F5-10b");
  await gec(b, async () => {
    await b.fill(KUTU, "Merkez F5-10b +B");
    await b.click("button:has-text('Notu Kaydet')");
    await b.fill(KUTU, "Baştan yazdım");
    ok(await birlikte(b), "F5-10b yazı baştan değişirken sorulur");
    await uyu(1300);
  });
  ok(not() === "Merkez F5-10b +A\nMerkez F5-10b +B" && (await b.inputValue(KUTU)) === "Baştan yazdım", `F5-10b kutuya dokunulmaz: ${JSON.stringify(not())}`);
  await b.click("button:has-text('Notu Kaydet')");
  ok((await birlikte(b)) && not() === "Merkez F5-10b +A\nMerkez F5-10b +B\nBaştan yazdım", `F5-10b yeniden sorulur, hiçbir yazı silinmez: ${JSON.stringify(not())}`);
  await Aninki("F5-10c");
  await b.fill(KUTU, "");
  const bosaltma = await kaydet(b);
  ok(not() === "Merkez F5-10c +A" && /Not silinmedi/.test(bosaltma) && bosaltma.includes("Merkez F5-10c +A") && !(await b.$(DEGISTI)), `F5-10c A'nın notu silinmez, söylenir: ${not()} · ${bosaltma.slice(0, 200)}`);
  await sakin(b);
  // (d) yanıt beklenirken başka kayda geçilir: pencere kaydın adını yazar, artık durmayan kutudan söz etmez; geçilen kaydın kutusuna dokunulmaz.
  await Aninki("F5-10d");
  let pencere = "";
  // S-258-16 = A: açık kayıt başkasıyken başlık "Bu Kaydın" demez.
  const OBUR = ".hof-modal-backdrop.is-visible:has(:text-is('Kaydın Notu Değişti'))";
  await gec(b, async () => {
    await b.fill(KUTU, "Merkez F5-10d +B");
    await b.click("button:has-text('Notu Kaydet')");
    await b.evaluate(() => window.HOF.revealRecord("2026/22"));
    await b.waitForSelector(OBUR, { timeout: 8000 });
    pencere = tek(await b.textContent(`${OBUR} .hof-modal-text`));
    await shot(b, "f5-baska-kayit");
    await b.click(`${OBUR} [data-answer="no"]`);
    await uyu(600);
  });
  ok(/^“[^”]*(Ece Koç|2026\/21)[^”]*” kaydının notu siz açtıktan sonra değişti/.test(pencere) && /Vazgeçerseniz yazınız kaydedilmez\.$/.test(pencere), `F5-10d pencere kaydı adıyla söyler: ${pencere.slice(0, 330)}`);
  ok(not() === "Merkez F5-10d +A" && (await b.inputValue(KUTU)) === "arandı", `F5-10d A'nın notu durur, öbür kaydın kutusu değişmez: ${JSON.stringify(not())} · ${JSON.stringify(await b.inputValue(KUTU))}`);
  await a.context().close();
  await b.context().close();
  await s.app.close();
});

// ---------- F6: Stoktan Satış'ta tam adı yazılıp listeden seçilmeyen ürün (son inceleme, s10-ekran1 B2) ----------
// Sayılar elle: Bakır Boru 12,5 M, KDV %10. 2 × 30 = 60 + 6 = 66, stok 10,5 (bağlamayan kod: 60 + 12 = 72, stok 12,5). 3 × 40 = 120 + 12 = 132, stok 7,5. Hizmet 1 × 50 = 50 + 10 = 60.
// Yanlış kod: ad + Tab'ı bağlamayan (1.) · kaydetmeden önce bağlanmayı beklemeyen (2.) · aynı adlı iki üründen birini seçen (3.) · eksik yazılan adı da bağlayan (4.) · Hizmet Satışı'nda bağlayan (5.).
await step("F6 Stoktan Satış: tam adı yazılıp Tab'a basılan ürün bağlanır, stoktan düşer", async () => {
  const s = await sunucu("stok-ad");
  const urun = (name, unit, openingQty, extra = {}) => must(`ürün ${name} ${unit}`, s.api.post("/api/workspace/stock", { name, unit, openingQty, unitPrice: "20", ...extra }));
  const boru = await urun("Bakır Boru", "M", "12,5", { code: "BOR-2", vatRate: "10" });
  const vidalar = [await urun("Vida", "Adet", "100"), await urun("Vida", "Kg", "5")];
  const alici = await must("cari", s.api.post("/api/workspace/accounts", { name: "Numara İki", type: "customer" }));
  const stok = async item => (await must("stok", s.api.get(`/api/workspace/stock/${item.id}`))).qty;
  const p = await giris(s, "admin", PASS);
  p.on("dialog", dialog => dialog.accept().catch(() => {})); // kaydedilmemiş formla sayfa yenilenir
  const kapat = async () => {
    await p.goto(`${s.base}/`, { waitUntil: "load" });
    await p.waitForFunction(() => window.HOF?.user && window.HOF.invoices && document.querySelector("#hof-sidecard, #hof-start"), null, { timeout: 60000 });
  };
  const alan = f => `${TOP} [data-l="0"][data-f="${f}"]`;
  const formAc = async scenario => {
    await p.evaluate(a => window.HOF.invoices.newFor({ side: "sale", account: a }), { id: alici.id, name: "Numara İki" });
    await p.waitForSelector(`${TOP} [data-scenario="${scenario}"]`);
    await p.click(`${TOP} [data-scenario="${scenario}"]`);
    await p.waitForSelector(`${TOP} [data-totals]`);
    await uyu(400);
  };
  const adYaz = async ad => {
    await p.click(alan("name"));
    await p.keyboard.type(ad, { delay: 45 });
  };
  const satir = () => p.evaluate(sel => { const oku = f => document.querySelector(sel.replace("%", f)); return { ad: oku("name").value, kdv: oku("vatRate").value, birim: oku("unit").value, bagli: oku("unit").readOnly, odak: document.activeElement?.dataset?.f || "" }; }, `${TOP} [data-l="0"][data-f="%"]`);
  const kaydet = async () => {
    const once = s.app.store.get("SELECT COUNT(*) AS n FROM invoices").n;
    await p.click(`${TOP} [data-act="issue"]`);
    await p.waitForSelector(`${TOP} [data-answer="yes"]`);
    await p.click(`${TOP} [data-answer="yes"]`);
    for (let i = 0; i < 80 && s.app.store.get("SELECT COUNT(*) AS n FROM invoices").n === once; i += 1) await uyu(100);
    await uyu(500);
    const row = s.app.store.get("SELECT payable_total AS payable, COUNT(*) OVER () AS n FROM invoices ORDER BY rowid DESC LIMIT 1");
    await kapat();
    return [row.n - once, row.payable];
  };
  // 1) ad + Tab
  await formAc("goods_sale");
  await adYaz("Bakır Boru");
  await p.keyboard.press("Tab");
  await uyu(900);
  let durum = await satir();
  ok(durum.bagli && durum.kdv === "10" && durum.birim === "M" && durum.odak !== "name", `F6-1 ad + Tab ürünü bağlar: ${JSON.stringify(durum)}`);
  await p.fill(alan("qty"), "2");
  await p.fill(alan("unitPrice"), "30");
  await p.keyboard.press("Tab");
  await uyu(600);
  await shot(p, "f6-ad-tab");
  let sonuc = await kaydet();
  ok(sonuc[0] === 1 && sonuc[1] === 66 && (await stok(boru)) === 10.5, `F6-1 kayıt: ${sonuc.join(" fatura, ")} TL, stok ${await stok(boru)} (beklenen 66 ve 10,5)`);
  // 2) miktar ve fiyat önce, ad en son; yanıt yavaşken hemen Faturayı Kaydet
  await formAc("goods_sale");
  await p.fill(alan("qty"), "3");
  await p.fill(alan("unitPrice"), "40");
  const yavas = async route => { await uyu(700); await route.continue(); };
  await p.route(/\/api\/workspace\/invoices\/items/, yavas);
  await adYaz("bakır boru");
  sonuc = await kaydet();
  await p.unroute(/\/api\/workspace\/invoices\/items/);
  ok(sonuc[0] === 1 && sonuc[1] === 132 && (await stok(boru)) === 7.5, `F6-2 ad en son yazılıp hemen kaydedildi: ${sonuc.join(" fatura, ")} TL, stok ${await stok(boru)} (beklenen 132 ve 7,5)`);
  // 3) aynı adlı iki ürün: program seçmez
  await formAc("goods_sale");
  await adYaz("Vida");
  await p.keyboard.press("Tab");
  await uyu(900);
  durum = await satir();
  ok(!durum.bagli && durum.ad === "Vida", `F6-3 aynı adlı iki üründen biri seçilmez: ${JSON.stringify(durum)}`);
  // 4) adın bir parçası
  await p.fill(alan("name"), "");
  await adYaz("Bakır");
  await p.keyboard.press("Tab");
  await uyu(900);
  durum = await satir();
  ok(!durum.bagli && durum.ad === "Bakır", `F6-4 eksik yazılan ad bağlanmaz: ${JSON.stringify(durum)}`);
  await kapat();
  // 4b) iki satırın adı art arda yazılır, ilk yanıt geç gelir, hemen Kaydet: 1 × 40 + 1 × 60 = 100 + 10 = 110, stok 7,5 − 1 = 6,5 ve 20 − 1 = 19 (yalnız sonuncuyu bekleyen kod: ilk satır stoksuz, 114)
  const dirsek = await urun("Bakır Dirsek", "Adet", "20", { vatRate: "10" });
  await formAc("goods_sale");
  await p.fill(alan("unitPrice"), "40");
  await p.click(`${TOP} [data-act="add-line"]`);
  await p.fill(alan("unitPrice").replace('data-l="0"', 'data-l="1"'), "60");
  let sira = 0;
  await p.route(/\/api\/workspace\/invoices\/items/, async route => {
    const ilk = /Boru/.test(decodeURIComponent(route.request().url()));
    if (ilk) await uyu(1500);
    sira += 1;
    await route.continue();
  });
  await adYaz("Bakır Boru");
  await p.click(alan("name").replace('data-l="0"', 'data-l="1"'));
  await p.keyboard.type("Bakır Dirsek", { delay: 20 });
  sonuc = await kaydet();
  await p.unroute(/\/api\/workspace\/invoices\/items/);
  ok(sonuc[1] === 110 && (await stok(boru)) === 6.5 && (await stok(dirsek)) === 19, `F6-4b iki ad art arda, ilk yanıt geç: ${sonuc.join(" fatura, ")} TL, stok ${await stok(boru)} ve ${await stok(dirsek)} (beklenen 110, 6,5 ve 19)`);
  // 5) Hizmet Satışı
  await formAc("service_sale");
  await adYaz("Bakır Boru");
  await p.keyboard.press("Tab");
  await uyu(900);
  durum = await satir();
  await p.fill(alan("unitPrice"), "50");
  await p.keyboard.press("Tab");
  await uyu(600);
  sonuc = await kaydet();
  ok(!durum.bagli && sonuc[1] === 60 && (await stok(boru)) === 6.5 && (await stok(vidalar[0])) === 100 && (await stok(vidalar[1])) === 5, `F6-5 Hizmet Satışı stoktan düşmez: ${JSON.stringify(durum)} · ${sonuc.join(" fatura, ")} TL · stok ${await stok(boru)}`);
  // 6) adı 25'ten çok üründe geçen ürün (iddia sınaması, oteki B-1): "Conta" yazılınca adında "conta" geçen 26 ürün onu dışarıda bırakmaz. 1 × 10 + KDV %10 = 11, stok 49 (yanlış kod: 12, stok 50).
  // Aynı adlı iki "Vida"nın önünde 24 benzer ürün varken de program seçmez (yanlış kod: yanıta sığan ilkini bağlar).
  const conta = await urun("Conta", "Adet", "50", { vatRate: "10" });
  for (let i = 1; i <= 26; i += 1) await urun(`Alçı Conta ${String(i).padStart(2, "0")}`, "Adet", "10");
  for (let i = 1; i <= 24; i += 1) await urun(`Alçıpan Vida ${String(i).padStart(2, "0")}`, "Adet", "10");
  await formAc("goods_sale");
  await adYaz("Conta");
  await p.waitForSelector(`${TOP} [data-hits="0"] li`, { timeout: 8000 });
  const ilk = tek(await p.textContent(`${TOP} [data-hits="0"] li`));
  await p.keyboard.press("Tab");
  await uyu(900);
  durum = await satir();
  await p.fill(alan("unitPrice"), "10");
  await p.keyboard.press("Tab");
  await uyu(600);
  sonuc = await kaydet();
  ok(/^Conta\s*Stokta 50 Adet/.test(ilk) && durum.bagli && sonuc[1] === 11 && (await stok(conta)) === 49, `F6-6 27 ürün içinde tam adlısı: listede ilk '${ilk.slice(0, 40)}' · ${JSON.stringify(durum)} · ${sonuc.join(" fatura, ")} TL, stok ${await stok(conta)} (beklenen 11 ve 49)`);
  await formAc("goods_sale");
  await adYaz("Vida");
  await p.keyboard.press("Tab");
  await uyu(900);
  durum = await satir();
  ok(!durum.bagli && durum.ad === "Vida", `F6-6 aynı adlı iki ürün, önlerinde 24 benzer: seçilmez: ${JSON.stringify(durum)}`);
  await kapat();
  // 7) ad yazılıp çıkılırken bağlantı kopar (oteki B-2): Kaydet yeniden arar. 1 × 30 + %10 = 33, stok 6,5 − 1 = 5,5 (yanlış kod: 36, stok aynı). Arama hâlâ yanıt vermiyorsa kaydetmez, nedenini yazar.
  await formAc("goods_sale");
  await p.fill(alan("unitPrice"), "30");
  await p.route(/\/api\/workspace\/invoices\/items/, route => route.abort());
  await adYaz("Bakır Boru");
  await p.keyboard.press("Tab");
  await uyu(900);
  const faturaSayisi = s.app.store.get("SELECT COUNT(*) AS n FROM invoices").n;
  await p.click(`${TOP} [data-act="issue"]`);
  await uyu(1500);
  const neden = tek(await p.evaluate(sel => document.querySelector(sel)?.textContent || "", `${TOP} .hof-form-error`));
  ok(/^“Bakır Boru” ürün listesinde aranamadı/.test(neden) && !(await p.$(`${TOP} [data-answer="yes"]`)) && s.app.store.get("SELECT COUNT(*) AS n FROM invoices").n === faturaSayisi, `F6-7 arama yanıtsızken kaydetmez, söyler: '${neden}'`);
  await shot(p, "f6-arama-yok");
  await p.unroute(/\/api\/workspace\/invoices\/items/);
  sonuc = await kaydet();
  ok(sonuc[1] === 33 && (await stok(boru)) === 5.5, `F6-7 bağlantı gelince Kaydet ürünü bağlar: ${sonuc.join(" fatura, ")} TL, stok ${await stok(boru)} (beklenen 33 ve 5,5)`);
  await p.context().close();
  await s.app.close();
});

// ---------- kucuk-e2 F2, F3: bakım penceresinin düğmesi ve oturum kilidinin cümleleri ----------
await step("F2, F3 bakımdaki şirket 002: 'Şirket Bakımda' düğmesi onu açar; kilit cümlelerinde gün yok", async () => {
  const NOW_ISO = "2027-01-05T10:00:00+03:00";
  const clock = createClock({ time: NOW_ISO, fixed: true });
  const s = await sunucu("devir-f2", { now: clock });
  const a = s.api;
  const iki = (await must("002", a.post("/api/companies", { name: "İkinci Şirket" }))).company.id;
  await must("kasa", a.post(at("/api/workspace/cash/opening", iki), { amount: "5000", date: "2026-01-01" }));
  const id = (await must("cari", a.post(at("/api/workspace/accounts", iki), { name: "Deniz Yapı", type: "customer" }))).id;
  await must("borç", a.post(at(`/api/workspace/accounts/${id}/entries`, iki), { kind: "debt", amount: "700", date: "2026-12-20", note: "Aralık" }));
  await must("kilit 15.12.2026", a.put(at("/api/admin/period-lock", iki), { lockedUntil: "2026-12-15" }));
  clock.advance(60_000);
  const { job } = await takas(a, { company: iki });
  if (job.state !== "done") throw new Error(`devir: ${JSON.stringify(job.nedenler).slice(0, 300)}`);
  clock.advance(60_000);
  const oturum = await yenileBaslat(a, iki);

  // F3: oturum penceresi ve Bitir onayı.
  const p = await giris(s, "admin", PASS, { saat: NOW_ISO, height: 900 });
  await p.goto(`${s.base}/?hofCompany=${iki}&hofArchive=${YIL}&yenile=${oturum.id}`);
  const kilitAc = async () => {
    await p.click("#hof-archive-bar [data-renew-lock]");
    await p.waitForSelector(`${TOP} [data-renew-lock-form] input[name=kilit]`);
    return text(p, `${TOP} [data-renew-lock-durum]`);
  };
  await p.waitForSelector("#hof-archive-bar [data-renew-lock]:not([disabled])");
  const durum = await kilitAc();
  ok(durum === "Bu oturumda 15.12.2026 ve öncesi kilitli. Kilitli dönemdeki bir kaydı düzeltmek için kilidi o günün bir gün öncesine alın. Düzeltme bitince Bitir, kilidi kendisi geri alır. Çalışma yılının kilidi değişmez.", `F3-1 pencere: ${durum}`);
  await shot(p, "f3-pencere");
  await p.fill(`${TOP} [data-renew-lock-form] input[name=kilit]`, "2026-12-10");
  await p.click(`${TOP} [data-renew-lock-save]`);
  await p.waitForFunction(() => !document.querySelector(".hof-modal-backdrop.is-visible [data-renew-lock-form]"));
  await p.click("#hof-archive-bar [data-renew-finish]");
  await p.waitForSelector(`${TOP} [data-answer="yes"]`);
  const onay = await text(p, TOP);
  ok(onay.includes("Bu oturumda Dönem Kilidi 15.12.2026 gününden 10.12.2026 gününe alınmış durumda; Bitir, kilidi kendisi geri alır."), `F3-2 Bitir onayı: ${onay.slice(0, 420)}`);
  await shot(p, "f3-bitir-onayi");
  await p.setViewportSize({ width: 390, height: 844 });
  await shot(p, "f3-bitir-onayi-dar");
  await p.context().close();

  // F2: 001'in ve 002'nin Yönetim'inden, sonra 001'in ana sayfasından şirket işi.
  const bakim = async (ad, sirket, yol, tetik) => {
    const q = await giris(s, "admin", PASS, { saat: NOW_ISO, height: 900 });
    await q.goto(`${s.base}${yol}`);
    await tetik(q);
    await q.waitForSelector(`${TOP} [data-devir-bakim] [data-devir-git]`, { timeout: 15000 });
    ok(/“002 · İkinci Şirket” şirketinde/.test(await text(q, `${TOP} [data-devir-bakim]`)), `${ad}: pencere 002'yi yazar`);
    await shot(q, `f2-${ad}`);
    const [yeni] = await Promise.all([q.context().waitForEvent("page"), q.click(`${TOP} [data-devir-bakim] [data-devir-git]`)]);
    await yeni.waitForFunction(() => /Şirket:/.test(document.querySelector("#adm-company")?.textContent || ""), null, { timeout: 20000 });
    const url = new URL(yeni.url());
    ok(url.searchParams.get("sirket") === iki && url.hash === "#devir" && /Şirket: 002/.test(await text(yeni, "#adm-company")), `${ad} (sayfanın şirketi ${sirket}): yeni sekme ${url.pathname}${url.search}${url.hash}, ${await text(yeni, "#adm-company")}`);
    await yeni.waitForSelector('#adm-devir [data-devir-yenile-durum="oturum"]', { timeout: 60000 });
    await shot(yeni, `f2-${ad}-sekme`);
    await q.context().close();
  };
  // İki şirket varken 'Şimdi Yedek Al' önce hangi şirketler diye sorar; ret o pencerede yazar, 'Şirket Bakımda' açık pencerenin üstüne gelmez. Penceresiz iş: devir yedeğinin Doğrula düğmesi.
  const dogrula = async q => {
    await q.click("[data-devir-backup] [data-devir-verify]");
  };
  const istek = (url, body) => q => q.evaluate(([u, b]) => { window.HOF.api(u, { method: "POST", body: b }).catch(() => {}); }, [url, body]);
  await bakim("001-yonetim", "001", `/admin.html?sirket=${ONE}#backups`, dogrula);
  await bakim("001-yedek-istegi", "001", `/admin.html?sirket=${ONE}#backups`, async q => { await q.waitForSelector("#adm-backup-now", { state: "visible" }); await uyu(500); await istek("/api/admin/backups", { scope: "all" })(q); });
  await bakim("002-yonetim", "002", `/admin.html?sirket=${iki}#backups`, dogrula);
  await must("seçili 001", a.post("/api/companies/select", { id: ONE }));
  await bakim("001-ana-sayfa", "001", "/", async q => { await q.waitForFunction(() => window.HOF?.companyId === "sirket-001"); await uyu(1500); await istek("/api/admin/backups", { scope: "all" })(q); });
  await s.app.close();
});

// ---------- Devir: E8, E16, E17 ----------
await step("E8, E16, E17 Yıl Sonu Devri: Vazgeç penceresi ve kartı, durduran neden rozeti", async () => {
  const NOW_ISO = "2027-01-05T10:00:00+03:00";
  const clock = createClock({ time: NOW_ISO, fixed: true });
  const s = await sunucu("devir", { now: clock });
  const a = s.api;
  const iki = (await must("002", a.post("/api/companies", { name: "İkinci Şirket" }))).company.id;
  await must("kasa", a.post(at("/api/workspace/cash/opening", iki), { amount: "5000", date: "2026-01-01" }));
  const id = (await must("cari", a.post(at("/api/workspace/accounts", iki), { name: "Deniz Yapı", type: "customer" }))).id;
  await must("borç", a.post(at(`/api/workspace/accounts/${id}/entries`, iki), { kind: "debt", amount: "700", date: "2026-12-10", note: "Aralık" }));
  // E17: ön denetim 002'de temiz.
  const p = await giris(s, "admin", PASS, { saat: NOW_ISO, height: 960 });
  await p.goto(`${s.base}/admin.html?sirket=${iki}#devir`);
  await p.waitForSelector("#adm-devir [data-devir-basla]", { timeout: 60000 });
  await p.click("#adm-devir [data-devir-basla]");
  await p.waitForSelector('#adm-devir [data-devir-sihirbaz][data-adim="1"] [data-devir-ileri]:not([disabled])', { timeout: 60000 });
  await p.click("#adm-devir [data-devir-ileri]");
  const ROZET = tur => `#adm-devir [data-devir-nedenler="${tur}"] .hof-devir-sayi`;
  await p.waitForSelector(ROZET("durdurur"), { timeout: 60000 });
  await uyu(500);
  const [r0, u0] = [await stil(p, ROZET("durdurur")), await stil(p, ROZET("uyarir"))];
  ok((await text(p, ROZET("durdurur"))) === "0" && r0.renk === u0.renk && r0.zemin === u0.zemin, `0 neden: rozet ${r0.renk} / ${r0.zemin}, Uyarılar ${u0.renk} / ${u0.zemin}`);
  await shot(p, "e17-sifir");
  const kirmizi = await p.evaluate(sel => { const node = document.querySelector(sel).closest("section"); node.classList.remove("is-bos"); const s1 = getComputedStyle(node.querySelector(".hof-devir-sayi")); const out = [s1.color, s1.backgroundColor]; node.classList.add("is-bos"); return out; }, ROZET("durdurur"));
  // Gerçek durduran neden: süren taslak fatura.
  const engel = await a.post(at("/api/workspace/invoices", iki), { kind: "sale", accountId: id, issueDate: "2026-12-15", dueDate: "2026-12-15", draft: true, status: "draft", lines: [{ name: "Hizmet", qty: 1, unit: "Adet", unitPrice: 100, vatRate: 20 }] });
  console.log(`    (taslak fatura: ${engel.status} ${engel.data?.status || ""})`);
  await p.goto("about:blank");
  await p.goto(`${s.base}/admin.html?sirket=${iki}#devir`);
  await p.waitForSelector("#adm-devir [data-devir-basla], #adm-devir [data-devir-sihirbaz]", { timeout: 60000 });
  await p.waitForSelector("#adm-devir [data-devir-yeniden]:not([disabled])", { timeout: 60000 });
  await p.click("#adm-devir [data-devir-yeniden]");
  await p.waitForFunction(sel => Number(document.querySelector(sel)?.textContent) >= 1, ROZET("durdurur"), { timeout: 30000 }).catch(() => {});
  await uyu(300);
  const sayi = await text(p, ROZET("durdurur"));
  const r1 = await stil(p, ROZET("durdurur")).catch(() => null);
  ok(Number(sayi) >= 1 && r1 && r1.renk !== u0.renk && r1.renk === kirmizi[0] && r1.zemin === kirmizi[1], `${sayi} neden: rozet ${r1?.renk} / ${r1?.zemin}`);
  await shot(p, "e17-neden");
  if (engel.data?.id) await must("taslak silinir", a.del(at(`/api/workspace/invoices/${engel.data.id}`, iki), {}));

  clock.advance(60_000);
  const { job } = await takas(a, { company: iki });
  if (job.state !== "done") throw new Error(`devir: ${JSON.stringify(job.nedenler).slice(0, 300)}`);
  clock.advance(60_000);
  const oturum = await yenileBaslat(a, iki);
  await p.goto(`${s.base}/?hofCompany=${iki}&hofArchive=${YIL}&yenile=${oturum.id}`);
  await p.waitForSelector("#hof-archive-bar [data-renew-cancel]");
  await p.click("#hof-archive-bar [data-renew-cancel]");
  await p.waitForSelector(`${TOP} [data-answer="yes"]`);
  await p.click(`${TOP} [data-answer="yes"]`);
  await p.waitForSelector(`${MODAL} [data-devir-oturum-kapandi]`, { timeout: 40000 });
  const pen = await text(p, `${MODAL} [data-devir-oturum-kapandi]`);
  ok(!/Neden Duruyor/.test(pen) && /Açıklama/.test(pen) && /Düzeltmeden Vazgeçildi/.test(await text(p, TOP)), `oturum penceresi: ${pen.slice(0, 260)}`);
  await shot(p, "e16-pencere");
  // Yönetim'deki kart: ikinci oturum, kendi kartındaki Vazgeç ile kapatılır (sihirbazın kaldığı adım silinir, yoksa Durum yerine o açılır).
  await p.evaluate(() => sessionStorage.clear());
  clock.advance(60_000);
  await yenileBaslat(a, iki);
  await p.goto(`${s.base}/admin.html?sirket=${iki}#devir`);
  await p.waitForSelector('#adm-devir [data-devir-yenile-durum="oturum"] [data-devir-yenile-vazgec]', { timeout: 60000 });
  await p.click("#adm-devir [data-devir-yenile-vazgec]");
  await p.waitForSelector(`${TOP} [data-answer="yes"]`);
  await p.click(`${TOP} [data-answer="yes"]`);
  const KART = '#adm-devir [data-devir-yenile-durum="stopped"]';
  await p.waitForSelector(KART, { timeout: 60000 });
  const kart = await text(p, KART);
  ok(!/Neden Duruyor/.test(kart) && /Açıklama/.test(kart), `sonuç kartı: ${kart.slice(0, 260)}`);
  const bosluk = await p.$eval(`${KART} > .adm-actions`, node => Math.round(node.getBoundingClientRect().top - node.previousElementSibling.getBoundingClientRect().bottom));
  ok(bosluk >= 12, `E8: düğmenin üstündeki boşluk ${bosluk} piksel`);
  await shot(p, "e8-kart");
  await p.setViewportSize({ width: 390, height: 844 });
  await p.$eval(KART, node => node.scrollIntoView({ block: "end" }));
  await shot(p, "e8-kart-dar");
  await p.context().close();
  await s.app.close();
});

ok(errors.length === 0, `sayfa hatası yok${errors.length ? `: ${errors.join(" | ").slice(0, 300)}` : ""}`);
await browser.close().catch(() => {});
for (const app of acik) await Promise.resolve(app.close()).catch(() => {});
fs.rmSync(root, { recursive: true, force: true });
console.log(`senaryo-kucuk-255: ${passed} denetim geçti, ${failed} başarısız`); // biçim tools/kanit.mjs'in tanıdığı özet satırı
process.exitCode = failed ? 1 : 0;
