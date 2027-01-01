// 2.4.7 M5 EKRANDAN — mobilden yazma: tahsilat, ödeme, taksit kartına tahsilat, stok girişi (client/mobil/yazma.js; server/lib/mobile-write.mjs; kullanıcı
// kararları S1–S8 docs/2.4.7-IS-LISTESI.md "KARARLAR — M5"). Telefon (390×844, dokunmatik, iPhone imzası) programın UZAK dinleyicisine bağlanır (M2: karekod
// bağlantısıyla eşleme + imzalı giriş); gerçek tıklama, Tab ve insan hızında yazım (ders 12). Her kayıttan sonra sonuç EKRANDA ve VERİ TABANINDA okunur (ders 3).
// Saat sahte ve sabit: sunucu ve tarayıcı aynı an (ders 13, 22); ay sonu gece yarısı ve 24 saat kuralı saat ilerletilerek.
//   Y1 eşleme + giriş (bağlantı) → Genel Bakış.
//   Y2 Tahsilat Gir (nakit 1.200): fatura seçilmez → en eski fatura kapanır (F1 0, F2 300); bakiye 300; Kasa +1.200; kayıt tarihi sunucunun günü.
//   Y2b Havale / EFT: iki banka hesabı → seçici görünür → İkinci TL Hesabı seçilir → yalnız o hesap +250; Kasa değişmez.
//   Y3 Ödeme Gir (Kasa yetmez): soru "Kasa eksiye düşer" → Yine de Kaydet → TEK kayıt (aynı istek kimliği).
//   Y4 taksit kartına tahsilat: Tahsilat Yeri = kart; 100 → kalan 200; 250 → soru → Fazlasını Avans Yaz → kalan 0, fazla 50; cari −50.
//   Y5 Stok Girişi 5 → miktar 15; parasız (Kasa değişmez).
//   Y6 bağlantı kopması: (a) istek sunucuya ulaşmadan kopar → Sonucu Belirsiz → Yeniden Gönder → bir kayıt; (b) sunucu yazar, yanıt kaybolur → Yeniden Gönder →
//      "zaten kaydedilmişti", yine bir kayıt.
//   Y7 gece yarısı: 23:58'de ulaşmayan istek 00:01'de yeniden gönderilir → kayıt yeni günün (01.11) tarihiyle.
//   Y8 24 saat: belirsiz istek 25 saat sonra yeniden gönderilmez (düğme yok, neden yazılı); Listeden Kaldır.
//   Y9 personel telefonu: yalnız Tahsilat Gir (Ödeme Gir yok); kayıt personelin adına.
//   Y10 yavaş internet (2.5.8 S-258-67): hesap listesi gelmeden Kaydet'e basılır → 250 tahsilat yazılır, sayfa yenilenmez.
// Çıkış: "N geçti, M kaldı" (kaldıysa 1). Ekran görüntüleri EKRAN_DIR (varsayılan test/e2e/artifacts/senaryo-mobil-yazma-247).
process.env.TZ = "Europe/Istanbul";

import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createClock } from "../../server/lib/clock.mjs";
import { ADMIN_PASSWORD, createUser, installPageClock, loginAdmin, moveClock, startTestServer } from "../helpers.mjs";
import { iosSimge } from "../mobil-uzak-ortak.mjs";

const root = mkdtempSync(path.join(tmpdir(), "senaryo-mobil-yazma-247-"));
const shots = process.env.EKRAN_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), "artifacts", "senaryo-mobil-yazma-247");
mkdirSync(shots, { recursive: true });
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";
const STAFF = { username: "mobil-tahsildar", password: "Tahsildar-Mobil-2026!" };
const T0 = "2026-10-31T23:50:00+03:00"; // ay sonu; Y7 gece yarısını geçer (adımlar arası < 15 dk: uzak oturum boşta süresi)
const tl = n => new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" }).format(n);
const unwrap = r => (r.data && typeof r.data === "object" && "ok" in r.data ? (r.data.ok ? r.data.data : r.data) : r.data);
const must = async (label, promise) => {
  const res = await promise;
  if (res.status !== 200) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
  return unwrap(res);
};

