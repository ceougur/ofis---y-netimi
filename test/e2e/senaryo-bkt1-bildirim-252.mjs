// 2.5.2 BKT-1 madde 4 — uzun bildirim ve KDV ekranlarının görünümü EKRANDAN (aday dar kontrolü ORTA-2 = S-DKA-2 + aynı bileşenin DÜŞÜK (3)–(6); yalnız istemci
// görünümü — para / defter / KDV hesabı değişmez). Kullanıcı 28.11 17:30 UTC (AYNEN): "bir sonraki sürümde düzeltilsin 2 bulguda" (S-DKA-1) ve "Sonraki sürüme bırak" (S-DKA-2).
//   A (S-DKA-2) Cari kartında Ödeme × → Sil → Değersiz Alacak reddi (uzun bildirim); kart kapatılıp yeniden açılır, AYNI silme yeniden denenir → ret yine döner (veri
//     değişmez — kart yanıtından) ve uzun bildirim GÖRÜNÜR (görünen 1, ×2). 1440 ve 390 px.
//   B (DÜŞÜK 3) Telefonda (390 × 844, 360 × 640) bildirim görünürken iletinin söylediği düğmeler (Şüpheli Alacak → Değersiz satırının ×'ı, kaydın ×'ı) ve reddedilen
//     satırın ×'ı kullanıcı onları ekranın altına kaydırdığında (scrollIntoView end) bildirimin ALTINDA kalmaz.
//   C (DÜŞÜK 4) Kart açıkken uzun bildirimin Kopyala / ×'ına Tab ile ulaşılır (pencerenin son öğesinden sonra), Enter ile kapanır, odak pencereye döner.
//   D (DÜŞÜK 5) Raporlar → KDV Özeti (Şubat–Mart; Ocak alışı mahsuptan sonra Düzenle ile KDV'siz → "Önceki Dönem İndirilecek KDV Azalışı (Ocak 2026)" kartı) 360 × 640 ve 390 × 844'te
//     her kart satırın içinde, adı kesilmeden.
//   E (DÜŞÜK 6) KDV Mahsup Fişi → Mahsup Edilen Aylar telefonda (390, 360) yana kaymaz; Geri Al ekranda.
//   F (DERS 57) 2.5.1'in yeni denetimleri: KDV Özeti parametre satırı, KDV Mahsup Fişi'nin ay seçicisi, Değersiz Alacak Yaz penceresi — satırdaki kutu / seçiciler aynı
//     yazı ailesi / punto / yükseklik / çerçeve (fark varsa döker; bilerek farklı olan raporda gerekçeyle).
// Sahte saat 15.04.2026 (sunucu + sayfa; ders 13); lisans servisi yok (ders 30); pencere seçicisi en üstteki görünür pencere (ders 39); veri programın API'sinden; ret ve silme
// gerçek tıklamayla (ders 12). Çalıştırma: node test/e2e/senaryo-bkt1-bildirim-252.mjs (eski kod: DEPO=<eski kök> node <bu dosya>). Çıkış: kalan > 0 → 1.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { kdvKaldir } from "../fixtures/kdv-azalt-255.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = process.env.DEPO ? path.resolve(process.env.DEPO) : path.resolve(HERE, "..", "..");
const { createApp } = await import(pathToFileURL(path.join(ROOT, "server", "app.mjs")).href);
const { createClient, installPageClock } = await import(pathToFileURL(path.join(ROOT, "test", "helpers.mjs")).href);
const { controlStyles } = await import(pathToFileURL(path.join(HERE, "stil-uyum.mjs")).href);

