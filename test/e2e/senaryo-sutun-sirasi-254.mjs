// Senaryo 2.5.4 (tablo paketi) — sütun sırası, Kayıt Adı, yurt dışı WhatsApp numarası; sıfırdan, arayüzden, iki kullanıcıyla. "H" numaraları iş emrinin
// kabul hücreleridir (docs/devir/2.5.4-DEVAM/tablo-girdi.md §5); sunucu yanı test/sutun-sirasi-kayit-adi-254.test.mjs.
import "../fixtures/surec-saati-sabah.mjs";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { chromium } from "playwright";
import { createApp } from "../../server/app.mjs";
import { buildXlsx } from "../../server/lib/xlsx-write.mjs";
import { escClose } from "./esc-kapat.mjs";

const PASS = "Prova-Admin-2026!";
const STAFF = "Prova-Personel-2026!";
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const SHOTS = process.env.EKRAN_DIR || "";
let passed = 0;
let failed = 0;
const ok = (cond, what) => {
  if (cond) passed += 1;
  else failed += 1;
  console.log(`  ${cond ? "✓" : "✗"} ${what}`);
};
const same = (actual, expected, what) => ok(JSON.stringify(actual) === JSON.stringify(expected), `${what}: ${JSON.stringify(actual)}${JSON.stringify(actual) === JSON.stringify(expected) ? "" : ` (beklenen ${JSON.stringify(expected)})`}`);

const NAME = "Kayıt Adı";
const HEAD = ["TARİH", "ADRES", "MÜLK SAHİBİ", "TELEFON", "KAT NO"];
const ROWS = [
  ["01.03.2026", "Lale Sok. 1", "Ayşe Kaya", "+49 1512 3456789", "2"],
  ["02.03.2026", "Gül Sok. 2", "Fatma Şen", "0500 111 22 33 / +1 (505) 123-4567", "3"],
  ["03.03.2026", "Nar Sok. 3", "Zeki Alp", "0212 555 11 22", "2"],
].map(row => Object.fromEntries(HEAD.map((column, index) => [column, row[index]])));

