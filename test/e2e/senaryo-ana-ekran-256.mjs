// 2.5.6 EKRANDAN — YENİ ANA EKRAN (docs/devir/ana-ekran-tasarim/GECIS-PLANI.md §3, §3a, §3b, §3c, §4): bugünkü her düğme ve bilgi yeni yerinde bulunur, görünür, üstünde
// başka parça yoktur ve gerçek tıklamayla kendi işini açar; yetkisi olmayan görmez; sekiz ekran boyunda taşan, örtülen, kesilen yok; 2.5.5'in yazdığı kişisel ayarlar aynen gelir.
// Beklenen adlar ELLE yazıldı (plan + 2.5.5'in ekranı). Kutulardaki sayılar senaryo-kutular-256'da, arama kutularına yazma yazma-tarama-256'da; burada yinelenmez.
// Bulunamayan ya da açılmayan şey "AÇILAMADI" kırmızısıdır (ders 4, 39); süre uzatma, yeniden deneme, `if (varsa)` yok. Bugün 28.12.2026 (sahte saat, ders 13); lisans servisi yok (ders 30).
// YALNIZ=<adım>[,<adım>]: yalnız o adımlar. DEPO=<kök>: aynı test o kopyanın koduyla (dişini denemek için). Çalıştırma: node test/e2e/senaryo-ana-ekran-256.mjs
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { crc32, deflateSync } from "node:zlib";
import { chromium } from "playwright";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = process.env.DEPO ? path.resolve(process.env.DEPO) : path.resolve(HERE, "..", "..");
const { startTestServer, loginAdmin, createUser, installPageClock, ADMIN_PASSWORD } = await import(pathToFileURL(path.join(ROOT, "test", "helpers.mjs")).href);
const { makeArchive } = await import(pathToFileURL(path.join(ROOT, "test", "devir-d2-yardimci.mjs")).href);
const YALNIZ = new Set((process.env.YALNIZ || "").split(",").filter(Boolean));
const OUT = process.env.EKRAN_DIR || path.join(HERE, "artifacts", "senaryo-ana-ekran-256");
mkdirSync(OUT, { recursive: true });
const gecici = mkdtempSync(path.join(tmpdir(), "destekofis-ana-ekran-"));

const W = "/api/workspace";
const MODAL = ".hof-modal-backdrop.is-visible";
const UST = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const NOW = { time: "2026-12-28T10:24:00+03:00", fixed: true };
const DAR = 1100;
const BOYLAR = [[1920, 1080], [1536, 864], [1366, 768], [1280, 720], [1280, 600], [1093, 614], [768, 1024], [390, 844]];

// ---------- Sonuç ----------
let gecti = 0;
const kalan = [];
const ok = (cond, what) => {
  if (cond) gecti += 1;
  else kalan.push(what);
  console.log(`  ${cond ? "✓" : "✗"} ${what}`);
  return Boolean(cond);
};
const kisa = error => String(error?.message || error).replace(/\u001b\[\d+m/g, "").split("\n").map(line => line.trim()).filter(Boolean).slice(0, 3).join(" / ").slice(0, 260);
const esit = (gelen, beklenen, what) => {
  const ayni = JSON.stringify(gelen) === JSON.stringify(beklenen);
  return ok(ayni, `${what}${ayni ? "" : ` — gelen ${JSON.stringify(gelen)}, beklenen ${JSON.stringify(beklenen)}`}`);
};
const must = async (ad, soz) => {
  const yanit = await soz;
  if (yanit.status !== 200) throw new Error(`${ad}: ${yanit.status} ${JSON.stringify(yanit.data).slice(0, 300)}`);
  return yanit.data?.ok && yanit.data.data !== undefined ? yanit.data.data : yanit.data;
};

// ---------- Veri (programın kendi API'si; ad, telefon ve sayılar uydurma) ----------
const iki = n => String(n).padStart(2, "0");
const KISI = ["Ayşe Demir", "Mert Can", "Zeki Alp", "Selin Işık", "Okan Şen"];
const DURUM = ["Hazırlanıyor", "Ölçü Alındı", "Teslim Edildi", "Beklemede"];
const KOLON = ["Sipariş No", "Müşteri", "Telefon", "Ürün", "İlçe", "Durum", "Toplam", "Ödenen", "Kalan", "Teslim Tarihi", "Açıklama"];
const SIPARIS = Array.from({ length: 26 }, (_, i) => {
  const toplam = 12000 + i * 1500;
  const odenen = i % 4 === 2 ? toplam : 4000 + i * 100;
  // İkinci satırın Kalan'ı tutmaz (Akıllı Denetim); gerisi tutar.
  return [`2026/${118 + i}`, i < 5 ? KISI[i] : `${KISI[i % 5]} ${i}`, i % 2 ? "05321234567" : "05001112233", ["Mutfak Dolabı", "Merdiven", "Gardırop"][i % 3], ["Kadıköy", "Bornova", "Çankaya"][i % 3], DURUM[i % 4], String(toplam), String(odenen), String(toplam - odenen + (i === 1 ? 777 : 0)), `${iki(1 + (i % 27))}.01.2027`, i % 5 ? "" : "Ölçü teyidi bekleniyor"];
});
const SAYFALAR = [
  { name: "Siparişler", matrix: [KOLON, ...SIPARIS], validations: `<dataValidations count="1"><dataValidation type="list" allowBlank="1" showErrorMessage="1" sqref="F2:F27"><formula1>"${DURUM.join(",")}"</formula1></dataValidation></dataValidations>` },
  { name: "Teklifler", matrix: [["Teklif No", "Müşteri", "Tutar", "Durum"], ["T-1", "Ayşe Demir", "4500", "Bekliyor"], ["T-2", "Mert Can", "7500", "Onaylandı"], ["T-3", "Zeki Alp", "2500", "Bekliyor"]] },
  // Alt alta iki tablo: ikinci düğme satırı.
  { name: "Servis", matrix: [["AÇIK SERVİSLER"], ["Servis No", "Müşteri", "Konu", "Ücret"], ["S-1", "Selin Işık", "Menteşe", "250"], ["S-2", "Okan Şen", "Ray", "400"], ["S-3", "Mert Can", "Cam", "900"], [], ["KAPANAN SERVİSLER"], ["Servis No", "Müşteri", "Konu", "Ücret"], ["S-7", "Zeki Alp", "Kapak", "150"], ["S-8", "Ayşe Demir", "Kulp", "350"]] },
  // "Dosya No" kolonu: icra takibi açıkken Filtrele, durum şeridi ve karttaki not kutusu; ödeme sözü bu ayda: tablonun üstündeki şerit.
  { name: "Takip", matrix: [["Dosya No", "Müşteri", "Durum", "Alacak", "Ödeme Sözü"], ["2026/901", "Kaya Yapı", "İcra aşamasında", "9000", "30.12.2026"], ["2026/902", "Taş Mobilya", "Beklemede", "4000", "15.02.2027"], ["2026/903", "Su Tesisat", "Kapandı", "2500", "10.03.2027"]] },
];
const parca = (tur, veri) => {
  const govde = Buffer.concat([Buffer.from(tur, "latin1"), veri]);
  const boy = Buffer.alloc(4);
  const son = Buffer.alloc(4);
  boy.writeUInt32BE(veri.length);
  son.writeUInt32BE(crc32(govde) >>> 0);
  return Buffer.concat([boy, govde, son]);
};
function png(w, h, [r, g, b]) {
  const ham = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) ham.set([r, (g + x) & 255, (b + y) & 255], y * (w * 3 + 1) + 1 + x * 3);
  const baslik = Buffer.alloc(13);
  baslik.writeUInt32BE(w, 0);
  baslik.writeUInt32BE(h, 4);
  baslik.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), parca("IHDR", baslik), parca("IDAT", deflateSync(ham, { level: 1 })), parca("IEND", Buffer.alloc(0))]);
}
const PDF = Buffer.from("%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n");
// Bağlı Google tablosu: sunucunun dışarıdan okuduğu CSV (gerçek adrese istek çıkmaz).
let csv = "";
const fetchImpl = async url =>
  String(url).includes("/edit")
    ? new Response('<title>Takip - Google E-Tablolar</title><script>"gid":"0","name":"Aktif"</script>', { status: 200 })
    : new Response(csv, { status: 200, headers: { "content-type": "text/csv" } });

const server = await startTestServer({ now: NOW, fetchImpl });
const api = await loginAdmin(server);
const K1 = "2026/118"; // resim, PDF, not, telefon, görev, taksit kartı
const K2 = "2026/119"; // tutmayan hesap
const K3 = "2026/120"; // dokuz resim
const kayit = (key, uc) => `${W}/cases/${encodeURIComponent(key)}/${uc}`;
const belge = async (key, ad, body) => {
  const yanit = await api.raw("POST", `${kayit(key, "documents")}?name=${encodeURIComponent(ad)}`, { body, headers: { "content-type": "application/octet-stream", "x-hof-upload": "1" } });
  if (yanit.status !== 200) throw new Error(`belge ${ad}: ${yanit.status}`);
};
async function veri() {
  await must("kurulum geç", api.post(`${W}/bank/setup/dismiss`, {}));
  const sahne = await must("yükle", api.post(`${W}/dataset/stage`, { kind: "excel", fileName: "Siparis Defteri.xlsx", sheets: SAYFALAR }));
  await must("uygula", api.post(`${W}/dataset/commit`, { stageId: sahne.stageId, mode: "replace", confirm: true }));
  const cari = async (name, type = "customer") => (await must(`cari ${name}`, api.post(`${W}/accounts`, { name, type, registeredOn: "2026-10-01" }))).id;
  const ayse = await cari("Ayşe Demir");
  const mert = await cari("Mert Can");
  await cari("Orman Ürünleri", "supplier");
  await must("kasa", api.post(`${W}/cash`, { kind: "in", amount: "9000", date: "2026-12-01", description: "Açılış" }));
  await must("banka", api.post(`${W}/bank/accounts`, { bankName: "Ziraat Bankası", name: "Ana TL", kind: "demand", useCheque: true, useNote: true, opening: { date: "2026-10-01", amount: "20.000", confirmed: true } }));
  await must("fatura", api.post(`${W}/invoices`, { scenario: "service_sale", accountId: mert, issueDate: "2026-12-05", lines: [{ name: "Montaj", qty: 1, unitPrice: 3000, vatRate: 0 }], payment: { rest: "open", dueDate: "2026-12-20" }, force: true }));
  await must("taksit kartı", api.post(`${W}/plans`, { name: "Ayşe Demir", accountId: ayse, registeredOn: "2026-10-28", total: "3000", mode: "auto", count: 3, firstDue: "2026-11-28", caseKey: K1 }));
  await must("çek", api.post(`${W}/cheques`, { direction: "in", instrument: "cheque", amount: "640", issueDate: "2026-12-07", dueDate: "2027-01-02", accountId: mert, serialNo: "AE-1" }));
  await must("ürün", api.post(`${W}/stock`, { name: "Menteşe", unit: "Adet", unitPrice: "10", salePrice: "20", minQty: "5", openingQty: "2", openingPay: "none" }));
  await belge(K1, "olcu.png", png(320, 200, [30, 90, 60]));
  await belge(K1, "kapak.png", png(200, 320, [180, 60, 40]));
  await belge(K1, "sozlesme.pdf", PDF);
  for (let i = 1; i <= 9; i += 1) await belge(K3, `resim-${i}.png`, png(160, 120, [i * 20, 40, 90]));
  await must("not", api.post(kayit(K1, "notes"), { note: "Ölçü alındı, basamak sayısı 14." }));
  await must("telefon", api.post(kayit(K1, "phones"), { phone: "05001112233", label: "Yakını" }));
  const admin = (await must("kullanıcılar", api.get("/api/admin/users"))).find(user => user.username === "admin").id;
  await must("görev", api.post(`${W}/tasks`, { title: "Montaj saatini teyit et", caseKey: K1, dueDate: "2026-12-29", priority: "urgent", assigneeId: admin }));
  return { admin };
}

// ---------- Tarayıcı ----------
const browser = await chromium.launch({ args: ["--no-proxy-server", "--host-resolver-rules=MAP *.com ~NOTFOUND, MAP wa.me ~NOTFOUND"] });
const sayfaHatalari = [];
const sunucuHatalari = [];
let page = null;
/** Yeni oturum. lisans: alttaki şerit görünür · bildirim: sağ alttaki bildirimler çıkar · depo: sayfa açılmadan yazılan yerel kayıtlar. */
async function ac({ base = server.base, app = server.app, user = "admin", pass = ADMIN_PASSWORD, w = 1536, h = 864, bekle = ".dynamic-table tbody tr", adres = "/", lisans = false, bildirim = false, depo = null, rota = null } = {}) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, locale: "tr-TR", timezoneId: "Europe/Istanbul", acceptDownloads: true });
  if (!lisans) await context.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" }))));
  if (depo) await context.addInitScript(([yerel, oturum]) => {
    if (sessionStorage.getItem("deneme-yazildi")) return;
    sessionStorage.setItem("deneme-yazildi", "1");
    for (const [key, value] of Object.entries(yerel)) localStorage.setItem(key, value);
    for (const [key, value] of Object.entries(oturum)) sessionStorage.setItem(key, value);
  }, depo);
  await context.route(url => !["127.0.0.1", "localhost"].includes(url.hostname) && /^https?:$/.test(url.protocol), route => route.fulfill({ status: 200, contentType: "text/html", body: "<p>dış adres</p>" })); // test dışarıya çıkmaz
  const giris = await context.request.post(`${base}/api/auth/login`, { data: { username: user, password: pass }, headers: { origin: base } });
  if (!giris.ok()) throw new Error(`giriş ${giris.status()}`);
  const { id } = await context.request.get(`${base}/api/auth/me`).then(r => r.json()).then(body => body.data?.user || body.user || body.data || {});
  if (!bildirim) await context.addInitScript(key => localStorage.setItem(key, "true"), `hof-notices-off:${id}`);
  const p = await context.newPage();
  p.setDefaultTimeout(6000);
  p.on("pageerror", error => sayfaHatalari.push(error.message));
  p.on("response", response => response.status() >= 400 && response.url().includes("/api/") && sunucuHatalari.push(`${response.status()} ${response.request().method()} ${response.url().replace(base, "")}`));
  await installPageClock(p, app.config.now);
  if (rota) await rota(p);
  await p.goto(`${base}${adres}`);
  await p.waitForSelector(bekle, { timeout: 30000 });
  await hazir(p);
  return p;
}
/** Açılış bitti: betikler yüklendi, takvim okundu; ardından son yerleşim için 0,9 sn. (Canlı bağlantı açık kaldığı için "ağ boş" beklenmez.) */
const hazir = async p => {
  await p.waitForFunction(() => Boolean(window.HOF?.accounts?.open && window.HOF?.dues?.data()), null, { timeout: 20000 });
  await p.waitForTimeout(900);
};
const shot = (ad, p = page) => p.screenshot({ path: path.join(OUT, `${ad}.png`) }).catch(() => null);
const bek = (ms, p = page) => p.waitForTimeout(ms);
const duz = text => String(text ?? "").replace(/\s+/g, " ").trim();

