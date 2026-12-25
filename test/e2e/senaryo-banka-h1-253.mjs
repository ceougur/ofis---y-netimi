// 2.5.3 H1 (mali müşavir incelemesi H-1, ORTA; F-7 = A — kullanıcı kararı 11.12.2026 "önerilerinin hepsini uygun"): Banka → Hareketler →
// + Diğer İşlem formunda İşlem Türü "Diğer Gelir"den "Diğer Gider"e geçince kapalı "Gelişmiş Seçenekler" altındaki hesap kutusu ilk seçeneğe
// (653 · Komisyon Giderleri) düşüyor, kayıt 653'e yazılıyordu. KURAL (kural kitabı K-12, F-7 = A): Diğer Gider varsayılanı 659, Diğer Gelir 649 —
// Banka Ayarları → Hesap Eşlemeleri'nde değiştirilmişse AYARDAKİ; tür değişince hesap YENİ türün varsayılanına kurulur; Düzelt kaydın KENDİ
// hesabıyla açılır; hesap kutusu ve ipucu ("Kira, elektrik gibi genel giderlerde 770 seçin"; yalnız Diğer Gider) Gelişmiş Seçenekler'in DIŞINDA.
// Beklenen hesaplar KURAL METNİNDEN (ders 5 / 40); deftere giden hesap VERİ TABANINDAN (bank_lines gelir / gider satırı) ve kayıt isteğinin
// gövdesinden okunur (ders 3, 12). GERÇEK tarayıcı, sahte saat (config.now + sayfa saati; ders 13).
//
// DERS 59 — hangi yanlış kod bu testi geçerdi? (her adım ayrı yanlış yolu ayırt eder)
//  A  Gelir → Gider (klavye) 659 · Gelir → Gider (fare) 659: "ilk seçenek" (653) ve "önceki türün değeri" (649 listede yok → 653) kırmızı.
//     Yalnız klavye ya da yalnız fare yolunu düzelten kod öbür satırda kırmızı.
//  B  Gelir → Gider → Gelir 649: "ilk seçenek" 642, "önceki türün değeri" (653/659 listede yok → 642) kırmızı.
//  C  Gider'de elle 770 → Kart Borcu Ödemesi → Gider 659 ve Gelir → Kredi Kullanımı → Gider 659: "türler arası son seçimi hatırlayan" kod (770)
//     kırmızı. AYIRT EDEMEDİĞİ: eski kod (ara türde liste boşalınca değer silindiği için 659'a rastlantıyla döner) — A/B/E/F/G eski kodu ayırt eder.
//  D  Diğer Gider'de elle 770, sonra Tutar / Açıklama değişir → 770: "her eşitlemede varsayılana döndüren" kod (659) kırmızı.
//  E  Ayarda Diğer Gider 770, Diğer Gelir 642: Gelir → Gider 770, Gider → Gelir 642: "659 / 649'u sabit yazan" kod kırmızı (ayar okunmuyor);
//     "ilk seçenek" 653 / 642 — Gelir yönünde ilk seçenek 642 ile ÇAKIŞIR, Gider yönü (770 ≠ 653) ayırt eder.
//  F  Planlı İşlem formu Gelir → Gider → Planla → Gerçekleştir 659: planın kayıtlı hesabı Gerçekleştir'de aynen yazılır; plan yolu ayrı düzeltilmemişse kırmızı.
//  G  Eski 653 Diğer Gider kaydının Düzelt'i 653 açılır ve 653 yazar; eski 646 Diğer Gelir kaydı 646: "Düzelt'te varsayılana dönen" kod (659 / 649) kırmızı.
//  H  Görünürlük: Gelişmiş Seçenekler KAPALIYKEN kutu görünür (hesaplanmış stil + kapalı details'in içinde değil); ipucu yalnız Diğer Gider'de;
//     Kart Borcu / Kredi / Masraf türlerinde kutu yok; kutu komşusuyla aynı yazı ailesi / punto / yükseklik / çerçeve (ders 57).
//  K  Kasa (komşu): "− Ödeme" ve "+ Tahsilat" formlarında hesap kutusu ve İşlem Türü seçicisi YOK (hata yolu yok).
//  L  Planlı işlemin tutarına eklenen ikinci tutar (2.5.5 son inceleme): kredi taksiti 500 + 77,25 faiz. Pencere yalnız 500 gösteriyordu; bankanın çektiği 577,25 yazılınca faiz ikinci kez
//     düşüyordu (654,50). Anapara ve faiz ayrı kutuda, toplam yazılı; dokunmadan 577,25; değişen faizle (80,25) 580,25; boşaltılan faizle 500. "Faizi göndermeyen" kod son ikisinde (577,25)
//     kırmızı. Ödenen faizin vergisi aynı yoldan; transfer ücreti ve faiz stopajı yazıyla.
//
// 2.5.3 H1b (dar kontrol H1-DK-1 ORTA; S-H1DK2-1 = A kullanıcı kararı 12.12.2026 "önerini uygula"; H1-DK-3): Banka Ayarları EKRANDAN değişince
// SAYFA YENİLENMEDEN açılan formlar ayardaki hesabı kurar (önbellek önceden DOLU — form ayardan önce bir kez açılır; yoksa adım hatayı göremez);
// Gerçekleştir formunda planın kayıtlı hesabı yazıyla görünür ("Hesap: <kod> · <hesap planındaki adı>"), deftere o hesap gider. Beklenen kural metninden
// (K-12: varsayılan 659 / 649, ayarda değiştirilmişse ayardaki; S-H1DK2-1 = A: plan kendi hesabını taşır, değişmez); hesap adları Tekdüzen Hesap Planı'ndan.
//  Ia Ayar ekrandan Diğer Gider 770 / Diğer Gelir 642 → yenilemeden + Diğer İşlem: Gelir 642, Gider (klavye) 770, defter 770. "Önbelleği yalnız sayfa
//     yenilemede boşaltan" kod 649 / 659 ile, "yalnız Gider kutusunu tazeleyen" kod Gelir 649 ile, "659'u sabit yazan" kod 659 ile kırmızı.
//  Ie Aynı kayıtta Banka Masrafları 653, Faiz Geliri 649 → Masraf ve Faiz formunun Gelişmiş notu yenilemeden 653 / 649 (eski not 770 / 642).
//  Ib Ayarlar ekrandan sıfırlanır (önbellek 770 / 642 ile DOLU) → yenilemeden Gelir 649, Gider 659, defter 659: sıfırlamada boşaltmayan kod 642 / 770.
//  Id + Planlı İşlem'de Ia'nın aynısı → Planla → Gerçekleştir: satır "Hesap: 770 · Genel Yönetim Giderleri", defter 770.
//  Ic Aynı kullanıcı İKİ sekme: sekme 1'de form bir kez açılır; sekme 2'de Diğer Gider 770 kaydedilir; sekme 1 yenilemeden 770, defter 770. "Yalnız aynı
//     sekmeyi düzelten" kod 659 ile kırmızı.
//  If Plan kendi hesabıyla (ayar 659 / 649 iken): elle 653 seçilmiş AYLIK Diğer Gider planı → Gerçekleştir'de "Hesap: 653 · Komisyon Giderleri", defter B 653,
//     sonraki dönemin planı yine 653; elle 642 seçilmiş Diğer Gelir planı → "Hesap: 642 · Faiz Gelirleri", defter A 642; Masraf planında satır YOK. "Gerçekleştir'de
//     ayardaki varsayılanı gösteren" kod 659 / 649 ile, "her planda satır gösteren" kod Masraf planında kırmızı. F adımı 659 planında "Hesap: 659 · …".
//     AYIRT EDEMEDİĞİ: satır ile defter ayrı kaynaktan (satır planın yükünden, defter sunucudan) — satırın yanlış yazılıp defterin doğru olduğu kod If'de kırmızı;
//     ikisinin birlikte yanlış olması sunucu değişikliği ister (sunucu bu turda değişmez).
// Eski kodda (t253-d3c) A, B, E, F, G, H kırmızıdır (t253-d3e'de H1 var: Ia, Ib, Ic, Id, Ie, If ve F'nin satırı kırmızı); DEPO=<eski kopya> ile koşulur. H1_EKRAN=<klasör> verilirse masaüstü ve 390 px ekran görüntüleri yazılır.
// Çıkış: "N geçti, M kaldı".
import { mkdtempSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

const ROOT = process.env.DEPO ? path.resolve(process.env.DEPO) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const { createApp } = await import(pathToFileURL(path.join(ROOT, "server", "app.mjs")).href);
const { createClient, installPageClock } = await import(pathToFileURL(path.join(ROOT, "test", "helpers.mjs")).href);

const PASS = "Prova-Admin-2026!";
const NOW = "2026-03-20T12:00:00+03:00";
const TODAY = "2026-03-20";
const SHOTS = process.env.H1_EKRAN ? path.resolve(process.env.H1_EKRAN) : "";
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const root = mkdtempSync(path.join(tmpdir(), "destekofis-h1-253-"));
const app = createApp({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, now: NOW, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0", HUKUK_LICENSE_URL: "http://127.0.0.1:9" }, license: { enforce: false, machineId: "a1b2c3d4e5f60718293a4b5c6d7e8f46" }, startLicenseTimers: false });
const { port } = await app.listen(0, "127.0.0.1");
const BASE = `http://127.0.0.1:${port}`;
const unwrap = r => (r.data && typeof r.data === "object" && "ok" in r.data ? (r.data.ok ? r.data.data : r.data) : r.data);
const api = createClient(BASE);
await api.login("admin", PASS);
const must = async (label, promise) => {
  const res = await promise;
  if (res.status !== 200) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
  return unwrap(res);
};
await must("kurulum geç", api.post("/api/workspace/bank/setup/dismiss", {}));
const ziraat = await must("hesap", api.post("/api/workspace/bank/accounts", { bankName: "Ziraat Bankası", name: "Ana TL Hesabı", kind: "demand", opening: { date: "2026-03-01", amount: "100.000", confirmed: true } }));
await must("kart", api.post("/api/workspace/bank/accounts", { bankName: "Garanti BBVA", name: "Şirket Kartı", kind: "card", creditLimit: "50.000", opening: { date: "2026-03-01", amount: "5.000", confirmed: true } }));
await must("kredi", api.post("/api/workspace/bank/accounts", { bankName: "Garanti BBVA", name: "Ticari Kredi", kind: "loan", opening: { date: "2026-03-01", amount: "0", confirmed: true } }));

// Deftere giden hesap: banka hareketinin gelir / gider satırı (bank_lines), açıklamayla bulunur; ters kaydedilmiş (Düzelt'in eskisi) dışarıda.
const db = () => new DatabaseSync(app.config.dbPath, { readOnly: true });
const glRows = description => {
  const handle = db();
  try {
    return handle.prepare("SELECT e.no AS no, e.type AS type, e.status AS status, l.role AS role, l.gl AS gl, l.side AS side, l.try_minor AS minor FROM fin_events e JOIN bank_lines l ON l.event_id = e.id WHERE e.description = ? AND l.role IN ('income', 'expense') ORDER BY e.no").all(description).map(row => ({ ...row }));
  } finally {
    handle.close();
  }
};
const planPayload = description => {
  const handle = db();
  try {
    const row = handle.prepare("SELECT id, payload_json AS payload FROM bank_plans WHERE description = ?").get(description);
    return row ? { id: row.id, payload: JSON.parse(row.payload || "{}") } : null;
  } finally {
    handle.close();
  }
};

// Planın satırı (sonraki dönem: tarih ve yük).
const planRow = description => {
  const handle = db();
  try {
    const row = handle.prepare("SELECT id, status, planned_date AS date, payload_json AS payload FROM bank_plans WHERE description = ?").get(description);
    return row ? { id: row.id, status: row.status, date: row.date, payload: JSON.parse(row.payload || "{}") } : null;
  } finally {
    handle.close();
  }
};
const storedGl = async () => (await must("ayar oku", api.get("/api/workspace/bank/settings"))).values.gl;

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1360, height: 900 }, locale: "tr-TR" });
await context.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" }))));
const page = await context.newPage();
page.setDefaultTimeout(15000);
const errors = [];
page.on("pageerror", error => errors.push(error.message));
// Kayıt isteklerinin gövdesi (fiş, plan, Düzelt, Gerçekleştir).
const bodies = [];
page.on("request", request => {
  if (request.method() !== "POST" || !/\/api\/workspace\/bank\/(vouchers|plans|events\/[^/]+\/correct)/.test(new URL(request.url()).pathname)) return;
  try {
    bodies.push({ path: new URL(request.url()).pathname.replace(/^\/api\/workspace\/bank/, ""), body: request.postDataJSON() });
  } catch {
    bodies.push({ path: request.url(), body: null });
  }
});
const lastBody = () => bodies[bodies.length - 1] || null;
let passed = 0;
let failed = 0;
const ok = (cond, what) => {
  if (cond) passed += 1;
  else failed += 1;
  console.log(`  ${cond ? "✓" : "✗"} ${what}`);
  return Boolean(cond);
};
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const bankWin = ".hof-bank-modal";
const modal = ".hof-modal-backdrop.is-visible";
const top = `${modal}:nth-last-child(1 of ${modal})`; // ders 39
const F = "form.hof-bank-voucher";
const glValue = () => page.$eval(`${F} [name="gl"]`, node => node.value);
const typeValue = () => page.$eval(`${F} [name="type"]`, node => node.value);
const shot = async name => {
  if (!SHOTS) return;
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
};