const root = mkdtempSync(path.join(tmpdir(), "destekofis-sutun-254-"));
const excel = path.join(root, "portfoy.xlsx");
writeFileSync(excel, buildXlsx([{ name: "Portföy", columns: HEAD, rows: ROWS }, { name: "Arşiv", columns: ["NOT", "ADET"], rows: [{ NOT: "eski", ADET: "1" }] }], { title: "Portföy" }));
const HEAD2 = ["TESİSAT NO", "KAYIT ADI", "IBAN", "DOSYA NO", "TELEFON", "TUTAR"];
const ROWS2 = [
  ["0012345678", "Ahmet Kaya", "TR12 0020 5000 0012 3456 7800 01", "2026/1", "0500 111 22 33", "1.000,00"],
  ["0045123456", "Elif Şen", "", "2026/2", "0212 555 00 12 - 0500 444 55 66", "2.000,00"],
  ["0012345680", "Can Er", "", "2026/3", "+49 1512 3456789", "3.000,00"],
  ["0012345679", "Oya Tan", "", "2026/4", "0212 555 11 22", "4.000,00"],
].map(row => Object.fromEntries(HEAD2.map((column, index) => [column, row[index]])));
const excel2 = path.join(root, "dosyalar.xlsx");
writeFileSync(excel2, buildXlsx([{ name: "Dosyalar", columns: HEAD2, rows: ROWS2 }], { title: "Dosyalar" }));
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const options = { logLevel: "warn", scheduleBackups: false, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0", HUKUK_LICENSE_URL: "http://127.0.0.1:9" }, license: { enforce: false } };
const app = createApp({ ...options, dataDir: path.join(root, "data"), backupDir: path.join(root, "backups") });
const { port } = await app.listen(0, "127.0.0.1");
const BASE = `http://127.0.0.1:${port}`;
const browser = await chromium.launch();
const open = async () => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "tr-TR" });
  const page = await context.newPage();
  page.on("dialog", dialog => dialog.accept());
  // wa.me sekmesi açılmaz; adres okunur.
  await page.addInitScript(() => {
    window.__opened = [];
    window.open = url => (window.__opened.push(String(url)), null);
  });
  return page;
};
const login = async (page, user, password, base = BASE) => {
  await page.goto(`${base}/`);
  await page.fill("#hof-auth input[name=username]", user);
  await page.fill("#hof-auth input[name=password]", password);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
};
const shot = async (page, name) => (SHOTS ? page.screenshot({ path: path.join(SHOTS, `${name}.png`) }) : null);
const headers = page => page.evaluate(() => window.HOF.tableHeaders(document.querySelector(".dynamic-table")));
const waitHeaders = (page, wanted) => page.waitForFunction(list => window.HOF.tableHeaders(document.querySelector(".dynamic-table")).join("|") === list, wanted.join("|"), { timeout: 10000 }).catch(() => null);
const card = page => page.evaluate(() => [...document.querySelectorAll(".dynamic-detail-grid > div .detail-label")].map(node => window.HOF.columnOf(node)));
const title = page => page.evaluate(() => document.querySelector(".detail-panel .detail-title")?.textContent.trim() || "");
const waitTitle = (page, wanted) => page.waitForFunction(text => document.querySelector(".detail-panel .detail-title")?.textContent.trim() === text, wanted, { timeout: 8000 }).catch(() => null);
const pick = async (page, key) => {
  await page.locator(`.dynamic-table tbody tr[data-hof-key="${key}"] td`).nth(0).click();
  await page.waitForFunction(value => document.querySelector(".detail-panel")?.dataset.hofKey === value, key, { timeout: 8000 });
};
const keyOf = (page, column, value) => page.evaluate(([field, text]) => window.HOF.data.rows.find(row => row[field] === text)?.__hofKey || "", [column, value]);
const closed = page => page.waitForFunction(selector => !document.querySelector(selector), MODAL, { timeout: 8000 }).catch(() => null);
const hoverHead = async (page, column) => {
  await page.mouse.move(5, 5);
  await page.locator(".dynamic-table thead th", { hasText: column }).first().hover();
};
const newRecord = async (page, values) => {
  await page.click("#hof-toolbar-new");
  await page.waitForSelector(`${TOP} .hof-record-grid`);
  for (const [label, value] of Object.entries(values)) await page.locator(`${TOP} .hof-field`, { has: page.locator("span", { hasText: new RegExp(`^${label}$`) }) }).locator("input, textarea").first().fill(value);
};
const saveRecord = async page => {
  const before = await page.evaluate(() => window.HOF.data.rows.length);
  await page.click(`${TOP} button[type="submit"]`);
  await page.waitForFunction(count => window.HOF.data.rows.length === count + 1, before, { timeout: 10000 });
  const key = await page.evaluate(() => window.HOF.data.rows.find(row => row.__hofRecord)?.__hofKey);
  await page.waitForFunction(value => document.querySelector(".detail-panel")?.dataset.hofKey === value, key, { timeout: 10000 });
  return key;
};
const orderList = page => page.$$eval(`${TOP} .hof-order-list li`, nodes => nodes.map(node => node.dataset.column));
const openOrder = async (page, column) => {
  await hoverHead(page, column);
  await page.waitForSelector(".hof-colops.is-visible");
  await page.click('.hof-colops [data-colop="order"]');
  await page.waitForSelector(`${TOP} .hof-order-list li`);
};

const upload = async (page, file) => {
  await page.waitForSelector("#hof-start .hof-drop");
  await (await page.$("#hof-start .hof-drop input[type=file]")).setInputFiles(file);
  await page.waitForSelector(`${MODAL} .hof-mapping`, { timeout: 30000 });
  await Promise.all([page.waitForEvent("load", { timeout: 30000 }), page.click(`${MODAL} [data-mode="replace"]`)]);
  await page.waitForSelector(".hof-analysis-result:not([hidden])", { timeout: 20000 }).catch(() => null);
  await page.click(".hof-analysis-result [data-apply], .hof-analysis-result [data-done]").catch(() => escClose(page));
};
const ready = async (page, base = BASE) => {
  await page.goto(`${base}/`, { waitUntil: "load" });
  await page.waitForSelector("#hof-toolbar-new", { timeout: 20000 });
  await page.waitForFunction(() => window.HOF?.insight?.()?.primary && (window.HOF.data?.rows || []).length > 0 && document.querySelector(".dynamic-table"), null, { timeout: 20000 });
};
const whatsapp = async (page, key) => {
  await pick(page, key);
  await page.waitForTimeout(150);
  await page.evaluate(() => (window.__opened = []));
  await page.locator('.detail-panel [data-case-action="whatsapp"]').first().click();
  await page.waitForTimeout(150);
  return page.evaluate(() => window.__opened);
};