const clock = createClock({ time: Date.parse(T0), fixed: true });
const server = await startTestServer({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), now: clock, remoteNow: clock, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
const remote = await server.app.listenRemote(0, "127.0.0.1");
const remoteBase = `http://127.0.0.1:${remote.port}`;
server.app.mobileRemote.setPublicUrl(remoteBase);
const api = await loginAdmin(server);
const store = () => server.app.store;

let passed = 0;
let failed = 0;
const ok = (cond, what) => {
  if (cond) passed += 1;
  else failed += 1;
  console.log(`  ${cond ? "✓" : "✗"} ${what}`);
  return Boolean(cond);
};
let page = null;
const shot = (name, target = page) => target?.screenshot({ path: path.join(shots, `mobil-yazma-247-${name}.png`), fullPage: true }).catch(() => null);
const step = async (title, fn) => {
  console.log(`\n■ ${title}`);
  try {
    await fn();
  } catch (error) {
    ok(false, `adım yarıda kaldı: ${String(error?.message || error).split("\n")[0]}`);
    await shot(`hata-${title.slice(0, 3).trim()}`);
  }
};
const typeSlow = async (value, target = page) => {
  for (const ch of value) await target.keyboard.type(ch, { delay: 45 });
};
const text = async (selector, target = page) => ((await target.textContent(selector)) || "").trim();
const tapNav = async (name, target = page) => {
  await target.click(`.bottom-nav [data-nav="${name}"]`);
  await target.waitForSelector("#content .spinning", { state: "detached", timeout: 15000 }).catch(() => null);
  await target.waitForTimeout(250);
};
const noOverflow = async (label, target = page) => {
  const size = await target.evaluate(() => ({ scroll: document.documentElement.scrollWidth, screen: window.screen.width }));
  ok(size.scroll <= size.screen, `${label}: yatay taşma yok (${size.scroll} ≤ ${size.screen})`);
};
const openDetail = async (kind, id, target = page) => {
  await tapNav(kind, target);
  await target.click(`#content [data-detail="${kind}:${id}"]`);
  await target.waitForSelector("[data-detail-balance]");
  await target.waitForSelector("[data-yazma]", { timeout: 8000 });
};
// Form: düğmeye dokun → sayfa açılır; tutarı insan hızında yaz; Tab ile sonraki alana.
const openForm = async (label, target = page) => {
  await target.click(`[data-yazma="${label}"]`);
  await target.waitForSelector(".yz-sheet", { state: "visible" });
};
const fill = async (name, value, target = page) => {
  await target.click(`.yz-sheet [name="${name}"]`);
  await typeSlow(value, target);
  await target.keyboard.press("Tab");
};
// Kaydet'ten ÖNCE ekrandaki eski bildirimler kaldırılır: CI #963 (521be1b9) Y9 — eşlemenin "Cihaz eşlendi…" bildirimi (5 sn yaşar) ekrandayken toastText'in
// waitForSelector(".toast") beklemesi hemen dönüyor, kaydın bildirimi sunucu yanıtından önce okunuyordu ("✗ kaydedildi", kayıt yine yazılmıştı). Zorla:
// HOF_BILDIRIM_ZORLA=yavas HOF_BILDIRIM_ZORLA_BAGLAM=2 --import ./test/e2e/bildirim-yaris-zorla.mjs (ders 20). Kaydet'ten sonra gelen her bildirim okunur.
const submit = async (target = page) => {
  await clearToasts(target);
  await target.click('.yz-sheet [data-yz="submit"]');
};
const toastText = async (target = page) => {
  await target.waitForSelector(".toast", { timeout: 8000 });
  return (await target.$$eval(".toast", items => items.map(item => item.textContent.trim()))).join(" | ");
};
const clearToasts = (target = page) => target.evaluate(() => document.querySelectorAll(".toast").forEach(item => item.remove()));
const entries = accountId => store().all("SELECT kind, amount, date, method, invoice_id AS invoiceId, created_by AS createdBy FROM account_entries WHERE account_id = ? AND kind IN ('in', 'out') ORDER BY rowid", accountId).map(row => ({ ...row }));
const detailBalance = async (target = page) => text("[data-detail-balance]", target);

// ---------- Veri: masaüstünün yolu (programın kendi API'si) ----------
const hizmet = await must("hizmet", api.post("/api/workspace/stock", { kind: "service", code: "HZM", name: "Danışmanlık", unit: "Adet", salePrice: "100" }));
const ayse = await must("cari", api.post("/api/workspace/accounts", { name: "Ayşe Kaya", type: "customer", registeredOn: "2026-10-01" }));
const invoice = (accountId, amount, day) => must("fatura", api.post("/api/workspace/invoices", { kind: "sale", scenario: "service_sale", accountId, issueDate: day, lines: [{ itemId: hizmet.id, qty: 1, unitPrice: amount, vatRate: 0 }], payment: { rest: "open" } }));
const f1 = await invoice(ayse.id, "1000", "2026-10-01");
const f2 = await invoice(ayse.id, "500", "2026-10-05");
await must("Kasa açılışı", api.post("/api/workspace/cash/opening", { amount: "200", date: "2026-10-01" }));
const tedarik = await must("tedarikçi", api.post("/api/workspace/accounts", { name: "Tedarik Anonim", type: "supplier", registeredOn: "2026-10-01" }));
const mehmet = await must("taksitli cari", api.post("/api/workspace/accounts", { name: "Mehmet Taksit", type: "customer", registeredOn: "2026-10-01", openingBalance: "300", openingSide: "auto" }));
const plan = await must("taksit kartı", api.post("/api/workspace/plans", { name: "Mehmet Taksit", registeredOn: "2026-10-01", total: "300", accountId: mehmet.id, mode: "auto", count: "3", firstDue: "2026-11-15", coversBalance: true }));
const kalem = await must("ürün", api.post("/api/workspace/stock", { kind: "product", code: "KLM", name: "Kurşun Kalem", unit: "Adet", openingQty: "10" }));
const veli = await must("cari (kesinti)", api.post("/api/workspace/accounts", { name: "Veli Kesinti", type: "customer", registeredOn: "2026-10-01" }));
const users = Object.fromEntries(unwrap(await api.get("/api/admin/users")).map(u => [u.username, u.id]));
await createUser(server, api, { username: STAFF.username, role: "personel", password: STAFF.password, name: "Saha Tahsildarı" });
const staffId = Object.fromEntries(unwrap(await api.get("/api/admin/users")).map(u => [u.username, u.id]))[STAFF.username];
for (const id of [users.admin, staffId]) await must("uzak izin", api.put(`/api/admin/mobile/access/${id}`, { remote: true }));
const cashNow = async () => unwrap(await api.get("/api/workspace/cash")).totals.balance;
const bankA = await must("banka hesabı 1", api.post("/api/workspace/bank/accounts", { bankName: "Ziraat Bankası", name: "Ana TL Hesabı", kind: "demand", opening: { date: "2026-10-01", amount: "1.000", confirmed: true } }));
const bankB = await must("banka hesabı 2", api.post("/api/workspace/bank/accounts", { bankName: "Garanti BBVA", name: "İkinci TL Hesabı", kind: "demand", opening: { date: "2026-10-01", amount: "1.000", confirmed: true } }));
const bankNow = async acc => ((await must("hesap", api.get(`/api/workspace/bank/accounts/${acc.id}`))).balanceMinor || 0) / 100;

const browser = await chromium.launch();
const phoneContext = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: IPHONE, locale: "tr-TR" });
await iosSimge(phoneContext); // 2.4.8 M4: iPhone eşlemesi ana ekran simgesinde
page = await phoneContext.newPage();
await installPageClock(page, clock);
const pageErrors = [];
page.on("pageerror", error => pageErrors.push(String(error?.message || error)));