const PASS = "Prova-Admin-2026!";
const NOW = "2026-04-15T10:00:00+03:00";
const root = mkdtempSync(path.join(tmpdir(), "destekofis-bkt1-bildirim-"));
const shots = process.env.EKRAN_DIR || "";
const app = createApp({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, now: NOW, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0", HUKUK_LICENSE_URL: "http://127.0.0.1:9" }, license: { enforce: false, machineId: "d4e5f60718293a4b5c6d7e8f61728394" } });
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
const ACC = "/api/workspace/accounts";
const INV = "/api/workspace/invoices";
await must("kurulum geç", api.post("/api/workspace/bank/setup/dismiss", {}));
// KDV (senaryo-kdv-mahsup-sonrasi-251 ile aynı örnek): Ocak satış KDV 1.000 + alış KDV 500 → Ocak mahsubu; Ocak alışı Düzenle ile KDV'siz (mahsuptan sonra İ azalır); Şubat satış KDV 200
// → Şubat mahsubu; Mart satış KDV 400 → Mart mahsubu (en yeni → Geri Al). Şubat–Mart aralığında "Önceki Dönem İndirilecek KDV Azalışı (Ocak 2026)" kartı.
const T = (await must("tedarikçi", api.post(ACC, { name: "Toptancı Kırtasiye", type: "supplier", registeredOn: "2026-01-01" }))).id;
const M = (await must("müşteri", api.post(ACC, { name: "Ayşe Kaya", type: "customer", registeredOn: "2026-01-01" }))).id;
const sale = (date, net) => must(`satış ${date}`, api.post(INV, { scenario: "service_sale", accountId: M, issueDate: date, lines: [{ name: "Danışmanlık", qty: 1, unitPrice: net, vatRate: 20 }], payment: { rest: "open" } }));
await sale("2026-01-05", 5000);
const janBuy = (await must("Ocak alış", api.post(INV, { kind: "purchase", scenario: "expense_purchase", accountId: T, issueDate: "2026-01-10", number: "TK-1", lines: [{ name: "Kırtasiye", qty: 1, unitPrice: 2500, vatRate: 20, expenseCode: "office" }], payment: { rest: "open" } }))).id;
await must("Ocak mahsubu", api.post("/api/workspace/tax/vat-offset", { month: "2026-01" }));
await must("Ocak alışı Düzenle (KDV'siz)", kdvKaldir(api, janBuy)); // S-MMI-1 = A (2.5.5): iptal mahsup edilmiş ayı değiştirmez; azalış Düzenle ile doğar
await sale("2026-02-10", 1000);
await must("Şubat mahsubu", api.post("/api/workspace/tax/vat-offset", { month: "2026-02" }));
await sale("2026-03-10", 2000);
await must("Mart mahsubu", api.post("/api/workspace/tax/vat-offset", { month: "2026-03" }));
// Şubat'a mahsuptan sonra alış (İ artar) → Mahsup Edilen Aylar'da "Mahsuptan Sonra Değişti" rozetli satır (tablonun en geniş hâli; senaryo-ui251-gorunum D gibi).
await must("Şubat'a sonradan alış", api.post(INV, { kind: "purchase", scenario: "expense_purchase", accountId: T, issueDate: "2026-02-20", number: "TK-2", lines: [{ name: "Kırtasiye", qty: 1, unitPrice: 500, vatRate: 20, expenseCode: "office" }], payment: { rest: "open" } }));
// Değersiz (senaryo-ui251-gorunum ile aynı): D (KDV'siz fatura 5.000 + Ödeme 500 + Borç 1.000 + Borç 800 = 7.300; Şüpheliye Al 7.300 → Değersiz 7.300 → bakiye 0).
// Ödeme silinirse cari alacaklıya düşer → ret (uzun ileti, "Ne yapmalı:"). W: Şüpheli 1.000 açık (Değersiz Alacak Yaz formu).
const D = await must("cari D", api.post(ACC, { name: "Değersiz Deneme Ltd", type: "customer", registeredOn: "2026-04-01", phone: "0532 252 77 01" }));
await must("fatura D", api.post(INV, { scenario: "service_sale", accountId: D.id, issueDate: "2026-04-01", lines: [{ name: "Hizmet", qty: 1, unitPrice: "5000", vatRate: 0 }], payment: { rest: "open" } }));
const out = await must("ödeme D", api.post(`${ACC}/${D.id}/entries`, { kind: "out", amount: "500", date: "2026-04-02", method: "cash", cashForce: true, similarOk: true, note: "Müşteriye ödeme" }));
await must("borç D 1", api.post(`${ACC}/${D.id}/entries`, { kind: "debt", amount: "1000", date: "2026-04-03", note: "Ek borç" }));
await must("borç D 2", api.post(`${ACC}/${D.id}/entries`, { kind: "debt", amount: "800", date: "2026-04-04", note: "İkinci borç" }));
const sD = (await must("şüpheliye al D", api.post(`${ACC}/${D.id}/doubtful`, { amount: "7300", date: "2026-04-10", reason: "lawsuit" }))).record.id;
await must("Değersiz D", api.post(`${ACC}/${D.id}/doubtful/${sD}/write-off`, { amount: "7300", date: "2026-04-10" }));
const W = await must("cari W", api.post(ACC, { name: "Şüpheli Bekleyen Ltd", type: "customer", registeredOn: "2026-04-01" }));
await must("fatura W", api.post(INV, { scenario: "service_sale", accountId: W.id, issueDate: "2026-04-01", lines: [{ name: "Hizmet", qty: 1, unitPrice: "1000", vatRate: 0 }], payment: { rest: "open" } }));
await must("şüpheliye al W", api.post(`${ACC}/${W.id}/doubtful`, { amount: "1000", date: "2026-04-10", reason: "lawsuit" }));
const cardD = async () => must("kart D", api.get(`${ACC}/${D.id}`));
const outId = out.entryId;
const before = await cardD();

const browser = await chromium.launch({ env: { ...process.env, LANG: "tr_TR.UTF-8" } });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, locale: "tr-TR" });
await context.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" }))));
const page = await context.newPage();
page.setDefaultTimeout(15000);
const errors = [];
page.on("pageerror", error => errors.push(error.message));
let passed = 0;
let failed = 0;
const ok = (cond, what) => {
  if (cond) passed += 1;
  else failed += 1;
  console.log(`  ${cond ? "✓" : "✗"} ${what}`);
  return Boolean(cond);
};
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const CARD = ".hof-accounts-modal";
const pause = ms => page.waitForTimeout(ms);
let shotNo = 0;
const shot = async name => {
  shotNo += 1;
  if (shots) await page.screenshot({ path: path.join(shots, `${String(shotNo).padStart(2, "0")}-${name}.png`) }).catch(() => null);
};
const clearToasts = () => page.evaluate(() => document.querySelectorAll(".hof-toast").forEach(node => node.remove()));
const closeModals = async () => {
  for (let i = 0; i < 6 && (await page.$(MODAL)); i += 1) {
    await page.keyboard.press("Escape");
    await pause(300);
    const discard = await page.$(`${TOP} [data-answer="discard"], ${TOP} [data-answer="no"]`);
    if (discard) await discard.click().catch(() => null);
  }
};
const openCard = async id => {
  await closeModals();
  await page.evaluate(accountId => window.HOF.accounts.open(accountId), id);
  await page.waitForSelector(`${CARD} .hof-plan-head`);
  await page.waitForSelector(`${CARD} [data-doubtful-record]`);
  await pause(500);
};
// Kartta hareketin × düğmesi → "Hareketi Sil" sorusu onaylanır (gerçek tıklama). Kullanıcı gibi satır ekranın ortasına kaydırılıp basılır.
const deleteEntry = async entryId => {
  await page.$eval(`${CARD} [data-delete-entry="${entryId}"]`, button => button.scrollIntoView({ block: "center" }));
  await page.click(`${CARD} [data-delete-entry="${entryId}"]`);
  await page.waitForSelector(`${TOP} [data-answer="yes"]`);
  await page.click(`${TOP} [data-answer="yes"]`);
  await pause(1200);
};
const longShown = () =>
  page.$$eval(".hof-toast-long", nodes =>
    nodes
      .filter(node => {
        const r = node.getBoundingClientRect();
        return getComputedStyle(node).display !== "none" && r.width > 0 && r.height > 0;
      })
      .map(node => ({ text: node.querySelector(".hof-toast-text")?.textContent.slice(0, 60) || "", count: node.querySelector(".hof-toast-count")?.textContent || "" })),
  );