/**
 * Seçicinin GÖRÜNEN düğümleri ve üstünde başka parça olanlar. Kendi içinde kayan kapta duran öğe önce görünür yere alınır.
 * Örtülme gerçek nokta sorusudur: öğenin görünen parçasının ortasında elementFromPoint öğenin kendisini (ya da etiketini) vermeli.
 */
const gor = (sel, p = page) =>
  p.evaluate(sel => {
    const out = { sayi: 0, ortulu: [] };
    for (const node of document.querySelectorAll(sel)) {
      if (!node.checkVisibility({ visibilityProperty: true, opacityProperty: true, contentVisibilityAuto: true })) continue;
      const box = node.getBoundingClientRect();
      if (box.width < 2 || box.height < 2) continue;
      out.sayi += 1;
      node.scrollIntoView({ block: "nearest", inline: "nearest" });
      const r = node.getBoundingClientRect();
      const x = (Math.max(0, r.left) + Math.min(innerWidth, r.right)) / 2;
      const y = (Math.max(0, r.top) + Math.min(innerHeight, r.bottom)) / 2;
      const top = document.elementFromPoint(x, y);
      if (!top || !(node.contains(top) || node.closest("label")?.contains(top))) out.ortulu.push(`${node.id || node.className || node.tagName} ← ${top ? top.id || top.className || top.tagName : "ekran dışı"}`);
    }
    return out;
  }, sel);
/** Bilgi / düğme yerinde: en az `enAz` tane görünür ve hiçbirinin üstünde başka parça yok. */
async function yerinde(ad, sel, enAz = 1, p = page) {
  const { sayi, ortulu } = await gor(sel, p);
  if (sayi < enAz) return ok(false, `AÇILAMADI: ${ad} — görünen ${sayi}, en az ${enAz} (${sel})`);
  return ok(!ortulu.length, `${ad}: ${sayi} görünür${ortulu.length ? `, ÖRTÜLÜ ${ortulu.slice(0, 3).join(" ; ")}` : ""}`);
}
// Bulma ve okuma tek adımda: $eval iki adımdır, arada yeniden çizilen kutunun eski (kopmuş) düğümü "boş" okunur (şirket menüsü açılınca listesi sunucudan yenilenir).
const metin = (sel, p = page) =>
  p.evaluate(s => {
    const node = document.querySelector(s);
    return node && (node.getClientRects().length ? node.innerText : "");
  }, sel).then(yazi => (yazi === null ? null : duz(yazi)));
const metinler = (sel, p = page) => p.evaluate(s => [...document.querySelectorAll(s)].filter(node => node.getClientRects().length).map(node => node.textContent), sel).then(list => list.map(duz));
const baslik = (p = page) => p.evaluate(sel => document.querySelector(sel)?.querySelector(".hof-modal-title")?.textContent.trim() || "", UST);
async function kapat(p = page) {
  for (let i = 0; i < 6 && (await p.$(MODAL)); i += 1) {
    // Yarım formun "kaydedilmedi, kapatılsın mı?" sorusuna Evet; öbür sorular (Sil …) Esc ile, yani HAYIR ile kapanır.
    if (/Kaydedilmemiş|kapat/i.test(await baslik(p)) && (await p.$(`${UST} [data-answer="yes"]`))) await p.click(`${UST} [data-answer="yes"]`);
    else await p.keyboard.press("Escape");
    await p.waitForTimeout(120);
  }
  await p.waitForFunction(() => !document.querySelector(".hof-modal-backdrop"), null, { timeout: 3000 }); // kapanış geçişi
}
const toastSil = (p = page) => p.evaluate(() => document.querySelectorAll(".hof-toast").forEach(node => node.remove()));
/** Gerçek tıklama → en üstteki pencerenin başlığı `beklenen` (metin ya da düzenli ifade). icinde: pencerede ayrıca görülmesi gereken seçici. */
async function acilir(ad, sel, beklenen, { once = null, icinde = "", birak = false, p = page } = {}) {
  try {
    if (once) await once();
    await p.locator(sel).filter({ visible: true }).first().click({ timeout: 5000 });
    await p.waitForFunction(([ust, desen, tam]) => {
      const text = document.querySelector(ust)?.querySelector(".hof-modal-title")?.textContent.trim() || "";
      return tam ? text === desen : new RegExp(desen).test(text);
    }, [UST, beklenen.source ?? beklenen, typeof beklenen === "string"], { timeout: 6000 });
    if (icinde) await p.locator(UST).locator(icinde).filter({ visible: true }).first().waitFor({ timeout: 6000 });
    ok(true, `${ad} → “${await baslik(p)}”`);
    return true;
  } catch (error) {
    const gelen = await baslik(p).catch(() => "");
    return ok(false, `AÇILAMADI: ${ad} — beklenen pencere “${beklenen.source ?? beklenen}”, gelen “${gelen}” (${kisa(error)})`);
  } finally {
    if (!birak) await kapat(p);
    await toastSil(p).catch(() => null);
  }
}
/** Gerçek tıklama → koşul tutar (seçici görünür ya da sayfadaki işlev doğru). */
async function olur(ad, sel, kosul, { arg = null, p = page, once = null } = {}) {
  try {
    if (once) await once();
    if (sel) await p.locator(sel).filter({ visible: true }).first().click({ timeout: 5000 });
    if (typeof kosul === "string") await p.locator(kosul).filter({ visible: true }).first().waitFor({ timeout: 6000 });
    else await p.waitForFunction(kosul, arg, { timeout: 6000 });
    return ok(true, ad);
  } catch (error) {
    return ok(false, `AÇILAMADI: ${ad} — ${kisa(error)}`);
  }
}
const adimlar = [];
const adim = (id, title, fn) => adimlar.push({ id, title, fn });
const satir = (n, k = 2) => `.dynamic-table tbody tr:nth-child(${n}) td:nth-child(${k})`;
const sekme = ad => `.category-tab[title="${ad}"]`;
/** Kaydı tablodan seçer; kart o kaydın kartı olana kadar bekler. */
async function sec(key, p = page) {
  await p.locator(`.dynamic-table tbody tr[data-hof-key="${key}"] td:nth-child(3)`).click();
  await p.waitForFunction(value => document.querySelector(".detail-panel")?.dataset.hofKey === value, key);
  await p.waitForFunction(value => document.querySelector("#hof-activity")?.dataset.hofKey === value && !/Yükleniyor/.test(document.querySelector("#hof-activity").textContent), key);
}
const sekmeAc = async (ad, p = page) => {
  await p.locator(sekme(ad)).filter({ visible: true }).first().click();
  await p.waitForFunction(value => window.HOF.activeTab() === value, ad);
};
/** İkinci Göz B1: kart alanının simgesi hiçbir türde düz renkli kareye dönüşmez (maskesi hep resimdir). */
const alanSimgeleri = async (where, p = page) => {
  const alan = await p.evaluate(() => [...document.querySelectorAll(".detail-panel .dynamic-detail-grid > div")].filter(node => node.offsetParent).map(node => ({ ad: node.innerText.split("\n")[0], rol: node.dataset.homeRole || "", maske: getComputedStyle(node, "::before").webkitMaskImage || "none" })));
  ok(alan.length > 0 && alan.every(item => item.maske !== "none"), `${where}: ${alan.length} alanın simgesi resim (${JSON.stringify(alan.filter(item => item.maske === "none").map(({ ad, rol }) => [ad, rol]))})`);
};
const yanAc = id => page.click(`[data-home-tab="${id}"]`);
const yan = (p = page) => p.evaluate(() => document.documentElement.dataset.hofSide);

// ================= §3 — BUGÜNKÜ HER DÜĞMENİN YENİ YERİ (yönetici) =================
const MENU = ["Görevler", "Mesajlar", "Cari", "Kasa", "Stok", "Fatura", "Çek / Senet", "Taksitler", "Banka", "Teklif", "Raporlar", "Personel Raporu", "Kullanım Kılavuzu", "Ayarlar"]; // Teklif: 2.5.8, S-258-47 = C (Banka'nın hemen altında)
const YENI = [
  ["Yeni Kayıt", "Yeni Kayıt Oluştur"], ["Yeni Cari", "Yeni Cari"], ["Yeni Satış Faturası", "Fatura", ".hof-inv-pick-group.is-sale:only-child .hof-inv-scenario"], ["Yeni Alış Faturası", "Fatura", ".hof-inv-pick-group.is-purchase:only-child .hof-inv-scenario"],
  ["Yeni Teklif", "Teklif", ".hof-offers-modal [data-p=\"name\"]"], // 2.5.8, S-258-47 = C
  ["Çek / Senet Al", "Çek / Senet Al"], ["Çek / Senet Ver", "Çek / Senet Ver"], ["Yeni Taksit Kartı", "Yeni Taksit Kartı"], ["Yeni Ürün", "Yeni Ürün"], ["Yeni Banka Hesabı", "Yeni Banka Hesabı"], ["Görev Ata", "Görev Ata"],
];
const MENU_DUGME = "#hof-sidecard .hof-side-item, #hof-side-settings";

adim("menu", "§3 Sol menü: marka, 13 kalem ve Ayarlar aynı sırada, rozetler, pencereler, adları değiştirme", async () => {
  await yerinde("Logo", ".sidebar .brand-mark");
  await yerinde("“DestekOfis” yazısı", ".sidebar .brand-title");
  esit(await metin(".sidebar .brand-subtitle"), "Ofis Yönetimi", "alt başlık");
  esit(await page.$eval(".sidebar .brand-mark", node => [getComputedStyle(node).cursor === "pointer", Boolean(node.closest("button, a"))]), [false, false], "marka düğme gibi durmaz, tıklanmaz");
  esit(await metinler(`${MENU_DUGME.split(", ").map(item => `${item} .hof-side-text`).join(", ")}, #hof-side-settings`).then(list => list.map(text => text.replace(/\d+$/, "").trim())), MENU, "kalemler ve sırası");
  await yerinde("menü kalemleri", MENU_DUGME, 14);
  const yer = await page.$$eval(MENU_DUGME, nodes => nodes.filter(node => node.getClientRects().length).map(node => {
    const kutu = node.getBoundingClientRect();
    const simge = node.querySelector("svg").getBoundingClientRect();
    return { x: Math.round(kutu.x), w: Math.round(kutu.width), ust: Math.round(kutu.top), simgeUstte: simge.bottom <= kutu.top + kutu.height * 0.75 };
  }));
  ok(new Set(yer.map(item => `${item.x}|${item.w}`)).size === 1 && yer.every((item, i) => !i || item.ust > yer[i - 1].ust) && yer.every(item => item.simgeUstte), "tek dar sütun, simge üstte");
  esit(await page.$$eval("#hof-sidecard [data-badge]", nodes => Object.fromEntries(nodes.filter(node => node.textContent && node.getClientRects().length).map(node => [node.dataset.badge, node.textContent]))), { tasks: "1", stock: "1", invoices: "1", plans: "1" }, "rozetler (görev 1, kritik ürün 1, vadesi geçmiş fatura 1, geciken taksit kartı 1)");
  for (const [action, ad] of [["tasks", "Görevler"], ["accounts", "Cari"], ["cash", "Kasa"], ["stock", "Stok"], ["invoices", "Fatura"], ["cheques", "Çek / Senet"], ["plans", "Taksitler"], ["bank", "Banka"], ["offers", "Teklif"], ["analytics", "Raporlar"], ["reports", "Personel Raporu"]]) await acilir(`Menü › ${ad}`, `#hof-sidecard [data-action="${action}"]`, ad);
  await acilir("Menü › Ayarlar", "#hof-side-settings", "Veri ve Eşitleme");
  await olur("Menü › Mesajlar → sohbet penceresi", '#hof-sidecard [data-action="messages"]', "#hof-chat.is-open");
  await olur("sohbet kapanır", '#hof-chat [data-act="close"]', () => !document.querySelector("#hof-chat.is-open"));
  const kilavuz = page.context().waitForEvent("page", { timeout: 6000 }).catch(() => null);
  await page.click('#hof-sidecard [data-action="guide"]');
  const yeniSekme = await kilavuz;
  ok(Boolean(yeniSekme) && (await api.raw("GET", "/kilavuz/DestekOfis-Kullanim-Kilavuzu.pdf")).buffer.subarray(0, 4).toString() === "%PDF", "Menü › Kullanım Kılavuzu → yeni sekme, PDF geliyor");
  await yeniSekme?.close();
  await acilir("Menü adlarının kalemi", '#hof-sidecard [data-action="editSide"]', "Operasyon Merkezini Düzenle", { once: () => page.hover("#hof-sidecard"), icinde: 'input[value="Taksitler"], input' });
  await olur("Alt başlığın kalemi → yazı kutusu", '.hof-label-pencil[data-slot="brand.subtitle"]', () => document.activeElement?.tagName === "INPUT" && document.activeElement.value === "Ofis Yönetimi", { once: () => page.hover(".brand-subtitle") });
  await page.keyboard.press("Escape");
  await yerinde("Kullanıcı düğmesi (sol altta)", "#hof-sidecard .hof-user-toggle");
});

