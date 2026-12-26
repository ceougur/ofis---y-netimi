// DOKUNMADAN KAYDET — 'genel' payı EKRANDAN (kullanıcı kararı 23.12.2026; docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md §2 2b): kayıt kartı ve tablo, sayfa / sekme adları, personel, Yönetim, WhatsApp
// bağlantısı. Her pencere dolu kayıtla açılır, kutuların KAYITTAKİ değeri gösterdiği okunur, hiçbir şey değiştirilmeden kaydedilir; veri tabanı (bütün tablolar) + ortak ayar dosyaları
// (sirketler.json, ağ ayarı) + tablonun hesaplanmış satırları + cari / Kasa / stok / taksit sayıları önceki ile aynı kalır. Her pencere İKİ kez (ilk kayıtta yerine gelen varsayılan ikincide görünür).
// Tek kutuluk ayarda (kutu değişince kendiliğinden kaydeden) "Kaydet" yoktur: kutu değiştirilir ve geri alınır, öbür her bilgi ve kutunun kendisi başa döner.
// Kuralı bozan adım KIRMIZI kalır; atlatma ve `if (varsa)` yok (ders 34, 39). Sahte saat (ders 13), lisans servisi yok (ders 30), sahte Meta (ders 61: test/whatsapp-sahte-graph.mjs).
// YALNIZ=<adım>[,<adım>]: yalnız o adımlar. DEPO=<klasör>: aynı senaryo o deponun koduyla (ör. yayımlanmış sürüm). Çıkış: "N geçti, M kaldı" (kaldıysa 1).
import fs from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { fark, oku } from "./dokunmadan-ortak.mjs";
import { baslikDuzenleyicisiniAc, kullaniciMenusunde } from "./ana-ekran-yardimci.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = process.env.DEPO ? path.resolve(process.env.DEPO) : path.resolve(HERE, "..", "..");
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
const { installPageClock, createClient, ADMIN_PASSWORD } = await imp("test/helpers.mjs");
const { CURRENT, bootVersion } = await imp("test/guvenilirlik/surumler.mjs");
const { readNetworkSettings } = await imp("server/lib/net-proxy.mjs");
const { startFakeGraph } = await imp("test/whatsapp-sahte-graph.mjs");