const pairAndLogin = async (target, userId, username, password, deviceName) => {
  const code = await must("karekod", api.post("/api/admin/mobile/codes", { userId }));
  await target.goto(code.url);
  await target.waitForSelector("#pair-form", { state: "visible" });
  await target.click("#device-name", { clickCount: 3 });
  await typeSlow(deviceName, target);
  await target.click("#pair-submit");
  await target.waitForSelector("#login-form", { state: "visible", timeout: 15000 });
  await loginAs(target, username, password);
};
const loginAs = async (target, username, password) => {
  await target.waitForSelector("#login-form", { state: "visible" });
  await target.click("#username", { clickCount: 3 });
  await target.keyboard.press("Backspace");
  await typeSlow(username, target);
  await target.keyboard.press("Tab");
  await typeSlow(password, target);
  await target.click("#login-submit");
  await target.waitForSelector("#app:not(.hidden)", { timeout: 15000 });
  await target.waitForSelector("#content .summary-grid", { timeout: 15000 });
};

await step("Y1 karekod bağlantısıyla eşleme + giriş (uzak dinleyici) → Genel Bakış; kayıt girişi açık", async () => {
  await pairAndLogin(page, users.admin, "admin", ADMIN_PASSWORD, "Yönetici Telefonu");
  ok(new URL(page.url()).origin === remoteBase, `telefon uzak adreste (${new URL(page.url()).origin})`);
  const notice = await page.$$eval("#content .notice", items => items.map(item => item.textContent.trim()).join(" "));
  ok(/kayıt ofis sunucusuna yazılır/.test(notice), "Genel Bakış: kayıt girişi açık notu");
  await shot("01-genel-bakis");
});