adim("kullanici", "§3 Kullanıcı menüsü: beş kalem, adları ve sırası bugünkü gibi", async () => {
  const menuAc = () => page.click("#hof-sidecard .hof-user-toggle");
  await menuAc();
  esit(await metinler("#hof-user-menu [role=menuitem]"), ["Profil", "Parola", "Yönetim", "Başlarken", "Çıkış"], "kalemler");
  await yerinde("menü kalemleri", "#hof-user-menu [role=menuitem]", 5);
  esit(await page.getAttribute("#hof-user-menu a", "href"), "/admin.html", "Yönetim'in adresi");
  await page.keyboard.press("Escape");
  ok(!(await metinler("#hof-user-menu [role=menuitem]")).length, "Esc kapatır");
  await acilir("Profil", '#hof-user-menu [data-action="profile"]', /Profil/, { once: menuAc, icinde: "[name]" });
  await acilir("Parola", '#hof-user-menu [data-action="password"]', /Parola/, { once: menuAc, icinde: "input[type=password]" });
  await acilir("Başlarken", '#hof-user-menu [data-action="gettingStarted"]', "Başlarken", { once: menuAc, icinde: "[data-gs]" });
});

adim("ust", "§3 Üst satır: şirket, tarih, arama ve kısayolları, Rapor Al, + Yeni, zil", async () => {
  await yerinde("Şirket seçici", "#hof-company .hof-session-current");
  await olur("Şirket seçici → liste, Şirketleri Yönet", "#hof-company .hof-session-current", "#hof-company-menu [data-manage]");
  ok(/001 · Şirket 1/.test(await metin("#hof-company-menu")) && (await metinler("#hof-company-menu [data-new]"))[0] === "+ Yeni Şirket", "listede 001 ve + Yeni Şirket");
  await page.keyboard.press("Escape");
  esit(await metin(".hof-home-clock"), "28 Aralık 2026 Pazartesi, 10:24", "tarih ve saat");
  const solda = await page.evaluate(() => ["#hof-company", ".hof-home-clock", ".hof-pulse-toggle", "#hof-search", ".hof-pulse-report", ".hof-new-toggle", ".top-actions .icon-button"].map(sel => Math.round(document.querySelector(sel).getBoundingClientRect().left)));
  ok(solda.every((x, i) => !i || x > solda[i - 1]), `soldan sağa: şirket, tarih, küçült, arama, Rapor Al, + Yeni, zil (${solda})`);
  await yerinde("Hızlı arama", "#hof-search input");
  await page.keyboard.press("Control+k");
  esit(await page.evaluate(() => document.activeElement.name), "hofSearch", "Ctrl+K hızlı aramaya odaklanır");
  await page.keyboard.type("mizan", { delay: 40 });
  await olur("Enter ilk sonuca gider (mizan → Raporlar)", "", sel => document.querySelector(sel)?.querySelector(".hof-modal-title")?.textContent.trim() === "Raporlar", { arg: UST, once: async () => { await page.waitForSelector(".hof-search-panel [role=option]"); await page.keyboard.press("Enter"); } });
  await kapat();
  await page.keyboard.press("Control+Shift+F");
  ok(await page.evaluate(() => Boolean(document.activeElement.closest(".cases-panel .search-field"))), "Ctrl+Shift+F tablodaki aramaya odaklanır");
  await acilir("Rapor Al", '[data-pulse="report"]', "Raporlar");
  await acilir("Bildirim zili", ".top-actions .icon-button", "Bildirimler");
  ok(Number(await metin(".hof-bell-badge")) >= 4, `zilin rozeti (${await metin(".hof-bell-badge")})`);
  await page.click(".hof-new-toggle");
  esit(await metinler("#hof-new-menu [role=menuitem]"), YENI.map(item => item[0]), "+ Yeni'nin kalemleri");
  await page.keyboard.press("Escape");
  for (const [ad, pencere, icinde = "input, select, textarea"] of YENI) await acilir(`+ Yeni › ${ad}`, `#hof-new-menu [role=menuitem]:has-text("${ad}")`, pencere, { once: () => page.click(".hof-new-toggle"), icinde });
});

adim("kutu", "§3 Kutular, küçültme, Tahsilat Takvimi", async () => {
  const PENCERE = { cash: "Kasa", bank: "Banka", receivable: "Cari", payable: "Çek / Senet", invoices: "Fatura", cheques: "Çek / Senet", plans: "Taksitler", stock: "Stok" };
  esit(await page.$$eval("#hof-pulse .hof-pulse-tile", nodes => nodes.map(node => node.dataset.pulseGo)), Object.keys(PENCERE), "sekiz kutu, sıra");
  await yerinde("kutular", "#hof-pulse .hof-pulse-tile", 8);
  for (const [id, pencere] of Object.entries(PENCERE)) await acilir(`Kutu › ${id}`, `#hof-pulse [data-pulse-go="${id}"]`, pencere);
  await olur("Kutuları Küçült → tek satır, kutu yok", '[data-pulse="toggle"]', () => !document.querySelector("#hof-pulse .hof-pulse-tile") || ![...document.querySelectorAll("#hof-pulse .hof-pulse-tile")].some(node => node.getClientRects().length));
  await yerinde("küçükken özet satırı", ".hof-pulse-mini");
  esit(await metin('[data-pulse="toggle"]'), "Kutuları Göster", "düğmenin adı");
  await page.reload();
  await page.waitForSelector(".dynamic-table tbody tr");
  await hazir(page);
  ok(!(await page.$$eval("#hof-pulse .hof-pulse-tile", nodes => nodes.some(node => node.getClientRects().length))), "yenileyince küçük kalır");
  await olur("Kutuları Göster", '[data-pulse="toggle"]', () => [...document.querySelectorAll("#hof-pulse .hof-pulse-tile")].filter(node => node.getClientRects().length).length === 8);
  esit(await metin(".hof-payment-promises-heading"), "Tahsilat Takvimi 2 gecikmiş · 1 bugün/bu ay · 1 yaklaşan", "takvim tek satırda");
  ok((await page.$eval(".hof-payment-promises", node => node.getBoundingClientRect().height)) <= 40, "takvim bir satır yüksekliğinde");
  esit(await page.$$eval(".hof-payment-pill:not([aria-hidden])", nodes => nodes.length), 4, "takvimde dört kalem");
  await page.focus(".hof-payment-pill");
  await olur("takvim kalemi → küçük kart (Tahsil et, kartı aç)", "", ".hof-payment-action-card [data-act=go]", { once: () => page.keyboard.press("Enter") });
  await page.keyboard.press("Escape");
});

adim("tablo", "§3 Tablonun başı ve altı: sayfa seçici, sekmeler, arama, araçlar, özetler, sayfalama", async () => {
  await yerinde("Sayfa seçici", ".hof-pages-open");
  esit(await metin(".hof-pages-open"), "Siparis Defteri", "seçicinin yazısı sayfanın adı");
  const kutuAc = () => page.click(".hof-pages-open");
  await kutuAc();
  await yerinde("seçici kutusu: sayfa, ad değiştir, + Sayfa", "#hof-pages-box .hof-page-pick, #hof-pages-box [data-rename], #hof-pages-box [data-add]", 3);
  esit(await metin(".hof-pages-source"), "Senkron aktif Siparis Defteri.xlsx 26 kayıt · 11 kolon", "durum kartının bilgisi (senkron, dosya, kayıt · kolon)");
  await page.click("#hof-pages-box [data-add]");
  esit(await metinler("#hof-pages-menu b"), ["Excel'den Aktar", "Google Sheets'ten Aktar", "Boş Sayfa"], "+ Sayfa menüsü");
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  for (const [kaynak, pencere, icinde] of [["excel", "Excel'den Yeni Sayfa", ".hof-drop"], ["sheets", /Sheets/, "input"], ["blank", "Boş Sayfa", "input"]]) await acilir(`+ Sayfa › ${kaynak}`, `[data-add-source="${kaynak}"]`, pencere, { once: async () => { await kutuAc(); await page.click("#hof-pages-box [data-add]"); }, icinde });
  await olur("sayfanın adını değiştir → yazı kutusu", "#hof-pages-box [data-rename]", "#hof-pages-box .hof-page-edit input", { once: kutuAc });
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await yerinde("sekmeler", ".category-tab", 4);
  // Birinci Göz K2: başlık yeniden ölçülünce (ör. düğmeler geç gelince) sığmayan sekmelerin okları gizli kalmaz. Ölçüm o karede okları açık bırakır; sonradan gelecek boyut olayına güvenilmez.
  const genis = await page.addStyleTag({ content: ".category-tab { padding-inline: 170px !important; }" });
  await page.waitForFunction(() => { const oklar = document.querySelector(".hof-tab-arrows"); return oklar && !oklar.hidden; });
  await bek(300);
  ok(await page.evaluate(() => {
    document.querySelector(".hof-pages-open").title += " ";
    window.HOF.emit("page-title");
    return !document.querySelector(".hof-tab-arrows").hidden;
  }), "sekmeler sığmayınca ‹ › okları yeniden ölçümden sonra da görünür");
  await genis.evaluate(node => node.remove());
  await page.waitForFunction(() => document.querySelector(".hof-tab-arrows").hidden);
  await sekmeAc("Teklifler");
  esit(await page.$$eval(".dynamic-table tbody tr", rows => rows.length), 3, "Teklifler sekmesi: 3 satır");
  await sekmeAc("Siparişler");
  await acilir("sekme adını değiştir / sil", "#hof-tab-edit", "Sekmeyi Düzenle", { icinde: "input" });
  await page.fill(".cases-panel .search-field input", "Mert");
  await olur("tabloda ara: “Mert” → 5 satır", "", () => document.querySelectorAll(".dynamic-table tbody tr").length === 5);
  esit(await metin("#hof-foot-count"), "26 kayıttan 5 kayıt eşleşti", "aramada eşleşen sayısı");
  await page.fill(".cases-panel .search-field input", "");
  await olur("arama silinince 20 satır", "", () => document.querySelectorAll(".dynamic-table tbody tr").length === 20);
  await acilir("Veri Sağlığı", "#hof-toolbar-health", /^Veri Sağlığı/);
  esit(await metin(".hof-toolbar-count"), "1", "Veri Sağlığı'nın rozeti (tutmayan bir kayıt)");
  const oku = page.waitForRequest(request => /sheets\.getRows/.test(request.url()), { timeout: 6000 }).then(() => true, () => false);
  await page.click('.cases-panel .icon-button[aria-label="Verileri yenile"]');
  ok(await oku, "Verileri Yenile → tablo yeniden okunur");
  await olur("Sık Görünüm açılır", ".hof-density", () => document.body.classList.contains("hof-dense"));
  await olur("Sık Görünüm kapanır", ".hof-density", () => !document.body.classList.contains("hof-dense"));
  await olur("Dışa Aktar → üç seçenek", "#hof-toolbar-export", () => document.querySelectorAll(".hof-export-menu [data-export]").length === 3);
  const indir = page.waitForEvent("download", { timeout: 15000 });
  await page.click('.hof-export-menu [data-export="all"]');
  const dosya = await indir;
  await dosya.saveAs(path.join(gecici, "disari.xlsx"));
  const indi = await page.waitForSelector('.hof-toast:has-text("Excel dosyası indirildi")').then(node => node.textContent()); // araya başka bildirim (kurtarma anahtarı) girebilir
  ok(/^Excel dosyası indirildi: .+\.xlsx \(37 kayıt\)/.test(indi.trim()) && readFileSync(path.join(gecici, "disari.xlsx")).subarray(0, 2).toString() === "PK", `Excel indi: ${indi.trim()}`);
  await acilir("+ Yeni Kayıt", "#hof-toolbar-new", "Yeni Kayıt Oluştur", { icinde: "[name]" });
  await acilir("Ödenen Toplamı → ayrıntı", '#hof-summary [data-kpi="money"]', /^Ödenen/);
  await acilir("Teslim Tarihi → ayrıntı", '#hof-summary [data-kpi="deadline"]', "Teslim Tarihi");
  esit(await metin("#hof-pager > span"), "1–20 / 26 kayıt", "sayaç");
  await olur("2. sayfa → 6 satır", '#hof-pager [data-page="2"]', () => document.querySelectorAll(".dynamic-table tbody tr").length === 6);
  esit(await metin("#hof-pager > span"), "21–26 / 26 kayıt", "sayaç 2. sayfada");
  await olur("‹ önceki sayfa", '#hof-pager [aria-label="Önceki sayfa"]', () => document.querySelectorAll(".dynamic-table tbody tr").length === 20);
  await olur("› tabloyu sağa kaydırır", '.hof-hscroll-step[data-step="1"]', () => document.querySelector(".dynamic-table-wrap").scrollLeft > 20);
  await olur("‹ tabloyu başa döndürür", '.hof-hscroll-step[data-step="-1"]', () => document.querySelector(".dynamic-table-wrap").scrollLeft < 2);
  for (const [ad, sel] of [["“Kaynak özeti”", ".panel-heading .banner-link, .panel-footer"], ["“Arayüz tabloya göre inşa edildi”", ".bottom-grid"]]) ok(!(await gor(sel)).sayi, `${ad} kalktı (işi Ayarlar'da)`);
  for (const [hedef, sel] of [["table", ".cases-panel"], ["menu", "#hof-sidecard"]]) {
    await page.focus(`#hof-skip [data-skip="${hedef}"]`);
    ok((await gor(`#hof-skip [data-skip="${hedef}"]`)).sayi === 1, `${hedef === "table" ? "Tabloya" : "Menüye"} Atla: odaklanınca görünür`);
    await page.keyboard.press("Enter");
    ok(await page.evaluate(sel => Boolean(document.activeElement.closest(sel)), sel), `${hedef === "table" ? "Tabloya" : "Menüye"} Atla: odak oraya gider`);
  }
});