// Tür değişikliği: klavyeyle (odak + ok tuşları; her adım change verir — ara türlerden de geçer) ya da fareyle (seçim + change).
const typeByKeyboard = async target => {
  const select = `${F} [name="type"]`;
  const values = await page.$$eval(`${select} option`, list => list.map(node => node.value));
  const from = values.indexOf(await typeValue());
  const to = values.indexOf(target);
  if (to < 0) throw new Error(`tür yok: ${target} (${values.join(", ")})`);
  await page.focus(select);
  for (let i = 0; i < Math.abs(to - from); i += 1) {
    await page.keyboard.press(to > from ? "ArrowDown" : "ArrowUp");
    await sleep(60);
  }
  await sleep(200);
  if ((await typeValue()) !== target) throw new Error(`klavyeyle tür seçilemedi: ${await typeValue()} ≠ ${target}`);
};
const typeByMouse = async target => {
  await page.selectOption(`${F} [name="type"]`, target);
  await sleep(200);
};
// Elle hesap seçimi (fareyle). Kutu kapalı bölmedeyse (eski kod) kullanıcının yapacağı gibi önce Gelişmiş Seçenekler açılır — eski kod
// kopyasında koşu bu adımda kesilmesin, sonraki adımların kırmızısı da okunsun.
const pickGl = async value => {
  if (!(await visible(`${F} [name="gl"]`))) await page.click(`${F} details[data-adv] summary`);
  await page.selectOption(`${F} [name="gl"]`, value);
  await sleep(150);
};
const openBank = async () => {
  if (!(await page.$(bankWin))) {
    await page.click('#hof-sidecard [data-action="bank"]');
    await page.waitForSelector(`${bankWin} .hof-bank-tabs`);
  }
  await page.click(`${bankWin} .hof-bank-tabs [data-tab="movements"]`);
  await page.waitForSelector(`${bankWin} [data-act="v-other"]`);
};
const openOther = async () => {
  await openBank();
  await page.click(`${bankWin} [data-act="v-other"]`);
  await page.waitForSelector(`${F} [name="type"]`);
  await sleep(300);
};
const fillAndSave = async ({ amount, description }) => {
  await page.selectOption(`${F} [name="accountId"]`, ziraat.id);
  await page.fill(`${F} [name="amount"]`, amount);
  await page.fill(`${F} [name="description"]`, description);
  await sleep(150);
  const before = bodies.length;
  await page.click(`${F} button[type="submit"]`);
  await page.waitForSelector(F, { state: "detached", timeout: 10000 });
  return bodies.length > before ? lastBody() : null;
};
// Kayıt sonrası deftere giden hesap (veri tabanı) ve gövdedeki hesap tek satırda.
const expectGl = (label, description, body, { role, gl, side, minor }) => {
  const rows = glRows(description).filter(row => row.status !== "reversed");
  const row = rows.find(item => item.role === role && item.minor === minor) || rows[0];
  ok(row && row.gl === gl && row.side === side && row.minor === minor, `${label}: defterde ${row ? `${row.role} ${row.gl} ${row.side} ${(row.minor / 100).toFixed(2)}` : "satır yok"} (beklenen ${role} ${gl} ${side} ${(minor / 100).toFixed(2)}) · istek gövdesi gl=${body?.body?.gl ?? "—"}`);
  return row;
};
const close = async () => {
  await page.keyboard.press("Escape");
  const q = page.locator(modal, { hasText: "Kaydedilmemiş Değişiklik" }).locator('[data-answer="yes"]');
  if (await q.waitFor({ timeout: 1500 }).then(() => true, () => false)) await q.last().click();
  await page.waitForSelector(F, { state: "detached", timeout: 5000 }).catch(() => null);
  await sleep(200);
};
// Görünürlük (hesaplanmış stil): öğe ve ataları display:none / visibility:hidden değil, kapalı <details>'in içinde değil, kutusu boyutlu.
const visible = selector =>
  page.$eval(selector, node => {
    const closedDetails = node.closest("details:not([open])");
    const inSummary = closedDetails && node.closest("summary");
    if (closedDetails && !inSummary) return false;
    for (let el = node; el && el.nodeType === 1; el = el.parentElement) {
      const style = getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") return false;
    }
    const box = node.getBoundingClientRect();
    return box.width > 0 && box.height > 0;
  }).catch(() => false);