await step("Y2 Tahsilat Gir (nakit 1.200): en eski fatura kapanır, bakiye 300, Kasa +1.200; tarih sunucunun günü", async () => {
  const cash0 = await cashNow();
  await openDetail("accounts", ayse.id);
  ok((await detailBalance()) === tl(1500), `başlangıç bakiyesi ${await detailBalance()}`);
  await openForm("Tahsilat Gir");
  const note = await text(".yz-sheet [data-yz-note]");
  ok(/en eski açık borcunu kapatır; fatura seçilmez/.test(note), "bilgi notu: fatura seçilmez (FIFO)");
  ok(!(await page.$('.yz-sheet [name="invoiceId"], .yz-sheet [name="date"], .yz-sheet [type="date"]')), "formda fatura ve tarih alanı yok (S1, S6)");
  const methods = await page.$$eval('.yz-sheet [name="method"] option', items => items.map(item => item.textContent.trim()));
  ok(methods.join(",") === "Nakit,Havale / EFT,POS", `ödeme yolları ${methods.join(", ")} (çek / senet yok — S2)`);
  await fill("amount", "1.200");
  await noOverflow("Tahsilat formu");
  await shot("02-tahsilat-formu");
  await submit();
  const toast = await toastText();
  ok(/Tahsilat kaydedildi/.test(toast), `bildirim: ${toast}`);
  await page.waitForSelector(".yz-sheet", { state: "detached" });
  await page.waitForFunction(expected => document.querySelector("[data-detail-balance]")?.textContent.trim() === expected, tl(300), { timeout: 8000 }).catch(() => null);
  ok((await detailBalance()) === tl(300), `ekranda bakiye ${await detailBalance()}`);
  const rows = entries(ayse.id);
  ok(rows.length === 1 && rows[0].amount === 1200 && rows[0].kind === "in" && rows[0].method === "cash" && rows[0].invoiceId === "" && rows[0].date === "2026-10-31", `veri tabanı: ${JSON.stringify(rows)}`);
  const open1 = unwrap(await api.get(`/api/workspace/invoices/${f1.id}`)).open;
  const open2 = unwrap(await api.get(`/api/workspace/invoices/${f2.id}`)).open;
  ok(open1 === 0 && open2 === 300, `FIFO: F1 açık ${open1}, F2 açık ${open2}`);
  ok((await cashNow()) === cash0 + 1200, `Kasa ${cash0} → ${await cashNow()}`);
  await shot("03-tahsilat-sonrasi");
  await clearToasts();
});

await step("Y2b Havale / EFT (iki banka hesabı): seçici görünür, İkinci TL Hesabı seçilir → yalnız o hesap +250; Kasa değişmez; bakiye 50", async () => {
  const before = { cash: await cashNow(), a: await bankNow(bankA), b: await bankNow(bankB), rows: entries(ayse.id).length };
  await page.waitForSelector("[data-yazma]", { timeout: 8000 });
  await openForm("Tahsilat Gir");
  await page.waitForSelector('.yz-sheet [data-yz-pick="bank"][data-count="2"]', { state: "attached", timeout: 8000 });
  ok(await page.$eval('.yz-sheet [data-yz-pick="bank"]', el => el.classList.contains("hidden")), "Nakit seçiliyken banka seçicisi gizli");
  await page.selectOption('.yz-sheet [name="method"]', "bank");
  ok(!(await page.$eval('.yz-sheet [data-yz-pick="bank"]', el => el.classList.contains("hidden"))), "Havale / EFT seçilince Banka Hesabı seçicisi görünür");
  const banks = await page.$$eval('.yz-sheet [name="bankAccountId"] option', items => items.map(item => item.value));
  ok(banks.length === 2 && banks.includes(bankA.id) && banks.includes(bankB.id), `seçicide iki hesap (${banks.length})`);
  await page.selectOption('.yz-sheet [name="bankAccountId"]', bankB.id);
  await fill("amount", "250");
  await noOverflow("Havale formu");
  await shot("03b-havale-formu");
  await submit();
  const toast = await toastText();
  ok(/Tahsilat kaydedildi/.test(toast), `bildirim: ${toast}`);
  await page.waitForSelector(".yz-sheet", { state: "detached" });
  await page.waitForFunction(expected => document.querySelector("[data-detail-balance]")?.textContent.trim() === expected, tl(50), { timeout: 8000 }).catch(() => null);
  ok((await detailBalance()) === tl(50), `ekranda bakiye ${await detailBalance()}`);
  const rows = entries(ayse.id);
  ok(rows.length === before.rows + 1 && rows.at(-1).amount === 250 && rows.at(-1).method === "bank", `veri tabanı: ${JSON.stringify(rows.at(-1))}`);
  ok((await bankNow(bankB)) === before.b + 250 && (await bankNow(bankA)) === before.a, `yalnız seçilen hesap +250 (İkinci ${before.b} → ${await bankNow(bankB)}, Ana ${before.a} → ${await bankNow(bankA)})`);
  ok((await cashNow()) === before.cash, `Kasa değişmedi (${before.cash} → ${await cashNow()})`);
  const open2 = unwrap(await api.get(`/api/workspace/invoices/${f2.id}`)).open;
  ok(open2 === 50, `FIFO: F2 açık ${open2}`);
  await clearToasts();
});