adim("kolon", "§3 Kolon başlığı ve satır araçları", async () => {
  const cubuk = async () => {
    await page.mouse.move(700, 620);
    await bek(260);
    await page.hover(".dynamic-table thead th:nth-child(4)");
    await page.waitForSelector(".hof-colops.is-visible");
  };
  await cubuk();
  await yerinde("kolon çubuğu: + Ekle, Sırala, Sil", ".hof-colops.is-visible [data-colop]", 3);
  const ort = await page.evaluate(() => {
    const yazi = document.createRange();
    yazi.selectNodeContents(document.createTreeWalker(document.querySelector(".dynamic-table thead th:nth-child(4)"), NodeFilter.SHOW_TEXT).nextNode());
    return Math.round(document.querySelector(".hof-colops.is-visible").getBoundingClientRect().bottom - yazi.getBoundingClientRect().top);
  });
  ok(ort <= 1, `kolon çubuğu başlığın yazısını örtmez (${ort} px)`); // Birinci Göz K3
  await acilir("+ Ekle", '.hof-colops [data-colop="add"]', "Sütun Ekle", { once: cubuk, icinde: "input" });
  await acilir("Sırala", '.hof-colops [data-colop="order"]', "Sütunları Sırala", { once: cubuk });
  await acilir("Sil", '.hof-colops [data-colop="del"]', /“Ürün” sütununu sil/, { once: cubuk });
  const TH = ".dynamic-table thead th:nth-child(2)";
  const en = () => page.$eval(TH, node => Math.round(node.getBoundingClientRect().width));
  const tutamak = () => page.locator(`${TH} .hof-col-grip`).boundingBox();
  const once = await en();
  let yer = await tutamak();
  await page.mouse.move(yer.x + yer.width / 2, yer.y + yer.height / 2);
  await page.mouse.down();
  await page.mouse.move(yer.x + yer.width / 2 + 60, yer.y + yer.height / 2, { steps: 4 });
  await page.mouse.up();
  await olur("sürükleyerek genişletme: +60 px", "", ([sel, value]) => Math.abs(document.querySelector(sel).getBoundingClientRect().width - value) <= 2, { arg: [TH, once + 60] });
  esit(await page.evaluate(() => localStorage.getItem("hof.colw")), JSON.stringify({ "sekme:dataset://ofis|Siparişler": { Müşteri: once + 60 } }), "genişliğin saklandığı ad ve biçim (2.5.5 ile aynı)");
  yer = await tutamak();
  await page.mouse.dblclick(yer.x + yer.width / 2, yer.y + yer.height / 2);
  await olur("çift tık: otomatik genişliğe döner", "", ([sel, value]) => Math.abs(document.querySelector(sel).getBoundingClientRect().width - value) <= 2, { arg: [TH, once] });
  const uzerine = () => page.hover(satir(4));
  await acilir("Değeri düzenle (✎)", ".hof-float:not(.hof-float-delete)", "Müşteri Düzenle", { once: uzerine, icinde: "textarea, input" });
  await acilir("Kaydı sil (×)", ".hof-float-delete", "Kaydı Sil", { once: uzerine });
});

adim("kart", "§3 Kart Özeti: düğmeler, taksit planı, alanlar ve kalemleri, işlem geçmişi", async () => {
  await sec(K1);
  esit([await metin(".detail-title"), await metin(".detail-header .eyebrow"), await metin(".detail-header .source-badge")], ["Ayşe Demir", "KAYIT · 2026/118", "Siparişler"], "kartın başı");
  esit(await metinler(".hof-case-actions button"), ["WhatsApp", "Not", "Telefon", "Görev", "Belge", "Düzenle"], "altı düğme (Haciz yalnız icra takibi açıkken)");
  await yerinde("kart düğmeleri", ".hof-case-actions button", 6);
  await alanSimgeleri("kayıt kartı");
  for (const [action, pencere, icinde] of [["note", "Not Ekle", "textarea"], ["phone", "Telefon", "input"], ["task", "Görev Ata", "input"], ["document", "Belge Ekle", ""], ["edit", /Ayşe Demir|Düzenle/, "input"]]) await acilir(`Kart › ${action}`, `.hof-case-actions [data-case-action="${action}"]`, pencere, { icinde });
  const sohbet = page.context().waitForEvent("page", { timeout: 6000 }).catch(() => null);
  await page.click('.hof-case-actions [data-case-action="whatsapp"]');
  const wa = await sohbet;
  await wa?.waitForURL(/wa\.me/, { timeout: 6000 }).catch(() => null);
  ok(/^https:\/\/wa\.me\/905001112233/.test(wa?.url() || ""), `Kart › WhatsApp → kişinin sohbeti yeni sekmede (${wa?.url().slice(0, 40)})`);
  await wa?.close();
  await yerinde("Taksit Planı", "#hof-case-plan");
  ok(/Taksit Planı.*1 taksit gecikti.*₺3\.000,00/.test(await metin("#hof-case-plan")), "Taksit Planı: geciken taksit ve tutar");
  await acilir("Taksit Planı › Taksit Kartını Aç", "#hof-case-plan [data-open-plan]", /Ayşe Demir|Taksit/);
  await acilir("Taksit Planı › + Tahsilat", "#hof-case-plan [data-case-collect='']", /Tahsilat/, { icinde: "input" });
  const kolonlar = await page.evaluate(() => window.HOF.tableHeaders(document.querySelector(".dynamic-table")));
  esit(await metinler(".dynamic-detail-grid .detail-label"), kolonlar, `kart alanları = tablonun görünen kolonları (${kolonlar.length})`);
  esit(kolonlar, KOLON, "tablonun kolonları");
  // Durum alanı açılır listedir: değeri düğmenin yazısıdır.
  esit(await page.$$eval(".dynamic-detail-grid > div", nodes => nodes.map(node => (node.querySelector(".hof-choice-pill")?.innerText || node.querySelector(".detail-value")?.textContent || "").replace(/[▾\s]+/g, " ").trim())), SIPARIS[0], "alanların değerleri");
  await page.hover(".dynamic-detail-grid > div:first-child");
  ok((await page.$$(".dynamic-detail-grid .hof-col-edit")).length === KOLON.length, "her alanda kolon adı kalemi");
  await acilir("Kolon adı kalemi", ".dynamic-detail-grid > div:nth-child(2) .hof-col-edit", "Kolon Adlarını Değiştir", { once: () => page.hover(".dynamic-detail-grid > div:nth-child(2)"), icinde: "input" });
  await acilir("Kayıt Adını Değiştir", ".detail-title .hof-name-pencil", "Kayıt Adını Değiştir", { once: () => page.hover(".detail-title") });
  await olur("açılır liste (Durum) → dört seçenek", ".dynamic-detail-grid .hof-choice-pill", () => document.querySelectorAll('.hof-choice-menu [role="option"]').length >= 4);
  await page.keyboard.press("Escape");
  await yerinde("İşlem Geçmişi", "#hof-activity li", 3);
  await acilir("İşlem Geçmişi › düzelt", '#hof-activity [data-edit^="note"]', "Not Düzelt", { icinde: "textarea" });
  await acilir("İşlem Geçmişi › sil", '#hof-activity [data-delete^="note"]', "Not Sil");
  await acilir("İşlem Geçmişi › Kayda Git (görev)", "#hof-activity [data-goto]", "Görevler");
});

adim("belge", "§3a Belgeler: Yan Yana Gör, resim seçimi ve WhatsApp görseli, sürükleyip bırakma", async () => {
  await sec(K1);
  await yerinde("Belgeler: üç belge", "#hof-documents li", 3);
  await yerinde("+ Belge Ekle, Yan Yana Gör", "#hof-documents .hof-doc-add, #hof-documents .hof-doc-gallery-open", 2);
  await acilir("+ Belge Ekle", "#hof-documents .hof-doc-add", "Belge Ekle");
  for (const [ad, sel, enAz] of [["önizle", "[data-doc-view]", 3], ["yazdır", "[data-doc-print]", 3], ["indir", "a[download]", 3], ["sil", "[data-doc-delete]", 3], ["seç", "[data-doc-pick]", 3]]) ok((await page.$$(`#hof-documents li ${sel}`)).length === enAz, `her belgede “${ad}”`);
  const RESIM = '#hof-documents li.is-photo';
  await page.hover(`${RESIM} >> nth=0`);
  await bek(300); // araçların belirme geçişi
  await yerinde("resmin dört işi üstüne gelince", `${RESIM}:hover .hof-doc-tools .hof-mini`, 4);
  await acilir("resmi önizle", `${RESIM}:hover [data-doc-view]`, "olcu.png", { once: () => page.hover(`${RESIM} >> nth=0`), icinde: "img" });
  await acilir("belgeyi sil", `${RESIM}:hover [data-doc-delete]`, "Belgeyi Sil", { once: () => page.hover(`${RESIM} >> nth=0`) });

  // 1. Yan Yana Gör
  await sec(K3);
  await yerinde("dokuz belgeden ilk altısı", "#hof-documents li", 6);
  ok(/^\+3 belge daha/.test(await metin("#hof-documents .hof-doc-more")), "“+3 belge daha” satırı");
  // İkinci Göz B3: tür, boyut, ekleyen ve tarih resimde de yazı olarak durur, kesilmez.
  const bilgi = await page.$$eval("#hof-documents li.is-photo .hof-doc-main > small", nodes => nodes.filter(node => node.offsetParent).map(node => ({ yazi: node.innerText, tam: node.clientHeight >= 12 && node.scrollWidth <= node.clientWidth + 1 && node.scrollHeight <= node.clientHeight + 1 && getComputedStyle(node).clipPath === "none" })));
  ok(bilgi.length > 0 && bilgi.every(item => item.tam && /Resim · .+ · .+ · \d\d\.\d\d\.\d{4} \d\d:\d\d/.test(item.yazi)), `resim belgelerinin boyutu, ekleyeni ve tarihi görünür (${bilgi.length}; ${bilgi[0]?.yazi})`);
  await acilir("“+3 belge daha” → Belgeler penceresi", "#hof-documents .hof-doc-more", "Belgeler (9)", { icinde: ".hof-tile:nth-child(9)" });
  await acilir("Yan Yana Gör → Belgeler penceresi", "#hof-documents .hof-doc-gallery-open", "Belgeler (9)", { icinde: ".hof-tile:nth-child(1) img", birak: true });
  await page.click(`${UST} [data-pick-all]`);
  esit(await page.$$eval(`${UST} [data-pick]:checked`, nodes => nodes.length), 9, "Tümünü Seç: dokuz belge");
  esit(await page.$$eval(`${UST} :is([data-bulk-download], [data-bulk-print], [data-bulk-whatsapp])`, nodes => nodes.map(node => node.disabled)), [false, false, false], "toplu İndir, Yazdır, WhatsApp açık");
  for (const n of ["1", "2", "3", "4"]) {
    await page.click(`${UST} [data-cols="${n}"]`);
    const ilkSira = await page.$$eval(`${UST} .hof-tile`, nodes => nodes.filter(node => Math.abs(node.getBoundingClientRect().top - nodes[0].getBoundingClientRect().top) < 3).length);
    ok(ilkSira === Number(n), `yan yana ${n}: ilk sırada ${ilkSira}`);
  }
  await page.click(`${UST} [data-cols="3"]`);
  await acilir("toplu WhatsApp → WhatsApp İçin Hazırla", `${UST} [data-bulk-whatsapp]`, "WhatsApp İçin Hazırla", { once: async () => { await page.click(`${UST} [data-pick-all]`); for (const i of [0, 1]) await page.click(`${UST} .hof-tile-check >> nth=${i}`); } });
  await acilir("yan yana seçimi hatırlanır", "#hof-documents .hof-doc-gallery-open", "Belgeler (9)", { icinde: '[data-cols="3"][aria-pressed="true"]' });
  esit(await page.evaluate(() => localStorage.getItem("hof.documents.columns")), "3", "saklandığı ad (2.5.5 ile aynı)");

  // 2. WhatsApp görseli
  await sec(K1);
  await page.click(`${RESIM} [data-doc-pick] >> nth=0`);
  await page.click(`${RESIM} [data-doc-pick] >> nth=1`);
  await yerinde("“2 Resim Seçili” ve Seçimi Temizle", "#hof-documents [data-doc-picked] span, #hof-documents [data-doc-pick-clear]", 2);
  esit([await metin("#hof-documents [data-doc-picked] span"), await metin('.hof-case-actions [data-case-action="whatsapp"]')], ["2 Resim Seçili", "WhatsApp (2 Resim)"], "seçili sayısı kartta ve düğmede");
  await acilir("WhatsApp (2 Resim) → WhatsApp İçin Hazırla: kart bilgileri ve ön izleme", '.hof-case-actions [data-case-action="whatsapp"]', "WhatsApp İçin Hazırla", { icinde: "input[type=checkbox]" });
  await olur("Seçimi Temizle", "#hof-documents [data-doc-pick-clear]", () => !document.querySelector("#hof-documents [data-doc-pick]:checked") && document.querySelector('[data-case-action="whatsapp"]').textContent === "WhatsApp");
  await acilir("Yan Yana Gör (PDF seçili)", "#hof-documents .hof-doc-gallery-open", "Belgeler (3)", { icinde: ".hof-tile:nth-child(3)", birak: true });
  await page.click(`${UST} .hof-tile[data-kind="pdf"] .hof-tile-check`);
  esit(await metin(`${UST} [data-whatsapp-why]`), "Seçilenlerde resim yok; PDF ve Excel WhatsApp görseline girmez.", "PDF seçilince açıklama");
  await kapat();

  // 3. Sürükleyip bırakma
  await sec(K2);
  await page.waitForFunction(() => /Belge/.test(document.querySelector("#hof-documents")?.textContent) && !/Yükleniyor/.test(document.querySelector("#hof-documents").textContent));
  await page.evaluate(async b64 => {
    const box = document.querySelector("#hof-documents");
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(new File([Uint8Array.from(atob(b64), x => x.charCodeAt(0))], "birakilan.png", { type: "image/png" }));
    for (const type of ["dragenter", "dragover", "drop"]) box.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer }));
  }, png(60, 40, [10, 20, 30]).toString("base64"));
  await olur("karta bırakılan resim eklenir", "", () => document.querySelectorAll("#hof-documents li.is-photo").length === 1);
  esit((await must("belgeler", api.get(kayit(K2, "documents")))).documents.map(item => item.name), ["birakilan.png"], "kayıtta tek belge");
});

