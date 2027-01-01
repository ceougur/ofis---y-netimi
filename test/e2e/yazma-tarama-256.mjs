// 2.5.6 S-256-F2e — ARAMA VE YAZI KUTULARI TARAMASI. KULLANICI 26.12.2026 (AYNEN): "genelde arama kutularında filitrelerde, yazı kesilmesi hatası çok oluyor.
// ya yazarken erken kesiyor yada filtrelerde tarih kutuları sorun oluyordu yazarken."
// Her kutuya GERÇEK KLAVYEYLE, insan hızında ve arada duraklayarak yazılır; sunucunun okuma yanıtları geciktirilir, yazım sırasında başka bir kullanıcıdan cari kaydı gelir.
// Bakılan: (a) her harften sonra kutuda yazılanın aynısı var mı, (b) odak kutuda mı, (c) aramada son istek yazılanın sonunu taşıyor mu, (d) ipucu yazısı kutuya sığıyor mu.
// Kutu listesi elle yazılmaz: ekranda ve pencerede görünen bütün kutular bulunur; EN AZ sayısı tutmazsa kırmızıdır (açılmayan pencere "temiz" sayılmaz — ders 4).
// Tarih kutuları tarih-elle-tarama-252 ve tarih-form-tarama-252'dedir. Çalıştırma: node test/e2e/yazma-tarama-256.mjs (eski kod: DEPO=<kök>; SADECE=ad1,ad2).
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const ROOT = process.env.DEPO ? path.resolve(process.env.DEPO) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const { createApp } = await import(pathToFileURL(path.join(ROOT, "server", "app.mjs")).href);
const { createClient, installPageClock } = await import(pathToFileURL(path.join(ROOT, "test", "helpers.mjs")).href);

const PASS = "Prova-Admin-2026!";
const NOW = "2026-06-20T10:00:00+03:00";
const root = mkdtempSync(path.join(tmpdir(), "destekofis-yazma-"));
const app = createApp({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "error", scheduleBackups: false, now: NOW, edocEnabled: true, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "c3d4e5f607182930" } });
const { port } = await app.listen(0, "127.0.0.1");
const BASE = `http://127.0.0.1:${port}`;
const api = createClient(BASE);
await api.login("admin", PASS);
const must = async (label, promise) => {
  const res = await promise;
  if (res.status !== 200) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
  return res.data && typeof res.data === "object" && res.data.ok ? res.data.data : res.data;
};
const rows = [["Dosya No", "Müşteri", "Telefon", "Durum", "Toplam"], ...Array.from({ length: 30 }, (_, i) => [`2026/${i + 1}`, i % 3 ? `Mehmet Kaya ${i}` : `Ayşe Işık ${i}`, "05321234567", "Açık", String(1000 + i)])];
const staged = await must("tablo", api.post("/api/workspace/dataset/stage", { kind: "excel", fileName: "Deneme.xlsx", sheets: [{ name: "Siparişler", matrix: rows }] }));
await must("tablo kaydı", api.post("/api/workspace/dataset/commit", { stageId: staged.stageId, mode: "session", name: "Deneme" }));
await must("kurulum geç", api.post("/api/workspace/bank/setup/dismiss", {}));
const cari = await must("müşteri", api.post("/api/workspace/accounts", { name: "Mehmet Kaya", type: "customer", registeredOn: "2026-01-01" }));
await must("tahsilat", api.post(`/api/workspace/accounts/${cari.id}/entries`, { kind: "in", amount: "250", date: "2026-06-10", method: "cash", similarOk: true, note: "Tahsilat" }));
await must("satış", api.post("/api/workspace/invoices", { scenario: "service_sale", accountId: cari.id, issueDate: "2026-06-05", lines: [{ name: "Hizmet", qty: 1, unitPrice: 1000, vatRate: 20 }], payment: { rest: "open" } }));
await must("banka hesabı", api.post("/api/workspace/bank/accounts", { bankName: "Ziraat Bankası", name: "Ana TL Hesabı", kind: "demand", currency: "TRY", opening: { date: "2026-01-01", amount: "10.000", confirmed: true } }));
await must("çek", api.post("/api/workspace/cheques", { direction: "in", instrument: "cheque", serialNo: "YT-1", bank: "Akbank", drawer: "Mehmet Kaya", accountId: cari.id, amount: "300", issueDate: "2026-06-10", dueDate: "2026-07-10" }));