await step("Y3 Ödeme Gir: Kasa yetmez → soru → Yine de Kaydet → tek kayıt (aynı istek kimliği)", async () => {
  const cash0 = await cashNow();
  await openDetail("accounts", tedarik.id);
  await openForm("Ödeme Gir");
  const methods = await page.$$eval('.yz-sheet [name="method"] option', items => items.map(item => item.textContent.trim()));
  ok(methods.join(",") === "Nakit,Havale / EFT,Kredi Kartı", `ödeme yolları ${methods.join(", ")}`);
  // 2.4.7 gezinti D3: bakiyesi kapalı (0) caride Ödeme bir borcu kapatmaz — not "en eski açık borcunu kapatır" demez, carinin hesabına Borç yazıldığını söyler.
  const payNote = await text(".yz-sheet [data-yz-note]");
  ok(/hesabına Borç olarak yazılır/.test(payNote) && !/en eski açık borcunu kapatır/.test(payNote), `D3 Ödeme notu işleme uyar: ${payNote}`);
  await fill("amount", "5000");
  await submit();
  await page.waitForSelector("[data-yz-confirm]", { timeout: 8000 });
  const question = await text(".yz-sheet [data-yz-message]");
  ok(/eksiye düşürür/.test(question), `soru: ${question.slice(0, 90)}`);
  ok(entries(tedarik.id).length === 0, "soru sırasında kayıt yok");
  await shot("04-kasa-sorusu");
  const keysBefore = store().get("SELECT COUNT(*) AS n FROM request_keys").n;
  await page.click("[data-yz-confirm]");
  ok(/Ödeme kaydedildi/.test(await toastText()), "Yine de Kaydet → kaydedildi");
  const rows = entries(tedarik.id);
  ok(rows.length === 1 && rows[0].kind === "out" && rows[0].amount === 5000, `veri tabanı: ${JSON.stringify(rows)}`);
  ok(store().get("SELECT COUNT(*) AS n FROM request_keys").n === keysBefore + 1, "tek istek kimliği (soru + onay aynı istek)");
  ok((await cashNow()) === cash0 - 5000, `Kasa ${cash0} → ${await cashNow()}`);
  await clearToasts();
});