adim("yan", "Sağ kart: açık gelen sekme, geri dönüş, kaydedilmemiş seçim ve not, Bugün, Görevler, Başlarken", async () => {
  await page.reload();
  await page.waitForSelector(".dynamic-table tbody tr");
  await hazir(page);
  esit([await yan(), await metinler(".hof-home-tab span")], ["card", ["Başlarken", "Kart Özeti", "Bugün", "Görevler"]], "açık gelen sekme Kart Özeti; sekmeler");
  await yerinde("sekmeler", ".hof-home-tab", 4);
  await yanAc("today");
  ok(!(await gor(".detail-panel")).sayi && (await gor('[data-home-panel="today"]')).sayi === 1, "Bugün açılınca kart gizli");
  await sec(K2);
  esit(await yan(), "card", "satır seçince Kart Özeti");

  // Bugün
  await yanAc("today");
  esit(await page.$$eval("[data-day-group]", nodes => nodes.map(node => [node.dataset.dayGroup, node.querySelectorAll(".hof-day-row").length])), [["now", 1], ["overdue", 2], ["soon", 1], ["deadlines", 3]], "Bugün: bugün 1, gecikmiş 2, yaklaşan 1, son tarih 3");
  esit(await metin('[data-home-tab="today"] b'), "1", "sekmedeki sayı");
  await yerinde("Bugün'ün satırları", '[data-home-panel="today"] .hof-day-row', 7);
  await olur("satır → küçük kart", '[data-day-group="now"] .hof-day-row', ".hof-payment-action-card [data-act=pay]");
  await acilir("küçük kart › Kartı aç", ".hof-payment-action-card [data-act=go]", /Ayşe Demir|Taksit/);
  await acilir("Gecikmiş fatura › tahsilat", ".hof-payment-action-card [data-act=pay]", /Tahsil|Öde/, { once: () => page.click('[data-day-group="overdue"] .hof-day-row[data-day-kind="invoice"]'), icinde: "input" });
  await olur("son tarih satırı → kaydı açar, Kart Özeti'ne döner", '[data-day-group="deadlines"] .hof-day-row', () => document.documentElement.dataset.hofSide === "card");

  // Kayda Git: zilden
  await yanAc("today");
  await olur("zil › Kayda Git → Kart Özeti", `${UST} [data-go], ${UST} [data-act="go"]`, () => document.documentElement.dataset.hofSide === "card", { once: async () => { await page.click(".top-actions .icon-button"); await page.waitForSelector(UST); } });
  await kapat();

  // Görevler
  await yanAc("tasks");
  ok(/Montaj saatini teyit et/.test(await metin('[data-home-panel="tasks"]')), "Görevler: bana atanan görev");
  await acilir("görev satırı → Görevler", "[data-task-row]", "Görevler", { icinde: "[data-task-focus]" });
  await acilir("Tümünü Aç", "[data-task-all]", "Görevler");

  // Seçili resimler ve açık penceredeki yarım not sekme değişince durur
  await sec(K1);
  await page.waitForSelector("#hof-documents li.is-photo");
  await page.click("#hof-documents li.is-photo [data-doc-pick] >> nth=0");
  for (const id of ["today", "tasks", "start", "card"]) await yanAc(id);
  esit(await metin("#hof-documents [data-doc-picked] span"), "1 Resim Seçili", "resim seçimi sekmeler gezilince durur");
  await page.click("#hof-documents [data-doc-pick-clear]");
  await page.click('.hof-case-actions [data-case-action="note"]');
  await page.locator(`${UST} textarea`).pressSequentially("yarım kalan not", { delay: 20 });
  await page.evaluate(() => window.HOF.home.side.select("today"));
  await page.evaluate(() => window.HOF.home.side.select("card"));
  esit(await page.inputValue(`${UST} textarea`), "yarım kalan not", "açık not penceresindeki yazı durur");
  await kapat();

  // Başlarken: Excel yüklü olsa da adım kaldıkça durur
  await yanAc("start");
  await yerinde("Başlarken: beş adım", "[data-home-panel=start] [data-gs]", 5);
  ok(/^\d\/5$/.test(await metin('[data-home-tab="start"] b')), "sekmede ilerleme");
  await acilir("adım düğmesi: Fatura Ayarlarını Aç", '[data-home-panel=start] [data-gs-step="seller"]', /Fatura/);
  await yanAc("card");
});

// ================= §3b — YALNIZ BAZI DURUMLARDA ÇIKAN PARÇALAR (koşulu kurularak) =================
adim("altablo", "§3b Alt tablolar, Akıllı Denetim, ödeme günü şeridi", async () => {
  ok(!(await gor(".hof-section-tabs")).sayi, "Siparişler'de ikinci düğme satırı yok");
  await page.locator('.category-tab[data-group="Servis"]').filter({ visible: true }).click();
  await olur("Servis: alt tablo düğmeleri", "", ".hof-section-tab");
  await yerinde("alt tablo düğmeleri", ".hof-section-tab", 2);
  esit(await metinler(".hof-section-tab"), ["Açık Servisler 3", "Kapanan Servisler 2"], "adları ve sayıları");
  ok(await page.evaluate(() => document.querySelector(".hof-section-tabs").getBoundingClientRect().top >= document.querySelector('.category-tab[data-group="Servis"]').getBoundingClientRect().bottom - 2), "sekmelerin altında");
  await olur("Kapanan Servisler → 2 satır", ".hof-section-tab >> nth=1", () => document.querySelectorAll(".dynamic-table tbody tr").length === 2);
  esit(await metin("#hof-foot-count"), "2 kayıt", "kısa tabloda kayıt sayısı");
  await sekmeAc("Takip");
  ok(/Aralık 2026 içinde ödeme günü olan kayıtlar.*1 kayıt eşleşti/.test(await metin(".priority-banner")), "bu ay ödeme günü olan kayıtlar şeridi");
  await yerinde("şerit", ".priority-banner");
  await sekmeAc("Siparişler");
  ok(!(await gor(".priority-banner")).sayi, "Siparişler'de şerit yok");
  await sec(K2);
  await yerinde("Akıllı Denetim kutusu", "#hof-checks");
  ok(/hesap tutmuyor/i.test(await metin("#hof-checks")), "“Hesap tutmuyor”");
  await yerinde("Uygula ve Yok Say", "#hof-checks [data-fix], #hof-checks [data-dismiss]", 2);
  esit(await page.$$eval(".dynamic-table tbody tr[data-hof-check]", rows => rows.map(row => row.dataset.hofKey)), [K2], "şüpheli satırın işareti");
  await olur("Yok Say → kutu ve işaret kalkar", "#hof-checks [data-dismiss]", () => !document.querySelector(".dynamic-table tbody tr[data-hof-check]") && !document.querySelector("#hof-checks")?.getClientRects().length);
});

adim("serbest", "§3b Boş (serbest) sayfa: ızgara, formül, toplam, satır ve kolon", async () => {
  await page.click(".hof-pages-open");
  await page.click("#hof-pages-box [data-add]");
  await page.click('[data-add-source="blank"]');
  await page.locator(`${UST} form input`).first().fill("Not Sayfası");
  await page.locator(`${UST} form button[type=submit]`).first().click();
  await page.waitForFunction(() => document.body.classList.contains("hof-free-mode") && !document.querySelector(".hof-modal-backdrop"));
  const HUCRE = ".hof-free-grid tbody tr >> nth=0";
  await page.waitForSelector(HUCRE);
  const DUGME = ["rename-sheet", "help", "wide", "more", "add-row", "add-col", "total-row", "total-col", "fill-down", "fill-right", "undo", "append-row", "append-rows"];
  await yerinde("ızgaranın düğmeleri", DUGME.map(act => `.cases-panel [data-act="${act}"]`).join(", "), DUGME.length);
  ok(!(await gor(".dynamic-table")).sayi, "kayıt tablosunun yerinde");
  await page.locator(HUCRE).locator("td").first().click();
  for (const [yazi, tus] of [["10", "Tab"], ["5", "Tab"], ["=A1*B1", "Enter"]]) {
    await page.keyboard.type(yazi, { delay: 30 });
    await page.keyboard.press(tus);
  }
  await olur("10 × 5 = 50 (formül)", "", () => [...document.querySelector(".hof-free-grid tbody tr").cells].slice(1, 4).map(cell => cell.innerText.trim()).join("|") === "10|5|50");
  await page.locator(HUCRE).locator("td").first().click();
  await page.waitForFunction(() => [...document.querySelectorAll(".detail-panel .dynamic-detail-grid > div")].some(node => node.offsetParent));
  await alanSimgeleri("serbest sayfanın satır kartı");
  const boyut = () => page.evaluate(() => [document.querySelectorAll(".hof-free-grid tbody tr").length, document.querySelector(".hof-free-grid thead tr").cells.length]);
  const [r, k] = await boyut();
  await olur("+ Satır", '.cases-panel [data-act="add-row"]', n => document.querySelectorAll(".hof-free-grid tbody tr").length === n + 1, { arg: r });
  await olur("+ Kolon", '.cases-panel [data-act="add-col"]', n => document.querySelector(".hof-free-grid thead tr").cells.length === n + 1, { arg: k });
  await olur("Σ Alt Toplam → toplam satırı", '.cases-panel [data-act="total-row"]', () => /toplam/i.test(document.querySelector(".hof-free-grid tbody").innerText));
  await olur("Geniş: kart alta geçer", '.cases-panel [data-act="wide"]', () => document.body.classList.contains("hof-free-wide"));
  esit(await page.evaluate(() => localStorage.getItem("hof-free-wide")), "1", "saklandığı ad (2.5.5 ile aynı)");
  await olur("Geniş geri alınır", '.cases-panel [data-act="wide"]', () => !document.body.classList.contains("hof-free-wide"));
  await sekmeAc("Siparişler");
  await olur("çıkınca kayıt tablosu döner", "", () => document.querySelectorAll(".dynamic-table tbody tr").length === 20);
  await page.locator(sekme("Not Sayfası")).filter({ visible: true }).click();
  await olur("girince hücreler durur", "", () => document.querySelector(".hof-free-grid tbody tr")?.innerText.includes("50"));
  await acilir("serbest sayfayı sil (sekme kalemi)", "#hof-tab-edit", "Sekmeyi Düzenle", { icinde: "input" });
  await sekmeAc("Siparişler");
});

adim("basliklar", "§3c Değiştirilebilen başlıklar: hiçbiri kaybolmaz, değiştirilmişse görünür", async () => {
  const ac = async slot => {
    await page.click(".hof-pages-open");
    await page.click(`#hof-pages-box [data-title-slot="${slot}"]`);
    await page.waitForFunction(() => Boolean(document.activeElement?.closest(".hof-label-editor") && /INPUT|TEXTAREA/.test(document.activeElement.tagName)));
  };
  await page.click(".hof-pages-open");
  esit(await metinler("#hof-pages-box [data-title-slot] span"), ["Sayfa Başlığı", "Sekmeler Başlığı", "Tablo Başlığı", "Tablo Açıklaması"], "Başlıkları Düzenle'de dört başlık");
  await page.keyboard.press("Escape");
  ok(!(await gor(".category-heading, .panel-meta, .hof-sidecard-label")).sayi, "değiştirilmemiş başlıklar görünmez (sade)");
  for (const [slot, yazi, sel] of [["page.title", "2026 Siparişleri", ".hof-pages-open"], ["categories.title", "Bölümler", ".category-heading"], ["table.subtitle", "Her sabah güncellenir", ".panel-meta"]]) {
    await ac(slot);
    await page.keyboard.press("Control+A");
    await page.keyboard.type(yazi, { delay: 15 });
    await page.click(".hof-label-editor [data-save]");
    await olur(`“${yazi}” yazılınca görünür (${sel})`, "", ([s, t]) => [...document.querySelectorAll(s)].some(node => node.getClientRects().length && node.innerText.includes(t)), { arg: [sel, yazi] });
  }
  await must("menü adları", api.put(`${W}/labels`, { key: "side.title", value: "Günlük İşler" }));
  await must("menü adları", api.put(`${W}/labels`, { key: "side.plans", value: "Taksitli Satışlar ve Tahsilat" }));
  await page.reload();
  await page.waitForSelector(".dynamic-table tbody tr");
  await hazir(page);
  esit([await metin(".hof-sidecard-label"), await metin('#hof-sidecard [data-action="plans"] .hof-side-text')].map(text => text?.toLocaleLowerCase("tr-TR")), ["günlük işler", "taksitli satışlar ve tahsilat"], "Operasyon Merkezi başlığı ve modül adı");
  esit(await page.getAttribute('#hof-sidecard [data-action="plans"]', "title"), "Taksitli Satışlar ve Tahsilat", "sığmayan modül adı üstüne gelince tamamı okunur");
  for (const key of ["page.title", "categories.title", "table.subtitle", "side.title", "side.plans"]) await must("başlık sıfırla", api.put(`${W}/labels`, { key, value: "" }));
});

adim("icra", "§3, §3b İcra takibi açık ofis: Haciz Uyarıları (15. kalem), Haciz düğmesi, Filtrele, not kutusu", async () => {
  await must("sektör", api.post(`${W}/insight/sector`, { sectorId: "hukuk-icra", source: "manual" }));
  await page.reload();
  await page.waitForSelector(".dynamic-table tbody tr");
  await hazir(page);
  await yerinde("menü kalemleri", MENU_DUGME, 15);
  const kalem = await page.$$eval("#hof-sidecard .hof-side-item", nodes => nodes.filter(node => node.getClientRects().length).map(node => node.dataset.action));
  esit(kalem.slice(kalem.indexOf("bank"), kalem.indexOf("bank") + 3), ["bank", "offers", "liens"], "Banka, hemen altında Teklif, onun altında Haciz Uyarıları");
  await acilir("Menü › Haciz Uyarıları", '#hof-sidecard [data-action="liens"]', "Yaklaşan Haciz Düşümleri");
  await sec(K1);
  await yerinde("kart düğmeleri (yedi)", ".hof-case-actions button", 7);
  await acilir("Kart › Haciz", '.hof-case-actions [data-case-action="lien"]', "Haciz Kaydı", { icinde: "input" });
  await page.click('.hof-case-actions [data-case-action="lien"]');
  await page.fill(`${UST} [name="title"]`, "Araç haczi");
  await page.fill(`${UST} [name="placedAt"]`, "2025-12-30");
  await page.click(`${UST} form button[type=submit]`);
  await olur("haciz İşlem Geçmişi'ne gelir", "", () => /Araç haczi/.test(document.querySelector("#hof-activity")?.innerText || ""));
  await sekmeAc("Takip");
  await yerinde("Filtrele", ".toolbar .filter-button");
  await olur("Filtrele → durum şeridi", ".toolbar .filter-button", ".filter-strip");
  esit(await metinler(".filter-strip button"), ["Tümü", "Devam ediyor", "İcra aşamasında", "Beklemede", "Kapanmış", "Temizle"], "şeridin düğmeleri");
  await yerinde("şeridin düğmeleri", ".filter-strip button", 6);
  await olur("İcra aşamasında → 1 satır", '.filter-strip .filter-chip:has-text("İcra aşamasında")', () => document.querySelectorAll(".dynamic-table tbody tr").length === 1);
  await olur("Temizle → 3 satır", ".filter-strip .filter-clear", () => document.querySelectorAll(".dynamic-table tbody tr").length === 3);
  await page.click(".toolbar .filter-button");
  // Karttaki not kutusu: yazılan, sekme değişince ve geri gelince durur (GECIS-PLANI §4 madde 4).
  await yerinde("karttaki not kutusu", ".note-section textarea");
  await page.click(".note-section textarea");
  await page.keyboard.press("Control+End");
  await page.keyboard.type(" — yarım kalan not", { delay: 20 });
  for (const id of ["today", "tasks", "card"]) await yanAc(id);
  await bek(300);
  ok(/yarım kalan not$/.test(await page.inputValue(".note-section textarea")), "kaydedilmemiş not sekme değişince durur");
  await page.reload();
  await page.waitForSelector(".dynamic-table tbody tr");
  await olur("menüde rozet: 7 gün içinde düşecek 1 haciz", "", () => document.querySelector('[data-badge="liens"]')?.textContent === "1");
  await must("sektör", api.post(`${W}/insight/sector`, { sectorId: "genel", source: "manual" }));
  await page.reload();
  await page.waitForSelector(".dynamic-table tbody tr");
  await hazir(page);
  esit((await gor(MENU_DUGME)).sayi, 15, "sektör geri alınsa da haciz kaydı varken kalem durur");
  await sekmeAc("Siparişler");
});