const hintSel = `${F} [name="gl"]`;
const hintText = () =>
  page.$eval(hintSel, node => {
    const small = node.closest(".hof-field")?.querySelector(":scope > small");
    if (!small) return { text: "", shown: false };
    const style = getComputedStyle(small);
    return { text: small.textContent.trim(), shown: !small.hidden && style.display !== "none" && small.getBoundingClientRect().height > 0 };
  }).catch(() => ({ text: "", shown: false }));
// 2.5.3 H1b: Gerçekleştir formu — planın hesap satırı (metin, görünür mü, düzenlenebilir denetim var mı) ve komşu satırın (planın özeti) hesaplanmış stili (ders 57).
const runInfo = () =>
  page.$eval(top, node => {
    const line = node.querySelector("[data-plan-gl]");
    const lead = [...node.querySelectorAll(".hof-modal-text")].find(item => item !== line) || null;
    const pick = el => {
      const s = getComputedStyle(el);
      return { family: s.fontFamily, size: s.fontSize, color: s.color, weight: s.fontWeight, lineHeight: s.lineHeight };
    };
    return { line: line ? line.textContent.trim() : "", shown: Boolean(line && line.getBoundingClientRect().height > 0 && getComputedStyle(line).display !== "none"), editable: Boolean(line && line.querySelector("input, select, textarea, [contenteditable]")), inForm: Boolean(line && line.closest("form")), look: line ? pick(line) : null, lead: lead ? pick(lead) : null };
  }).catch(() => ({ line: "", shown: false, editable: false, inForm: false, look: null, lead: null }));
const submitRun = async () => {
  await page.click(`${top} form button[type="submit"]`);
  await page.waitForFunction(() => !document.querySelector(".hof-modal-backdrop.is-visible form [name='date']") || document.querySelectorAll(".hof-modal-backdrop.is-visible").length === 1, null, { timeout: 10000 });
  await sleep(800);
};
const openRun = async planId => {
  await page.waitForSelector(`${bankWin} [data-act="plan-run"][data-plan="${planId}"]`, { timeout: 10000 });
  await page.click(`${bankWin} [data-act="plan-run"][data-plan="${planId}"]`);
  await page.waitForSelector(`${top} form [name="date"]`);
  await sleep(300);
};
// + Planlı İşlem (ekrandan): tür fareyle, hesap elle (verildiyse), tekrar, tutar, açıklama → Planla.
const makePlan = async ({ type, gl = "", repeat = "none", amount, description }) => {
  await openBank();
  await page.click(`${bankWin} [data-act="plan-new"]`);
  await page.waitForSelector(`${F} [name="type"]`);
  await sleep(300);
  await typeByMouse(type);
  if (gl) await pickGl(gl);
  await page.selectOption(`${F} [name="accountId"]`, ziraat.id);
  await page.selectOption(`${F} [name="repeat"]`, repeat);
  await page.fill(`${F} [name="plannedDate"]`, TODAY);
  await page.fill(`${F} [name="amount"]`, amount);
  await page.fill(`${F} [name="description"]`, description);
  await sleep(150);
  await page.click(`${F} button[type="submit"]`);
  await page.waitForSelector(F, { state: "detached", timeout: 10000 });
  await sleep(300);
  return { body: lastBody(), plan: planRow(description) };
};
const glNote = () => page.$eval(`${F} [data-gl-note]`, node => node.textContent.trim()).catch(() => "");
const openForm = async act => {
  await openBank();
  await page.click(`${bankWin} [data-act="${act}"]`);
  await page.waitForSelector(`${F} [name="amount"]`);
  await sleep(300);
};
// Banka Ayarları → (Gelişmiş Ayarları Göster) → Hesap Eşlemeleri EKRANDAN → Ayarları Kaydet; sunucunun yanıtı okunur (ders 3). target: sekme (page).
const settingsTab = async target => {
  if (!(await target.$(bankWin))) {
    await target.click('#hof-sidecard [data-action="bank"]');
    await target.waitForSelector(`${bankWin} .hof-bank-tabs`);
  }
  await target.click(`${bankWin} .hof-bank-tabs [data-tab="settings"]`);
  await target.waitForSelector(`${bankWin} [data-set="gl.otherExpense"]`, { state: "attached" });
  // Gelişmiş Ayarlar'ın açık olup olmadığı düğmenin kendi durumundan (aria-expanded) okunur; görünürlükten (offsetParent) değil — sekme içeriği çizilirken
  // form bir an görünmez olabilir, açık bölüm kapatılırdı (CI #1179; zorla: test/e2e/banka-ayar-yaris-zorla.mjs, ders 20).
  if ((await target.getAttribute(`${bankWin} [data-act="advanced"]`, "aria-expanded")) !== "true") await target.click(`${bankWin} [data-act="advanced"]`);
  await target.waitForSelector(`${bankWin} [data-advanced]:not([hidden]) [data-set="gl.otherExpense"]`, { state: "visible" });
};
const saveSettingsUi = async (target, values) => {
  await settingsTab(target);
  for (const [key, value] of Object.entries(values)) await target.selectOption(`${bankWin} [data-set="gl.${key}"]`, value);
  const [res] = await Promise.all([target.waitForResponse(r => r.request().method() === "PUT" && new URL(r.url()).pathname === "/api/workspace/bank/settings"), target.click(`${bankWin} [data-act="save-settings"]`)]);
  await sleep(400);
  return res.status();
};
const resetSettingsUi = async () => {
  await settingsTab(page);
  await page.click(`${bankWin} [data-act="reset-all"]`);
  const yes = page.locator(modal, { hasText: "Tümünü Varsayılanlara Dön" }).locator('[data-answer="yes"]');
  await yes.last().waitFor({ timeout: 5000 });
  const [res] = await Promise.all([page.waitForResponse(r => r.request().method() === "POST" && new URL(r.url()).pathname === "/api/workspace/bank/settings/reset"), yes.last().click()]);
  await sleep(400);
  return res.status();
};