try {
  const admin = await open();
  await login(admin, "admin", PASS);
  await upload(admin, excel);
  await admin.evaluate(password => window.HOF.api("/api/admin/users", { method: "POST", body: { username: "selin", name: "Selin Kaya", password, role: "personel", mustChangePassword: false } }), STAFF);
  await ready(admin);
  const staff = await open();
  await login(staff, "selin", STAFF);
  await ready(staff);

  console.log("\n■ Sütun sırası");
  same(await headers(admin), HEAD, "yüklenen tablo Excel sırasında");
  await newRecord(admin, { "KAT NO": "5" });
  same(await admin.$$eval(`${TOP} .hof-record-grid .hof-field > span`, nodes => nodes.map(node => node.textContent.trim())), [NAME, ...HEAD], "Yeni Kayıt: en üstte Kayıt Adı, altında Excel sırası");
  await shot(admin, "01-yeni-kayit");
  const bare = await saveRecord(admin);
  await waitHeaders(admin, HEAD);
  same(await headers(admin), HEAD, "H1: yalnız KAT NO'su dolu kayıt sırayı bozmaz");
  same(await card(admin), HEAD, "H1: kart");
  await waitTitle(admin, "Kayıt 1");
  ok(/^Kayıt \d+$/.test(await title(admin)), `H17: kişisi ve adresi boş kayıt "${await title(admin)}"`);
  await newRecord(admin, { ADRES: "Çam Sok. 9" });
  const addressed = await saveRecord(admin);
  await waitTitle(admin, "Çam Sok. 9");
  same(await title(admin), "Çam Sok. 9", "H17: yalnız adresi olan kayıt");

  // Önceki sürümün başlık listesiyle (başka sırada) saklanmış genişliği sekmenin kaydına geçer (H27).
  await admin.evaluate(names => localStorage.setItem("hof.colw", JSON.stringify({ [names.join("|")]: { "MÜLK SAHİBİ": 222 } })), ["KAT NO", "TARİH", "ADRES", "MÜLK SAHİBİ", "TELEFON"]);
  await ready(admin);
  const ownerWidth = () => admin.evaluate(() => [...document.querySelectorAll(".dynamic-table thead th")].find(th => window.HOF.columnOf(th) === "MÜLK SAHİBİ")?.style.width);
  await admin.waitForFunction(() => document.querySelector(".dynamic-table.hof-sized"), null, { timeout: 8000 });
  await admin.waitForTimeout(300);
  same(await ownerWidth(), "222px", "H27: önceki sürümde verilmiş genişlik");
  // Genişlik elle verilir (H27).
  await admin.evaluate(() => document.querySelector(".dynamic-table thead").scrollIntoView({ block: "center" })); // yenilenen sayfada başlık alttaki bildirimin altında kalıyor
  const grip = await admin.locator(".dynamic-table thead th", { hasText: "ADRES" }).first().locator(".hof-col-grip").boundingBox();
  await admin.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2);
  await admin.mouse.down();
  await admin.mouse.move(grip.x + 90, grip.y + 5, { steps: 6 });
  await admin.mouse.up();
  const widthOf = () => admin.evaluate(() => [...document.querySelectorAll(".dynamic-table thead th")].find(th => window.HOF.columnOf(th) === "ADRES")?.style.width);
  await admin.waitForTimeout(200);
  const width = await widthOf();
  ok(parseFloat(width) > 150, `ön koşul: ADRES elle genişletildi (${width})`);

  await hoverHead(admin, "ADRES");
  await admin.waitForSelector(".hof-colops.is-visible");
  const look = await admin.$$eval(".hof-colops button", nodes => nodes.map(node => { const css = getComputedStyle(node); return { text: node.textContent, style: [css.fontFamily, css.fontSize, css.fontWeight, css.height, css.borderRadius].join(" · ") }; }));
  same(look.map(item => item.text), ["+ Ekle", "⇄ Sırala", "× Sil"], "başlık çubuğu");
  ok(new Set(look.map(item => item.style)).size === 1, `üç düğmenin yazısı ve yüksekliği aynı: ${look[1]?.style}`);
  await shot(admin, "02-cubuk");
  await openOrder(admin, "ADRES");
  same(await orderList(admin), HEAD, "pencere bugünkü sırayla açılır");
  await admin.locator(`${TOP} li[data-column="KAT NO"] [data-move="top"]`).click();
  await admin.click(`${TOP} [data-cancel]`);
  await closed(admin);
  same(await headers(admin), HEAD, "H4: Vazgeç değiştirmez");
  await openOrder(admin, "ADRES");
  await admin.locator(`${TOP} li[data-column="KAT NO"] [data-move="top"]`).click();
  await admin.locator(`${TOP} li[data-column="TARİH"]`).focus();
  await admin.keyboard.press("Alt+ArrowDown");
  same(await admin.evaluate(() => document.activeElement?.dataset?.column || ""), "TARİH", "Alt+↓: odak taşınan satırda kalır");
  same(await orderList(admin), ["KAT NO", "ADRES", "TARİH", "MÜLK SAHİBİ", "TELEFON"], "Başa Al + Alt+↓");
  await admin.keyboard.press("Alt+ArrowUp");
  await shot(admin, "03-sutunlari-sirala");
  await admin.click(`${TOP} [data-order-save]`);
  await closed(admin);
  const NEXT = ["KAT NO", "TARİH", "ADRES", "MÜLK SAHİBİ", "TELEFON"];
  await waitHeaders(admin, NEXT);
  same(await headers(admin), NEXT, "H2: tablo yeni sırada");
  same(await card(admin), NEXT, "H2: kart yeni sırada");
  await waitHeaders(staff, NEXT);
  same(await headers(staff), NEXT, "H2: başka kullanıcının açık ekranı yenilemeden değişti");
  same(await widthOf(), width, "H27: elle verilen genişlik sıradan sonra durur");
  same(await ownerWidth(), "222px", "H27: önceki sürümün genişliği de durur");
  await pick(admin, addressed);
  await waitTitle(admin, "Çam Sok. 9");
  same(await title(admin), "Çam Sok. 9", "H17: KAT NO başa alınınca başlık yine adres");
  await pick(admin, bare);
  await admin.waitForTimeout(200);
  ok(/^Kayıt \d+$/.test(await title(admin)), `H17: boş kaydın başlığı yine "${await title(admin)}" (kat numarası değil)`);
  await shot(admin, "04-yeni-sira");

  await hoverHead(staff, "ADRES");
  await staff.waitForTimeout(400);
  ok(!(await staff.$(".hof-colops.is-visible")), "H3: personelde sütun çubuğu yok");

  await admin.locator(".hof-toast", { hasText: "Sütun sırası kaydedildi." }).locator("button", { hasText: "Geri Al" }).click();
  await waitHeaders(admin, HEAD);
  same(await headers(admin), HEAD, "H4: Geri Al önceki sırayı getirir");
  await openOrder(admin, "ADRES");
  // Pencere açıkken başka yönetici dizdi: 409 iletisi ve güncel liste.
  await admin.evaluate(order => window.HOF.api("/api/workspace/columns/order", { method: "POST", body: { tab: "Portföy", order } }), NEXT);
  await admin.locator(`${TOP} li[data-column="TELEFON"] [data-move="top"]`).click();
  await admin.click(`${TOP} [data-order-save]`);
  await admin.waitForFunction(selector => document.querySelector(`${selector} .hof-form-error`)?.textContent, TOP, { timeout: 5000 }).catch(() => null);
  same(await admin.textContent(`${TOP} .hof-form-error`), "Siz bakarken sütunlar değişti. Yeni sıra yüklendi; yeniden dizip kaydedin.", "H3: ikinci yönetici");
  same(await orderList(admin), NEXT, "H3: pencerede yeni sıra");
  ok((await admin.textContent(`${TOP} [data-order-source]`)) === "Excel'deki Sıraya Dön", "Excel'deki Sıraya Dön düğmesi");
  await admin.click(`${TOP} [data-order-source]`);
  await closed(admin);
  await waitHeaders(admin, HEAD);
  same(await headers(admin), HEAD, "H4: Excel'deki Sıraya Dön");
  same(await widthOf(), width, "H27: genişlik durur");

  console.log("\n■ Kayıt Adı");
  await newRecord(staff, { [NAME]: "x".repeat(81), "MÜLK SAHİBİ": "Leyla Mert", ADRES: "Çınar Sok. 4", TELEFON: "+53 5001 1122" });
  await staff.click(`${TOP} button[type="submit"]`);
  await staff.waitForFunction(selector => document.querySelector(`${selector} .hof-form-error`)?.textContent, TOP, { timeout: 5000 }).catch(() => null);
  same(await staff.textContent(`${TOP} .hof-form-error`), "Kayıt Adı en çok 80 karakter olabilir.", "H16: 81 karakter kırpılmaz, söylenir");
  await staff.fill(`${TOP} [name="recordName"]`, "Köşe Portföy Deniz Manzaralı");
  const named = await saveRecord(staff);
  await waitTitle(staff, "Köşe Portföy Deniz Manzaralı");
  same(await title(staff), "Köşe Portföy Deniz Manzaralı", "H15: kartın başlığı yazılan ad");
  await waitHeaders(staff, [...HEAD, NAME]);
  same(await headers(staff), [...HEAD, NAME], "H15: Kayıt Adı sütunu tabloda sonda");
  same(await staff.evaluate(key => window.HOF.data.rows.find(row => row.__hofKey === key)["MÜLK SAHİBİ"], named), "Leyla Mert", "H15: Mülk Sahibi aynen");
  await shot(staff, "05-kayit-adi");
  await waitHeaders(admin, [...HEAD, NAME]);
  same(await widthOf(), width, "H27: ilk ad yazılınca genişlik durur");
  await staff.click("#hof-toolbar-new");
  await staff.waitForSelector(`${TOP} .hof-record-grid`);
  same(await staff.$$eval(`${TOP} .hof-record-grid .hof-field > span`, nodes => nodes.map(node => node.textContent.trim())), [NAME, ...HEAD], "H15: formda yalnız en üstte");
  await escClose(staff);
  await closed(staff);
  await staff.fill(".search-field input", "deniz manz");
  await staff.waitForFunction(() => document.querySelectorAll(".dynamic-table tbody tr").length === 1, null, { timeout: 5000 }).catch(() => null);
  same(await staff.$$eval(".dynamic-table tbody tr", nodes => nodes.map(node => node.dataset.hofKey)), [named], "H23: arama bulur");
  await staff.fill(".search-field input", "");

  // Karttaki kalem: kaynak satırına ad, sonra boşaltma.
  const fatma = await keyOf(staff, "MÜLK SAHİBİ", "Fatma Şen");
  await pick(staff, fatma);
  await waitTitle(staff, "Fatma Şen");
  same(await title(staff), "Fatma Şen", "adsız kaydın başlığı kişi");
  const rename = async value => {
    await staff.hover(".detail-panel .detail-title");
    await staff.click('.detail-panel .detail-title [title="Kayıt Adını Değiştir"]');
    await staff.waitForSelector(`${TOP} input[name="name"]`);
    await staff.fill(`${TOP} input[name="name"]`, value);
    await staff.click(`${TOP} button[type="submit"]`);
    await closed(staff);
  };
  await rename("Sarı Dükkân");
  await waitTitle(staff, "Sarı Dükkân");
  same(await title(staff), "Sarı Dükkân", "✎ ile ad");
  ok((await staff.textContent("body")).includes("Kayıt adı kaydedildi."), "bildirim");
  await shot(staff, "06-kalem");
  await rename("");
  await waitTitle(staff, "Fatma Şen");
  same(await title(staff), "Fatma Şen", "H16: boş kaydetmek adı siler, başlık kişiye döner");
  await rename("Sarı Dükkân");
  await waitTitle(staff, "Sarı Dükkân");

  console.log("\n■ Cari yolları adı kullanmaz (H22)");
  await admin.waitForFunction(key => window.HOF.data.rows.find(row => row.__hofKey === key)?.["Kayıt Adı"] === "Sarı Dükkân", fatma, { timeout: 8000 });
  await pick(admin, fatma);
  await waitTitle(admin, "Sarı Dükkân");
  same(await admin.evaluate(() => window.HOF.selectedCase().plainTitle), "Fatma Şen", "adsız başlık kişi");
  await admin.evaluate(() => void window.HOF.workspace.payment()); // Vade Takip'in "Tahsilat Gir" yolu, seçili kayıtla
  await admin.waitForSelector(`${TOP} input[name="name"]`, { timeout: 6000 }).catch(() => null);
  same(await admin.inputValue(`${TOP} input[name="name"]`).catch(() => "(form açılmadı)"), "Fatma Şen", "Tahsilat → cari formu: Cari Adı kişi");
  await escClose(admin);
  await closed(admin);
  // Kişisi olmayan adlı kayıt: cari adına ad değil adsız etiket gelir.
  await admin.evaluate(key => window.HOF.api("/api/workspace/overrides", { method: "POST", body: { caseKey: key, field: "Kayıt Adı", value: "Mavi Kapı" } }).then(() => window.HOF.refreshData()), addressed);
  await admin.waitForFunction(key => window.HOF.data.rows.find(row => row.__hofKey === key)?.["Kayıt Adı"] === "Mavi Kapı", addressed, { timeout: 8000 });
  await admin.evaluate(() => window.HOF.accounts.newFor({}, {}));
  await admin.waitForSelector(`${TOP} input[name="caseTitle"]`);
  await admin.click(`${TOP} input[name="caseTitle"]`);
  await admin.type(`${TOP} input[name="caseTitle"]`, "mavi kapı", { delay: 40 });
  await admin.waitForSelector(`${TOP} .hof-case-picker-list li[data-key]`);
  same(await admin.textContent(`${TOP} .hof-case-picker-list li[data-key] b`), "Mavi Kapı · Çam Sok. 9", "'Tablodaki Kayıt' listesinde ad · bugünkü etiket");
  await admin.locator(`${TOP} .hof-case-picker-list li[data-key]`).first().click();
  same(await admin.inputValue(`${TOP} input[name="name"]`), "Çam Sok. 9", "Cari Adı'na Kayıt Adı dolmaz");
  await shot(admin, "07-cari-formu");
  await escClose(admin);
  await admin.waitForTimeout(200);
  if (await admin.$(MODAL)) await admin.locator(`${TOP} button`, { hasText: /Kapat|Vazgeç|Kaydetmeden/ }).last().click().catch(() => null);
  await closed(admin);

  console.log("\n■ WhatsApp numarası (H24, H26)");
  const wa = key => whatsapp(admin, key);
  same(await wa(await keyOf(admin, "MÜLK SAHİBİ", "Ayşe Kaya")), ["https://wa.me/4915123456789"], "+49 numarası");
  same(await wa(fatma), ["https://wa.me/905001112233"], "soldaki numara");
  same(await wa(named), ["https://wa.me/5350011122"], "+53 numarası");
  same(await wa(await keyOf(admin, "MÜLK SAHİBİ", "Zeki Alp")), [], "sabit hatta WhatsApp açılmaz");
  await pick(admin, fatma);
  await admin.locator('.detail-panel [data-case-action="phone"]').first().click();
  await admin.waitForSelector(`${TOP} .hof-phone-list`);
  same(await admin.$$eval(`${TOP} .hof-phone-list strong`, nodes => nodes.map(node => node.textContent)), ["0500 111 22 33", "+15051234567"], "telefon penceresi");
  await escClose(admin);
  await closed(admin);

  console.log("\n■ Ayarlar ve sütun silme");
  await admin.click("#hof-side-settings");
  await admin.click(`${TOP} [data-columns-order]`, { timeout: 8000 });
  await admin.waitForSelector(`${TOP} .hof-order-list li`);
  same(await orderList(admin), [...HEAD, NAME], "Kayıt Adı da dizilebilir");
  await admin.click(`${TOP} [data-cancel]`);
  await closed(admin);
  await hoverHead(admin, NAME);
  await admin.waitForSelector(".hof-colops.is-visible");
  await admin.click('.hof-colops [data-colop="del"]');
  await admin.waitForSelector(TOP);
  ok(/3 kayıtta dolu/.test(await admin.textContent(TOP)), "H21: × Sil 3 dolu hücreyi söyler");
  await admin.locator(`${TOP} button`, { hasText: "Sütunu Sil" }).click();
  await waitHeaders(admin, HEAD);
  same(await headers(admin), HEAD, "H21: sütun kalktı");
  await pick(admin, fatma);
  await waitTitle(admin, "Fatma Şen");
  same(await title(admin), "Fatma Şen", "H21: ad başlıktan kalktı");
  ok(!(await admin.$(".hof-name-pencil")), "H21: ✎ yok");
  await admin.click("#hof-toolbar-new");
  await admin.waitForSelector(`${TOP} .hof-record-grid`);
  ok(!(await admin.$(`${TOP} [name="recordName"]`)), "H21: formda kutu yok");
  await escClose(admin);
  await closed(admin);

  // Bağımsız kontrollerin (dk-tablo, dk-dalga1b) bulguları, ayrı bir kurulumda: Excel'in kendi KAYIT ADI sütununda kişiler; kartta IBAN, üst satırda da yazan
  // "00…" tesisat no ve ortasında "00" olan sabit hat.
  console.log("\n■ Excel'in kendi KAYIT ADI sütunu ve numaranın içindeki 00");
  const other = createApp({ ...options, dataDir: path.join(root, "data-2"), backupDir: path.join(root, "backups-2") });
  try {
    const base = `http://127.0.0.1:${(await other.listen(0, "127.0.0.1")).port}`;
    const page = await open();
    await login(page, "admin", PASS, base);
    await upload(page, excel2);
    await ready(page, base);
    const key = person => keyOf(page, "KAYIT ADI", person);
    const ahmet = await key("Ahmet Kaya");
    same(await whatsapp(page, ahmet), ["https://wa.me/905001112233"], "tesisat no (kartın üst satırında da) ve IBAN önde: WhatsApp telefona açılır");
    same(await title(page), "Ahmet Kaya", "kart başlığı KAYIT ADI'ndaki kişi");
    await shot(page, "09-kayit-adi-excel");
    same(await whatsapp(page, await key("Elif Şen")), ["https://wa.me/905004445566"], "0212 555 00 12 - 0500 …: ortadaki 00 ülke kodu değil");
    same(await whatsapp(page, await key("Can Er")), ["https://wa.me/4915123456789"], "telefon sütununda +49 … ülke koduyla açılır");
    same(await whatsapp(page, await key("Oya Tan")), [], "yalnız tesisat no olan kartta WhatsApp açılmaz");
    await pick(page, ahmet);
    await waitTitle(page, "Ahmet Kaya");
    await page.evaluate(() => void window.HOF.workspace.payment());
    await page.waitForSelector(`${TOP} input[name="name"]`, { timeout: 6000 }).catch(() => null);
    same(await page.inputValue(`${TOP} input[name="name"]`).catch(() => "(form açılmadı)"), "Ahmet Kaya", "Tahsilat → Yeni Cari: Cari Adı kişi, dosya no değil");
    await shot(page, "10-kayit-adi-cari");
    await escClose(page);
    await closed(page);
    await page.evaluate(() => window.HOF.accounts.newFor({}, {}));
    await page.waitForSelector(`${TOP} input[name="caseTitle"]`);
    await page.click(`${TOP} input[name="caseTitle"]`);
    await page.type(`${TOP} input[name="caseTitle"]`, "ahmet", { delay: 40 });
    await page.waitForSelector(`${TOP} .hof-case-picker-list li[data-key]`);
    same(await page.textContent(`${TOP} .hof-case-picker-list li[data-key] b`), "2026/1 · Ahmet Kaya", "'Tablodaki Kayıt' listesinde ad bir kez yazılır");
  } finally {
    await other.close();
  }
} catch (error) {
  failed += 1;
  console.log(`  ✗ senaryo yarıda kaldı: ${error.stack}`);
} finally {
  await browser.close();
  await app.close();
  rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
console.log(`\nSONUÇ: ${passed} geçti, ${failed} kaldı`);
process.exit(failed ? 1 : 0);