const YALNIZ = new Set((process.env.YALNIZ || "").split(",").filter(Boolean));
const OUT = process.env.EKRAN_DIR || path.join(HERE, "artifacts", "senaryo-dokunmadan-genel");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const root = fs.mkdtempSync(path.join(tmpdir(), "destekofis-dokunmadan-genel-"));
const dataDir = path.join(root, "data");
// Bugün 08.10.2026; hiçbir alanda kullanılmaz (ders 59).
const NOW = { time: "2026-10-08T12:00:00+03:00", fixed: true };
const WA = { token: "SAHTE-dokunmadan_Belirtec.254-QwErTy0123456789", phoneNumberId: "106540352242922", wabaId: "102290129340398", appId: "1505264761663625" };
const graph = await startFakeGraph({ token: WA.token, phoneNumberId: WA.phoneNumberId, wabaId: WA.wabaId, verifiedName: "Deneme Ticaret Ltd" });
// Güncelleme ayarı servis yöneticisindedir (veri tabanında değil): sahte yönetici yalnız gönderilen alanı değiştirir, gerçeği gibi (server/supervisor.mjs update:config).
const guncelleme = { enabled: true, channel: "beta" };
const supervisorLink = {
  supervised: true,
  async request(type, payload = {}) {
    if (type === "update:config") for (const key of ["enabled", "channel"]) if (payload[key] !== undefined) guncelleme[key] = payload[key];
    return { enabled: true, autoUpdate: guncelleme.enabled, channel: guncelleme.channel, currentVersion: "0.0.1", state: "idle", available: null, lastCheck: { status: "up-to-date" }, history: [] };
  },
};
const server = await bootVersion(CURRENT, { dataDir, backupDir: path.join(root, "backups"), env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" }, whatsappGraphUrl: graph.url, supervisorLink, now: NOW });
const { app, base: BASE } = server;
const browser = await chromium.launch();

let passed = 0;
let failed = 0;
const hatalar = [];
const ok = (cond, what) => {
  if (cond) passed += 1;
  else failed += 1;
  console.log(`  ${cond ? "✓" : "✗"} ${what}`);
  return Boolean(cond);
};
const must = async (label, promise) => {
  const res = await promise;
  if (res.status !== 200) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
  return res.data;
};
const W = "/api/workspace";
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const api = await server.login();
const yama = createClient(BASE); // PATCH uçları (rol, yetki)
await yama.login("admin", ADMIN_PASSWORD);
const patch = async (label, url, body) => {
  const res = await yama.patch(url, body);
  if (res.status !== 200) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
};

// ---------- Veri (programın kendi API'si; her değer programın varsayılanından ve öbür alanlardan farklı) ----------
const ADRES = "Lale Sok. No 14\nKat 2 Daire 5\nKadıköy";
const ADRES2 = "Nar Sok. 3\nKat 1";
const BASLIK = ["DOSYA NO", "MÜVEKKİL", "TELEFON", "DURUM", "ÖDEME TÜRÜ", "TUTAR", "ÖDENEN", "KALAN", "SÖZ TARİHİ", "ADRES", "E-POSTA", "AÇIKLAMA"];
const SATIR = ["2026/11", "Ayşe Kaya", "0500 111 22 33", "Beklemede", "Senet", "12500,75", "2500,25", "10000,50", "17.11.2026", ADRES, "ayse@ornek.com", "ilk görüşme yapıldı"];
const matrix = [
  BASLIK,
  SATIR,
  ["2026/12", "Mert Can", "0500 444 55 66", "Aktif", "Nakit", "8000,00", "3000,00", "5000,00", "24.12.2026", "Gül Sok. 2", "mert@ornek.com", "evrak bekleniyor"],
  ["2026/13", "Zeki Alp", "0212 555 11 22", "Kapandı", "Havale", "6000,00", "1000,00", "5000,00", "05.01.2027", ADRES2, "zeki@ornek.com", "kapatıldı"],
];
const liste = (sqref, values, strict) => `<dataValidation type="list" allowBlank="1" ${strict ? 'showErrorMessage="1"' : ""} sqref="${sqref}"><formula1>"${values}"</formula1></dataValidation>`;
const validations = `<dataValidations count="2">${liste("D2:D4", "Aktif,Beklemede,Kapandı", true)}${liste("E2:E4", "Nakit,Havale,Kredi kartı", false)}</dataValidations>`;
const formulas = [1, 2, 3].map(r => [r, 7, `F${r + 1}-G${r + 1}`]);
const staged = await must("yükle", api.post(`${W}/dataset/stage`, { kind: "excel", fileName: "dosyalar.xlsx", sheets: [{ name: "Dosyalar", matrix, start: { r: 0, c: 0 }, formulas, validations }, { name: "Arşiv", matrix: [["NOT", "ADET"], ["eski dosya", "7"]] }] }));
await must("uygula", api.post(`${W}/dataset/commit`, { stageId: staged.stageId, mode: "replace" }));
const cari = await must("cari", api.post(`${W}/accounts`, { name: "Bora Tekin", type: "customer", registeredOn: "2026-08-03" }));
await must("borç", api.post(`${W}/accounts/${cari.id}/entries`, { kind: "debt", amount: "1750,40", date: "2026-08-19", dueDate: "2026-09-21", note: "Hizmet" }));
await must("kasa", api.post(`${W}/cash`, { kind: "in", amount: "640,30", date: "2026-08-27", category: "Diğer", description: "Emanet" }));
await must("stok", api.post(`${W}/stock`, { name: "Klasör", unit: "Adet", openingQty: "37", unitPrice: "12,50", openingDate: "2026-08-05" }));
await must("kart", api.post(`${W}/plans`, { accountId: cari.id, name: "Bora Tekin", total: "900", registeredOn: "2026-08-12", mode: "auto", count: 3, firstDue: "2026-09-12" }));
const personel = { username: "derya", password: "Prova-Personel-2026!" };
await must("personel", api.post("/api/admin/users", { ...personel, name: "Derya Ak", role: "personel", mustChangePassword: false }));
const deryaId = (await must("kullanıcılar", api.get("/api/admin/users"))).find(user => user.username === "derya").id;

// ---------- Önceki / sonraki hâl ----------
// JSON içindeki güncelleme anı / yapanı (updatedAt, updatedBy) sütun karşılığı gibi serbesttir (kural: yalnız güncelleme anı değişebilir).
const anSil = metin => {
  if (typeof metin !== "string" || !/^\s*[[{]/.test(metin)) return metin;
  try {
    return JSON.stringify(JSON.parse(metin), (key, value) => (key === "updatedAt" || key === "updatedBy" ? undefined : value));
  } catch {
    return metin;
  }
};
const dosyaOku = file => (fs.existsSync(file) ? [{ id: path.basename(file), icerik: anSil(fs.readFileSync(file, "utf8")) }] : []);
/** Farkın okunur satırları: JSON içindeki değişen bilgi tek tek (yol: önce → sonra). */
const farkSatirlari = list => {
  const out = [];
  const in_ = (yol, once, sonra) => {
    if (JSON.stringify(once) === JSON.stringify(sonra)) return;
    if (once && sonra && typeof once === "object" && typeof sonra === "object") {
      for (const key of new Set([...Object.keys(once), ...Object.keys(sonra)])) in_(`${yol}.${key}`, once[key], sonra[key]);
      return;
    }
    out.push(`${yol}: ${JSON.stringify(once ?? null).slice(0, 220)} → ${JSON.stringify(sonra ?? null).slice(0, 220)}`);
  };
  for (const { tablo: ad, kimlik, sutun, once, sonra } of list) in_(`${ad}${kimlik ? `[${kimlik.slice(0, 40)}]` : ""}${sutun ? `.${sutun}` : ""}`, once, sonra);
  return out;
};
const SAYAC = new Set(["updatedAt", "version", "at", "serverTime", "now", "generatedAt"]);
const sade = value => (Array.isArray(value) ? value.map(sade) : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).filter(([key]) => !SAYAC.has(key)).map(([key, item]) => [key, sade(item)])) : value);
// Tablonun ekrana giden hesaplanmış satırları (formül sonucu veri tabanında durmaz) ve para / stok sayıları.
async function hal() {
  const veri = oku(app.store);
  veri.set("settings", veri.get("settings").map(row => ({ ...row, value: anSil(row.value) })));
  // Rolün yetkileri KÜMEDİR: ekran aynı yetkileri kendi listesinin sırasıyla gönderir; sıranın anlamı yok (server/lib/access.mjs Set'e çevirir).
  veri.set("roles", veri.get("roles").map(row => ({ ...row, permissions_json: JSON.stringify(JSON.parse(row.permissions_json || "[]").sort()) })));
  veri.set("dosya:sirketler", dosyaOku(path.join(dataDir, "sirketler.json")));
  // Ağ ayarı programın okuduğu hâliyle (parola her yazışta yeniden mühürlenir; mühür değil parolanın KENDİSİ karşılaştırılır).
  veri.set("dosya:ag", [{ id: "ag", ...readNetworkSettings(app.config.networkFile) }]);
  veri.set("guncelleme-ayari", [{ id: "guncelleme", ...guncelleme }]);
  const satirlar = await must("tablo", api.get(`/api/trpc/sheets.getRows?input=${encodeURIComponent(JSON.stringify({ json: null }))}`));
  const rows = (satirlar?.result?.data?.json ?? satirlar?.result?.data)?.rows;
  if (!Array.isArray(rows)) throw new Error(`tablo satırları okunamadı: ${JSON.stringify(satirlar).slice(0, 200)}`);
  veri.set("ekran:tablo", rows.map(({ __hofFx, ...row }) => ({ id: row.__hofKey, ...row, __hofFx })));
  for (const [ad, yol] of [["cari", "accounts"], ["kasa", "cash"], ["stok", "stock"], ["kart", "plans?status=all"]]) veri.set(`ekran:${ad}`, [{ id: ad, icerik: sade(await must(ad, api.get(`${W}/${yol}`))) }]);
  return veri;
}

// ---------- Ekran ----------
let page = null;
let yazmalar = [];
let shotNo = 0;
const shot = async name => {
  shotNo += 1;
  await page.screenshot({ path: path.join(OUT, `${String(shotNo).padStart(2, "0")}-${name}.png`) }).catch(() => null);
};
const human = (ms = 250) => page.waitForTimeout(ms);
const text = async sel => ((await page.textContent(sel).catch(() => "")) || "").replace(/\s+/g, " ").trim();
const kapali = (sel = MODAL) => page.waitForFunction(value => !document.querySelector(value), sel, { timeout: 15000 });
async function giris(username, password) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "tr-TR" });
  // Bildirim ve hatırlatma şeritleri düğmenin üstünü kapatmasın (yalnız görünüm; davranış değişmez).
  await context.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-toasts,#hof-license-bar,.hof-intro-card{pointer-events:none!important;opacity:.25}" }))));
  const target = await context.newPage();
  target.setDefaultTimeout(15000);
  target.on("pageerror", error => hatalar.push(`${username}: ${error.message}`));
  target.on("response", response => {
    const method = response.request().method();
    const url = new URL(response.url());
    if (method !== "GET" && url.pathname.startsWith("/api/") && !/\/(auth|presence|chat|events)\b|dismiss|notified|getting-started|expiry-notice/.test(url.pathname)) yazmalar.push({ method, yol: decodeURIComponent(url.pathname), status: response.status() });
  });
  await installPageClock(target, app.config.now);
  await target.goto(`${BASE}/`);
  await target.fill("#hof-auth input[name=username]", username);
  await target.fill("#hof-auth input[name=password]", password);
  await Promise.all([target.waitForEvent("load"), target.click('#hof-auth button[type="submit"]')]);
  await target.waitForSelector("#hof-sidecard", { timeout: 60000 });
  return target;
}
async function tablo() {
  await page.goto(`${BASE}/`, { waitUntil: "load" });
  await page.waitForFunction(() => window.HOF?.insight?.()?.primary && (window.HOF.data?.rows || []).length >= 4 && document.querySelector(".dynamic-table tbody tr"), null, { timeout: 30000 });
  await human(500);
}
const sekme = async ad => {
  await page.evaluate(name => window.HOF.selectTab(name), ad);
  await page.waitForFunction(name => window.HOF.activeTab() === name, ad);
  await human();
};
const satirKey = (kolon, deger) => page.evaluate(([field, value]) => window.HOF.data.rows.find(row => row[field] === value)?.__hofKey || "", [kolon, deger]);
async function kayitSec(no = "2026/11") {
  await sekme("Dosyalar");
  const key = await satirKey("DOSYA NO", no);
  if (!key) throw new Error(`${no} kaydı tabloda yok`);
  await page.locator(`.dynamic-table tbody tr[data-hof-key="${key}"] td`).first().click();
  await page.waitForFunction(value => document.querySelector(".detail-panel")?.dataset.hofKey === value, key);
  await page.waitForSelector('.hof-case-actions [data-case-action="edit"]');
  await human();
  return key;
}
/** Kartın ya da tablonun hücresinin üstünde beliren ✎ (gerçek fare). */
async function kalem(cell) {
  await cell.scrollIntoViewIfNeeded();
  await page.mouse.move(5, 5);
  await cell.hover();
  await page.waitForSelector(".hof-float.is-visible:not(.hof-float-delete)");
  await page.click(".hof-float.is-visible:not(.hof-float-delete)");
  await page.waitForSelector(`${TOP} form [name="value"]`);
  await human();
}
/** Veri Ayarları penceresi (üst çubuktaki düğme). */
async function ayarlar() {
  await page.click("#hof-side-settings");
  await page.waitForSelector(`${TOP} .hof-profile-section`);
  await human(400);
}
async function yonetim(panel) {
  await page.goto("about:blank"); // yalnız # değişen adres sayfayı yeniden açmaz
  await page.goto(`${BASE}/admin.html#${panel}`, { waitUntil: "load" });
  await page.waitForSelector(`.adm-panel[data-panel="${panel}"]:not([hidden])`);
  await page.waitForLoadState("networkidle").catch(() => null);
  await human(500);
}
/** Formun ekrandaki kutuları: etiket (yıldızsız) → değer (onay kutusunda true / false). */
const kutular = (sel = TOP) =>
  page.$$eval(`${sel} form [name]`, nodes => Object.fromEntries(nodes.filter(node => node.type !== "hidden").map(node => [node.closest("label, .hof-check-field")?.querySelector("span")?.childNodes[0]?.textContent.trim() || node.name, node.type === "checkbox" ? node.checked : node.value])));
