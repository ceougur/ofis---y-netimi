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
// Eski kodda (t253-d3c) A, B, E, F, G, H kırmızıdır; DEPO=<eski kopya> ile koşulur. H1_EKRAN=<klasör> verilirse masaüstü ve 390 px ekran görüntüleri yazılır.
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
    await page.click(`${top} form button[type="submit"]`);
    await page.waitForFunction(() => !document.querySelector(".hof-modal-backdrop.is-visible form [name='date']") || document.querySelectorAll(".hof-modal-backdrop.is-visible").length === 1, null, { timeout: 10000 });
    await sleep(800);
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