try {
  await installPageClock(page, app.config.now);
  await page.goto(`${BASE}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", PASS);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });

  console.log("H) Görünürlük: Diğer Gelir / Diğer Gider'de hesap kutusu Gelişmiş Seçenekler KAPALIYKEN görünür; ipucu yalnız Diğer Gider'de");
  await openOther();
  ok((await typeValue()) === "other_in" && (await glValue()) === "649", `açılış: tür Diğer Gelir, hesap 649 (${await typeValue()} · ${await glValue()})`);
  ok(!(await page.$eval(`${F} details[data-adv]`, node => node.open).catch(() => false)), "Gelişmiş Seçenekler kapalı");
  ok(await visible(`${F} [name="gl"]`), "Diğer Gelir: Gelir Hesabı kutusu görünür (Gelişmiş kapalıyken)");
  const labelIn = await page.$eval(`${F} [name="gl"]`, node => node.closest(".hof-field")?.querySelector(":scope > span")?.textContent.trim() || "").catch(() => "");
  ok(labelIn === "Gelir Hesabı", `Diğer Gelir: kutunun adı "Gelir Hesabı" (${labelIn})`);
  const hintIn = await hintText();
  ok(!hintIn.shown, `Diğer Gelir: ipucu görünmez (${hintIn.shown ? hintIn.text : "yok"})`);
  await page.fill(`${F} [name="amount"]`, "1.234,56");
  await shot("diger-gelir-masaustu");
  await typeByKeyboard("other_out");
  ok(await visible(`${F} [name="gl"]`), "Diğer Gider: Gider Hesabı kutusu görünür (Gelişmiş kapalıyken)");
  const labelOut = await page.$eval(`${F} [name="gl"]`, node => node.closest(".hof-field")?.querySelector(":scope > span")?.textContent.trim() || "").catch(() => "");
  ok(labelOut === "Gider Hesabı", `Diğer Gider: kutunun adı "Gider Hesabı" (${labelOut})`);
  const hintOut = await hintText();
  ok(hintOut.shown && hintOut.text === "Kira, elektrik gibi genel giderlerde 770 seçin", `Diğer Gider: ipucu görünür ve AYNEN "Kira, elektrik gibi genel giderlerde 770 seçin" (${hintOut.shown ? hintOut.text : "görünmüyor"})`);
  // Ders 57: kutu aynı satırdaki komşusuyla (yoksa Tutar kutusuyla) aynı yazı ailesi / punto / yükseklik / çerçeve.
  const look = await page.$eval(`${F} [name="gl"]`, node => {
    const form = node.closest("form");
    const box = node.closest(".hof-field").getBoundingClientRect();
    const controls = [...form.querySelectorAll(".hof-field")].filter(field => field !== node.closest(".hof-field") && !field.hidden && field.getBoundingClientRect().height > 0).map(field => field.querySelector("input, select"));
    const sameRow = controls.find(control => control && Math.abs(control.closest(".hof-field").getBoundingClientRect().top - box.top) < 2);
    const neighbour = sameRow || form.querySelector('[name="amount"]');
    const pick = el => {
      const s = getComputedStyle(el);
      return { name: el.name, family: s.fontFamily, size: s.fontSize, height: Math.round(el.getBoundingClientRect().height), border: `${s.borderTopWidth} ${s.borderTopStyle} ${s.borderTopColor}`, radius: s.borderTopLeftRadius };
    };
    return { gl: pick(node), other: pick(neighbour), sameRow: Boolean(sameRow) };
  });
  ok(look.gl.family === look.other.family && look.gl.size === look.other.size && look.gl.height === look.other.height && look.gl.border === look.other.border && look.gl.radius === look.other.radius, `ders 57: Gider Hesabı ↔ ${look.other.name}${look.sameRow ? " (aynı satır)" : ""}: ${JSON.stringify(look.gl)} · ${JSON.stringify(look.other)}`);
  await shot("diger-gider-masaustu");
  for (const kind of ["card_payment", "loan_draw", "loan_repay"]) {
    await typeByMouse(kind);
    ok(!(await visible(`${F} [name="gl"]`)) && !(await hintText()).shown, `${kind}: hesap kutusu ve ipucu görünmez`);
  }
  // Gelişmiş Seçenekler boş görünmüyor: kapalı bölmenin içi (not) dolu.
  await page.click(`${F} details[data-adv] summary`);
  await sleep(150);
  const advText = await page.$eval(`${F} details[data-adv] .hof-bank-adv-body`, node => node.innerText.trim()).catch(() => "");
  ok(advText.length > 0, `Gelişmiş Seçenekler boş değil: "${advText.slice(0, 120)}"`);
  await close();
  // 390 px (telefon) ekran görüntüleri.
  if (SHOTS) {
    await page.setViewportSize({ width: 390, height: 844 });
    await openOther();
    await page.fill(`${F} [name="amount"]`, "1.234,56");
    await typeByMouse("other_out");
    await page.$eval(`${F} [name="gl"]`, node => node.scrollIntoView({ block: "center" }));
    await shot("diger-gider-390");
    await close();
    await page.setViewportSize({ width: 1360, height: 900 });
    await sleep(300);
  }
  // Masraf formunda kutu yok.
  await openBank();
  await page.click(`${bankWin} [data-act="v-fee"]`);
  await page.waitForSelector(`${F} [name="amount"]`);
  await sleep(300);
  ok(!(await visible(`${F} [name="gl"]`)), "Banka Masrafı formunda hesap kutusu görünmez");
  await close();

  console.log("A) Diğer Gelir → Diğer Gider → Kaydet: 659 (klavye ve fare)");
  await openOther();
  await typeByKeyboard("other_out");
  ok((await glValue()) === "659", `klavye: Gelir → Gider hesap kutusu 659 (${await glValue()})`);
  let body = await fillAndSave({ amount: "1.101", description: "H1-A klavye" });
  expectGl("A klavye", "H1-A klavye", body, { role: "expense", gl: "659", side: "D", minor: 110_100 });
  await openOther();
  await typeByMouse("other_out");
  ok((await glValue()) === "659", `fare: Gelir → Gider hesap kutusu 659 (${await glValue()})`);
  body = await fillAndSave({ amount: "1.102", description: "H1-A fare" });
  expectGl("A fare", "H1-A fare", body, { role: "expense", gl: "659", side: "D", minor: 110_200 });

  console.log("B) Diğer Gider → Diğer Gelir → Kaydet: 649");
  await openOther();
  await typeByMouse("other_out");
  await typeByKeyboard("other_in");
  ok((await glValue()) === "649", `Gider → Gelir hesap kutusu 649 (${await glValue()})`);
  body = await fillAndSave({ amount: "2.201", description: "H1-B" });
  expectGl("B", "H1-B", body, { role: "income", gl: "649", side: "C", minor: 220_100 });

  console.log("C) Gider (elle 770) → Kart Borcu Ödemesi → Gider: 659; Gelir → Kredi Kullanımı → Gider: 659");
  await openOther();
  await typeByMouse("other_out");
  await pickGl("770");
  await typeByKeyboard("card_payment");
  await typeByKeyboard("other_out");
  ok((await glValue()) === "659", `Gider(770) → Kart Borcu Ödemesi → Gider: 659 (${await glValue()})`);
  body = await fillAndSave({ amount: "3.301", description: "H1-C kart" });
  expectGl("C kart", "H1-C kart", body, { role: "expense", gl: "659", side: "D", minor: 330_100 });
  await openOther();
  await typeByMouse("loan_draw");
  await typeByMouse("other_out");
  ok((await glValue()) === "659", `Gelir → Kredi Kullanımı → Gider: 659 (${await glValue()})`);
  body = await fillAndSave({ amount: "3.302", description: "H1-C kredi" });
  expectGl("C kredi", "H1-C kredi", body, { role: "expense", gl: "659", side: "D", minor: 330_200 });

  console.log("D) Diğer Gider'de elle 770 (başka alanlar sonra değişir) → Kaydet: 770");
  await openOther();
  await typeByKeyboard("other_out");
  await pickGl("770");
  await page.fill(`${F} [name="amount"]`, "4.401");
  await page.fill(`${F} [name="reference"]`, "Dekont 77");
  ok((await glValue()) === "770", `elle seçilen 770 öbür alanlar değişince korunur (${await glValue()})`);
  body = await fillAndSave({ amount: "4.401", description: "H1-D" });
  expectGl("D", "H1-D", body, { role: "expense", gl: "770", side: "D", minor: 440_100 });

  console.log("F) Planlı İşlem formu: Gelir → Gider → Planla → Gerçekleştir: 659");
  await openBank();
  await page.click(`${bankWin} [data-act="plan-new"]`);
  await page.waitForSelector(`${F} [name="type"]`);
  await sleep(300);
  await typeByMouse("other_in");
  ok((await glValue()) === "649", `plan: Diğer Gelir 649 (${await glValue()})`);
  await typeByKeyboard("other_out");
  ok((await glValue()) === "659", `plan: Gelir → Gider 659 (${await glValue()})`);
  await page.selectOption(`${F} [name="accountId"]`, ziraat.id);
  await page.fill(`${F} [name="plannedDate"]`, TODAY);
  await page.fill(`${F} [name="amount"]`, "5.501");
  await page.fill(`${F} [name="description"]`, "H1-F plan");
  await page.click(`${F} button[type="submit"]`);
  await page.waitForSelector(F, { state: "detached", timeout: 10000 });
  const planBody = lastBody();
  const plan = planPayload("H1-F plan");
  ok(plan && (plan.payload.gl || "") === "659", `plan kaydı: hesap ${plan?.payload?.gl ?? "—"} (beklenen 659) · istek gövdesi gl=${planBody?.body?.gl ?? "—"}`);
  if (plan) {
    await page.waitForSelector(`${bankWin} [data-act="plan-run"][data-plan="${plan.id}"]`, { timeout: 10000 });
    await page.click(`${bankWin} [data-act="plan-run"][data-plan="${plan.id}"]`);
    await page.waitForSelector(`${top} form [name="date"]`);
    await sleep(200);
    const lineF = await runInfo();
    ok(lineF.line === "Hesap: 659 · Diğer Olağan Gider ve Zararlar", `F Gerçekleştir formunda planın hesabı: "${lineF.line || "satır yok"}" (beklenen "Hesap: 659 · Diğer Olağan Gider ve Zararlar")`);
    await submitRun();
    expectGl("F Gerçekleştir", "H1-F plan", lastBody(), { role: "expense", gl: "659", side: "D", minor: 550_100 });
  }

  console.log("G) Eski 653 Diğer Gider ve 646 Diğer Gelir kaydının Düzelt'i kaydın kendi hesabıyla açılır ve yazar");
  for (const [type, gl, amount, newAmount, role, side] of [["other_out", "653", "6.601", "6.602", "expense", "D"], ["other_in", "646", "6.701", "6.702", "income", "C"]]) {
    const description = `H1-G ${gl}`;
    const old = await must(`eski ${gl}`, api.post("/api/workspace/bank/vouchers", { type, accountId: ziraat.id, amount, date: TODAY, description, gl }));
    ok(glRows(description)[0]?.gl === gl, `ön koşul: eski kayıt ${old.no} defterde ${glRows(description)[0]?.gl}`);
    await page.reload({ waitUntil: "load" });
    await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
    await openBank();
    await page.waitForSelector(`${bankWin} .hof-bank-moves tbody tr[data-event="${old.id}"]`, { timeout: 10000 });
    await page.click(`${bankWin} .hof-bank-moves tbody tr[data-event="${old.id}"]`);
    await page.waitForSelector(`${bankWin} [data-act="ev-correct"]:not([disabled])`, { timeout: 10000 });
    await page.click(`${bankWin} [data-act="ev-correct"]`);
    await page.waitForSelector(`${F} [name="gl"]`, { state: "attached" });
    await sleep(300);
    ok((await glValue()) === gl, `Düzelt (${type}) kaydın kendi hesabıyla açılır: ${await glValue()} (beklenen ${gl})`);
    ok(await visible(`${F} [name="gl"]`), `Düzelt (${type}): hesap kutusu görünür`);
    await page.fill(`${F} [name="amount"]`, newAmount);
    await sleep(150);
    await page.click(`${F} button[type="submit"]`);
    await page.waitForSelector(F, { state: "detached", timeout: 10000 });
    await sleep(500);
    const minor = Number(newAmount.replace(".", "")) * 100;
    const rows = glRows(description);
    const fresh = rows.find(row => row.role === role && row.minor === minor && row.status !== "reversed");
    ok(fresh && fresh.gl === gl && fresh.side === side, `Düzelt ve Kaydet sonrası yeni kayıt: ${fresh ? `${fresh.no} ${fresh.gl} ${fresh.side} ${(fresh.minor / 100).toFixed(2)}` : `yok (${JSON.stringify(rows)})`} (beklenen ${gl}) · istek gövdesi gl=${lastBody()?.body?.gl ?? "—"}`);
  }

  console.log("E) Ayarda Diğer Gider 770, Diğer Gelir 642: Gelir → Gider 770; Gider → Gelir 642");
  await must("ayar", api.put("/api/workspace/bank/settings", { values: { gl: { otherExpense: "770", otherIncome: "642" } } }));
  const values = (await must("ayar oku", api.get("/api/workspace/bank/settings"))).values;
  ok(values.gl.otherExpense === "770" && values.gl.otherIncome === "642", `ön koşul: ayar Diğer Gider ${values.gl.otherExpense}, Diğer Gelir ${values.gl.otherIncome}`);
  await page.reload({ waitUntil: "load" });
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
  await openOther();
  ok((await glValue()) === "642", `açılış Diğer Gelir: ayardaki 642 (${await glValue()})`);
  await typeByKeyboard("other_out");
  ok((await glValue()) === "770", `Gelir → Gider: ayardaki 770 (${await glValue()})`);
  body = await fillAndSave({ amount: "7.701", description: "H1-E gider" });
  expectGl("E gider", "H1-E gider", body, { role: "expense", gl: "770", side: "D", minor: 770_100 });
  await openOther();
  await typeByMouse("other_out");
  await typeByMouse("other_in");
  ok((await glValue()) === "642", `Gider → Gelir: ayardaki 642 (${await glValue()})`);
  body = await fillAndSave({ amount: "7.702", description: "H1-E gelir" });
  expectGl("E gelir", "H1-E gelir", body, { role: "income", gl: "642", side: "C", minor: 770_200 });
  await must("ayar geri", api.put("/api/workspace/bank/settings", { values: { gl: { otherExpense: "659", otherIncome: "649" } } }));

  console.log("I) 2.5.3 H1b — ayar EKRANDAN değişir, SAYFA YENİLENMEDEN açılan formlar ayardaki hesabı kurar (önbellek önceden dolu)");
  await page.reload({ waitUntil: "load" });
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
  // Önbellek DOLAR: formlar ayardan önce bir kez açılır (ayar 659 / 649, Masraf 770, Faiz Geliri 642).
  await openOther();
  const preIn = await glValue();
  await typeByMouse("other_out");
  const preOut = await glValue();
  await close();
  await openForm("v-fee");
  const preFee = await glNote();
  await close();
  await openForm("v-interest");
  const preInterest = await glNote();
  await close();
  ok(preIn === "649" && preOut === "659" && preFee.startsWith("Hesap: 770 · ") && preInterest.startsWith("Hesap: 642 · "), `ön koşul (önbellek dolu): Gelir ${preIn}, Gider ${preOut}; Masraf notu "${preFee}"; Faiz notu "${preInterest.slice(0, 40)}"`);
  const statusA = await saveSettingsUi(page, { otherExpense: "770", otherIncome: "642", fee: "653", interestIncome: "649" });
  const glA = await storedGl();
  ok(statusA === 200 && glA.otherExpense === "770" && glA.otherIncome === "642" && glA.fee === "653" && glA.interestIncome === "649", `ekrandan Ayarları Kaydet ${statusA}: sunucuda Diğer Gider ${glA.otherExpense}, Diğer Gelir ${glA.otherIncome}, Banka Masrafları ${glA.fee}, Faiz Geliri ${glA.interestIncome}`);
  await shot("h1b-ayar-kaydedildi");
  console.log("  Ie) Masraf / Faiz formunun Gelişmiş notu (yenilemeden)");
  await openForm("v-fee");
  const feeNote = await glNote();
  ok(feeNote.startsWith("Hesap: 653 · Komisyon Giderleri"), `Masraf formu Gelişmiş notu: "${feeNote}" (beklenen "Hesap: 653 · Komisyon Giderleri …")`);
  await close();
  await openForm("v-interest");
  const interestNote = await glNote();
  ok(interestNote.startsWith("Hesap: 649 · Diğer Olağan Gelir ve Kârlar"), `Faiz formu Gelişmiş notu: "${interestNote.slice(0, 80)}" (beklenen "Hesap: 649 · Diğer Olağan Gelir ve Kârlar …")`);
  await close();
  console.log("  Ia) + Diğer İşlem (yenilemeden): Gelir 642; klavyeyle Diğer Gider → 770; Kaydet → defter 770");
  await openOther();
  ok((await glValue()) === "642", `Ia: açılış Diğer Gelir kutusu ayardaki 642 (${await glValue()})`);
  await typeByKeyboard("other_out");
  ok((await glValue()) === "770", `Ia: klavyeyle Gelir → Gider kutusu ayardaki 770 (${await glValue()})`);
  await shot("h1b-ayardan-sonra-diger-gider");
  body = await fillAndSave({ amount: "8.101", description: "H1b-Ia" });
  expectGl("Ia", "H1b-Ia", body, { role: "expense", gl: "770", side: "D", minor: 810_100 });

  console.log("  Ib) Ayarlar ekrandan sıfırlanır (önbellek 770 / 642 ile dolu) → yenilemeden Gelir 649, Gider 659, defter 659");
  await openOther();
  const refill = await glValue();
  await close();
  ok(refill === "642", `ön koşul: kayıttan sonra açılan form önbelleği yeniden doldurdu (Gelir ${refill})`);
  const statusB = await resetSettingsUi();
  const glB = await storedGl();
  ok(statusB === 200 && glB.otherExpense === "659" && glB.otherIncome === "649", `Tümünü Varsayılanlara Dön ${statusB}: sunucuda Diğer Gider ${glB.otherExpense}, Diğer Gelir ${glB.otherIncome}`);
  await openOther();
  ok((await glValue()) === "649", `Ib: açılış Diğer Gelir kutusu 649 (${await glValue()})`);
  await typeByMouse("other_out");
  ok((await glValue()) === "659", `Ib: Gelir → Gider kutusu 659 (${await glValue()})`);
  body = await fillAndSave({ amount: "8.201", description: "H1b-Ib" });
  expectGl("Ib", "H1b-Ib", body, { role: "expense", gl: "659", side: "D", minor: 820_100 });

  console.log("  Id) + Planlı İşlem (yenilemeden): ayar 770 / 642 → Gelir 642, Gider 770 → Planla → Gerçekleştir 'Hesap: 770 · Genel Yönetim Giderleri', defter 770");
  await openBank();
  await page.click(`${bankWin} [data-act="plan-new"]`);
  await page.waitForSelector(`${F} [name="type"]`);
  await sleep(300);
  await typeByMouse("other_in");
  const prePlan = await glValue();
  await close();
  ok(prePlan === "649", `ön koşul: plan formu önbelleği doldurdu (Gelir ${prePlan})`);
  const statusD = await saveSettingsUi(page, { otherExpense: "770", otherIncome: "642" });
  ok(statusD === 200, `ekrandan Ayarları Kaydet ${statusD}`);
  await openBank();
  await page.click(`${bankWin} [data-act="plan-new"]`);
  await page.waitForSelector(`${F} [name="type"]`);
  await sleep(300);
  await typeByMouse("other_in");
  ok((await glValue()) === "642", `Id: plan formu Diğer Gelir 642 (${await glValue()})`);
  await typeByKeyboard("other_out");
  ok((await glValue()) === "770", `Id: plan formu Gelir → Gider 770 (${await glValue()})`);
  await page.selectOption(`${F} [name="accountId"]`, ziraat.id);
  await page.fill(`${F} [name="plannedDate"]`, TODAY);
  await page.fill(`${F} [name="amount"]`, "8.401");
  await page.fill(`${F} [name="description"]`, "H1b-Id plan");
  await page.click(`${F} button[type="submit"]`);
  await page.waitForSelector(F, { state: "detached", timeout: 10000 });
  await sleep(300);
  const planD = planRow("H1b-Id plan");
  ok(planD && planD.payload.gl === "770", `Id plan kaydı: hesap ${planD?.payload?.gl ?? "—"} (beklenen 770) · istek gövdesi gl=${lastBody()?.body?.gl ?? "—"}`);
  if (planD) {
    await openRun(planD.id);
    const lineD = await runInfo();
    ok(lineD.line === "Hesap: 770 · Genel Yönetim Giderleri", `Id Gerçekleştir formunda: "${lineD.line || "satır yok"}" (beklenen "Hesap: 770 · Genel Yönetim Giderleri")`);
    await submitRun();
    expectGl("Id Gerçekleştir", "H1b-Id plan", lastBody(), { role: "expense", gl: "770", side: "D", minor: 840_100 });
  }
  await must("ayar geri", api.put("/api/workspace/bank/settings", { values: { gl: { otherExpense: "659", otherIncome: "649" } } }));
  await sleep(800);

  console.log("  Ic) Aynı kullanıcı iki sekme: sekme 2'de Diğer Gider 770 kaydedilir; sekme 1 yenilemeden 770, defter 770");
  // Sekme 1'in önbelleği 659 ile DOLAR (yenileme yalnız sekme 2'deki değişiklikten ÖNCE): önceki adımların 770'i önbellekte kalırsa eski kod da 770 gösterip
  // adımı rastlantıyla geçerdi (ilk eski kod koşusunda görüldü).
  await page.reload({ waitUntil: "load" });
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
  await openOther();
  await typeByMouse("other_out");
  const preTab = await glValue();
  await close();
  ok(preTab === "659", `ön koşul: sekme 1'de form bir kez açıldı (Gider ${preTab})`);
  const page2 = await context.newPage();
  page2.setDefaultTimeout(15000);
  page2.on("pageerror", error => errors.push(`sekme 2: ${error.message}`));
  await installPageClock(page2, app.config.now);
  await page2.goto(`${BASE}/`);
  if (await page2.waitForSelector("#hof-auth input[name=username]", { timeout: 3000 }).then(() => true, () => false)) {
    await page2.fill("#hof-auth input[name=username]", "admin");
    await page2.fill("#hof-auth input[name=password]", PASS);
    await Promise.all([page2.waitForEvent("load"), page2.click('#hof-auth button[type="submit"]')]);
  }
  await page2.waitForSelector("#hof-sidecard", { timeout: 60000 });
  await sleep(1000);
  // Sekme 1: banka türlü canlı ANLIK DURUM olayının gelişi beklenir (kullanıcının sekmeye dönmesi) — form ancak ondan sonra açılır.
  await page.evaluate(() => {
    window.__h1bBank = new Promise(resolve => window.HOF.on("live:overview.changed", detail => (!detail?.kinds || detail.kinds.includes("bank")) && resolve(detail?.kinds || ["?"])));
  });
  const statusC = await saveSettingsUi(page2, { otherExpense: "770" });
  const glC = await storedGl();
  ok(statusC === 200 && glC.otherExpense === "770", `sekme 2 ekrandan Ayarları Kaydet ${statusC}: sunucuda Diğer Gider ${glC.otherExpense}`);
  const arrived = await page.evaluate(() => Promise.race([window.__h1bBank, new Promise(resolve => setTimeout(() => resolve(null), 10000))]));
  ok(Array.isArray(arrived), `sekme 1'e canlı olay geldi (${arrived ? arrived.join(", ") : "gelmedi"})`);
  await page.bringToFront();
  await openOther();
  await typeByMouse("other_out");
  ok((await glValue()) === "770", `Ic: sekme 1 (yenilemeden) Gelir → Gider kutusu 770 (${await glValue()})`);
  body = await fillAndSave({ amount: "8.301", description: "H1b-Ic" });
  expectGl("Ic", "H1b-Ic", body, { role: "expense", gl: "770", side: "D", minor: 830_100 });
  await page2.close();
  await must("ayar geri", api.put("/api/workspace/bank/settings", { values: { gl: { otherExpense: "659", otherIncome: "649" } } }));
  await sleep(800);

  console.log("  If) Plan kendi hesabıyla (ayar 659 / 649): 653 aylık Diğer Gider, 642 Diğer Gelir; Masraf planında satır yok");
  const p653 = await makePlan({ type: "other_out", gl: "653", repeat: "monthly", amount: "2.500", description: "H1b-If 653" });
  ok(p653.plan && p653.plan.payload.gl === "653" && p653.plan.date === TODAY, `If ön koşul: aylık plan yükü gl=${p653.plan?.payload?.gl ?? "—"}, tarih ${p653.plan?.date ?? "—"} · istek gövdesi gl=${p653.body?.body?.gl ?? "—"}`);
  if (p653.plan) {
    await openRun(p653.plan.id);
    const line653 = await runInfo();
    ok(line653.line === "Hesap: 653 · Komisyon Giderleri" && line653.shown && !line653.editable && !line653.inForm, `If Gerçekleştir formunda: "${line653.line || "satır yok"}" (beklenen "Hesap: 653 · Komisyon Giderleri"; görünür ${line653.shown}, düzenlenebilir ${line653.editable}, formun içinde ${line653.inForm})`);
    ok(line653.look && line653.lead && line653.look.family === line653.lead.family && line653.look.size === line653.lead.size && line653.look.color === line653.lead.color && line653.look.weight === line653.lead.weight, `ders 57: hesap satırı ↔ planın özeti: ${JSON.stringify(line653.look)} · ${JSON.stringify(line653.lead)}`);
    await shot("h1b-gerceklestir-masaustu");
    if (SHOTS) {
      await page.setViewportSize({ width: 390, height: 844 });
      await sleep(300);
      await shot("h1b-gerceklestir-390");
      await page.setViewportSize({ width: 1360, height: 900 });
      await sleep(300);
    }
    await submitRun();
    expectGl("If 653 Gerçekleştir", "H1b-If 653", lastBody(), { role: "expense", gl: "653", side: "D", minor: 250_000 });
    const next653 = planRow("H1b-If 653");
    ok(next653 && next653.status === "planned" && next653.date === "2026-04-20" && next653.payload.gl === "653", `If sonraki dönem: ${next653?.status ?? "—"} ${next653?.date ?? "—"} yük gl=${next653?.payload?.gl ?? "—"} (beklenen planned 2026-04-20 gl=653)`);
  }
  const p642 = await makePlan({ type: "other_in", gl: "642", amount: "2.600", description: "H1b-If 642" });
  ok(p642.plan && p642.plan.payload.gl === "642", `If ön koşul: Diğer Gelir plan yükü gl=${p642.plan?.payload?.gl ?? "—"} (ayar ${(await storedGl()).otherIncome})`);
  if (p642.plan) {
    await openRun(p642.plan.id);
    const line642 = await runInfo();
    ok(line642.line === "Hesap: 642 · Faiz Gelirleri", `If Diğer Gelir Gerçekleştir formunda: "${line642.line || "satır yok"}" (beklenen "Hesap: 642 · Faiz Gelirleri")`);
    await submitRun();
    expectGl("If 642 Gerçekleştir", "H1b-If 642", lastBody(), { role: "income", gl: "642", side: "C", minor: 260_000 });
  }
  const pFee = await makePlan({ type: "fee", amount: "2.700", description: "H1b-If masraf" });
  ok(pFee.plan && !pFee.plan.payload.gl, `If ön koşul: Masraf planı (yükte hesap yok: ${pFee.plan ? JSON.stringify(pFee.plan.payload) : "plan yok"})`);
  if (pFee.plan) {
    await openRun(pFee.plan.id);
    const lineFee = await runInfo();
    const formOk = await page.$(`${top} form [name="amount"]`).then(Boolean);
    ok(formOk && !lineFee.line, `If Masraf planının Gerçekleştir formunda hesap satırı YOK (${lineFee.line || "yok"})`);
    await page.keyboard.press("Escape");
    await sleep(400);
  }

  console.log("L) Planlı kredi taksiti: anapara ve faiz ayrı kutularda, bankadan çıkan toplam yazılı; dokunmadan, değişen ve boşaltılan faizle doğru kayıt");
  const garanti = await must("ikinci hesap", api.post("/api/workspace/bank/accounts", { bankName: "Garanti BBVA", name: "Vadesiz", kind: "demand", opening: { date: "2026-03-01", amount: "1.000", confirmed: true } }));
  const kredi = await must("borçlu kredi", api.post("/api/workspace/bank/accounts", { bankName: "Garanti BBVA", name: "Taşıt Kredisi", kind: "loan", opening: { date: "2026-03-01", amount: "10.000", confirmed: true } }));
  const planYaz = (kind, description, ek) => must(`plan ${description}`, api.post("/api/workspace/bank/plans", { kind, accountId: ziraat.id, plannedDate: TODAY, repeat: "monthly", description, ...ek }));
  const taksit = await planYaz("loan_repay", "H1-L taksit", { loanAccountId: kredi.id, amount: "500", interestAmount: "77,25" });
  const faizGideri = await planYaz("interest_out", "H1-L faiz", { amount: "200", taxAmount: "10" });
  const havale = await planYaz("transfer", "H1-L havale", { toAccountId: garanti.id, amount: "300", feeAmount: "6", feeTax: "none" });
  const mevduat = await planYaz("interest_in", "H1-L mevduat", { amount: "1.000", stoppageRate: "15" });
  /** Son yazılan fişin banka satırları: "gl tutar" (kuruş; borç artı). */
  const satirlar = description => {
    const handle = db();
    try {
      const event = handle.prepare("SELECT id FROM fin_events WHERE description = ? ORDER BY rowid DESC LIMIT 1").get(description);
      return event ? handle.prepare("SELECT gl, SUM(CASE side WHEN 'D' THEN try_minor ELSE -try_minor END) AS n FROM bank_lines WHERE event_id = ? GROUP BY gl ORDER BY gl").all(event.id).map(row => `${row.gl} ${row.n}`).join(" · ") : "yok";
    } finally {
      handle.close();
    }
  };
  const planAc = async plan => {
    if (await page.$(bankWin)) await close();
    await openBank();
    if ((await page.getAttribute(`${bankWin} [data-act="mv-planned"]`, "aria-pressed")) !== "true") await page.click(`${bankWin} [data-act="mv-planned"]`);
    await openRun(plan.id);
    return page.$eval(top, node => ({
      kutular: [...node.querySelectorAll(".hof-field")].filter(field => field.querySelector("input:not([type=hidden])")).map(field => `${field.querySelector("span").textContent.replace(/\s*\*\s*$/, "").trim()}=${field.querySelector("input").value}`),
      toplam: node.querySelector("[data-plan-total]")?.textContent.trim() || "",
      giris: node.querySelector(".hof-modal-text")?.textContent.trim() || "",
    }));
  };
  const gor = await planAc(taksit);
  const liste = await page.$eval(`${bankWin} tr[data-plan="${taksit.id}"] [data-plan-extra]`, node => node.textContent.trim()).catch(() => "");
  ok(liste === "+ Faiz ₺77,25", `L listede faiz de yazılı: "${liste}"`);
  ok(gor.kutular.includes("Anapara=500,00") && gor.kutular.includes("Faiz Tutarı=77,25"), `L pencerede anapara ve faiz kutusu: ${gor.kutular.join(" · ")}`);
  ok(gor.toplam === "Bankadan Çıkan ₺577,25 · Anapara ₺500,00 · Faiz ₺77,25" && gor.giris.includes("Taşıt Kredisi · ₺577,25 · planlı tarih"), `L toplam: "${gor.toplam}" · üst satır "${gor.giris}"`);
  if (SHOTS) await shot("planli-kredi");
  await submitRun();
  ok(satirlar("H1-L taksit") === "102 -57725 · 300 50000 · 780 7725", `L dokunmadan: banka −577,25 · kredi −500 · faiz 77,25 (${satirlar("H1-L taksit")})`);
  for (const [faiz, yazi, beklenen] of [["80,25", "₺580,25", "102 -58025 · 300 50000 · 780 8025"], ["", "₺500,00", "102 -50000 · 300 50000"]]) {
    await must("plan ileri alınır", api.post("/api/workspace/bank/plans", { kind: "loan_repay", accountId: ziraat.id, loanAccountId: kredi.id, plannedDate: TODAY, amount: "500", interestAmount: "77,25", description: `H1-L taksit ${faiz || "boş"}` }));
    await planAc(planRow(`H1-L taksit ${faiz || "boş"}`));
    await page.fill(`${top} form [name="interestAmount"]`, faiz);
    const toplam = await page.$eval(`${top} [data-plan-total]`, node => node.textContent.trim()).catch(() => "");
    ok(toplam.startsWith(`Bankadan Çıkan ${yazi} `), `L faiz "${faiz}" yazılınca toplam yenilenir: "${toplam}"`);
    await submitRun();
    ok(satirlar(`H1-L taksit ${faiz || "boş"}`) === beklenen, `L faiz "${faiz}": ${satirlar(`H1-L taksit ${faiz || "boş"}`)} (beklenen ${beklenen})`);
  }
  const gider = await planAc(faizGideri);
  ok(gider.kutular.includes("Faiz Tutarı=200,00") && gider.kutular.includes("BSMV / KKDF Tutarı=10,00") && gider.toplam === "Bankadan Çıkan ₺210,00 · Faiz ₺200,00 · BSMV / KKDF ₺10,00", `L ödenen faiz ve vergisi: ${gider.kutular.join(" · ")} · "${gider.toplam}"`);
  await submitRun();
  ok(/^102 -21000 /.test(satirlar("H1-L faiz")), `L ödenen faiz: banka −210 (${satirlar("H1-L faiz")})`);
  const ucret = await planAc(havale);
  ok(ucret.kutular.includes("Tutar (Alıcıya Giren)=300,00") && ucret.giris.includes("Transfer ücreti (₺6,00) ayrıca çıkar.") && !ucret.toplam, `L transferin ücreti yazıyla: ${ucret.kutular.join(" · ")} · "${ucret.giris}"`);
  const stopaj = await planAc(mevduat);
  ok(stopaj.kutular.includes("Brüt Faiz=1.000,00") && stopaj.giris.includes("Stopaj (%15) bu tutardan ayrıca kesilir."), `L gelen faizin stopajı yazıyla: ${stopaj.kutular.join(" · ")} · "${stopaj.giris}"`);
  await page.keyboard.press("Escape");
  await sleep(400);

  console.log("K) Kasa (komşu): − Ödeme ve + Tahsilat formlarında hesap kutusu ve İşlem Türü seçicisi yok");
  if (await page.$(bankWin)) await close();
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.querySelector(".hof-modal-backdrop.is-visible"), null, { timeout: 5000 }).catch(() => null);
  await page.click('#hof-sidecard [data-action="cash"]');
  for (const add of ["out", "in"]) {
    await page.waitForSelector(`${modal} [data-add="${add}"]`);
    await page.click(`${modal} [data-add="${add}"]`);
    await page.waitForSelector(`${top} form [name="amount"]`);
    const names = await page.$$eval(`${top} form [name]`, list => list.map(node => `${node.tagName.toLowerCase()}:${node.name}`));
    ok(!names.some(name => /:gl$|^select:type$|^select:kind$/.test(name)), `Kasa ${add === "out" ? "− Ödeme" : "+ Tahsilat"}: hesap kutusu / tür seçicisi yok (alanlar: ${names.join(", ")})`);
    if (SHOTS && add === "out") await shot("kasa-odeme");
    await page.keyboard.press("Escape");
    const q = page.locator(modal, { hasText: "Kaydedilmemiş Değişiklik" }).locator('[data-answer="yes"]');
    if (await q.waitFor({ timeout: 1000 }).then(() => true, () => false)) await q.last().click();
    await sleep(400);
  }
} catch (error) {
  failed += 1;
  console.log(`✗ beklenmeyen hata: ${error.stack || error.message}`);
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "hata.png"), fullPage: true }).catch(() => null);
} finally {
  ok(errors.length === 0, `sayfa hatası yok${errors.length ? `: ${errors.slice(0, 5).join(" | ")}` : ""}`);
  console.log(`\n${failed ? "✗" : "✓"} senaryo-banka-h1-253: ${passed} geçti, ${failed} kaldı`);
  await browser.close();
  await app.close();
  rmSync(root, { recursive: true, force: true });
  process.exitCode = failed ? 1 : 0;
}