// ================= §4 madde 7 — EKRAN BOYLARI =================
/**
 * Ekranın bu hâlinde: yana / aşağı taşma, üstü örtülü düğme, kesilen yazı. Geniş ekranda (≥ 1100) sayfa kaymadığı için her düğme olduğu yerde, dar ekranda ortaya kaydırılarak bakılır.
 * Kesilen yazı: yazının kutusu, onu gizleyen (kaydırılamayan) kabın dışına çıkıyor. "…" ile kısalan ad ancak tamamı üstüne gelince okunuyorsa sayılmaz (§3c).
 */
const ekran = p =>
  p.evaluate(async ([DAR]) => {
    const W = innerWidth;
    const H = innerHeight;
    const dar = W < DAR;
    const out = { dugme: 0, yazi: 0, ortulu: [], kesik: [], tasan: [] };
    const ad = node => `${node.id ? `#${node.id}` : String(node.className?.baseVal ?? node.className).split(" ").slice(0, 2).join(".") || node.tagName} «${(node.innerText || node.getAttribute("aria-label") || node.placeholder || "").trim().replace(/\s+/g, " ").slice(0, 30)}»`;
    const gorunur = node => node.checkVisibility({ visibilityProperty: true, opacityProperty: true, contentVisibilityAuto: true });
    const DISARI = "#hof-skip, .hof-payment-promises-viewport, .hof-toasts, .hof-notices, #hof-chat"; // kayan şerit ve geçici bildirimler ayrıca denenir
    // Öğenin, kapların içinde ve ekranda görünen parçası.
    const kirp = node => {
      let { left, top, right, bottom } = node.getBoundingClientRect();
      [left, top, right, bottom] = [Math.max(0, left), Math.max(0, top), Math.min(W, right), Math.min(H, bottom)];
      for (let kap = node.parentElement; kap && kap !== document.body; kap = kap.parentElement) {
        const stil = getComputedStyle(kap);
        if (stil.display === "contents") continue;
        const kutu = kap.getBoundingClientRect();
        if (stil.overflowX !== "visible") [left, right] = [Math.max(left, kutu.left), Math.min(right, kutu.right)];
        if (stil.overflowY !== "visible") [top, bottom] = [Math.max(top, kutu.top), Math.min(bottom, kutu.bottom)];
        if (stil.position === "fixed") break;
      }
      return { left, top, right, bottom };
    };
    // Yana kaydırılabilen bir kabın içinde mi (sekme şeridi, tablo)? Değilse ekranın dışına taşan düğmeye ulaşılamaz; taşma gizlendiği için sayfa genişliğinden de anlaşılmaz.
    const kayar = node => {
      for (let kap = node.parentElement; kap && kap !== document.body; kap = kap.parentElement) if (["auto", "scroll"].includes(getComputedStyle(kap).overflowX) && kap.scrollWidth > kap.clientWidth) return true;
      return false;
    };
    for (const node of document.querySelectorAll("button, a[href], input, textarea, select")) {
      if (!node.getClientRects().length || !gorunur(node) || node.closest(DISARI) || getComputedStyle(node).pointerEvents === "none") continue;
      if (dar) node.scrollIntoView({ block: "center", inline: "nearest" });
      const r = kirp(node);
      const kutu = node.getBoundingClientRect();
      if ((kutu.right > W + 1.5 || kutu.left < -1.5) && !kayar(node) && !node.closest(".sidebar")) /* dar ekranda kapalı menü */ out.tasan.push(`${ad(node)} (${Math.round(kutu.left)}–${Math.round(kutu.right)})`);
      if (r.right - r.left < 6 || r.bottom - r.top < 6) continue;
      out.dugme += 1;
      const top = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2);
      if (!top || !(node.contains(top) || node.closest("label")?.contains(top))) out.ortulu.push(`${ad(node)} ← ${top ? ad(top) : "yok"}`);
    }
    window.scrollTo(0, 0);
    document.querySelector(".content-wrap")?.scrollTo(0, 0);
    const gezgin = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const aralik = document.createRange();
    while (gezgin.nextNode()) {
      const metin = gezgin.currentNode.data.trim();
      const node = gezgin.currentNode.parentElement;
      if (!metin || !node || ["STYLE", "SCRIPT", "OPTION", "NOSCRIPT"].includes(node.tagName) || !node.getClientRects().length || !gorunur(node) || node.closest(DISARI)) continue;
      aralik.selectNodeContents(gezgin.currentNode);
      const yazi = aralik.getBoundingClientRect();
      if (yazi.width < 1) continue;
      out.yazi += 1;
      let kisalan = false;
      for (let kap = node; kap && kap !== document.body; kap = kap.parentElement) {
        const stil = getComputedStyle(kap);
        if (stil.display === "contents" || stil.display === "inline") continue;
        if (stil.textOverflow === "ellipsis" || stil.webkitLineClamp !== "none") kisalan = true;
        const kutu = kap.getBoundingClientRect();
        if (kutu.width < 3 || kutu.height < 3 || stil.clipPath === "inset(50%)") break; // yalnız ekran okuyucu için
        const gizler = eksen => ["hidden", "clip"].includes(stil[eksen]);
        const yanda = gizler("overflowX") && (yazi.right > kutu.right + 1.5 || yazi.left < kutu.left - 1.5);
        const dikeyde = gizler("overflowY") && (yazi.bottom > kutu.bottom + 3 || yazi.top < kutu.top - 3);
        if (yanda || dikeyde) {
          const tam = [...(function* () { for (let k = node; k; k = k.parentElement) yield `${k.getAttribute("title") || ""} ${k.getAttribute("aria-label") || ""}`; })()].join(" ");
          if (!(kisalan && tam.includes(metin.replace(/\s+/g, " ")))) out.kesik.push(`${ad(node)} ⊂ ${ad(kap).slice(0, 40)}`);
          break;
        }
        if (["auto", "scroll"].includes(stil.overflowX) || ["auto", "scroll"].includes(stil.overflowY)) break; // kaydırınca okunur
      }
    }
    const kap = document.querySelector(".content-wrap");
    out.yana = [document.documentElement.scrollWidth - W, kap ? kap.scrollWidth - kap.clientWidth : 0];
    out.asagi = [document.documentElement.scrollHeight - H, kap ? kap.scrollHeight - kap.clientHeight : 0];
    return out;
  }, [DAR]);
async function boylar(ne, p, { boylar: liste = BOYLAR, enAz = 40, resim = false } = {}) {
  for (const [w, h] of liste) {
    await p.setViewportSize({ width: w, height: h });
    await p.mouse.move(2, h - 2);
    await bek(450, p);
    await toastSil(p); // geçici ileti
    const { dugme, yazi, ortulu, kesik, tasan, yana, asagi } = await ekran(p);
    if (resim) await shot(`boy-${w}x${h}-${ne}`, p);
    const tam = dugme >= enAz && !ortulu.length && !kesik.length && !tasan.length && yana.every(n => n <= 0) && (w < DAR || asagi[0] <= 0);
    ok(tam, `${ne} ${w}×${h}: ${dugme} düğme, ${yazi} yazı; örtülü ${ortulu.length}, kesik ${kesik.length}, ekran dışı ${tasan.length}, yana taşma ${yana}, aşağı ${asagi}${tam ? "" : ` — ${[...ortulu.slice(0, 4).map(text => `ÖRTÜLÜ ${text}`), ...kesik.slice(0, 6).map(text => `KESİK ${text}`), ...tasan.slice(0, 4).map(text => `EKRAN DIŞI ${text}`), ...(dugme < enAz ? [`AÇILAMADI: en az ${enAz} düğme beklenirdi`] : [])].join(" ; ")}`}`);
  }
  await p.setViewportSize({ width: 1536, height: 864 });
}
adim("boylar", "Sekiz ekran boyu: taşma, örtülme, kesilme 0; ≥ 1100'de sayfa kaymaz", async () => {
  await sekmeAc("Siparişler");
  await sec(K1);
  await toastSil();
  await boylar("Kart Özeti", page, { enAz: 50, resim: true });
  for (const id of ["today", "tasks", "start"]) {
    await yanAc(id);
    await boylar(id, page, { boylar: [[1920, 1080], [1280, 600], [390, 844]], resim: true });
  }
  await yanAc("card");
  // Telefonda sol menü düğmeyle açılır.
  await page.setViewportSize({ width: 390, height: 844 });
  await olur("390×844: menü düğmesi sol menüyü açar", ".topbar .mobile-menu", () => document.querySelector(".sidebar").getBoundingClientRect().left >= 0);
  await bek(400);
  await yerinde("390×844: açılan menünün kalemleri", MENU_DUGME, 14);
  await acilir("390×844: Menü › Cari", '#hof-sidecard [data-action="accounts"]', "Cari");
  await page.setViewportSize({ width: 1536, height: 864 });
  await bek(400);
  ok(await page.$eval('.hof-home-foot [data-kpi="money"] > .hof-summary-help', node => /kayıtta tutar/.test(node.innerText) && node.clientWidth > 0 && node.scrollWidth <= node.clientWidth + 1), "1536×864: toplamın kaç kayıttan geldiği yazıyor");
});

adim("bildirim", "Sağ alttaki bildirim: tabloyu, kart düğmelerini ve açılır listeyi örtmez; kendiliğinden ve × ile kapanır", async () => {
  const p = await ac({ bildirim: true, w: 1366, h: 768 });
  await sec(K1, p);
  await p.waitForSelector("#hof-notices .hof-notice", { timeout: 20000 });
  await toastSil(p);
  for (const [w, h] of [[1366, 768], [1280, 720], [1920, 1080], [1536, 864]]) {
    await p.setViewportSize({ width: w, height: h });
    await bek(350, p);
    const kesisen = await p.evaluate(() => {
      const kutu = sel => document.querySelector(sel).getBoundingClientRect();
      const a = kutu("#hof-notices .hof-notice");
      const b = kutu(".cases-panel");
      return Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
    });
    esit(kesisen, 0, `${w}×${h}: tablonun üstüne gelmez`);
    await yerinde(`${w}×${h}: kart düğmeleri bildirim varken`, ".hof-case-actions button", 6, p);
  }
  await olur("açılır liste bildirimin üstünde açılır", ".dynamic-detail-grid .hof-choice-pill", ".hof-choice-menu", { p });
  await yerinde("listenin seçenekleri", '.hof-choice-menu [role="option"]', 4, p);
  ok((await gor("#hof-notices .hof-notice", p)).sayi === 1, "bu sırada bildirim ekranda");
  await p.keyboard.press("Escape");
  await olur("bildirim kendiliğinden kapanır (20 sn)", "", () => true, { p, once: () => p.waitForFunction(() => !document.querySelector("#hof-notices .hof-notice"), null, { timeout: 24000 }) });
  await p.reload();
  await p.waitForSelector("#hof-notices .hof-notice", { timeout: 20000 });
  await toastSil(p);
  await olur("× bildirimi kapatır", "#hof-notices .hof-notice-close", () => !document.querySelector("#hof-notices .hof-notice"), { p });
  // Kartın sonuna inilince son satırlar da açıkta: kartta örtülü denetim kalmaz.
  await p.waitForSelector("#hof-activity [data-edit]");
  await toastSil(p);
  await yerinde("bildirim kapanınca kartın bütün düğmeleri", ".detail-panel button", 25, p);
  await p.context().close();
});

adim("bosta", "Boşta 10 sn: ortak gözlemci turu 0", async () => {
  await kapat();
  await toastSil();
  await page.mouse.move(2, 400);
  await bek(1500);
  const tur = await page.evaluate(async () => {
    let n = 0;
    window.HOF.onDom(() => (n += 1));
    await new Promise(resolve => setTimeout(resolve, 600));
    const once = n;
    await new Promise(resolve => setTimeout(resolve, 10_000));
    return [once > 0, n - once];
  });
  esit(tur, [true, 0], "gözlemci kaydı çalışıyor, sonraki 10 sn'de tur 0");
});