const browser = await chromium.launch();
const sonuc = [];
const MODAL = ".hof-modal-backdrop.is-visible";
const YAZI = "Mehmet Kaya ığİç";
let page = null;
let gecikme = 0;
const istekler = [];
const hatalar = [];
async function temizSayfa() {
  if (page) await page.context().close();
  const context = await browser.newContext({ viewport: { width: 1536, height: 864 }, locale: "tr-TR", timezoneId: "Europe/Istanbul" });
  await context.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" }))));
  await context.request.post(`${BASE}/api/auth/login`, { data: { username: "admin", password: PASS }, headers: { origin: BASE } });
  page = await context.newPage();
  page.on("pageerror", error => hatalar.push(error.message));
  page.on("request", request => request.url().includes("/api/") && istekler.push(decodeURIComponent(request.url().replace(/\+/g, " "))));
  await page.route(/\/api\//, async route => {
    if (gecikme && route.request().method() === "GET") await new Promise(resolve => setTimeout(resolve, gecikme));
    await route.continue().catch(() => null);
  });
  await installPageClock(page, app.config.now);
  await page.goto(BASE);
  await page.waitForSelector(".dynamic-table tbody tr", { timeout: 20000 });
  await page.waitForTimeout(1200);
}
/** Görünen yazı kutuları. Kutuya işaret konmaz: yeniden çizilen kutu aynı nitelik ve sırayla yeniden bulunur. */
const kutular = modal =>
  page.evaluate(
    ([modalSel, inModal]) => {
      const scope = inModal ? [...document.querySelectorAll(modalSel)].at(-1) : document;
      if (!scope) return [];
      return [...scope.querySelectorAll("input, textarea")]
        .filter(node => {
          if (inModal) return true;
          // Pencere olmayan ekranda (Mesajlar) arkada kalan ana ekran kutuları listeye girmez.
          const box = node.getBoundingClientRect();
          const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
          return !top || (top === node || top.contains(node) || node.closest("label")?.contains(top));
        })
        .filter(node => node.checkVisibility({ contentVisibilityAuto: true, visibilityProperty: true }) && !node.disabled && !node.readOnly && (node.tagName === "TEXTAREA" || ["text", "search", ""].includes(node.type)))
        .map(node => {
          const attrs = [...node.attributes].filter(item => item.name === "name" || /^data-(?!loc|hof|gor)/.test(item.name)).map(item => `[${item.name}="${CSS.escape(item.value)}"]`);
          const sel = node.tagName.toLowerCase() + (attrs.join("") || `[placeholder="${CSS.escape(node.placeholder)}"]`);
          const style = getComputedStyle(node);
          const brush = document.createElement("canvas").getContext("2d");
          brush.font = style.font;
          const room = node.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
          return {
            sel,
            order: [...scope.querySelectorAll(sel)].indexOf(node),
            digits: /decimal|numeric|tel/.test(node.inputMode),
            max: node.maxLength,
            search: node.type === "search" || /\bara\b|ara…|arayın|yazın…/i.test(node.placeholder),
            label: (node.closest("label,.hof-field")?.querySelector("span")?.innerText || node.getAttribute("aria-label") || node.placeholder || node.name).replace(/\s+/g, " ").slice(0, 50),
            clipped: node.tagName === "INPUT" && node.placeholder && brush.measureText(node.placeholder).width > room + 1 ? `ipucu ${Math.ceil(brush.measureText(node.placeholder).width)} px, yer ${Math.floor(room)} px` : "",
          };
        });
    },
    [MODAL, modal],
  );
const oku = (modal, box) =>
  page.evaluate(
    ([modalSel, inModal, sel, order]) => {
      const scope = inModal ? [...document.querySelectorAll(modalSel)].at(-1) : document;
      const node = scope?.querySelectorAll(sel)[order];
      return { value: node?.value ?? null, focused: Boolean(node) && node === document.activeElement };
    },
    [MODAL, modal, box.sel, box.order],
  );