await step("Y4 taksit kartına tahsilat: 100 → kalan 200; 250 → soru → Fazlasını Avans Yaz → kalan 0, fazla 50; cari −50", async () => {
  await openDetail("accounts", mehmet.id);
  await openForm("Tahsilat Gir");
  const targets = await page.$$eval('.yz-sheet [name="target"] option', items => items.map(item => item.textContent.trim()));
  ok(targets.length === 3 && targets[0] === "— Seçin —" && targets[1] === "Cari Hesabına (En Eski Borç)" && /Taksit Kartı/.test(targets[2]), `Tahsilat Yeri: ${targets.join(" | ")}`);
  // 2.4.7 gezinti D7 (kullanıcı kararı 29.10.2026 "Boş gelsin, seçtirsin"): açık taksit kartı varken Tahsilat Yeri boş gelir; seçmeden Kaydet kayıt açmaz.
  ok((await page.$eval('.yz-sheet [name="target"]', el => el.value)) === "", "D7 Tahsilat Yeri boş (seçilmemiş) gelir");
  ok(/Tahsilat Yeri'ni seçin/.test(await text(".yz-sheet [data-yz-note]")), "D3 not: önce Tahsilat Yeri seçilir");
  const beforeD7 = { account: entries(mehmet.id).length, plan: store().get("SELECT COUNT(*) AS n FROM plan_entries WHERE plan_id = ?", plan.id).n };
  await fill("amount", "100");
  await submit();
  await page.waitForSelector(".yz-sheet [data-yz-message]:not(.hidden)", { timeout: 8000 });
  const d7Message = await text(".yz-sheet [data-yz-message]");
  ok(/Tahsilat Yeri'ni seçin/.test(d7Message), `D7 seçmeden Kaydet → uyarı: ${d7Message}`);
  await page.waitForTimeout(300);
  ok(entries(mehmet.id).length === beforeD7.account && store().get("SELECT COUNT(*) AS n FROM plan_entries WHERE plan_id = ?", plan.id).n === beforeD7.plan && (await page.$(".yz-sheet")), "D7 seçmeden kayıt açılmadı, form açık");
  await page.selectOption('.yz-sheet [name="target"]', "cari");
  const accountNote = await text(".yz-sheet [data-yz-note]");
  ok(/carinin en eski açık borcunu kapatır/.test(accountNote), `D3 Cari Hesabına seçilince not: ${accountNote}`);
  await page.selectOption('.yz-sheet [name="target"]', plan.id);
  const planNote = await text(".yz-sheet [data-yz-note]");
  ok(/taksit kartının en eski açık taksidinden/.test(planNote) && !/carinin en eski açık borcunu/.test(planNote), `D3 Taksit Kartı seçilince not: ${planNote}`);
  await shot("04b-taksit-karti-notu");
  await submit();
  ok(/Tahsilat kaydedildi/.test(await toastText()), "kart tahsilatı kaydedildi");
  await clearToasts();
  const p1 = unwrap(await api.get(`/api/workspace/plans/${plan.id}`)).totals;
  ok(p1.remaining === 200 && p1.paid === 100, `kart: ödenen ${p1.paid}, kalan ${p1.remaining}`);
  await page.waitForSelector("[data-yazma]", { timeout: 8000 });
  await openForm("Tahsilat Gir");
  await page.selectOption('.yz-sheet [name="target"]', plan.id);
  await fill("amount", "250");
  await submit();
  await page.waitForSelector("[data-yz-confirm]", { timeout: 8000 });
  ok((await text("[data-yz-confirm]")) === "Fazlasını Avans Yaz", "soru: Fazlasını Avans Yaz");
  await page.click("[data-yz-confirm]");
  ok(/Tahsilat kaydedildi/.test(await toastText()), "avansla kaydedildi");
  const p2 = unwrap(await api.get(`/api/workspace/plans/${plan.id}`)).totals;
  ok(p2.remaining === 0 && p2.extra === 50, `kart: kalan ${p2.remaining}, fazla ${p2.extra}`);
  const balance = unwrap(await api.get(`/api/workspace/accounts/${mehmet.id}`)).totals.balance;
  ok(balance === -50, `cari bakiye ${balance} (fazlası avans)`);
  await clearToasts();
  // 2.4.7 gezinti B2: telefonun "Son Hareketler"i masaüstü ekstresiyle aynı satırlar (taksit kartına tahsilatlar dahil; Borç / Alacak; gg.aa.yyyy).
  const ledger = unwrap(await api.get(`/api/workspace/accounts/${mehmet.id}`)).ledger;
  await openDetail("accounts", mehmet.id);
  const rows = await page.$$eval(".entry-row", items => items.map(item => item.textContent.replace(/\s+/g, " ").trim()));
  ok(rows.length === Math.min(30, ledger.length), `son hareketler ${rows.length} satır = ekstre ${ledger.length}`);
  for (const line of ledger.filter(l => l.credit > 0)) ok(rows.some(r => r.includes("Alacak") && r.includes(tl(line.credit))), `taksit tahsilatı ${tl(line.credit)} telefonda görünür`);
  ok(rows.every(r => !/\d{4}-\d{2}-\d{2}/.test(r) && !/\b(in|out)\b/.test(r)), `ham tür/ISO tarih yok: ${rows.join(" | ")}`);
});

await step("Y4b kayıt modülü ilk açılışta yüklenemezse (sunucu kapalıyken açılan sayfa) sonraki kayıt açılışında düğmeler gelir — yeniden yükleme gerekmez", async () => {
  // Ön koşul düzeltmesi (gez-d-247): sayfa yeniden açılınca sw.js yeniden kaydolup sayfayı hemen sahipleniyordu (skipWaiting + clients.claim); yazma.js
  // isteği service worker'ın kendi fetch'inden gidince page.route onu görmüyor, modül yükleniyordu → ön koşul oluşmuyordu (yeni kodda 73/74). Bu adımda
  // service worker kaydı kapatılır; sayfa service worker'sız açılır, yazma.js'in yüklenemediği durum gerçekten oluşur (ders 20/38: ön koşul ayrıca okunur).
  // sw.js isteği tarayıcının service worker güncelleyicisinden gider (page.route görmez): kaydı sayfa açılmadan önce bu sekmede devre dışı bırakılır.
  await page.addInitScript(() => {
    try {
      if (sessionStorage.getItem("test-sw-yok") === "1" && navigator.serviceWorker) navigator.serviceWorker.register = () => Promise.reject(new Error("test: service worker bu adımda kapalı"));
    } catch {}
  });
  await page.evaluate(async () => {
    sessionStorage.setItem("test-sw-yok", "1");
    for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
  });
  await page.route(/\/mobil\/yazma\.js(\?|$)/, route => route.abort());
  // Kaydı silinen service worker, açık sayfası (istemcisi) kaldıkça yeniden yüklenen sayfayı da denetler; boş sayfaya geçip dönülür (istemci kalmaz).
  const mobileUrl = page.url().replace(/#.*$/, "");
  await page.goto("about:blank");
  await page.goto(mobileUrl);
  await page.waitForSelector("#app:not(.hidden)", { timeout: 10000 });
  await tapNav("accounts");
  await page.click(`#content [data-detail="accounts:${mehmet.id}"]`);
  await page.waitForSelector("[data-detail-balance]");
  await page.waitForTimeout(500);
  const controlled = await page.evaluate(() => Boolean(navigator.serviceWorker?.controller));
  ok((await page.$$("[data-yazma]")).length === 0 && !controlled, `ön koşul: modül yüklenemedi, düğme yok (service worker denetiminde: ${controlled})`);
  await page.unroute(/\/mobil\/yazma\.js(\?|$)/);
  await page.evaluate(() => sessionStorage.removeItem("test-sw-yok"));
  await page.click(".page-back");
  await page.click(`#content [data-detail="accounts:${mehmet.id}"]`);
  await page.waitForSelector("[data-yazma]", { timeout: 8000 }).catch(() => null);
  ok((await page.$$("[data-yazma]")).length > 0, "sunucu dönünce (modül yüklenebilir) Tahsilat Gir / Ödeme Gir yeniden yüklemesiz gelir");
});

await step("Y5 Stok Girişi 5 → miktar 15; parasız (Kasa değişmez)", async () => {
  const cash0 = await cashNow();
  await openDetail("stock", kalem.id);
  await openForm("Stok Girişi");
  ok(/yalnız stok girişi/.test(await text(".yz-sheet [data-yz-note]")), "not: yalnız giriş (S8)");
  await fill("qty", "5");
  await submit();
  ok(/Stok girişi kaydedildi/.test(await toastText()), "stok girişi kaydedildi");
  await page.waitForFunction(() => /15/.test(document.querySelector("[data-detail-balance]")?.textContent || ""), null, { timeout: 8000 }).catch(() => null);
  ok(/^15\b/.test(await detailBalance()), `ekranda miktar ${await detailBalance()}`);
  const move = { ...store().get("SELECT kind, qty, pay, amount FROM stock_moves WHERE item_id = ? ORDER BY rowid DESC LIMIT 1", kalem.id) };
  ok(move.kind === "in" && move.qty === 5 && move.pay === "none", `veri tabanı: ${JSON.stringify(move)}`);
  ok((await cashNow()) === cash0, "Kasa değişmedi");
  await clearToasts();
});

const writeUrl = "**/api/mobil/accounts/*/tahsilat**";
await step("Y6a bağlantı sunucuya ulaşmadan kopar → Sonucu Belirsiz → Yeniden Gönder → tek kayıt", async () => {
  await openDetail("accounts", veli.id);
  await openForm("Tahsilat Gir");
  await fill("amount", "40");
  await page.route(writeUrl, route => route.abort("connectionreset"));
  await submit();
  await page.waitForSelector(".yz-message.warn", { timeout: 8000 });
  ok(/Bağlantı koptu/.test(await text(".yz-sheet [data-yz-message]")), "formda: bağlantı koptu");
  ok(entries(veli.id).length === 0, "istek ulaşmadı: kayıt yok");
  ok(await page.isVisible("#yz-pending [data-yz-resend]"), "Sonucu Belirsiz İşlemler'de Yeniden Gönder");
  await shot("05-belirsiz");
  await page.unroute(writeUrl);
  await page.click('.yz-sheet [data-yz="close"]');
  await page.click("#yz-pending [data-yz-resend]");
  ok(/Tahsilat kaydedildi/.test(await toastText()), "yeniden gönderim kaydedildi");
  ok(entries(veli.id).length === 1, `tek kayıt (${entries(veli.id).length})`);
  ok(!(await page.$("#yz-pending")), "belirsiz liste boşaldı");
  await clearToasts();
});

await step("Y6b sunucu yazar, yanıt kaybolur → Yeniden Gönder → 'zaten kaydedilmişti'; yine tek kayıt", async () => {
  await openDetail("accounts", veli.id);
  await openForm("Tahsilat Gir");
  await fill("amount", "60");
  await page.route(writeUrl, async route => {
    await route.fetch(); // istek sunucuya gider ve yazılır
    await route.abort("connectionreset"); // yanıt telefona ulaşmaz
  });
  await submit();
  await page.waitForSelector(".yz-message.warn", { timeout: 8000 });
  await page.unroute(writeUrl);
  ok(entries(veli.id).length === 2, "sunucu yazdı (2. kayıt)");
  await page.click('.yz-sheet [data-yz="close"]');
  await page.click("#yz-pending [data-yz-resend]");
  ok(/zaten kaydedilmişti/.test(await toastText()), "yeniden gönderim: zaten kaydedilmişti");
  ok(entries(veli.id).length === 2, `ikinci kayıt açılmadı (${entries(veli.id).length})`);
  await clearToasts();
});

await step("Y7 gece yarısı: 23:5x'te ulaşmayan istek 00:01'de yeniden gönderilir → kayıt 01.11.2026 tarihli (sunucunun günü)", async () => {
  await moveClock(clock, page, Date.parse("2026-10-31T23:58:00+03:00"));
  await openDetail("accounts", veli.id);
  await openForm("Tahsilat Gir");
  await fill("amount", "25");
  await page.route(writeUrl, route => route.abort("connectionreset"));
  await submit();
  await page.waitForSelector(".yz-message.warn", { timeout: 8000 });
  await page.unroute(writeUrl);
  await page.click('.yz-sheet [data-yz="close"]');
  await moveClock(clock, page, Date.parse("2026-11-01T00:01:00+03:00"));
  await page.click("#yz-pending [data-yz-resend]");
  ok(/Tahsilat kaydedildi/.test(await toastText()), "kaydedildi");
  const last = entries(veli.id).at(-1);
  ok(last.amount === 25 && last.date === "2026-11-01", `kayıt ${JSON.stringify(last)}`);
  await clearToasts();
});

await step("Y8 24 saat: belirsiz istek 25 saat sonra yeniden gönderilmez; Listeden Kaldır", async () => {
  await openDetail("accounts", veli.id);
  await openForm("Tahsilat Gir");
  await fill("amount", "15");
  await page.route(writeUrl, route => route.abort("connectionreset"));
  await submit();
  await page.waitForSelector(".yz-message.warn", { timeout: 8000 });
  await page.unroute(writeUrl);
  await page.click('.yz-sheet [data-yz="close"]');
  const before = entries(veli.id).length;
  await moveClock(clock, page, Date.parse("2026-11-02T01:30:00+03:00"));
  await page.reload();
  await page.waitForSelector("#login-form, #app:not(.hidden)", { timeout: 15000 });
  if (await page.isVisible("#login-form")) await loginAs(page, "admin", ADMIN_PASSWORD);
  await page.waitForSelector("#yz-pending", { timeout: 8000 });
  ok(!(await page.$("#yz-pending [data-yz-resend]")), "Yeniden Gönder düğmesi yok");
  ok(/24 saati geçti; yeniden gönderilmez/.test(await text("#yz-pending")), `neden yazılı: ${(await text("#yz-pending")).slice(0, 120)}`);
  await shot("06-24-saat");
  await page.click("#yz-pending [data-yz-drop]");
  ok(!(await page.$("#yz-pending")), "listeden kaldırıldı");
  ok(entries(veli.id).length === before, "kayıt açılmadı");
});

await step("Y9 personel telefonu: yalnız Tahsilat Gir (Ödeme Gir yok); kayıt personelin adına", async () => {
  const staffContext = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: IPHONE, locale: "tr-TR" });
  await iosSimge(staffContext); // 2.4.8 M4
  const staffPage = await staffContext.newPage();
  await installPageClock(staffPage, clock);
  staffPage.on("pageerror", error => pageErrors.push(String(error?.message || error)));
  await pairAndLogin(staffPage, staffId, STAFF.username, STAFF.password, "Tahsildar Telefonu");
  await openDetail("accounts", ayse.id, staffPage);
  const buttons = await staffPage.$$eval("[data-yazma]", items => items.map(item => item.textContent.trim()));
  ok(buttons.join(",") === "Tahsilat Gir", `personel düğmeleri: ${buttons.join(", ")}`);
  await openForm("Tahsilat Gir", staffPage);
  await fill("amount", "50", staffPage);
  await submit(staffPage);
  ok(/Tahsilat kaydedildi/.test(await toastText(staffPage)), "personel tahsilatı kaydedildi");
  const last = entries(ayse.id).at(-1);
  ok(last.amount === 50 && last.createdBy === staffId, `kaydı giren personel (${last.createdBy === staffId})`);
  await noOverflow("Personel cari kartı", staffPage);
  await shot("07-personel", staffPage);
  await staffContext.close();
});

await step("Y10 yavaş internet: hesap listesi gelmeden Kaydet → 250 tahsilat yazılır, sayfa yenilenmez", async () => {
  let birak;
  let tutuldu = false;
  const askida = new Promise(tamam => { birak = tamam; });
  await page.route("**/bank/choices*", async route => {
    tutuldu = true;
    await askida;
    await route.continue().catch(() => null);
  });
  try {
    const once = entries(veli.id).length;
    await openDetail("accounts", veli.id);
    await openForm("Tahsilat Gir");
    await fill("amount", "250");
    await submit();
    ok(/Tahsilat kaydedildi/.test(await toastText()), "bildirim: Tahsilat kaydedildi");
    ok(tutuldu, "ön koşul: hesap listesi gelmedi");
    const rows = entries(veli.id).slice(once);
    ok(rows.length === 1 && rows[0].amount === 250 && rows[0].kind === "in" && rows[0].method === "cash", `veri tabanı: ${JSON.stringify(rows)}`);
    ok(new URL(page.url()).search === "" && !(await page.$(".yz-sheet")), `sayfa yenilenmedi, pencere kapandı (${new URL(page.url()).pathname}${new URL(page.url()).search})`);
    await shot("08-erken-kaydet");
  } finally {
    birak();
    await page.unroute("**/bank/choices*");
  }
});

ok(pageErrors.length === 0, `sayfa hatası yok (${pageErrors.join(" | ") || "—"})`);
await browser.close();
await server.close();
rmSync(root, { recursive: true, force: true });
console.log(`\n${passed} geçti, ${failed} kaldı`);
process.exit(failed ? 1 : 0);