// ================= YETKİ =================
// Haciz (menü + kart düğmesi) "icra" adımında girilen haciz kaydıyla görünür; yetkisi üç rolde de vardır (2.5.5 ile aynı).
const ROLLER = {
  personel: { menu: ["tasks", "messages", "accounts", "stock", "plans", "liens", "guide"], yeni: ["Yeni Kayıt"], kart: ["WhatsApp", "Not", "Telefon", "Haciz", "Belge", "Düzenle"] },
  muhasebe: {
    menu: ["tasks", "messages", "accounts", "cash", "stock", "invoices", "cheques", "plans", "bank", "offers", "liens", "analytics", "guide"],
    yeni: ["Yeni Kayıt", "Yeni Cari", "Yeni Satış Faturası", "Yeni Alış Faturası", "Yeni Teklif", "Çek / Senet Al", "Çek / Senet Ver", "Yeni Taksit Kartı", "Yeni Ürün", "Yeni Banka Hesabı"],
    kart: ["WhatsApp", "Not", "Telefon", "Haciz", "Belge", "Düzenle"],
  },
};
const AD = { accounts: "Cari", cash: "Kasa", stock: "Stok", invoices: "Fatura", cheques: "Çek / Senet", plans: "Taksitler", bank: "Banka", offers: "Teklif", analytics: "Raporlar", tasks: "Görevler" };
adim("yetki", "Yetki: personel ve muhasebe yalnız yetkisi olanı görür, boş koyu alan yok (S-256-F2c = A)", async () => {
  if (YALNIZ.size && !YALNIZ.has("icra")) await must("haciz", api.post(kayit(K1, "liens"), { title: "Araç haczi", placedAt: "2025-12-30" }));
  for (const [rol, beklenen] of Object.entries(ROLLER)) {
    await createUser(server, api, { username: `ana-${rol}`, name: `Deneme ${rol}`, role: rol, password: "Gecici-2026-Deneme" });
    const p = await ac({ user: `ana-${rol}`, pass: "Gecici-2026-Deneme" });
    await sec(K1, p);
    esit(await p.$$eval("#hof-sidecard .hof-side-item", nodes => nodes.filter(node => node.getClientRects().length).map(node => node.dataset.action)), beklenen.menu, `${rol}: menü`);
    for (const [ad, sel] of [
      ["Ayarlar", "#hof-side-settings"], ["menü adlarının kalemi", '[data-action="editSide"]'], ["kutular", ".welcome-row, #hof-pulse, .hof-pulse-tile, .hof-pulse-mini"], ["Kutuları Küçült, Rapor Al", '[data-pulse]'],
      ["başlık kalemleri", ".hof-label-pencil"], ["kolon adı kalemleri", ".hof-col-edit"], ["sekme kalemi", "#hof-tab-edit"], ["Başlarken sekmesi", '[data-home-tab="start"]'], ["Görev düğmesi", '.hof-case-actions [data-case-action="task"]'],
      ["belge silme", "#hof-documents [data-doc-delete]"],
    ]) ok(!(await gor(sel, p)).sayi, `${rol}: ${ad} yok`);
    await p.hover(satir(3));
    await bek(250, p);
    ok(!(await gor(".hof-float-delete", p)).sayi && (await gor(".hof-float:not(.hof-float-delete)", p)).sayi === 1, `${rol}: satırda düzenle var, sil yok`);
    esit(await metinler(".hof-case-actions button", p), beklenen.kart, `${rol}: kart düğmeleri`);
    await p.click("#hof-sidecard .hof-user-toggle");
    esit(await metinler("#hof-user-menu [role=menuitem]", p), ["Profil", "Parola", "Çıkış"], `${rol}: kullanıcı menüsü`);
    await p.keyboard.press("Escape");
    await p.click(".hof-new-toggle");
    esit(await metinler("#hof-new-menu [role=menuitem]", p), beklenen.yeni, `${rol}: + Yeni`);
    await p.keyboard.press("Escape");
    await p.click(".hof-pages-open");
    ok(!(await gor("#hof-pages-box [data-rename], #hof-pages-box [data-remove-page], #hof-pages-box [data-title-slot]", p)).sayi && (await gor("#hof-pages-box .hof-page-pick", p)).sayi >= 1, `${rol}: sayfa kutusunda yalnız seçme (ad, sil, başlık yok)`);
    await p.click("#hof-pages-box [data-add]");
    esit(await metinler("#hof-pages-menu b", p), ["Boş Sayfa"], `${rol}: + Sayfa'da yalnız Boş Sayfa (2.5.5'teki gibi)`);
    await p.keyboard.press("Escape");
    await p.keyboard.press("Escape");
    await p.click("#hof-company .hof-session-current");
    ok(!(await gor("#hof-company-menu [data-new], #hof-company-menu [data-manage]", p)).sayi, `${rol}: şirket ekleme / yönetme yok`);
    await p.keyboard.press("Escape");
    const bosluk = await p.evaluate(() => {
      const kutu = sel => document.querySelector(sel).getBoundingClientRect();
      return [Math.round(kutu(".hof-home-strip").top - kutu(".topbar").bottom), Math.round(kutu(".cases-panel").top - kutu(".hof-home-strip").bottom), Math.round(kutu(".cases-panel").top - kutu(".topbar").bottom)];
    });
    ok(bosluk[0] >= 0 && bosluk[0] <= 4 && bosluk[1] >= 0 && bosluk[1] <= 16 && bosluk[2] <= 72, `${rol}: üst satır, takvim, tablo art arda; boş koyu alan yok (${bosluk} px)`);
    await yerinde(`${rol}: Tahsilat Takvimi durur`, ".hof-payment-promises-heading", 1, p);
    for (const action of beklenen.menu.filter(item => AD[item])) await acilir(`${rol}: Menü › ${AD[action]}`, `#hof-sidecard [data-action="${action}"]`, AD[action], { p });
    await shot(`yetki-${rol}`, p);
    await boylar(rol, p, { boylar: [[1366, 768], [390, 844]], enAz: 30 });
    await p.context().close();
  }
});

// ================= §4 madde 1 — 2.5.5'İN YAZDIĞI AYARLAR =================
// Biçimler çalışan 2.5.5'ten (v2.5.5, 829b13f76) okundu: ayar orada ekrandan / API'den değiştirildi, settings satırları ve tarayıcı deposu olduğu gibi alındı (kullanıcı kimliği hariç).
adim("ayar", "2.5.5'ten kalan kişisel ayarlar aynen uygulanır: kolon sırası / genişliği / gizli kolon, adlar, küçük kutular, sık görünüm, son sekme", async () => {
  const kim = taban.admin;
  const yaz = (key, value) => server.app.store.setSetting(key, JSON.stringify(value));
  const once = Object.fromEntries(["dataset.columns.layout", "ui.columns", "ui.labels"].map(key => [key, server.app.store.setting(key, "")]));
  yaz("dataset.columns.layout", { Siparişler: { added: [{ name: "Kapı Kodu", after: "Müşteri", by: kim, at: "2026-12-26T16:28:49.733Z" }], hidden: { İlçe: { by: kim, at: "2026-12-26T16:28:49.721Z", filled: 26, added: false } }, order: ["Sipariş No", "Durum", "Müşteri", "Kapı Kodu", "Kalan", "Toplam", "Ödenen", "Telefon", "Ürün", "İlçe", "Teslim Tarihi", "Açıklama"] } });
  yaz("ui.columns", { Ürün: "Mobilya Türü" });
  yaz("ui.labels", { "page.title": "2026 Siparişleri", "categories.title": "Bölümler", "table.subtitle": "Her sabah güncellenir", "brand.subtitle": "Mobilya Atölyesi", "side.title": "Günlük İşler", "side.plans": "Taksitli Satışlar" });
  const yerel = { "hof.colw": '{"sekme:dataset://ofis|Siparişler":{"Müşteri":161,"Durum":135}}', "hof.density": "dense", [`hof.pulse.collapsed.${kim}`]: "1", "hof.documents.columns": "4", "hof-free-wide": "1" };
  const p = await ac({ depo: [yerel, { "hof-tab": "Teklifler" }] });
  esit(await p.evaluate(() => window.HOF.activeTab()), "Teklifler", "son açılan sekme");
  await sekmeAc("Siparişler", p);
  await p.waitForFunction(() => document.querySelector(".dynamic-table thead").textContent.includes("Kapı Kodu"));
  esit(await p.$$eval(".dynamic-table thead th", nodes => nodes.map(node => node.textContent.trim())), ["Sipariş No", "Durum", "Müşteri", "Kapı Kodu", "Kalan", "Toplam", "Ödenen", "Telefon", "Mobilya Türü", "Teslim Tarihi", "Açıklama"], "kolon sırası, gizli kolon (İlçe), eklenen kolon, değiştirilmiş kolon adı");
  const en = ad => p.$$eval(".dynamic-table thead th", (nodes, name) => Math.round(nodes.find(node => node.textContent.trim() === name).getBoundingClientRect().width), ad);
  esit([await en("Müşteri"), await en("Durum")], [161, 135], "elle verilmiş kolon genişlikleri (px)");
  ok(await p.evaluate(() => document.body.classList.contains("hof-dense")), "sık görünüm");
  ok(!(await gor("#hof-pulse .hof-pulse-tile", p)).sayi && (await gor(".hof-pulse-mini", p)).sayi === 1, "kutular küçük gelir");
  await sec(K1, p);
  esit(await metinler(".dynamic-detail-grid .detail-label", p), ["Sipariş No", "Durum", "Müşteri", "Kapı Kodu", "Kalan", "Toplam", "Ödenen", "Telefon", "Mobilya Türü", "Teslim Tarihi", "Açıklama"], "kart alanları tablonun görünen kolonlarıyla aynı sırada");
  esit([await metin(".hof-pages-open", p), await metin(".category-heading", p), await metin(".panel-meta", p), await metin(".sidebar .brand-subtitle", p), (await metin(".hof-sidecard-label", p))?.toLocaleLowerCase("tr-TR"), await metin('#hof-sidecard [data-action="plans"] .hof-side-text', p)], ["2026 Siparişleri", "Bölümler", "Her sabah güncellenir", "Mobilya Atölyesi", "günlük işler", "Taksitli Satışlar"], "değiştirilmiş başlıklar ve menü adı");
  await acilir("Yan Yana Gör: hatırlanan 4 yan yana", "#hof-documents .hof-doc-gallery-open", "Belgeler (3)", { icinde: '[data-cols="4"][aria-pressed="true"]', p });
  esit(await p.evaluate(list => Object.fromEntries(list.map(key => [key, localStorage.getItem(key)])), Object.keys(yerel)), yerel, "açılış ve gezinti ayarları değiştirmez");
  // Sorumlu kolonunda baş harf renkli dairededir (analiz kolonu yalnız "kind" ile sorumlu diye bildirse de).
  const daire = await p.evaluate(() => {
    const analiz = window.HOF.insight();
    const heads = [...document.querySelectorAll(".dynamic-table thead th")];
    const sira = heads.findIndex((th, index) => !th.dataset.decor && /^\p{L}/u.test(document.querySelector(".dynamic-table tbody tr").cells[index].textContent));
    const kolon = analiz.columns.find(item => item.column === window.HOF.columnOf(heads[sira]));
    const eski = kolon.kind;
    const oku = () => {
      const cell = document.querySelector(".dynamic-table tbody tr").cells[sira], css = getComputedStyle(cell, "::before");
      return [cell.dataset.decor || "", cell.dataset.initials || "", css.borderRadius, css.backgroundColor !== "rgba(0, 0, 0, 0)"].join(" ");
    };
    kolon.kind = "responsible";
    window.HOF.emit("insight", analiz);
    const sorumlu = oku();
    kolon.kind = eski;
    window.HOF.emit("insight", analiz);
    return { kolon: kolon.column, sorumlu, geri: oku().split(" ")[0] };
  });
  ok(/^person \p{Lu}{1,2} 50% true$/u.test(daire.sorumlu) && !daire.geri, `Sorumlu kolonunda baş harf renkli dairede (${JSON.stringify(daire)})`);
  // İkinci Göz B2: Durum ilk kolondayken Veri Sağlığı noktası durum hapını bozmaz, ikisi de görünür (yalnız çizim; satırlar elle dizilir).
  const uyari = await p.evaluate(() => {
    const table = document.querySelector(".dynamic-table");
    const at = [...table.tHead.rows[0].cells].findIndex(cell => cell.textContent.trim() === "Durum");
    const [once, sonra] = [table.tBodies[0].rows[1], table.tBodies[0].rows[2]];
    for (const row of [once, sonra]) row.prepend(row.cells[at]);
    once.classList.remove("hof-row-check");
    sonra.classList.add("hof-row-check");
    const hap = row => { const css = getComputedStyle(row.cells[0], "::before"); return [css.height, css.marginTop, css.transform, css.boxShadow, css.left].join(" "); };
    const nokta = getComputedStyle(sonra.cells[0], "::after");
    return { hap: [hap(once), hap(sonra)], nokta: [nokta.content, nokta.width, nokta.backgroundColor], pill: sonra.cells[0].dataset.decor };
  });
  ok(uyari.pill === "pill" && uyari.hap[0] === uyari.hap[1] && uyari.nokta[0] === '""' && uyari.nokta[1] === "7px", `Durum ilk kolonda: uyarı noktası ve durum hapı birlikte (${JSON.stringify(uyari)})`);
  // Dar kontrol 1: kişi ve kategori ilk kolondayken baş harf adın üstüne binmez, kategorinin rengi uyarı noktasıyla kaybolmaz.
  const ilk = await p.evaluate(() => {
    const table = document.querySelector(".dynamic-table");
    const olc = kind => {
      const row = [...table.tBodies[0].rows].find(item => item.querySelector('td[data-decor="dot"][data-tone]'));
      if (!row) return null;
      row.prepend(row.querySelector('td[data-decor="dot"][data-tone]'));
      const cell = row.cells[0], bas = getComputedStyle(cell, "::before");
      if (kind === "person") Object.assign(cell.dataset, { decor: "person", initials: "AY" }); // bu sekmede kişi kolonu yok; hof-chips.js'in yazdığı öznitelikler
      row.classList.remove("hof-row-check");
      const renk = bas.backgroundColor;
      row.classList.add("hof-row-check");
      return { pay: parseFloat(getComputedStyle(cell).paddingLeft) - parseFloat(bas.left || 0) - parseFloat(bas.width), renk: renk === getComputedStyle(cell, "::before").backgroundColor, nokta: getComputedStyle(cell, "::after").width };
    };
    const kategori = olc("dot");
    return { kategori, kisi: olc("person") };
  });
  ok(ilk.kisi?.pay >= 4 && ilk.kisi.nokta === "7px", `kişi ilk kolonda: baş harf adın üstüne binmez (${JSON.stringify(ilk.kisi)})`);
  ok(ilk.kategori?.renk && ilk.kategori.nokta === "7px", `kategori ilk kolonda: rengi ve uyarı noktası birlikte (${JSON.stringify(ilk.kategori)})`);
  await shot("ayar", p);
  await p.context().close();
  for (const [key, value] of Object.entries(once)) server.app.store.setSetting(key, value);
});