try {
  await installPageClock(page, app.config.now);
  await page.goto(`${BASE}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", PASS);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });

  console.log("A) S-DKA-2 — aynı ret ikinci kez: uzun bildirim görünür");
  for (const [vw, vh] of [[1440, 900], [390, 844]]) {
    await page.setViewportSize({ width: vw, height: vh });
    await clearToasts();
    await openCard(D.id);
    await deleteEntry(outId);
    const first = await longShown();
    ok(first.length === 1 && /Ne yapmalı/.test((await page.$eval(".hof-toast-long .hof-toast-text", node => node.textContent).catch(() => ""))), `${vw} px: ilk ret — görünen uzun bildirim ${first.length}`);
    await closeModals();
    await openCard(D.id);
    await deleteEntry(outId);
    const second = await longShown();
    const card = await cardD();
    await shot(`a-ikinci-ret-${vw}`);
    ok(second.length === 1 && second[0].count === "×2", `${vw} px: aynı ret ikinci kez — görünen uzun bildirim ${second.length}${second[0] ? ` (sayaç ${second[0].count})` : ""} (beklenen 1, ×2)`);
    ok(Math.abs((card.totals?.balance ?? 0) - (before.totals?.balance ?? 0)) < 0.005 && (card.entries || []).some(entry => entry.id === outId), `${vw} px: ret — ödeme satırı yerinde, bakiye ${card.totals?.balance} = önce ${before.totals?.balance}`);
  }

  console.log("B) DÜŞÜK (3) — telefonda bildirim kart satırlarının düğmelerini örtmez");
  for (const [vw, vh] of [[390, 844], [360, 640]]) {
    await page.setViewportSize({ width: vw, height: vh });
    await clearToasts();
    await openCard(D.id);
    await deleteEntry(outId);
    for (const [label, sel] of [["Değersiz satırının ×'ı", `${CARD} [data-dbt-wo-del]`], ["kaydın ×'ı", `${CARD} [data-dbt-act="delete"]`], ["reddedilen ödemenin ×'ı", `${CARD} [data-delete-entry="${outId}"]`]]) {
      const m = await page.evaluate(selector => {
        const button = document.querySelector(selector);
        const toast = [...document.querySelectorAll(".hof-toast-long")].find(node => getComputedStyle(node).display !== "none");
        if (!button || !toast) return { missing: !button ? "düğme" : "bildirim" };
        button.scrollIntoView({ block: "end" });
        const b = button.getBoundingClientRect();
        const t = toast.getBoundingClientRect();
        return { under: b.bottom > t.top && b.top < t.bottom && b.right > t.left && b.left < t.right, button: Math.round(b.bottom), toastTop: Math.round(t.top), inView: b.top >= 0 && b.bottom <= innerHeight };
      }, sel);
      await shot(`b-${vw}-${sel.includes("wo-del") ? "degersiz-x" : sel.includes("delete\"") ? "kayit-x" : "odeme-x"}`);
      ok(!m.missing && !m.under && m.inView, `${vw} × ${vh}: ${label} ekranın altına kaydırılınca bildirimin üstünde (düğme alt ${m.button}, bildirim üst ${m.toastTop}${m.missing ? `; YOK: ${m.missing}` : ""})`);
    }
  }

  console.log("C) DÜŞÜK (4) — kart açıkken bildirimin ×'ına Tab ile ulaşılır");
  await page.setViewportSize({ width: 1440, height: 900 });
  await clearToasts();
  await openCard(D.id);
  await deleteEntry(outId);
  // Pencerenin son odaklanabilir öğesine gidilir (Shift+Tab ilk öğeden — pencerenin kendi döngüsü), sonra Tab.
  await page.evaluate(() => {
    const dialog = [...document.querySelectorAll(".hof-modal-backdrop.is-visible")].at(-1)?.querySelector(".hof-modal");
    const items = [...dialog.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter(item => !item.disabled && item.offsetParent !== null);
    items.at(-1).focus();
  });
  const where = () => page.evaluate(() => ({ toast: Boolean(document.activeElement?.closest?.(".hof-toast-long")), label: document.activeElement?.getAttribute("aria-label") || document.activeElement?.textContent?.trim().slice(0, 20) || document.activeElement?.tagName, modal: Boolean(document.activeElement?.closest?.(".hof-modal")) }));
  const seen = [];
  for (let i = 0; i < 3; i += 1) {
    await page.keyboard.press("Tab");
    await pause(150);
    seen.push(await where());
  }
  const close = seen.findIndex(item => item.toast && item.label === "Bildirimi kapat");
  ok(seen[0].toast && close >= 0, `pencerenin son öğesinden Tab: ${seen.map(item => (item.toast ? `bildirim:${item.label}` : item.modal ? "pencere" : item.label)).join(" → ")}`);
  if (close >= 0) {
    // × odaktayken Enter: bildirim kapanır, odak pencereye döner.
    for (let i = seen.length - 1; i > close; i -= 1) await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Enter");
    await pause(400);
    const after = await where();
    ok((await longShown()).length === 0 && after.modal, `× Enter: görünen uzun bildirim ${(await longShown()).length}, odak pencerede (${after.label})`);
  } else ok(false, "× Enter denenemedi (Tab bildirime ulaşmadı)");

  console.log("D) DÜŞÜK (5) — KDV Özeti uzun adlı azalış kartı telefonda kesilmez");
  const openKdv = async () => {
    await closeModals();
    await clearToasts();
    await page.evaluate(() => window.HOF.reportCenter.open("kdv-ozeti", { params: { preset: "custom", from: "2026-02-01", to: "2026-03-31" } }));
    await page.waitForFunction(sel => {
      const main = document.querySelector(`${sel} [data-rc-main]`);
      return main && main.getAttribute("aria-busy") !== "true" && main.querySelector(".hof-rc-summary span") && !/Rapor hazırlanıyor/.test(main.innerText);
    }, MODAL, { timeout: 20000 });
    await pause(500);
  };
  for (const [vw, vh] of [[320, 568], [360, 640], [390, 844]]) {
    await page.setViewportSize({ width: vw, height: vh });
    await openKdv();
    // Kartlar (tutar + not) EKRANDA görünen alanın içinde mi: satırın kutusuna değil pencerenin görünen genişliğine göre (satırın kendisi taşarsa da yakalansın).
    const c = await page.evaluate(sel => {
      const main = document.querySelector(`${sel} [data-rc-main]`);
      const modal = main.closest(".hof-modal");
      const m = modal.getBoundingClientRect();
      const left = Math.max(0, m.left + modal.clientLeft);
      const right = Math.min(innerWidth, m.left + modal.clientLeft + modal.clientWidth);
      const spans = [...main.querySelectorAll(".hof-rc-summary span")];
      return {
        items: spans.map(span => {
          const r = span.getBoundingClientRect();
          const small = span.querySelector("small");
          return { name: small?.textContent.trim(), note: span.classList.contains("is-note"), inside: r.left >= left - 1 && r.right <= right + 1, cut: span.scrollWidth > span.clientWidth + 1 || (small && small.scrollWidth > small.clientWidth + 1) };
        }),
        widths: { modal: Math.round(right - left), main: Math.round(main.getBoundingClientRect().width), mainScroll: main.scrollWidth },
        // Tanı: görünen alanın sağına taşan en dıştaki öğeler (yalnız başarısızlıkta yazılır).
        wide: [...modal.querySelectorAll("*")]
          .filter(node => node.getBoundingClientRect().right > right + 1 && node.getBoundingClientRect().width > 0)
          .filter(node => !(node.parentElement && node.parentElement.getBoundingClientRect().right > right + 1 && node.parentElement !== modal))
          .slice(0, 6)
          .map(node => `${node.tagName.toLowerCase()}.${[...node.classList].join(".")} w=${Math.round(node.getBoundingClientRect().width)} ws=${getComputedStyle(node).whiteSpace} disp=${getComputedStyle(node).display} minw=${getComputedStyle(node).minWidth}`),
        modalScroll: modal.scrollWidth > modal.clientWidth + 1,
        pageScroll: document.documentElement.scrollWidth > innerWidth + 1,
      };
    }, MODAL);
    const reduction = c.items.find(item => /Azalışı/.test(item.name || ""));
    await page.$eval(`${MODAL} [data-rc-main] .hof-rc-summary`, node => node.scrollIntoView({ block: "start" }));
    await shot(`d-kdv-ozeti-${vw}`);
    const bad = c.items.filter(item => !item.inside || item.cut).map(item => item.name);
    ok(Boolean(reduction) && bad.length === 0 && !c.pageScroll && !c.modalScroll, `${vw} × ${vh}: ${c.items.length} kart / not${reduction ? ` (azalış: "${reduction.name}")` : " — AZALIŞ KARTI YOK"}; ekran dışında / kesik ${JSON.stringify(bad)}; pencere ${c.widths.modal} px, rapor alanı ${c.widths.main} px (içerik ${c.widths.mainScroll}); pencere yana kayıyor ${c.modalScroll}, sayfa ${c.pageScroll}`) || console.log(`      taşan: ${c.wide.join(" | ")}`);
  }

  console.log("E) DÜŞÜK (6) — Mahsup Edilen Aylar telefonda yana kaymaz");
  for (const [vw, vh] of [[390, 844], [360, 640]]) {
    await page.setViewportSize({ width: vw, height: vh });
    await openKdv();
    await page.click(`${MODAL} [data-rc-action="vat-offset"]`);
    await page.waitForSelector("[data-vat-root] [data-vat-reverse]");
    await pause(400);
    const m = await page.evaluate(() => {
      const box = document.querySelector("[data-vat-root] h3 + .hof-rep-table");
      const button = box.querySelector("[data-vat-reverse]");
      button.scrollIntoView({ block: "nearest" });
      const r = button.getBoundingClientRect();
      const modal = box.closest(".hof-modal");
      return { overflow: box.scrollWidth > box.clientWidth + 1, modalOverflow: modal.scrollWidth > modal.clientWidth + 1, scroll: `${box.scrollWidth}/${box.clientWidth}`, inside: r.left >= 0 && r.right <= innerWidth, rows: box.querySelectorAll("tbody tr").length, badge: box.querySelector(".hof-plan-badge")?.textContent.trim() || "" };
    });
    await shot(`e-mahsup-${vw}`);
    ok(!m.overflow && !m.modalOverflow && m.inside && m.rows === 3 && m.badge === "Mahsuptan Sonra Değişti", `${vw} × ${vh}: tablo ${m.scroll} px (${m.overflow ? "YANA KAYIYOR" : "yana kaymıyor"}), pencere ${m.modalOverflow ? "YANA KAYIYOR" : "yana kaymıyor"}, Geri Al ekranda ${m.inside}, ${m.rows} ay, rozet "${m.badge}"`);
    await closeModals();
  }

  console.log("F) DERS 57 — 2.5.1'in yeni denetimleri komşularıyla aynı (yazı ailesi / punto / yükseklik / çerçeve)");
  await page.setViewportSize({ width: 1440, height: 900 });
  await openKdv();
  const rcParams = await controlStyles(page, [`${MODAL} [data-rc-main] .hof-rc-params`]);
  ok(rcParams.rows.length >= 2 && rcParams.diffs.length === 0, `KDV Özeti parametre satırı: ${rcParams.rows.length} denetim, farklı ${rcParams.diffs.length}${rcParams.diffs.length ? ` — ${JSON.stringify(rcParams.diffs).slice(0, 400)}` : ""}`);
  if (rcParams.diffs.length) console.log(rcParams.text.replace(/^/gm, "      "));
  await page.click(`${MODAL} [data-rc-action="vat-offset"]`);
  await page.waitForSelector("[data-vat-root] select[data-vat-month]");
  const vatRow = await controlStyles(page, ["[data-vat-root] .hof-rep-filters"]);
  ok(vatRow.rows.length >= 1 && vatRow.diffs.length === 0, `KDV Mahsup Fişi ay seçicisi: ${vatRow.rows.length} denetim, farklı ${vatRow.diffs.length} (${vatRow.text.slice(0, 160)})`);
  await shot("f-mahsup-ay-secici");
  await closeModals();
  await openCard(W.id);
  await page.click(`${CARD} [data-dbt-act="writeoff"]`);
  await page.waitForSelector(`${TOP} .hof-form input[name="amount"]`);
  const woForm = await controlStyles(page, [`${TOP} .hof-form`]);
  ok(woForm.rows.length >= 2 && woForm.diffs.length === 0, `Değersiz Alacak Yaz penceresi: ${woForm.rows.length} denetim, farklı ${woForm.diffs.length}${woForm.diffs.length ? ` — ${JSON.stringify(woForm.diffs).slice(0, 400)}` : ""}`);
  if (woForm.diffs.length) console.log(woForm.text.replace(/^/gm, "      "));
  await shot("f-degersiz-yaz");
  await closeModals();
  ok(errors.length === 0, `sayfa hatası yok (${errors.length}${errors.length ? `: ${errors.slice(0, 2).join(" | ")}` : ""})`);
} catch (error) {
  failed += 1;
  console.log(`  ✗ beklenmeyen hata: ${String(error.stack || error).split("\n").slice(0, 3).join(" | ")}`);
  await shot("hata");
} finally {
  await browser.close().catch(() => null);
  await app.close?.().catch?.(() => null);
  rmSync(root, { recursive: true, force: true });
}
console.log(`\n${passed} geçti, ${failed} kaldı`);
process.exit(failed ? 1 : 0);