const gonder = async (sel = TOP) => {
  await page.click(`${sel} button[type="submit"]`);
  await kapali();
};

const kosulanlar = [];
async function step(ad, title, fn) {
  if (YALNIZ.size && !YALNIZ.has(ad)) return;
  kosulanlar.push(ad);
  console.log(`\n■ ${ad} — ${title}`);
  try {
    await fn();
  } catch (error) {
    failed += 1;
    console.log(`  ✗ beklenmeyen hata: ${String(error.stack || error.message).slice(0, 900)}`);
    await shot(`hata-${ad}`);
    await page.goto("about:blank").catch(() => null);
    await tablo().catch(() => null);
  }
}
/**
 * Bir pencerenin dokunmadan kaydı, iki kez: önceki hâl → ac() → kutu() (ekrandaki değer = kayıttaki değer) → kaydet() → sonraki hâl aynı.
 * izin: { tablo: [sütun] } — nedeni çağrıldığı yerde yazılır (şu an hiçbir adım izin istemez). Dönüş: bulunan fark satırları.
 */
// bilinen: bu sürümde düzeltilmeyen, sonraki sürümün listesinde duran farkın AYNEN satırı (ilk kayıtta beklenir; fark kalkarsa adım kırmızı olur ve satır silinir).
async function dokunmadan(ad, { ac, kutu = null, kaydet = gonder, izin = {}, kez = 2, onceAc = false, bilinen = null }) {
  const bulunan = [];
  for (let i = 1; i <= kez; i += 1) {
    // onceAc: açılış veriyi hazırlıyorsa (yalnız formül çubuğu adımı) önceki hâl açılıştan sonra okunur.
    if (onceAc) await ac();
    const once = await hal();
    yazmalar = [];
    if (!onceAc) await ac();
    if (kutu) {
      const { var: gorulen, beklenen } = await kutu();
      const farkli = Object.entries(beklenen).filter(([key, value]) => gorulen[key] !== value).map(([key, value]) => `${key}: kutuda ${JSON.stringify(gorulen[key])}, kayıtta ${JSON.stringify(value)}`);
      ok(!farkli.length, `${ad} (${i}): ${Object.keys(beklenen).length} kutu kayıttaki değeri gösteriyor${farkli.length ? ` — ${farkli.join("; ")}` : ""}`);
    }
    if (i === 1) await shot(ad.replace(/[^\p{L}\p{N}]+/gu, "-"));
    await kaydet();
    await human(700);
    const red = yazmalar.filter(item => item.status >= 400);
    ok(!red.length, `${ad} (${i}): kayıt reddedilmedi (${yazmalar.map(item => `${item.method} ${item.yol} ${item.status}`).join(", ") || "yazma isteği yok"})`);
    const satirlar = farkSatirlari(fark(once, await hal(), { izin }));
    bulunan.push(...satirlar);
    const beklenen = bilinen && i === 1 ? [bilinen] : [];
    ok(JSON.stringify(satirlar) === JSON.stringify(beklenen), `${ad} (${i}): ${beklenen.length ? `yalnız BİLİNEN fark (2.5.5'te düzelir): ${bilinen}` : "hiçbir bilgi değişmedi"}${satirlar.length ? `\n      ${satirlar.join("\n      ")}` : ""}`);
  }
  return bulunan;
}

// Kayıt kartının kutularında beklenen: kartta değer tek satır yazılır (çok satırlı adres boşlukla).
const KART = Object.fromEntries(BASLIK.map((kolon, index) => [kolon, SATIR[index].replace(/\s+/g, " ")]));

try {
  page = await giris("admin", ADMIN_PASSWORD);
  await tablo();
  // Personel fotoğrafı ekranın ürettiği biçimde (tarayıcının JPEG'i).
  const FOTO = await page.evaluate(() => {
    const canvas = Object.assign(document.createElement("canvas"), { width: 60, height: 60 });
    const x = canvas.getContext("2d");
    x.fillStyle = "#2a7";
    x.fillRect(5, 10, 40, 30);
    return canvas.toDataURL("image/jpeg", 0.86);
  });
  await must("sektör tanıtımı", api.post(`${W}/insight/intro`, {}));

  await step("kayit-karti", "Kayıt Bilgilerini Düzenle: metin, telefon, listeler, tutar, formül, tarih, çok satırlı metin", async () => {
    await kayitSec();
    await dokunmadan("kayıt kartı", {
      ac: async () => {
        await kayitSec();
        await page.click('.hof-case-actions [data-case-action="edit"]');
        await page.waitForSelector(`${TOP} form [name="f0"]`);
        await human();
      },
      kutu: async () => ({ var: await kutular(), beklenen: KART }),
    });
    // Yalnız açıklamaya bir sözcük: öbür alanların hepsi (çok satırlı adres dahil) aynen kalır.
    const once = await hal();
    await page.click('.hof-case-actions [data-case-action="edit"]');
    await page.waitForSelector(`${TOP} form [name="f0"]`);
    const kutu = page.locator(`${TOP} .hof-field`, { has: page.locator("span", { hasText: /^AÇIKLAMA$/ }) }).locator("input");
    await kutu.click();
    await page.keyboard.press("End");
    await page.keyboard.type(" arandı", { delay: 60 });
    await gonder();
    await human(700);
    const satirlar = farkSatirlari(fark(once, await hal()));
    ok(satirlar.length === 2 && satirlar.every(line => /arandı/.test(line)), `yalnız Açıklama değişti (yeni düzeltme satırı + tablodaki değer): ${satirlar.join(" | ")}`);
  });

  for (const [ad, kolon] of [["hucre-metin", "MÜVEKKİL"], ["hucre-telefon", "TELEFON"], ["hucre-liste", "DURUM"], ["hucre-liste-disi", "ÖDEME TÜRÜ"], ["hucre-tutar", "TUTAR"], ["hucre-formul", "KALAN"], ["hucre-tarih", "SÖZ TARİHİ"], ["hucre-cok-satirli", "ADRES"]]) {
    await step(ad, `Tablodaki hücrenin ✎ penceresi: ${kolon}`, async () => {
      await kayitSec("2026/12").catch(() => null);
      await dokunmadan(`hücre ${kolon}`, {
        ac: async () => {
          await sekme("Dosyalar");
          const key = await satirKey("DOSYA NO", "2026/11");
          const index = await page.evaluate(name => window.HOF.tableHeaders(document.querySelector(".dynamic-table")).indexOf(name), kolon);
          const cell = page.locator(`.dynamic-table tbody tr[data-hof-key="${key}"] td`).nth(index);
          await kalem(cell);
        },
        kutu: async () => ({ var: { [kolon]: await page.inputValue(`${TOP} form [name="value"]`) }, beklenen: { [kolon]: SATIR[BASLIK.indexOf(kolon)] } }),
      });
    });
  }

  await step("kart-cok-satirli", "Karttaki ✎: çok satırlı adres (düzeltmesi olmayan kayıt)", async () => {
    await dokunmadan("karttan ADRES", {
      ac: async () => {
        await kayitSec("2026/13");
        await kalem(page.locator(".dynamic-detail-grid > div", { has: page.locator(".detail-label", { hasText: "ADRES" }) }).first());
      },
      kutu: async () => ({ var: { ADRES: await page.inputValue(`${TOP} form [name="value"]`) }, beklenen: { ADRES: ADRES2 } }),
      // Beklenen: soru çıkmadan kapanır. Soru çıkarsa kırmızı yazılır ve kullanıcının basacağı "Üzerine Yaz" ile sürer (satır sonunun akıbeti görünsün; ders 34).
      kaydet: async () => {
        await page.click(`${TOP} button[type="submit"]`);
        await page.waitForFunction(sel => !document.querySelector(sel) || document.querySelectorAll(sel).length > 1, MODAL);
        await human(400);
        const soru = await text(`${TOP} .hof-modal-title`);
        ok(!soru, `değişiklik yokken soru çıkmaz${soru ? `: “${soru}” — ${await text(`${TOP} .hof-modal-text, ${TOP} p`)}` : ""}`);
        if (soru) await page.click(`${TOP} [data-answer="yes"]`);
        await kapali();
      },
    });
  });

  await step("formul-sonrasi", "KALAN penceresi dokunmadan kaydedildikten sonra ÖDENEN değişince KALAN yeniden hesaplanır", async () => {
    const kalan = async () => (await hal()).get("ekran:tablo").find(row => row["DOSYA NO"] === "2026/12").KALAN;
    const key = await kayitSec("2026/12");
    ok(/^5\.?000/.test(await kalan()), `önce KALAN ${await kalan()} (8.000 − 3.000)`);
    await kalem(page.locator(".dynamic-detail-grid > div", { has: page.locator(".detail-label", { hasText: "KALAN" }) }).first());
    await gonder();
    await human(700);
    await must("ÖDENEN 4.500", api.post(`${W}/overrides`, { sourceName: "dataset://ofis", caseKey: key, field: "ÖDENEN", value: "4500,00" }));
    ok(/^3\.?500/.test(await kalan()), `ÖDENEN 4.500 yazılınca KALAN 3.500 olmalı: ${await kalan()}`);
    await tablo();
  });

  await step("liste-pili", "Karttaki açılır liste: aynı seçenek; 'Başka Bir Değer Yaz…' penceresi", async () => {
    const pil = kolon => page.locator(".dynamic-detail-grid > div", { has: page.locator(".detail-label", { hasText: kolon }) }).locator(".hof-choice-pill").first();
    await dokunmadan("DURUM pili, seçili değere tıklama", {
      ac: async () => {
        await kayitSec("2026/13");
        await pil("DURUM").click();
        await page.waitForSelector(".hof-choice-menu");
      },
      kutu: async () => ({ var: { DURUM: await text('.hof-choice-menu [aria-selected="true"]') }, beklenen: { DURUM: "Kapandı" } }),
      kaydet: () => page.click('.hof-choice-menu [aria-selected="true"]'),
    });
    await dokunmadan("ÖDEME TÜRÜ, Başka Bir Değer Yaz", {
      ac: async () => {
        await kayitSec("2026/13");
        await pil("ÖDEME TÜRÜ").click();
        await page.click(".hof-choice-menu [data-other]");
        await page.waitForSelector(`${TOP} form [name="value"]`);
      },
      kutu: async () => ({ var: { v: await page.inputValue(`${TOP} form [name="value"]`) }, beklenen: { v: "Havale" } }),
    });
  });

  await step("kayit-adi", "Kayıt Adını Değiştir", async () => {
    const key = await kayitSec("2026/11");
    await must("ad", api.post(`${W}/overrides`, { sourceName: "dataset://ofis", caseKey: key, field: "Kayıt Adı", value: "Ayşe Hanım (Kadıköy)" }));
    await tablo();
    await dokunmadan("Kayıt Adı", {
      ac: async () => {
        await kayitSec("2026/11");
        await page.waitForFunction(() => /Ayşe Hanım/.test(document.querySelector(".detail-title")?.textContent || ""));
        await page.hover(".detail-title");
        await page.click(".detail-title .hof-name-pencil");
        await page.waitForSelector(`${TOP} form [name="name"]`);
        await human();
      },
      kutu: async () => ({ var: await kutular(), beklenen: { "Kayıt Adı": "Ayşe Hanım (Kadıköy)" } }),
    });
  });

  await step("gecmis", "İşlem geçmişinde Not / Telefon / Haciz Düzelt", async () => {
    const key = await kayitSec("2026/12");
    const yol = ad => `${W}/cases/${encodeURIComponent(key)}/${ad}`;
    await must("not", api.post(yol("notes"), { note: "Arandı, salı günü gelecek\nİkinci satır" }));
    await must("telefon", api.post(yol("phones"), { phone: "0532 987 65 43", label: "Vekil" }));
    await must("haciz", api.post(yol("liens"), { title: "Taşınmaz Haczi", placedAt: "2026-03-14" }));
    await tablo();
    const satir = { not: ["not", { Not: "Arandı, salı günü gelecek\nİkinci satır" }, 0], telefon: ["telefon", { Telefon: "05329876543", Etiket: "Vekil" }, 1], haciz: ["haciz", { "Haciz Başlığı": "Taşınmaz Haczi", "Konulduğu Tarih": "2026-03-14" }, 2] };
    for (const [ad, beklenen] of Object.values(satir)) {
      const metin = { not: "Arandı, salı", telefon: "Vekil", haciz: "Taşınmaz Haczi" }[ad];
      await dokunmadan(`geçmişte ${ad}`, {
        ac: async () => {
          await kayitSec("2026/12");
          await page.waitForSelector("#hof-activity [data-edit]");
          await page.locator("#hof-activity li, #hof-activity article, #hof-activity .hof-activity-item").filter({ hasText: metin }).locator("[data-edit]").first().click();
          await page.waitForSelector(`${TOP} form [name]`);
          await human();
        },
        kutu: async () => ({ var: await kutular(), beklenen }),
      });
    }
  });

  await step("kolon-adlari", "Kolon Adlarını Değiştir", async () => {
    await must("adlar", api.put(`${W}/columns`, { columns: { "SÖZ TARİHİ": "Verilen Söz", TUTAR: "Dosya Borcu" } }));
    await tablo();
    await dokunmadan("Kolon Adları", {
      ac: async () => {
        await kayitSec("2026/11");
        await ayarlar();
        await page.click(`${TOP} [data-columns-edit]`);
        await page.waitForSelector(`${TOP}.is-visible .hof-column-editor form [name="c0"]`);
        await human();
      },
      kutu: async () => ({ var: await kutular(), beklenen: { "SÖZ TARİHİ": "Verilen Söz", TUTAR: "Dosya Borcu", ADRES: "", "DOSYA NO": "" } }),
    });
    await must("adlar geri", api.put(`${W}/columns`, { columns: { "SÖZ TARİHİ": "", TUTAR: "" } }));
    await tablo();
  });

  await step("sutun-sirasi", "Sütunları Sırala (sıra önceden verilmiş)", async () => {
    const sira = ["MÜVEKKİL", "DOSYA NO", ...BASLIK.slice(2)];
    const listede = await page.evaluate(() => window.HOF.tabColumns("Dosyalar").order);
    await must("sıra", api.post(`${W}/columns/order`, { tab: "Dosyalar", order: [...sira, ...listede.filter(name => !sira.includes(name))] }));
    await tablo();
    await dokunmadan("Sütun sırası", {
      ac: async () => {
        await sekme("Dosyalar");
        await ayarlar();
        await page.click(`${TOP} [data-columns-order]`);
        await page.waitForSelector(`${TOP} .hof-order-list li`);
      },
      kutu: async () => ({ var: { sira: (await page.$$eval(`${TOP} .hof-order-list li`, nodes => nodes.map(node => node.dataset.column))).slice(0, 12).join("|") }, beklenen: { sira: sira.join("|") } }),
      kaydet: async () => {
        await page.click(`${TOP} [data-order-save]`);
        await kapali();
      },
    });
  });

  await step("basliklar", "Sayfadaki ✎ başlık düzenleyicisi", async () => {
    const yuvalar = { "brand.subtitle": "Kadıköy Şubesi", "page.title": "Portföy Masası", "categories.title": "Defterler" };
    const ac = slot => async () => {
      await sekme("Dosyalar");
      // 2.5.6 K4: Sayfa ve Sekmeler Başlığı sayfa kutusundaki "Başlıkları Düzenle"den açılır; alt başlığın kalemi yerinde.
      if (slot === "brand.subtitle") {
        await page.locator(`.hof-label-slot:has(> .hof-label-pencil[data-slot="${slot}"])`).first().hover();
        await page.locator(`.hof-label-pencil[data-slot="${slot}"]`).first().click();
      } else await baslikDuzenleyicisiniAc(page, slot);
      await page.waitForSelector(".hof-label-editor [data-save]");
      await human();
    };
    const kaydet = async () => {
      await page.click(".hof-label-editor [data-save]");
      await page.waitForFunction(() => !document.querySelector(".hof-label-editor"));
    };
    for (const slot of Object.keys(yuvalar)) await dokunmadan(`başlık ${slot} (ad verilmemiş)`, { ac: ac(slot), kaydet });
    await must("başlıklar", api.put(`${W}/labels/batch`, { labels: yuvalar }));
    await tablo();
    for (const [slot, deger] of Object.entries(yuvalar))
      await dokunmadan(`başlık ${slot} (ad verilmiş)`, { ac: ac(slot), kaydet, kutu: async () => ({ var: { [slot]: await page.inputValue(".hof-label-editor input, .hof-label-editor textarea") }, beklenen: { [slot]: deger } }) });
  });

  await step("sektor", "Sektörü Düzenle (kendi sektörü)", async () => {
    const { sector } = await must("sektör", api.post(`${W}/sectors/custom`, { name: "Tekne Kiralama", record: "tekne", records: "tekne filosu", expert: "Kaptan", subtitle: "Marina masası", modules: { tahsilat: false, haciz: true }, headers: ["Tekne Adı", "Liman", "Boy (m)"] }));
    ok(Boolean(sector?.id), `kendi sektörü açıldı: ${sector?.id}`);
    await tablo();
    await dokunmadan("Sektör", {
      ac: async () => {
        await ayarlar();
        await page.click(`${TOP} [data-custom-list] [data-edit]`);
        await page.waitForSelector(`${TOP} form.hof-sector-form [name="record"]`);
        await human();
      },
      kutu: async () => ({
        var: await kutular(),
        beklenen: { "Sektörünüzün Adı": "Tekne Kiralama", "Bir kayda ne diyorsunuz?": "tekne", "Çoğulu": "tekne filosu", "Uzman / Sorumlu Rolü": "Kaptan", "Kenar Çubuğu Alt Başlığı": "Marina masası", "Tahsilat ve Kasa Takibi": false, "Haciz Takibi": true, "Bu Sektörü Tanıtan Kolon Başlıkları (isteğe bağlı)": "Tekne Adı, Liman, Boy (m)" },
      }),
      kaydet: async () => {
        await page.click(`${TOP} button[type="submit"]`);
        await page.waitForFunction(() => !document.querySelector("form.hof-sector-form"));
        await human(500);
        await page.keyboard.press("Escape");
        await kapali();
      },
    });
    await tablo();
  });

  await step("sekme-adi", "Sekmeyi Düzenle (tablo sekmesi) ve Sayfanın Adı", async () => {
    await must("sekme adı", api.post(`${W}/tabs/rename`, { tab: "Arşiv", name: "Eski Dosyalar" }));
    await tablo();
    await dokunmadan("Sekme adı", {
      ac: async () => {
        await sekme("Eski Dosyalar");
        await page.click("#hof-tab-edit");
        await page.waitForSelector(`${TOP} form [name="name"]`);
        await human();
      },
      kutu: async () => ({ var: await kutular(), beklenen: { "Sekmenin Adı": "Eski Dosyalar" } }),
    });
    await dokunmadan("Sayfanın adı (Ayarlar)", {
      ac: async () => {
        await ayarlar();
        await page.locator(`${TOP} [data-s-rename]`).first().click();
        await page.waitForSelector(`${TOP} form [name="name"]`);
        await human();
      },
      kaydet: async () => {
        await page.click(`${TOP} form button[type="submit"]`);
        await human(800);
        await page.keyboard.press("Escape");
        await kapali();
      },
    });
  });

  await step("serbest", "Serbest sayfa: sayfa adı, sütun başlığı, hücreler (metin, sayı, tarih, formül, çok satırlı)", async () => {
    const satirlar = [["Kalem", "Tutar", "Vade", "Toplam", "Adres"], ["Kira", "1500,5", "19.11.2026", "=B1*2", "Çam Sok. 9\nKat 4"], ["Aidat", "250", "03.12.2026", "=B2*2", "Ada 5"]];
    const actim = await must("serbest sayfa", api.post(`${W}/free/import`, { name: "Masa Notları", fileName: "masa.xlsx", sheet: { name: "Masa", start: { r: 0, c: 0 }, matrix: satirlar, formulas: [[1, 3, "B2*2"], [2, 3, "B3*2"]] } }));
    await tablo();
    const sayfa = actim.id || app.store.get("SELECT id FROM free_sheets ORDER BY created_at DESC LIMIT 1").id;
    // Dokunmadan kayıt satır sonunu silmişse aynı değer yeniden yazılır (sonraki adım aynı veriyle başlasın).
    const adresHucresi = () => {
      const hucreler = app.store.all("SELECT row_id AS row, col_id AS col, raw FROM free_cells WHERE raw LIKE 'Çam Sok. 9%'");
      if (hucreler.length !== 1) throw new Error(`adres hücresi bulunamadı (${hucreler.length})`);
      return { row: hucreler[0].row, col: hucreler[0].col, raw: "Çam Sok. 9\nKat 4" };
    };
    const izgara = async () => {
      await sekme("Masa Notları");
      await page.waitForSelector(".hof-free-grid tbody tr td");
      await human(500);
    };
    await dokunmadan("Serbest sayfa adı", {
      ac: async () => {
        await izgara();
        await page.click("#hof-tab-edit");
        await page.waitForSelector(`${TOP} form [name="name"]`);
        await human();
      },
      kutu: async () => ({ var: await kutular(), beklenen: { "Sekmenin Adı": "Masa Notları" } }),
    });
    await dokunmadan("Sayfanın Adını Değiştir (sayfa başlığındaki ✎)", {
      ac: async () => {
        await izgara();
        await page.click('[data-act="rename-sheet"]');
        await page.waitForSelector(`${TOP} form [name="name"]`);
        await human();
      },
      kutu: async () => ({ var: await kutular(), beklenen: { "Sayfa Adı": "Masa Notları" } }),
    });
    const hucre = async (r, c) => page.locator(".hof-free-grid tbody tr").nth(r).locator("td").nth(c);
    for (const [ad, c] of [["metin", 0], ["sayı", 1], ["tarih", 2], ["formül", 3], ["çok satırlı metin", 4]])
      await dokunmadan(`Serbest hücre: ${ad}`, {
        ac: async () => {
          await izgara();
          await (await hucre(0, c)).dblclick({ position: { x: 8, y: 10 } });
          await page.waitForFunction(() => document.activeElement?.classList.contains("hof-free-editor") && !document.activeElement.classList.contains("is-ready"));
          await human();
        },
        kaydet: async () => {
          await page.keyboard.press("Enter");
          await human(600);
        },
      });
    await dokunmadan("Serbest sayfa formül çubuğu: çok satırlı metin", {
      ac: async () => {
        await must("adres geri", api.put(`${W}/free/${sayfa}/cells`, { cells: [adresHucresi()] }));
        await tablo();
        await izgara();
        await (await hucre(0, 4)).click({ position: { x: 8, y: 10 } });
        await page.click(".hof-free-bar");
        await human();
      },
      onceAc: true,
      kaydet: async () => {
        await page.keyboard.press("Enter");
        await human(600);
      },
      kez: 1,
    });
    await dokunmadan("Serbest sayfa kaydının kartı: Düzenle", {
      ac: async () => {
        await izgara();
        await (await hucre(1, 0)).click({ position: { x: 8, y: 10 } });
        await page.waitForFunction(() => /Aidat/.test(document.querySelector(".detail-title")?.textContent || ""));
        await page.click('.hof-case-actions [data-case-action="edit"]');
        await page.waitForSelector(`${TOP} form [name="f0"]`);
        await human();
      },
      kutu: async () => ({ var: await kutular(), beklenen: { Kalem: "Aidat", Tutar: "250", Vade: "03.12.2026", Adres: "Ada 5" } }),
    });
    await dokunmadan("Serbest sütun başlığı", {
      ac: async () => {
        await izgara();
        await page.locator(".hof-free-grid thead [data-act='rename-col']").first().locator("xpath=ancestor::th").hover();
        await page.locator(".hof-free-grid thead [data-act='rename-col']").first().click();
        await page.waitForFunction(() => document.activeElement?.classList.contains("hof-free-editor"));
        await human();
      },
      kaydet: async () => {
        await page.keyboard.press("Enter");
        await human(600);
      },
    });
    await tablo();
  });

  await step("personel-karti", "Personel Kartını Düzenle: 15 alan + fotoğraf; çalışan, ayrılacak ve ayrılmış", async () => {
    const kart = { fullName: "Selin Öz", birthDate: "1991-04-23", tcNo: "10000000146", position: "Muhasebe Uzmanı", salary: "48750,25", bankName: "Ziraat Bankası", iban: "TR330006100519786457841326", hireDate: "2022-02-14", leaveDate: "2026-11-30", usedLeaveDays: "11", email: "selin@ornek.com", phone: "0533 222 33 44", education: "Lisans", specialty: "Bordro", address: "Palmiye Cad. 7\nKat 3", photo: FOTO };
    const liste = await must("personel yetki", api.get(`${W}/staff`));
    if (!liste.education.includes(kart.education)) kart.education = liste.education[2];
    await must("personel kartı", api.post(`${W}/staff`, kart));
    await must("ayrılmış", api.post(`${W}/staff`, { fullName: "Cem Eski", hireDate: "2020-05-04", leaveDate: "2026-06-29", salary: "31000", education: liste.education[1] }));
    const formda = { "Ad Soyad": "Selin Öz", "Doğum Tarihi": "1991-04-23", "TC No": "10000000146", "Görevi": "Muhasebe Uzmanı", "Maaş": "48.750,25", "Banka Adı": "Ziraat Bankası", IBAN: "TR33 0006 1005 1978 6457 8413 26", "İşe Giriş Tarihi": "2022-02-14", "İşten Ayrılış Tarihi": "2026-11-30", "Kullanılan İzinler": "11", "Kişisel E-Posta": "selin@ornek.com", Telefon: "0533 222 33 44", "Öğrenim Durumu": kart.education, "Uzmanlık Alanı": "Bordro", Adres: "Palmiye Cad. 7\nKat 3" };
    const ac = (ad, grup) => async () => {
      await tablo();
      await page.click('#hof-sidecard [data-action="reports"]');
      await page.waitForSelector(`${TOP} [data-staff-tab="${grup}"]`);
      await page.click(`${TOP} [data-staff-tab="${grup}"]`);
      await page.locator(`${TOP} tr[data-staff-id]`, { hasText: ad }).click();
      await page.click(`${TOP} [data-staff-card-act="edit"]`);
      await page.waitForSelector(`${TOP} .hof-staff-form form [name="fullName"]`);
      await human();
    };
    const kaydet = async () => {
      await page.click(`${TOP} form button[type="submit"]`);
      await page.waitForFunction(() => !document.querySelector(".hof-staff-form"));
    };
    await dokunmadan("Personel kartı (ayrılacak)", { ac: ac("Selin Öz", "active"), kaydet, kutu: async () => ({ var: { ...(await kutular()), foto: await page.locator(`${TOP} img.hof-staff-photo`).count() }, beklenen: { ...formda, foto: 1 } }) });
    await dokunmadan("Personel kartı (ayrılmış, çoğu alan boş)", { ac: ac("Cem Eski", "left"), kaydet, kutu: async () => ({ var: await kutular(), beklenen: { "Ad Soyad": "Cem Eski", "İşten Ayrılış Tarihi": "2026-06-29", "Maaş": "31.000,00", "TC No": "", "Kullanılan İzinler": "" } }) });
    await tablo();
  });

  await step("profil", "Profilim", async () => {
    await dokunmadan("Profilim", {
      ac: async () => {
        await kullaniciMenusunde(page, "profile"); // 2.5.6 K3
        await page.waitForSelector(`${TOP} form [name="name"]`);
        await human();
      },
    });
  });

  await step("rapor-sutunlari", "Ayrıntılı Cari Ekstre › Sütunlar (bir kolon gizliyken başka kolonu kaldır, geri koy)", async () => {
    const MAIN = `${TOP} [data-rc-main]`;
    const ac = async () => {
      await page.evaluate(id => window.HOF.accounts.open(id), cari.id);
      await page.click(`${TOP} [data-act="detailStatement"]`);
      await page.waitForSelector(`${MAIN}[aria-busy="false"] [data-rc-cols] > summary`);
      await page.click(`${MAIN} [data-rc-cols] > summary`);
      await page.waitForSelector(`${MAIN} [data-rc-cols][open] input[data-col]`);
      await human();
    };
    const kutu = ad => page.click(`${MAIN} [data-rc-cols] input[data-col="${ad}"]`).then(() => page.waitForTimeout(400)).then(() => page.waitForSelector(`${MAIN}[aria-busy="false"] [data-rc-cols] input[data-col="${ad}"]:not([disabled])`));
    const kapat = async () => {
      for (let i = 0; i < 6 && (await page.$(MODAL)); i += 1) {
        await page.keyboard.press("Escape");
        await human(300);
      }
      await kapali();
    };
    await ac();
    const kolonlar = await page.$$eval(`${MAIN} [data-rc-cols] input[data-col]`, nodes => nodes.map(node => node.dataset.col));
    await kutu(kolonlar.at(-1));
    await kapat();
    await dokunmadan("Rapor sütunları", {
      ac,
      kutu: async () => ({ var: Object.fromEntries(await page.$$eval(`${MAIN} [data-rc-cols] input[data-col]`, nodes => nodes.map(node => [node.dataset.col, node.checked]))), beklenen: Object.fromEntries(kolonlar.map((ad, index) => [ad, index !== kolonlar.length - 1])) }),
      kaydet: async () => {
        await kutu(kolonlar[2]);
        await kutu(kolonlar[2]);
        await kapat();
      },
    });
  });

  await step("personel-gozuyle", "Aynı pencereler yetkisi az kullanıcıyla (Personel): kayıt kartı, geçmişte not, Profilim", async () => {
    const yonetici = page;
    page = await giris(personel.username, personel.password);
    try {
      await tablo();
      await dokunmadan("personel: kayıt kartı", {
        ac: async () => {
          await kayitSec("2026/13");
          await page.click('.hof-case-actions [data-case-action="edit"]');
          await page.waitForSelector(`${TOP} form [name="f0"]`);
          await human();
        },
      });
      await must("personelin göreceği not", api.post(`${W}/cases/${encodeURIComponent("2026/13")}/notes`, { note: "Yöneticinin notu\nikinci satır" }));
      await tablo();
      await dokunmadan("personel: geçmişte not", {
        ac: async () => {
          await kayitSec("2026/13");
          await page.locator("#hof-activity li, #hof-activity article, #hof-activity .hof-activity-item").filter({ hasText: "Yöneticinin notu" }).locator("[data-edit]").first().click();
          await page.waitForSelector(`${TOP} form [name="note"]`);
          await human();
        },
        kutu: async () => ({ var: await kutular(), beklenen: { Not: "Yöneticinin notu\nikinci satır" } }),
      });
      await dokunmadan("personel: Profilim", {
        ac: async () => {
          await kullaniciMenusunde(page, "profile"); // 2.5.6 K3
          await page.waitForSelector(`${TOP} form [name="name"]`);
        },
        kutu: async () => ({ var: await kutular(), beklenen: { "Ad Soyad": "Derya Ak" } }),
      });
    } finally {
      await page.context().close();
      page = yonetici;
    }
  });

  // ---------- Yönetim ----------
  const kisi = `#adm-users tr[data-id="${deryaId}"]`;
  await step("kullanici", "Yönetim › Kullanıcılar: ad, kullanıcı adı, rol listesi, Aktif / Pasif", async () => {
    for (const [alan, deger] of [["name", "Derya Ak"], ["username", "derya"]])
      await dokunmadan(`Kullanıcı ${alan}`, {
        ac: async () => {
          await yonetim("users");
          await page.click(`${kisi} [data-edit="${alan}"]`);
          await page.waitForSelector(`${kisi} [data-inline="${alan}"] form input`);
        },
        kutu: async () => ({ var: { [alan]: await page.inputValue(`${kisi} [data-inline="${alan}"] form input`) }, beklenen: { [alan]: deger } }),
        kaydet: async () => {
          await page.click(`${kisi} .adm-inline-ok`);
          await page.waitForSelector(`${kisi} [data-inline="${alan}"] form`, { state: "detached" });
        },
      });
  });

  await step("kisiye-ozel-yetki", "Yönetim › Kullanıcılar › Yetkiler (kişiye özel ekli ve kaldırılmış yetki)", async () => {
    await patch("yetki", `/api/admin/users/${deryaId}`, { grants: { add: ["cash.view", "staff.view"], remove: ["phones.create"] } });
    const kullanici = (await must("kullanıcılar", api.get("/api/admin/users"))).find(user => user.id === deryaId);
    const ac = async () => {
      await yonetim("users");
      await page.click(`${kisi} [data-perms]`);
      await page.waitForSelector(`.adm-perm-row[data-perm-for="${deryaId}"] [data-perm-save]`);
      await human();
    };
    await dokunmadan("Kişiye özel yetki", {
      ac,
      kutu: async () => ({ var: { yetkiler: (await page.$$eval(".adm-perm-row [data-perm]:checked", nodes => nodes.map(node => node.dataset.perm))).sort().join(",") }, beklenen: { yetkiler: [...kullanici.permissions].sort().join(",") } }),
      kaydet: async () => {
        await page.click(".adm-perm-row [data-perm-save]");
        await page.waitForSelector(".adm-perm-row", { state: "detached" });
      },
    });
    // 2.5.5 E19: ekranda kutusu olmayan (bu sürümde gelmemiş özelliğin) kişiye eklenmiş yetkisi de aynen kalır (2.1.0 göçünün yazdığı kayıt).
    await patch("göç yetkisi", `/api/admin/users/${deryaId}`, { grants: { add: ["cash.manage", "bank.statement", "bank.reconcile"], remove: [] } });
    await dokunmadan("Kişiye özel yetki (kutusu olmayan ekli yetki)", {
      ac,
      kaydet: async () => {
        await page.click(".adm-perm-row [data-perm-save]");
        await page.waitForSelector(".adm-perm-row", { state: "detached" });
      },
    });
    // 2.5.5 F1: 2.5.4 ve öncesinin ekranından kaydedilmiş Muhasebe kullanıcısı (kutusu olmayan iki yetki çıkarılmış): kimse yetki kazanmaz.
    const { roleKey } = kullanici;
    await patch("çıkarılmış yetki", `/api/admin/users/${deryaId}`, { role: "muhasebe", grants: { add: [], remove: ["bank.statement", "bank.reconcile"] } });
    await dokunmadan("Kişiye özel yetki (eski ekranın çıkardığı yetkiler)", {
      ac,
      kaydet: async () => {
        await page.click(".adm-perm-row [data-perm-save]");
        await page.waitForSelector(".adm-perm-row", { state: "detached" });
      },
    });
    await patch("rolü geri", `/api/admin/users/${deryaId}`, { role: roleKey, grants: { add: ["cash.manage"], remove: [] } });
  });

  await step("rol", "Yönetim › Roller › Rolü düzenle; o roldeki kişiye özel yetki", async () => {
    const izinler = ["cash.view", "accounts.view", "notes.write", "staff.view", "bank.view"];
    const rol = await must("rol", api.post("/api/admin/roles", { name: "Vezne", description: "Yalnız kasaya bakan", permissions: izinler }));
    const kayitli = JSON.parse(app.store.get("SELECT permissions_json AS p FROM roles WHERE id = ?", rol.id).p).filter(key => izinler.includes(key));
    ok(kayitli.length === izinler.length, `rol ${kayitli.length} yetkiyle açıldı`);
    const kart = `#adm-role-list [data-role="${rol.id}"]`;
    await dokunmadan("Rol", {
      ac: async () => {
        await yonetim("users");
        await page.click(`${kart} [data-role-edit]`);
        await page.waitForSelector(`${TOP} form [name="description"]`);
        await human();
      },
      kutu: async () => {
        const kutu = await kutular();
        return { var: { ad: kutu["Rol Adı"], aciklama: kutu["Kısa Açıklama"], yetki: (await page.$$eval(`${TOP} [data-perm]:checked`, nodes => nodes.map(node => node.dataset.perm))).sort().join(",") }, beklenen: { ad: "Vezne", aciklama: "Yalnız kasaya bakan", yetki: [...izinler].sort().join(",") } };
      },
    });
    await patch("rol ver", `/api/admin/users/${deryaId}`, { role: rol.id, grants: { add: ["stock.view"], remove: ["bank.view"] } });
    await dokunmadan("Özel roldeki kişinin yetkisi", {
      ac: async () => {
        await yonetim("users");
        await page.click(`${kisi} [data-perms]`);
        await page.waitForSelector(".adm-perm-row [data-perm-save]");
        await human();
      },
      kaydet: async () => {
        await page.click(".adm-perm-row [data-perm-save]");
        await page.waitForSelector(".adm-perm-row", { state: "detached" });
      },
    });
  });

  await step("sirket", "Yönetim › Şirketler: Adını / Kodunu Değiştir; şirket yetkisi (kaldır, geri koy)", async () => {
    await must("şirket adı", api.put("/api/companies/001", { code: "007", name: "Çetin ve Ortakları Ltd. Şti." }).then(async res => (res.status === 200 ? res : api.put(`/api/companies/${(await must("şirketler", api.get("/api/companies"))).companies[0].id}`, { code: "007", name: "Çetin ve Ortakları Ltd. Şti." }))));
    const ikinci = await must("ikinci şirket", api.post("/api/companies", { code: "015", name: "Marina İşletmesi" }));
    const ilk = (await must("şirketler", api.get("/api/companies"))).companies.find(item => item.root);
    const beklenen = { [ilk.id]: ["007", "Çetin ve Ortakları Ltd. Şti."], [ikinci.company?.id || ikinci.id]: ["015", "Marina İşletmesi"] };
    for (const [id, [kod, ad]] of Object.entries(beklenen))
      await dokunmadan(`Şirketin Adı ve Kodu ${kod}`, {
        ac: async () => {
          await yonetim("companies");
          await page.click(`#adm-companies [data-company="${id}"] [data-c-edit]`);
          await page.waitForSelector(`${TOP} form [name="code"]`);
          await human();
        },
        kutu: async () => ({ var: await kutular(), beklenen: { "Şirket Kodu": kod, Unvan: ad } }),
      });
    const idler = Object.keys(beklenen);
    await must("şirket yetkisi", api.put(`/api/companies/access/${deryaId}`, { companies: idler }));
    const kutu = id => `#adm-company-access [data-access-user="${deryaId}"][value="${id}"]`;
    await dokunmadan("Şirket yetkisi", {
      ac: () => yonetim("companies"),
      kutu: async () => ({ var: Object.fromEntries(await Promise.all(idler.map(async id => [id, await page.isChecked(kutu(id))]))), beklenen: Object.fromEntries(idler.map(id => [id, true])) }),
      kaydet: async () => {
        await page.click(kutu(idler[1]));
        await human(500);
        await page.click(kutu(idler[1]));
        await human(500);
      },
      // Kişinin son açtığı şirket: yetkisi kalkan şirketten çıkar (lib/companies.mjs setAccess) — burada seçim yok, izin gerekmez.
    });
  });

  await step("sistem", "Yönetim › Sistem: Ofis Adı, Eksi Bakiye Denetimi, Ağ Bağlantısı, Güncellemeler, Dönem Kilidi", async () => {
    await must("ofis", api.put("/api/admin/office", { name: "Çetin & Ortakları" }));
    await must("eksi", api.put("/api/admin/negative-policy", { cash: "block" }));
    const ag = { mode: "manual", address: "vekil.firma.local:8080", username: "ofis\\derya", password: "Gizli-Vekil:2026@", bypass: "10.0.0.0/8, *.firma.local" };
    await must("ağ", api.put("/api/admin/network", ag));
    const ac = () => yonetim("system");
    await dokunmadan("Ofis Adı", { ac, kutu: async () => ({ var: { ad: await page.inputValue("#adm-office-name") }, beklenen: { ad: "Çetin & Ortakları" } }), kaydet: () => page.click("#adm-office-save") });
    await dokunmadan("Eksi Bakiye Denetimi", { ac, kutu: async () => ({ var: { cash: await page.inputValue("#adm-negative-cash") }, beklenen: { cash: "block" } }), kaydet: () => page.click("#adm-negative-save") });
    const agKutu = async () => ({ mode: await page.$eval('#adm-network input[name="mode"]:checked', node => node.value), address: await page.inputValue("#adm-network-address"), username: await page.inputValue("#adm-network-username"), bypass: await page.inputValue("#adm-network-bypass") });
    const { password, ...agBeklenen } = ag;
    await dokunmadan("Ağ: elle vekil sunucu (parolalı)", { ac, kutu: async () => ({ var: await agKutu(), beklenen: { ...agBeklenen, address: /vekil\.firma\.local:8080/.test((await agKutu()).address) ? (await agKutu()).address : ag.address } }), kaydet: () => page.click("#adm-network-save") });
    await must("ağ kapalı", api.put("/api/admin/network", { mode: "none", bypass: ag.bypass }));
    await dokunmadan("Ağ: vekil sunucu kapalı, kayıtlı adres duruyor", { ac, kutu: async () => ({ var: await agKutu(), beklenen: { mode: "none", username: ag.username, bypass: ag.bypass } }), kaydet: () => page.click("#adm-network-save") });
    await dokunmadan("Güncelleme ayarı: Otomatik Güncelleme (kapat, aç) ve kanal", {
      ac,
      kutu: async () => ({ var: { auto: await page.isChecked("#adm-update-auto"), kanal: await page.inputValue("#adm-update-channel") }, beklenen: { auto: true, kanal: "beta" } }),
      kaydet: async () => {
        for (let i = 0; i < 2; i += 1) {
          await page.click("#adm-update-auto");
          await human(600);
        }
      },
    });
    await must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-07-31" }));
    await dokunmadan("Dönem kilidi: aynı günle yeniden Kilitle", {
      ac: async () => {
        await ac();
        await page.waitForSelector("#adm-period-save:not([disabled])");
      },
      kutu: async () => ({ var: { gun: await page.inputValue("#adm-period-date") }, beklenen: { gun: "2026-07-31" } }),
      kaydet: async () => {
        await page.click("#adm-period-save");
        await page.waitForSelector("#adm-period-save:not([disabled])");
        await human(1500);
      },
    });
    await must("kilit kaldır", api.put("/api/admin/period-lock", { lockedUntil: "" }));
  });

  await step("mobil", "Yönetim › Mobil Cihazlar: Uzaktan Bağlanabilir (kaldır, geri ver)", async () => {
    await must("izin", api.put(`/api/admin/mobile/access/${deryaId}`, { remote: true }));
    const kutu = `[data-mobile-user="${deryaId}"] [data-mobile-remote]`;
    await dokunmadan("Mobil erişim", {
      ac: async () => {
        await yonetim("mobile");
        await page.waitForSelector(kutu);
      },
      kutu: async () => ({ var: { izin: await page.isChecked(kutu) }, beklenen: { izin: true } }),
      kaydet: async () => {
        for (let i = 0; i < 2; i += 1) {
          await page.click(kutu);
          await human(800);
        }
      },
    });
  });

  await step("whatsapp", "Yönetim › WhatsApp: Bilgileri Değiştir (Elle Bağla) ve Gönderim Onayı", async () => {
    await must("bağla", api.put(`${W}/whatsapp/connection`, WA));
    await must("sına", api.post(`${W}/whatsapp/connection/test`, {}));
    await must("onay", api.put(`${W}/whatsapp/ack`, { ack: true }));
    // Kaydet ve Sına bağlantıyı sınar, eksik şablonu açar ve ikisinin SON SONUCUNU yazar (kayıttan sonraki işin sonucu, girilen bilgi değil). Şablonlar burada açılır ve sonuç
    // kararlı hâle getirilir ki kaydın kendisinin değiştirdiği bir şey görünsün.
    for (let i = 0; i < 2; i += 1) {
      await must("şablonlar", api.post(`${W}/whatsapp/templates/ensure`, {}));
      await must("sına", api.post(`${W}/whatsapp/connection/test`, {}));
    }
    await dokunmadan("WhatsApp bağlantısı", {
      ac: async () => {
        await yonetim("whatsapp");
        await page.click('[data-wa-action="connect"]');
        await page.waitForSelector(`${TOP} form [name="phoneNumberId"]`);
        await human();
      },
      kutu: async () => ({ var: Object.fromEntries(await Promise.all(["phoneNumberId", "wabaId", "appId", "token"].map(async ad => [ad, await page.inputValue(`${TOP} form [name="${ad}"]`)]))), beklenen: { phoneNumberId: WA.phoneNumberId, wabaId: WA.wabaId, appId: WA.appId, token: "" } }),
      kaydet: async () => {
        await gonder();
        await human(2500);
      },
    });
    await dokunmadan("WhatsApp gönderim onayı (kaldır, geri ver)", {
      ac: async () => {
        await yonetim("whatsapp");
        await page.waitForSelector("[data-wa-ack]");
      },
      kutu: async () => ({ var: { onay: await page.isChecked("[data-wa-ack]") }, beklenen: { onay: true } }),
      kaydet: async () => {
        for (let i = 0; i < 2; i += 1) {
          await page.click("[data-wa-ack]");
          await human(900);
        }
      },
    });
  });

  await step("kart-notu", "Karttaki not kutusu (haciz takipli sektör): Notu Kaydet — kayıtlı notla ve notsuz", async () => {
    const { sector } = await must("sektör", api.post(`${W}/sectors/custom`, { name: "Takip Masası", record: "dosya", modules: { tahsilat: true, haciz: true } }));
    await must("sektörü uygula", api.post(`${W}/insight/sector`, { sectorId: sector.id, source: "manual" }));
    await must("kart notu", api.put(`${W}/case-notes/${encodeURIComponent("2026/12")}`, { note: "Evraklar kasada\nAnahtar Mert'te" }));
    await tablo();
    for (const [no, not, ad] of [["2026/12", "Evraklar kasada\nAnahtar Mert'te", "kayıtlı not"], ["2026/13", "kapatıldı", "not yazılmamış; kutuda tablodaki açıklama"]])
      await dokunmadan(`Kart notu (${ad})`, {
        ac: async () => {
          await kayitSec(no);
          await page.locator(".note-section textarea").scrollIntoViewIfNeeded();
          await human();
        },
        kutu: async () => ({ var: { not: await page.inputValue(".note-section textarea") }, beklenen: { not } }),
        kaydet: () => page.click(".note-section .save-note"),
      });
  });

  await step("yeniden-yukleme", "Hücre penceresi dokunmadan kaydedilen kayıtta Excel'in yeni değeri yine gelir", async () => {
    await tablo();
    await kayitSec("2026/12");
    await kalem(page.locator(".dynamic-detail-grid > div", { has: page.locator(".detail-label", { hasText: "TELEFON" }) }).first());
    await gonder();
    await human(700);
    const yeni = matrix.map((row, index) => (index === 2 ? row.with(2, "0555 000 12 12") : index === 3 ? row.with(2, "0555 000 13 13") : row));
    const hazir = await must("yeniden yükle", api.post(`${W}/dataset/stage`, { kind: "excel", fileName: "dosyalar.xlsx", sheets: [{ name: "Dosyalar", matrix: yeni, start: { r: 0, c: 0 }, formulas, validations }] }));
    await must("uygula", api.post(`${W}/dataset/commit`, { stageId: hazir.stageId, mode: "replace", confirm: true }));
    const satirlar = (await hal()).get("ekran:tablo");
    const telefon = no => satirlar.find(row => row["DOSYA NO"] === no)?.TELEFON;
    ok(telefon("2026/13") === "0555 000 13 13", `penceresi hiç açılmayan kayıt Excel'in yeni telefonunu gösteriyor: ${telefon("2026/13")}`);
    ok(telefon("2026/12") === "0555 000 12 12", `penceresi dokunmadan kaydedilen kayıt da göstermeli (0555 000 12 12): ${telefon("2026/12")}`);
  });
} finally {
  await browser.close().catch(() => null);
  await server.close().catch(() => null);
  await graph.close?.();
  fs.rmSync(root, { recursive: true, force: true });
}
ok(!hatalar.length, `sayfada betik hatası yok${hatalar.length ? `: ${hatalar.join(" | ")}` : ""}`);
console.log(`\nKoşulan adım: ${kosulanlar.length}\n${passed} geçti, ${failed} kaldı`);
process.exit(failed ? 1 : 0);