adim("eski", "T1: hof-home.js ya da hof-home.css gelmezse 2.5.5'in ekranı bütün çalışır", async () => {
  for (const dosya of ["hof-home.js", "hof-home.css"]) {
    const p = await ac({ rota: q => q.route(`**/${dosya}*`, route => route.abort()) });
    esit(await p.evaluate(() => [Boolean(window.HOF.home), document.documentElement.classList.contains("hof-home"), document.querySelectorAll(".hof-home-top, .hof-home-side-tabs, .hof-pages-open, .hof-new").length]), [false, false, 0], `${dosya} yok: yeni ekranın hiçbir parçası yok`);
    await yerinde("menü, Ayarlar ve kullanıcı kalemleri", "#hof-sidecard .hof-side-item, #hof-side-settings, #hof-sidecard .hof-user [data-action], #hof-sidecard .hof-user a", 18, p);
    await yerinde("beş kutu, Rapor Al, küçült", "#hof-pulse .hof-pulse-tile, #hof-pulse [data-pulse]", 7, p);
    await yerinde("Sayfalar şeridi", "#hof-pages .hof-page-pick, #hof-pages [data-add]", 2, p);
    await yerinde("takvim, özetler", ".hof-payment-promises-heading, #hof-summary [data-kpi]", 3, p);
    await acilir("Menü › Cari", '#hof-sidecard [data-action="accounts"]', "Cari", { p });
    await acilir("Rapor Al", '#hof-pulse [data-pulse="report"]', "Raporlar", { p });
    await sec(K1, p);
    await yerinde("kart düğmeleri", ".hof-case-actions button", 6, p);
    esit(await p.$$eval(".dynamic-table tbody tr", rows => rows.length), 20, "tablo");
    await p.context().close();
  }
});

adim("seritler", "§3b Yenile şeridi, arşiv yılı", async () => {
  await page.evaluate(() => window.HOF.emit("live:hello", { version: "99.0.0" }));
  await olur("yeni sürüm şeridi", "", "#hof-reload-banner button");
  await yerinde("Yenile düğmesi", "#hof-reload-banner button");
  await yerinde("şerit varken üst satır ve + Yeni Kayıt", ".hof-new-toggle, .top-actions .icon-button, #hof-toolbar-new", 3);
  await Promise.all([page.waitForEvent("load"), page.click("#hof-reload-banner button")]);
  await page.waitForSelector(".dynamic-table tbody tr");
  await hazir(page);
  ok(!(await page.$("#hof-reload-banner")), "Yenile sayfayı yeniler");

  // Veri, programın yeni sürümünün düzeninde: alttaki şerit. Sunucunun 409 SCHEMA_AHEAD yanıtında yayılan olay elle yayılır (gerçeği ikinci bir program sürümü ister).
  const s = await ac({ w: 1366, h: 768 });
  await s.evaluate(() => window.HOF.emit("schema-ahead", { message: "Veriler programın daha yeni bir sürümüyle açılmış." }));
  await olur("veri düzeni uyarısı", "", "#hof-schema-bar", { p: s });
  await bek(400, s);
  ok(await s.evaluate(() => document.querySelector(".cases-panel").getBoundingClientRect().bottom <= document.querySelector("#hof-schema-bar").getBoundingClientRect().top + 1), "veri düzeni şeridi tablonun altını örtmez");
  await yerinde("şerit varken sayfa düğmeleri", "#hof-pager button", 3, s);
  await s.context().close();

  await makeArchive(server.app, "sirket-001", { year: "2025" });
  // Bugünün kritik stok bildirimi görülmüş sayılır: görülmemişse program arşivde de yazmayı dener, 403 alır ve "Arşiv Yalnız Görüntülenir" kendiliğinden açılır (2.5.5'te de böyle; rapor).
  const p = await ac({ adres: "/?arsiv=2025&sirket=sirket-001", depo: [{ "hof.stock.alerted": "2026-12-28" }, {}] });
  ok(/2025 Arşivi — Yalnız Görüntüleme.*001 · Şirket 1.*Son İşlem Tarihi 31\.12\.2025/.test(await metin("#hof-archive-bar", p)), "arşiv şeridi: yıl, şirket, kesim");
  await yerinde("Devir Raporu, Çalışma Yılına Dön", "#hof-archive-bar :is(a, button)", 2, p);
  await p.click(".hof-pages-open");
  ok(!(await gor("#hof-pages-box [data-add]", p)).sayi, "arşivde + Sayfa yok");
  await p.keyboard.press("Escape");
  await boylar("arşiv", p, { boylar: [[1366, 768], [1280, 600], [768, 1024]] });
  await olur("Çalışma Yılına Dön", "#hof-archive-bar [data-working-year]", () => !location.search && !document.querySelector("#hof-archive-bar") && Boolean(document.querySelector(".dynamic-table tbody tr")), { p });
  await p.context().close();
});

adim("sirket", "§3b İki şirketli ofis: liste, geçiş ve dönüş", async () => {
  await must("ikinci şirket", api.post("/api/companies", { name: "İkinci Ofis", select: false }));
  // Şirket uyarısı: iki şirket aynı veri dosyasını gösterirse çıkar; bu bozuk kurulum arayüzden yapılamadığı için yalnız sunucu yanıtındaki "conflicts" listesi doldurulur.
  const u = await ac({
    w: 1366,
    h: 768,
    rota: q =>
      q.route("**/api/companies*", async route => {
        const response = await route.fetch();
        const json = await response.json();
        const veri = json.data ?? json;
        if (veri.companies) veri.conflicts = [{ companies: veri.companies.map(({ id, label, name }) => ({ id, label: label || name })) }];
        await route.fulfill({ response, json });
      }),
  });
  await olur("şirket uyarısı şirket seçicinin altında", "", () => /İkinci Ofis ile aynı veri dosyasını kullanıyor/.test(document.querySelector("#hof-company-warn")?.innerText || ""), { p: u });
  await yerinde("Şirketler'de Ayır", "#hof-company-warn a", 1, u);
  await boylar("şirket uyarısı", u, { boylar: [[1366, 768], [1280, 600], [390, 844]] });
  await shot("sirket-uyari", u);
  await u.context().close();
  await page.reload();
  await page.waitForSelector(".dynamic-table tbody tr");
  await hazir(page);
  await page.click("#hof-company .hof-session-current");
  await olur("listede iki şirket", "", () => document.querySelectorAll("#hof-company-menu [data-pick]").length === 2);
  ok(!(await gor("#hof-company-menu [data-new]")).sayi, "sınırda + Yeni Şirket görünmez");
  await Promise.all([page.waitForEvent("load"), page.click('#hof-company-menu [data-pick]:has-text("İkinci Ofis")')]);
  await olur("002 açılır: boş ofis, Başlarken önde", "", () => /002 · İkinci Ofis/.test(document.querySelector("#hof-company")?.innerText || "") && document.documentElement.dataset.hofSide === "start");
  await hazir(page);
  await yerinde("Excel yokken yükleme kartı", "#hof-start .hof-drop");
  await page.click("#hof-company .hof-session-current");
  await Promise.all([page.waitForEvent("load"), page.click('#hof-company-menu [data-pick]:has-text("Şirket 1")')]);
  await page.waitForSelector(".dynamic-table tbody tr");
  await hazir(page);
  esit([await yan(), await page.$$eval(".dynamic-table tbody tr", rows => rows.length)], ["card", 20], "001'e dönüş: tablo ve Kart Özeti");
});

adim("bagli", "§3b Bağlı Google tablosunda silinen kayıt; ikinci sayfaya geçiş", async () => {
  const tablo = rows => ["Dosya No,Ad,Tutar", ...rows].join("\n");
  csv = tablo(["A-1,Ali,100", "A-2,Veli,200", "A-3,Can,300"]);
  const sahne = await must("bağlı tablo", api.post(`${W}/dataset/stage`, { kind: "sheets", url: "https://docs.google.com/spreadsheets/d/BAGLI/edit" }));
  await must("bağlı tablo kaydı", api.post(`${W}/dataset/commit`, { stageId: sahne.stageId, mode: "session", name: "Bağlı Tablo", confirm: true, link: true }));
  csv = tablo(["A-1,Ali,100", "A-3,Can,300"]);
  await must("eşitle", api.post(`${W}/dataset/sync`));
  await page.reload();
  await page.waitForSelector(".hof-row-missing");
  await hazir(page);
  await page.click(".hof-row-missing td:nth-child(2)");
  await olur("“bağlı Google Sheets'te artık yok” notu", "", "#hof-missing-note");
  await yerinde("not", "#hof-missing-note");
  await page.click(".hof-pages-open");
  esit(await metinler("#hof-pages-box .hof-page-pick b"), ["Siparis Defteri.xlsx", "Bağlı Tablo"], "iki sayfa kutuda");
  await yerinde("etkin olmayan sayfada sil", "#hof-pages-box .hof-page [data-remove-page]");
  await olur("sayfa seçilir → tablosu gelir", "#hof-pages-box .hof-page-pick >> nth=0", () => document.querySelectorAll(".dynamic-table tbody tr").length === 20 && window.HOF.activeTab() === "Siparişler");
  esit(await metin(".hof-pages-open"), "Siparis Defteri", "seçicinin yazısı");
});

adim("ilk", "Excel yüklenmemiş ofis: Başlarken, lisans şeridi, ekrandan ilk yükleme ve sektör önerisi", async () => {
  const yeni = await startTestServer({ now: NOW });
  const p = await ac({ base: yeni.base, app: yeni.app, bekle: "#hof-start .hof-drop", lisans: true, w: 1366, h: 768 });
  await kapat(p);
  esit([await yan(p), await metin(".hof-home-empty-head", p)], ["start", "Çalışma Tablosu Henüz Sayfa Yok"], "Başlarken önde; tablonun yerinde boş başlık");
  await yerinde("Başlarken: beş adım", "[data-home-panel=start] [data-gs]", 5, p);
  await yerinde("menü kalemleri", MENU_DUGME, 14, p);
  await yerinde("lisans şeridi (altta)", ".hof-license-bar", 1, p);
  ok(await p.evaluate(() => document.querySelector(".cases-panel").getBoundingClientRect().bottom <= document.querySelector(".hof-license-bar").getBoundingClientRect().top + 1), "lisans şeridi tablonun altını örtmez");
  await boylar("Excel'siz", p, { enAz: 25 });
  await olur("lisans şeridini gizle", ".hof-license-bar [data-license-hide], .hof-license-bar [data-license-close], .hof-license-bar button[aria-label]", () => !document.querySelector(".hof-license-bar")?.getClientRects().length, { p });
  await p.setInputFiles("#hof-start .hof-drop input[type=file]", path.join(gecici, "disari.xlsx"));
  await p.locator(`${UST} [data-mode="replace"]`).waitFor();
  await Promise.all([p.waitForEvent("load"), p.click(`${UST} [data-mode="replace"]`)]);
  await p.waitForSelector(".dynamic-table tbody tr", { timeout: 20000 });
  await olur("ilk yüklemeden sonra çözümleme ve sektör önerisi", "", ".hof-analysis-result .hof-sector-card", { p, once: () => p.locator(".hof-analysis-result .hof-actions button").first().waitFor({ timeout: 20000 }) });
  await bek(500, p); // sonuç yumuşak belirir
  await yerinde("sektör düğmeleri", ".hof-analysis-result .hof-actions button", 2, p);
  await olur("Genel ile devam", ".hof-analysis-result :is([data-general], [data-done])", sel => !document.querySelector(sel), { arg: MODAL, p });
  esit(await p.$$eval(".dynamic-table tbody tr", rows => rows.length), 20, "yüklenen tablo");
  ok((await gor('[data-home-tab="start"]', p)).sayi === 1, "Excel yüklenince Başlarken sekmesi durur");
  await p.click('[data-home-tab="start"]');
  await olur("Gizle → sekme kalkar, Kart Özeti gelir", "[data-home-panel=start] [data-gs-hide]", () => document.querySelector('[data-home-tab="start"]').hidden && document.documentElement.dataset.hofSide === "card", { p });
  await acilir("gizlenince kullanıcı menüsündeki Başlarken yine açar", '#hof-user-menu [data-action="gettingStarted"]', "Başlarken", { once: () => p.click("#hof-sidecard .hof-user-toggle"), p, icinde: "[data-gs-show]" });
  await p.context().close();
  await yeni.close();
});

adim("cikis", "§3 Yönetim ve Çıkış", async () => {
  await page.click("#hof-sidecard .hof-user-toggle");
  await Promise.all([page.waitForEvent("load"), page.click("#hof-user-menu a")]);
  esit(new URL(page.url()).pathname, "/admin.html", "Yönetim → /admin.html");
  await page.goto(`${server.base}/`);
  await page.waitForSelector(".dynamic-table tbody tr");
  await hazir(page);
  await olur("Çıkış → giriş ekranı", '#hof-user-menu [data-action="logout"]', "#hof-auth input[name=password]", { once: () => page.click("#hof-sidecard .hof-user-toggle") });
});

// ================= KOŞU =================
const taban = await veri();
page = await ac();
await sec(K1);
await shot("0-acilis");
const sureler = [];
for (const { id, title, fn } of adimlar) {
  if (YALNIZ.size && !YALNIZ.has(id)) continue;
  console.log(`\n■ ${title}`);
  const t = Date.now();
  try {
    await fn();
  } catch (error) {
    ok(false, `AÇILAMADI: adım yarıda kaldı (${id}) — ${kisa(error)}`);
    for (const context of browser.contexts()) {
      for (const p of context.pages()) await shot(`hata-${id}${context === page.context() ? "" : "-2"}`, p);
      if (context !== page.context()) await context.close();
    }
  }
  await kapat().catch(() => null);
  sureler.push(`${id} ${((Date.now() - t) / 1000).toFixed(1)}`);
}
console.log("\n■ Genel");
esit(sayfaHatalari, [], "sayfa hatası 0");
const cikildi = !YALNIZ.size || YALNIZ.has("cikis");
esit(sunucuHatalari, cikildi ? ["401 GET /api/auth/me"] : [], "reddedilen / düşen istek yok (Çıkış'tan sonraki oturum sorusu dışında)");
console.log(`\nsüre (sn): ${sureler.join(" · ")}`);
console.log(`${kalan.length ? "✗" : "✓"} senaryo-ana-ekran-256: ${gecti} geçti, ${kalan.length} kaldı`);
for (const what of kalan) console.log(`  ✗ ${what}`);
await browser.close();
await server.close();
rmSync(gecici, { recursive: true, force: true });
process.exit(kalan.length ? 1 : 0);