let gelen = 0;
async function yaz(ekran, modal, box) {
  const text = box.digits ? "1234567" : YAZI;
  if (box.max > 0 && box.max < text.length) return; // ör. Posta Kodu: harf sayısı kuralla sınırlı
  const scope = modal ? page.locator(MODAL).last() : page;
  await scope.locator(box.sel).nth(box.order).click({ timeout: 5000 });
  await page.keyboard.press("Control+A");
  await page.keyboard.press("Delete");
  await page.waitForTimeout(200);
  gecikme = 300;
  istekler.length = 0;
  let typed = "";
  let kusur = "";
  for (const [index, char] of [...text].entries()) {
    await page.keyboard.type(char);
    typed += char;
    await page.waitForTimeout(index === 3 || index === 10 ? 600 : 80);
    if (index === 5) api.post("/api/workspace/accounts", { name: `Başka Kullanıcı ${(gelen += 1)}`, type: "customer" }).catch(() => null);
    const now = await oku(modal, box);
    const shown = box.digits ? String(now.value ?? "").replace(/\D/g, "") : now.value;
    if (shown !== typed) kusur = `"${typed}" yazıldı, kutuda "${now.value}"`;
    else if (!now.focused) kusur = `"${typed}" yazılınca imleç kutudan çıktı`;
    if (kusur) break;
  }
  if (!kusur && box.search) {
    await page.waitForTimeout(900);
    const last = istekler.filter(url => /[?&](q|search|query|text)=[^&]/.test(url)).at(-1);
    if (last && !last.includes(typed)) kusur = `son arama isteği yazılanı taşımıyor: ${last.slice(-80)}`;
  }
  gecikme = 0;
  if (!kusur && box.search && box.clipped) kusur = `ipucu yazısı kesik (${box.clipped})`;
  sonuc.push({ ekran, kutu: box.label, kusur });
  await page.keyboard.press("Control+A");
  await page.keyboard.press("Delete");
  await page.evaluate(() => document.activeElement?.blur()); // cari önerisi listesi alttaki kutuyu örtmesin
  await page.waitForTimeout(300);
}
const menu = ad => () => page.locator(".sidebar button:visible, aside button:visible, nav button:visible").filter({ hasText: new RegExp(`^\\W*${ad}`) }).first().click({ timeout: 6000 });
const islem = (ad, sec) => async () => {
  await page.locator(".hof-search-field input:visible").first().click();
  await page.keyboard.type(ad);
  await page.locator(".hof-search-item").filter({ hasText: ad }).first().click({ timeout: 6000 });
  if (sec) await page.locator(`${MODAL} button:visible`).filter({ hasText: sec }).first().click({ timeout: 6000 });
};
const sekme = (ad, tab) => async () => {
  await menu(ad)();
  await page.waitForTimeout(900);
  await page.locator(`${MODAL} button:visible, ${MODAL} [role="tab"]:visible`).filter({ hasText: tab }).first().click({ timeout: 6000 });
};
// [ad, nasıl açılır, pencere mi, en az kaç kutu]
const EKRANLAR = [
  ["Ana Ekran", null, false, 2],
  ["Mesajlar", menu("Mesajlar"), false, 1],
  ["Cari", menu("Cari"), true, 1],
  ["Stok", menu("Stok"), true, 1],
  ["Fatura", menu("Fatura"), true, 1],
  ["Çek / Senet", menu("Çek / Senet"), true, 1],
  ["Taksitler", menu("Taksitler"), true, 1],
  ["Banka Hareketleri", sekme("Banka", "Hareketler"), true, 1],
  ["Raporlar", menu("Raporlar"), true, 1],
  ["Tüm Raporlar", sekme("Raporlar", "Tüm Raporlar"), true, 1],
  ["Tablo Raporları", sekme("Raporlar", "Tablo Raporları"), true, 1],
  ["Vade Takip", sekme("Raporlar", "Vade Takip"), true, 1],
  ["Toplu Taksitlendir", sekme("Taksitler", "Toplu Taksitlendir"), true, 1],
  ["Personel Raporu", menu("Personel Raporu"), true, 1],
  ["WhatsApp Ayarları", () => page.goto(`${BASE}/admin.html#whatsapp`), false, 1],
  ["Yeni Kayıt", islem("Yeni Kayıt"), true, 4],
  ["Yeni Cari", islem("Yeni Cari"), true, 10],
  ["Yeni Ürün", islem("Yeni Ürün"), true, 3],
  ["Yeni Taksit Kartı", islem("Yeni Taksit Kartı"), true, 3],
  ["Yeni Banka Hesabı", islem("Yeni Banka Hesabı"), true, 6],
  ["Çek / Senet Al", islem("Çek / Senet Al"), true, 3],
  ["Görev Ata", islem("Görev Ata"), true, 1],
  ["Yeni Alış Faturası", islem("Yeni Alış Faturası", "Stoğa Mal Alışı"), true, 4],
  ["Yeni Teklif", islem("Yeni Teklif"), true, 12],
];
const sadece = (process.env.SADECE || "").split(",").filter(Boolean);
try {
  for (const [ad, ac, modal, enAz] of EKRANLAR) {
    if (sadece.length && !sadece.includes(ad)) continue;
    try {
      await temizSayfa();
      if (ac) await ac();
      await page.waitForTimeout(1200);
      // Kapalı bölümler (ör. faturada Sipariş ve İrsaliye) açılır: içindeki kutular da denenir.
      if (modal) await page.evaluate(sel => [...document.querySelectorAll(sel)].at(-1)?.querySelectorAll("details:not([open])").forEach(node => (node.open = true)), MODAL);
      const liste = await kutular(modal);
      if (liste.length < enAz) sonuc.push({ ekran: ad, kutu: "—", kusur: `AÇILAMADI: ${liste.length} kutu bulundu, en az ${enAz} bekleniyordu` });
      for (const box of liste) await yaz(ad, modal, box);
    } catch (error) {
      gecikme = 0;
      sonuc.push({ ekran: ad, kutu: "—", kusur: `AÇILAMADI: ${error.message.split("\n")[0].slice(0, 160)}` });
    }
  }
} finally {
  await browser.close();
  await app.close();
  rmSync(root, { recursive: true, force: true });
}
for (const item of sonuc) console.log(`${item.kusur ? "✗" : "✓"} ${item.ekran} · ${item.kutu}${item.kusur ? ` — ${item.kusur}` : ""}`);
for (const hata of new Set(hatalar)) console.log(`✗ sayfa hatası: ${hata}`);
const bozuk = sonuc.filter(item => item.kusur).length + new Set(hatalar).size;
// tools/kanit.mjs'in tanıdığı özet biçimi: "N geçti, M kaldı" (tanınmayan özet kapıda BELİRSİZ = kırmızıdır).
console.log(`\nYazma taraması (${sonuc.length} kutu): ${sonuc.filter(item => !item.kusur).length} geçti, ${bozuk} kaldı`);
process.exit(bozuk || !sonuc.length ? 1 : 0);
