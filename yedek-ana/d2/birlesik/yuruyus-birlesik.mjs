// 2.5.2 ana oturum — BİRLEŞİK AĞAÇ EKRAN YÜRÜYÜŞÜ (BM-SORU-28 (a): birleşik turun değişen yolları ekrandan, BİR KEZ; anayasa 'kalite çıtası' + şikâyet 1). Depoya girmez (ana yedek dalı).
// Veri programın KENDİ API'siyle kurulur (testlerdeki kurulumun aynısı; K3'te 2.5.1'in GERÇEK koduyla), ekranlar kullanıcı gibi açılır, görüntü + ekrandaki satır + ekranın aldığı sayı yazılır.
// Beklenenler testlerin ELLE yazılmış beklentileri (programdan türetilmedi): her satırda UYUYOR / UYMUYOR.
//   d1  — KDV: Aralık mahsubundan sonra 28.12 satış → Yıl Sonu Devri sihirbazı Ön Denetim'de 'Mahsuptan Sonra Değişen KDV Ayı Var' (dört alan, iç kod yok); Geri Al + yeniden mahsup → Yeniden Denetle → KDV nedeni yok.
//   d2  — (e)-iv: faturaya bağlı, K'de bekleyen POS tahsilatı (banka POS'u, kısmi 500): sihirbaz Ön İzleme → Denetle 'Denetim Tamam'; devirli (takas) ve devirsiz (kilit 31.12) eşte 08.01 POS iadesi 200,
//         20.01'de Açık Faturalar, cari kartı (Bakiye / Gecikmiş), Mutabakat. K1: devirsiz eşte kilitten sonra Mutabakat ('Kilit Günündeki Cari Bakiyeleri' denetimi yok — S-BITIS-1 (5)).
//   d3  — KTA-IADE: K'de açık iade belgeleri devirli = devirsiz Açık Faturalar (satırlar + Açık Alacak / Açık Borç).
//   d4  — KTB: şüpheli alacak devir satırı asıl günüyle yaşlanır: Alacak Yaşlandırma devirli = devirsiz.
//   k2  — S7B1-B = C dosyası (Excel'den ters sıralı kart): kilit 31.12.2025'ten sonra Mutabakat.
//   k34 — S-KTA2-1 = B: 2.5.1'in kilitliyken yazdığı iade (2.5.1 GERÇEK kodu yazar, bu kod okur) → 2.5.1 gibi; bu kodun kilitliyken yazdığı → S-KLDK-2 kuralı. Cari kartı, Açık Faturalar, Taksit listesi.
// Kullanım: ROOT=<kod kökü> OUT=<klasör> TZ=<tz> KIP=<d1,d2s,d2,d3,d4,k2,k34 | hepsi> node yuruyus-birlesik.mjs   (TMPDIR belleğe — sarıcı betik verir)
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const ROOT = path.resolve(process.env.ROOT);
const OUT = path.resolve(process.env.OUT);
fs.mkdirSync(OUT, { recursive: true });
const KIP = (process.env.KIP || "hepsi").split(",").map(s => s.trim());
const kipVar = k => KIP.includes("hepsi") || KIP.includes(k);
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
const B = await imp("test/banka-210-ortak.mjs");
const P = await imp("test/banka-220-pos-ortak.mjs");
const DV = await imp("test/fixtures/devir-d4b2-ortak.mjs");
const H = await imp("test/helpers.mjs");
const SV = await imp("test/guvenilirlik/surumler.mjs");
const { chromium } = createRequire(path.join(ROOT, "package.json"))("playwright");

const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const RC = `${TOP} .hof-rc`;
const log = [];
const say = line => { console.log(line); log.push(line); };
const sonuc = { kod: ROOT, tz: process.env.TZ || "", kip: KIP, ekran: {}, karsilastirma: [] };
let uymayan = 0;
const karsilastir = (ad, gorulen, beklenen) => {
  const ok = JSON.stringify(gorulen) === JSON.stringify(beklenen);
  if (!ok) uymayan += 1;
  sonuc.karsilastirma.push({ ad, ok, gorulen, beklenen });
  say(`${ok ? "UYUYOR " : "UYMUYOR"} · ${ad} · görülen ${JSON.stringify(gorulen)}${ok ? "" : ` · BEKLENEN ${JSON.stringify(beklenen)}`}`);
  return ok;
};
const kapanacak = [];
const izle = side => (kapanacak.push(side), side);
const tl = kurus => `${(kurus / 100).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} TL`;

let browser;
let sayfaNo = 0;
/** Yeni tarayıcı bağlamı: sunucunun sahte saati sayfaya kurulur, yönetici girer. */
async function sayfaAc(side, ad) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "tr-TR" });
  await context.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" }))));
  const page = await context.newPage();
  page.setDefaultTimeout(30000);
  const hatalar = [];
  page.on("pageerror", error => hatalar.push(error.message));
  await H.installPageClock(page, side.server.clock);
  const base = side.server.base;
  await page.goto(`${base}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", H.ADMIN_PASSWORD);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
  const goruntu = async (isim, locator) => {
    sayfaNo += 1;
    const file = path.join(OUT, `${String(sayfaNo).padStart(2, "0")}-${ad}-${isim}.png`);
    if (locator) await page.locator(locator).first().screenshot({ path: file });
    else await page.screenshot({ path: file, fullPage: false });
    return path.basename(file);
  };
  const kapat = async () => {
    if (hatalar.length) say(`  [${ad}] sayfa hataları: ${JSON.stringify(hatalar).slice(0, 600)}`);
    sonuc.ekran[`${ad}|sayfaHatalari`] = hatalar;
    await context.close();
  };
  return { page, base, goruntu, kapat, hatalar };
}
const bekle = (page, ms) => page.waitForTimeout(ms);
async function anaSayfa(s) {
  await s.page.goto(`${s.base}/`, { waitUntil: "load" });
  await s.page.waitForSelector("#hof-sidecard", { timeout: 60000 });
}
const rcSettle = async page => {
  await page.waitForFunction(sel => document.querySelector(`${sel} [data-rc-main]`)?.getAttribute("aria-busy") === "false", RC, { timeout: 60000 });
  await bekle(page, 400);
};
const rcTablo = page => page.evaluate(sel => {
  const box = document.querySelector(`${sel} .hof-rc-table table`);
  if (!box) return null;
  const cells = tr => [...tr.children].map(td => td.textContent.trim());
  return { heads: [...box.querySelectorAll("thead th")].map(th => th.textContent.trim()), rows: [...box.querySelectorAll("tbody tr")].map(cells).filter(row => row.length > 1), foot: [...box.querySelectorAll("tfoot tr")].map(cells) };
}, RC);
/** Rapor Merkezi → Tüm Raporlar → rapor (parametresiz raporlar seçilince ön izlenir; tablo yoksa Ön İzle). */
async function rapor(s, id, isim) {
  const { page } = s;
  await anaSayfa(s);
  await page.click('#hof-sidecard [data-action="analytics"]');
  await page.waitForSelector(`${MODAL} .hof-rep-tab[data-tab="all"]`);
  await page.click(`${MODAL} .hof-rep-tab[data-tab="all"]`);
  await page.waitForSelector(`${RC} [data-report="${id}"]`);
  await page.click(`${RC} [data-report="${id}"]`);
  await page.waitForFunction(([sel, rid]) => document.querySelector(`${sel} [data-report="${rid}"]`)?.classList.contains("is-on"), [RC, id]);
  await rcSettle(page);
  let t = await rcTablo(page);
  if (!t) {
    await page.click(`${RC} [data-rc-run]`);
    await rcSettle(page);
    t = await rcTablo(page);
  }
  const metin = await page.evaluate(sel => (document.querySelector(`${sel} [data-rc-main]`)?.innerText || "").replace(/\n{2,}/g, "\n").slice(0, 2500), RC);
  const resim = await s.goruntu(isim, TOP);
  return { ...t, metin, resim };
}
/** Cari → listedeki satır + cari kartı (ekranın aldığı API yanıtıyla). */
async function cariKarti(s, accId, isim) {
  const { page } = s;
  const yanitlar = [];
  const dinle = async r => {
    if (r.request().method() !== "GET" || new URL(r.url()).pathname !== `/api/workspace/accounts/${accId}`) return;
    try { yanitlar.push(await r.json()); } catch { /* gövde yok */ }
  };
  page.on("response", dinle);
  await anaSayfa(s);
  await page.click('#hof-sidecard [data-action="accounts"]');
  const sel = `.hof-accounts-modal tr[data-account="${accId}"]`;
  await page.waitForSelector(sel, { timeout: 20000 });
  await bekle(page, 600);
  const liste = await page.$eval(sel, tr => [...tr.children].map(td => td.innerText.replace(/\s+/g, " ").trim()));
  const basliklar = await page.evaluate(() => [...(document.querySelector(".hof-accounts-modal table thead tr")?.children || [])].map(th => th.innerText.replace(/\s+/g, " ").trim()));
  await page.click(sel);
  await bekle(page, 1500);
  await page.waitForFunction(n => n > 0, yanitlar.length, { timeout: 1 }).catch(() => {});
  page.off("response", dinle);
  const govde = yanitlar.at(-1) || null;
  const data = govde && "ok" in govde ? govde.data ?? govde : govde;
  if (!govde) say(`  (cari kartı ${accId}: ekranın API yanıtı yakalanmadı — ders 4: 'okunamadı')`);
  const resim = await s.goruntu(isim);
  const metin = await page.$eval(".hof-accounts-modal", el => el.innerText);
  const satirlar = metin.split("\n").map(x => x.trim()).filter(x => /Bakiye|Gecikmiş|Vadesi|Açık|Toplam|Kalan/.test(x)).slice(0, 30);
  for (let i = 0; i < 4 && (await page.$(MODAL)); i += 1) { await page.keyboard.press("Escape"); await bekle(page, 300); }
  return { basliklar, liste, satirlar, api: { bakiye: data?.totals?.balance ?? null, gecikmis: data?.totals?.overdueDebt ?? null }, resim };
}
/** Yönetim → Sistem → Dönem Kilidi ve Mutabakat: ekrandaki Mutabakat cümlesi + sınıfı. */
async function mutabakatEkrani(s, isim) {
  const { page } = s;
  await page.goto(`${s.base}/admin.html#system`, { waitUntil: "load" });
  await page.waitForFunction(() => /^Mutabakat:/.test(document.querySelector("#adm-integrity-status")?.textContent || ""), null, { timeout: 90000 });
  await bekle(page, 500);
  const durum = await page.$eval("#adm-integrity-status", el => ({ metin: el.textContent.trim(), sinif: el.className }));
  const kilit = await page.evaluate(() => (document.querySelector("#adm-period")?.innerText || "").replace(/\s+/g, " ").slice(0, 400));
  await page.locator("#adm-integrity-status").scrollIntoViewIfNeeded();
  const resim = await s.goruntu(isim);
  return { ...durum, kilit, temiz: /denetim tamam/.test(durum.metin) && !/adm-error-text|adm-warn-text/.test(durum.sinif), resim };
}
const mutabakatKodlari = async api => {
  const r = await B.must("Mutabakat", api.get("/api/workspace/ledger/integrity"));
  return { kodlar: (r.checks || []).map(c => c.code), sapma: (r.failures || []).map(f => `${f.code}:${f.count}`) };
};
/** Yıl Sonu Devri sihirbazı: Başlat → İleri → Ön Denetim (nedenler ekrandan). */
async function onDenetim(s, isim) {
  const { page } = s;
  await page.goto(`${s.base}/admin.html#devir`, { waitUntil: "load" });
  await page.waitForSelector("#adm-devir [data-devir-durum]", { timeout: 60000 });
  await page.click("#adm-devir [data-devir-basla]");
  await page.waitForSelector('#adm-devir [data-devir-sihirbaz][data-adim="1"]');
  await page.click("#adm-devir [data-devir-ileri]");
  await page.waitForSelector("#adm-devir [data-devir-on-denetim]", { timeout: 120000 });
  await page.waitForSelector('#adm-devir [data-devir-nedenler="durdurur"] .hof-devir-sayi', { timeout: 120000 });
  return nedenOku(s, isim);
}
async function nedenOku(s, isim) {
  const { page } = s;
  await bekle(page, 600);
  const sayi = await page.$eval('#adm-devir [data-devir-nedenler="durdurur"] .hof-devir-sayi', el => el.textContent.trim()).catch(() => null);
  const durdurur = await page.$$eval('#adm-devir [data-devir-nedenler="durdurur"] [data-devir-neden]', nodes => nodes.map(node => node.innerText.replace(/\s*\n\s*/g, " | ").trim()));
  const uyarir = await page.$$eval('#adm-devir [data-devir-nedenler="uyarir"] [data-devir-neden]', nodes => nodes.map(node => node.innerText.replace(/\s*\n\s*/g, " | ").trim())).catch(() => []);
  const ileriPasif = await page.isDisabled("#adm-devir [data-devir-ileri]");
  const ileriNeden = await page.$eval("#adm-devir [data-devir-ileri-neden]", el => el.textContent.trim()).catch(() => "");
  const resim = await s.goruntu(isim);
  for (const line of durdurur) say(`  [ekrandaki DURDURUR] ${line.slice(0, 900)}`);
  for (const line of uyarir) say(`  [ekrandaki UYARIR] ${line.slice(0, 500)}`);
  return { sayi, durdurur, uyarir, ileriPasif, ileriNeden, resim };
}

// ───────────────────────── d1 — KDV mahsuptan sonra değişen ay ─────────────────────────
async function d1() {
  say("── d1 KDV: mahsuptan sonra değişen Aralık → sihirbaz Ön Denetim");
  const NOW = { time: "2027-01-05T10:00:00+03:00", fixed: true };
  const side = izle(await B.boot({ now: NOW }));
  const api = side.api;
  const inv = (kind, accountId, issueDate, price, name) => B.must(`${kind} ${issueDate}`, api.post("/api/workspace/invoices", { kind, accountId, number: kind === "purchase" ? `A-${issueDate}` : undefined, issueDate, lines: [{ name, qty: 1, unitPrice: price, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2027-03-31" }, force: true }));
  const m = await B.must("müşteri", api.post("/api/workspace/accounts", { name: "KDV Müşterisi", type: "customer" }));
  const t = await B.must("tedarikçi", api.post("/api/workspace/accounts", { name: "KDV Tedarikçisi", type: "supplier" }));
  await inv("sale", m.id, "2026-11-10", 1000, "Kasım");
  await B.must("Kasım mahsubu", api.post("/api/workspace/tax/vat-offset", { month: "2026-11" }));
  await inv("sale", m.id, "2026-12-10", 500, "Aralık");
  await inv("purchase", t.id, "2026-12-11", 300, "Aralık alış");
  await B.must("Aralık mahsubu", api.post("/api/workspace/tax/vat-offset", { month: "2026-12" }));
  await inv("sale", m.id, "2026-12-28", 100, "Geç");
  const s = await sayfaAc(side, "d1");
  try {
    const ilk = await onDenetim(s, "on-denetim-durdurur");
    sonuc.ekran.d1ilk = ilk;
    const kdv = ilk.durdurur.find(line => line.includes("Mahsuptan Sonra Değişen KDV Ayı Var")) || "";
    karsilastir("d1 Ön Denetim: KDV nedeni ekranda (başlık)", Boolean(kdv), true);
    karsilastir("d1 Ne Oldu cümlesi AYNEN (elle yazılmış beklenti)", kdv.includes("Aralık 2026 KDV mahsubundan sonra bu aya KDV'li kayıt girildi ya da değişti: Hesaplanan KDV 100,00 TL iken 120,00 TL oldu (20,00 TL arttı)"), true);
    karsilastir("d1 Neden Duruyor cümlesi", /mahsuptan sonraki fark yeni yıla geçerse hiçbir mahsupla kapanamaz, bu yüzden devir duruyor/.test(kdv), true);
    karsilastir("d1 dört alan (Ne Oldu / Neden Duruyor / Ne Yapmalı / Nereye)", ["Ne Oldu", "Neden Duruyor", "Ne Yapmalı", "Nereye"].every(k => kdv.includes(k)), true);
    karsilastir("d1 iç kod ekranda yok", /kdv-mahsup-sonrasi-degisti/.test(ilk.durdurur.join(" ")), false);
    karsilastir("d1 İleri pasif", ilk.ileriPasif, true);
    // Kullanıcının yapacağı düzeltme (Ne Yapmalı: Geri Al + yeniden mahsup) — KDV Mahsup ekranı bu turda değişmedi, adım API'den (yazılır).
    const list = await B.must("mahsup listesi", api.get("/api/workspace/tax/vat-offset?month=2026-12"));
    const aralik = (list.offsets || []).find(row => row.month === "2026-12" && row.status === "active");
    karsilastir("d1 Aralık mahsubu 'Mahsuptan Sonra Değişti' (stale)", Boolean(aralik?.stale), true);
    await B.must("Aralık Geri Al", api.post(`/api/workspace/tax/vat-offset/${aralik.id}/reverse`, {}));
    await B.must("Aralık yeniden mahsup", api.post("/api/workspace/tax/vat-offset", { month: "2026-12" }));
    say("  (Geri Al + yeniden mahsup API'den yapıldı — KDV Mahsup ekranı bu turda değişmedi)");
    await s.page.click("#adm-devir [data-devir-yeniden]");
    await s.page.waitForFunction(() => document.querySelector('#adm-devir [data-devir-nedenler="durdurur"] .hof-devir-sayi') && ![...document.querySelectorAll("#adm-devir [data-devir-neden]")].some(n => n.innerText.includes("Mahsuptan Sonra Değişen KDV Ayı Var")), null, { timeout: 120000 })
      .catch(() => say("  (Yeniden Denetle: KDV nedeni 120 sn içinde ekrandan kalkmadı — okunan hâl yazılır)"));
    await bekle(s.page, 1500);
    const ikinci = await nedenOku(s, "yeniden-denetle");
    sonuc.ekran.d1ikinci = ikinci;
    karsilastir("d1 Yeniden Denetle: KDV nedeni kalktı", ikinci.durdurur.some(line => /KDV/.test(line)), false);
    karsilastir("d1 Yeniden Denetle: durduran neden sayısı", ikinci.sayi, "0");
  } finally {
    await s.kapat();
  }
}

// ───────────────────────── d2 — (e)-iv faturaya bağlı bekleyen POS ─────────────────────────
const NOW0 = { time: "2026-12-01T10:00:00+03:00", fixed: true };
const NOW1 = { time: "2027-01-05T10:00:00+03:00", fixed: true };
async function eivKur(tutar) {
  const side = izle(await P.bootBank({ now: NOW0 }));
  const api = side.api;
  const clock = iso => side.server.clock.set(iso);
  const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
  const L = (name, price) => ({ name, qty: 1, unitPrice: price, discountRate: 0, vatRate: 0 });
  const acc = await P.openAcceptanceAccounts(api);
  const pos = await P.openPos(api, P.ziraatPos(acc.ziraat.id));
  const party = (await P.must("cari", api.post("/api/workspace/accounts", { name: "EIV Carisi", type: "customer" }))).id;
  clock("2026-12-15T10:00:00+03:00");
  const f0 = await P.must("F0", api.post("/api/workspace/invoices", { kind: "sale", accountId: party, issueDate: "2026-12-15", lines: [L("Hizmet F0", 100)], payment: { ...pay, dueDate: "2027-01-25" }, force: true }));
  clock("2026-12-30T10:00:00+03:00");
  const f1 = await P.must("F1", api.post("/api/workspace/invoices", { kind: "sale", accountId: party, issueDate: "2026-12-30", lines: [L("Hizmet F1", 800)], payment: { ...pay, dueDate: "2026-12-30" }, force: true }));
  await P.must("F1 POS tahsilatı", api.post(`/api/workspace/accounts/${party}/entries`, { kind: "in", method: "card", amount: String(tutar), date: "2026-12-30", posId: pos.id, note: "POS", invoiceId: f1.id }));
  return { side, ids: { party, f0: f0.id, f1: f1.id, tutar } };
}
async function eivIade(side, ids) {
  side.server.clock.set("2027-01-08T10:00:00+03:00");
  const sale = side.server.app.store.get("SELECT id FROM pos_sales WHERE kind = 'sale' AND gross_minor = ?", Math.round(ids.tutar * 100));
  if (!sale) throw new Error("POS satışı yok");
  const iade = await side.api.post(`${P.BANK}/pos/sales/${sale.id}/refund`, { amount: "200", date: "2027-01-08", note: "POS İadesi" });
  if (iade.status !== 200) throw new Error(`POS iadesi: ${iade.status} ${JSON.stringify(iade.data).slice(0, 300)}`);
  side.server.clock.set("2027-01-20T10:00:00+03:00");
}
async function eivEkran(side, ids, ad) {
  const s = await sayfaAc(side, ad);
  try {
    const af = await rapor(s, "acik-faturalar", "acik-faturalar");
    const kart = await cariKarti(s, ids.party, "cari-karti");
    const mut = await mutabakatEkrani(s, "mutabakat");
    const kod = await mutabakatKodlari(side.api);
    const out = { acikFaturalar: (af.rows || []).map(row => [row[1], row[6]]), bakiye: kart.api.bakiye, gecikmis: kart.api.gecikmis, kartListe: kart.liste, kartBasliklar: kart.basliklar, kartSatirlar: kart.satirlar, mutabakat: mut, mutabakatApi: kod, rapor: { basliklar: af.heads, satirlar: af.rows, alt: af.foot, metin: af.metin } };
    sonuc.ekran[ad] = out;
    say(`  [${ad}] Açık Faturalar ${JSON.stringify(af.rows)} · alt ${JSON.stringify(af.foot)}`);
    say(`  [${ad}] cari listesi ${JSON.stringify(kart.basliklar)} → ${JSON.stringify(kart.liste)} · kart API bakiye ${kart.api.bakiye} gecikmiş ${kart.api.gecikmis} · kart satırları ${JSON.stringify(kart.satirlar).slice(0, 600)}`);
    say(`  [${ad}] Mutabakat ekranı: ${mut.metin.slice(0, 300)} (sınıf '${mut.sinif}') · API denetim kodları ${kod.kodlar.length}, sapma ${JSON.stringify(kod.sapma)}`);
    return out;
  } finally {
    await s.kapat();
  }
}
async function d2s() {
  say("── d2s (e)-iv sihirbaz: Ön Denetim → Seçenekler → Ön İzleme → Denetle (devir öncesi kuru koşu; taban 'Devir Denetimi Tutmadı — invoice:offset' idi)");
  {
    const { side } = await eivKur(500);
    side.server.clock.set(NOW1.time);
    const s = await sayfaAc(side, "d2-sihirbaz");
    try {
      const on = await onDenetim(s, "on-denetim");
      sonuc.ekran.d2onDenetim = on;
      karsilastir("d2 Ön Denetim: durduran neden yok", on.sayi, "0");
      await s.page.click("#adm-devir [data-devir-ileri]");
      await s.page.waitForSelector('#adm-devir [data-devir-sihirbaz][data-adim="3"]');
      karsilastir("d2 Seçenekler: Borç ve Alacakları Aktar seçili gelir", await s.page.isChecked('#adm-devir input[name="devir-option"][value="borc-alacak"]'), true);
      await s.page.click("#adm-devir [data-devir-ileri]");
      await s.page.waitForSelector('#adm-devir [data-devir-sihirbaz][data-adim="4"]');
      await s.page.waitForSelector("#adm-devir [data-devir-rapor]", { timeout: 120000 });
      const rapor4 = await s.page.$$eval("#adm-devir [data-devir-rapor] tbody tr", rows => rows.map(row => [...row.cells].map(cell => cell.innerText.replace(/\s+/g, " ").trim())));
      say(`  [d2-sihirbaz] Devir Raporu ${rapor4.length} satır: ${JSON.stringify(rapor4).slice(0, 900)}`);
      await s.goruntu("on-izleme");
      await s.page.click("#adm-devir [data-devir-dene]");
      await s.page.click(`${TOP} [data-answer="yes"]`);
      await s.page.waitForSelector("#adm-devir [data-devir-dene-sonuc]", { timeout: 180000 });
      const dene = (await s.page.$eval("#adm-devir [data-devir-dene-sonuc]", el => el.innerText)).replace(/\s+/g, " ").trim();
      await s.goruntu("denetle");
      sonuc.ekran.d2denetle = { rapor: rapor4, dene };
      say(`  [d2-sihirbaz] Denetle: ${dene.slice(0, 600)}`);
      karsilastir("d2 Denetle: 'Denetim Tamam' (taban: 'Devir Denetimi Tutmadı')", /Denetim Tamam/.test(dene) && !/Tutmadı/.test(dene), true);
    } finally {
      await s.kapat();
    }
  }
}
async function d2() {
  say("── d2 (e)-iv: faturaya bağlı, K'de bekleyen POS tahsilatı (banka POS'u, kısmi 500, Borç ve Alacakları Aktar) — devirsiz / devirli ekranlar");
  // (b) devirsiz eş: kilit 31.12 (02.01'de) → 08.01 iade → 20.01 ekranlar (K1: kilitten sonra Mutabakat)
  const devirsizKur = await eivKur(500);
  devirsizKur.side.server.clock.set("2027-01-02T09:00:00+03:00");
  await P.must("kilit", devirsizKur.side.api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
  await eivIade(devirsizKur.side, devirsizKur.ids);
  const esi = await eivEkran(devirsizKur.side, devirsizKur.ids, "d2-devirsiz");
  // (c) devirli: programın kendi devri (takas) + yeniden başlatma → 08.01 iade → 20.01 ekranlar
  const devirliKur = await eivKur(500);
  devirliKur.side.server.clock.set(NOW1.time);
  const { job } = await DV.takas(devirliKur.side.api, { company: DV.ROOT, option: "borc-alacak" });
  karsilastir("d2 devir işi 'done'", job.state, "done");
  const yeni = izle(await DV.restart(devirliKur.side, { now: NOW1 }));
  await eivIade(yeni, devirliKur.ids);
  const devirli = await eivEkran(yeni, devirliKur.ids, "d2-devirli");
  // Elle yazılmış beklenti (testteki BEKLENEN[500]) — devirsiz ve devirli ikisi de
  for (const [ad, r] of [["devirsiz", esi], ["devirli", devirli]]) {
    karsilastir(`d2 ${ad}: Açık Faturalar (Fatura No, Kalan)`, r.acikFaturalar, [["FIS2026000000002", "300,00 TL"], ["FIS2026000000001", "100,00 TL"]]);
    karsilastir(`d2 ${ad}: cari kartı bakiye / gecikmiş (API)`, [Number(r.bakiye), Number(r.gecikmis)], [600, 500]);
    karsilastir(`d2 ${ad}: Mutabakat ekranı temiz`, r.mutabakat.temiz, true);
    karsilastir(`d2 ${ad}: Mutabakat API sapma`, r.mutabakatApi.sapma, []);
  }
  karsilastir("d2 devirli = devirsiz (Açık Faturalar ekran satırları; Vade / Gecikme sütunları dahil)", devirli.rapor.satirlar, esi.rapor.satirlar);
  karsilastir("d2 devirli = devirsiz (cari listesi satırı)", devirli.kartListe, esi.kartListe);
  karsilastir("K1 devirsiz eş kilit 31.12'den sonra: 'Kilit Günündeki Cari Bakiyeleri' denetimi YOK", esi.mutabakatApi.kodlar.includes("party:accounts-at-lock"), false);
}

// ───────────────────────── d3 — KTA-IADE: K'de açık iade belgeleri ─────────────────────────
async function d3veri(api) {
  const ids = {};
  const pesin = { cash: [{ amount: 240, method: "cash" }], cheques: [], endorse: [], rest: "none" };
  const open = { cash: [], cheques: [], endorse: [], rest: "open" };
  await B.must("kasa", api.post("/api/workspace/cash/opening", { amount: "5000", date: "2026-01-01" }));
  const cari = async (name, type) => (await B.must(name, api.post("/api/workspace/accounts", { name, type }))).id;
  ids.S1 = await cari("İade Tedarikçisi Bir", "supplier");
  ids.S2 = await cari("İade Tedarikçisi İki", "supplier");
  ids.M = await cari("İade Müşterisi", "customer");
  const belge = (kind, accountId, number) => B.must(kind, api.post("/api/workspace/invoices", { kind, number, accountId, issueDate: "2026-12-06", lines: [{ name: "Parça", qty: 2, unitPrice: 100, discountRate: 0, vatRate: 20 }], payment: pesin, force: true, cashForce: true }));
  const iade = async (kind, original) => {
    const det = await B.must("det", api.get(`/api/workspace/invoices/${original.id}`));
    return B.must("iade", api.post("/api/workspace/invoices", { kind, originalId: original.id, issueDate: "2026-12-16", lines: [{ originLineId: det.lines[0].id, qty: 1 }], payment: open, force: true, cashForce: true }));
  };
  const a1 = await belge("purchase", ids.S1, "ALS-BD-1");
  const a2 = await belge("purchase", ids.S2, "ALS-BD-2");
  const s1 = await belge("sale", ids.M);
  await iade("purchase_return", a1);
  await iade("purchase_return", a2);
  await iade("sale_return", s1);
  await B.must("Aralık KDV mahsubu", api.post("/api/workspace/tax/vat-offset", { month: "2026-12" }));
  return ids;
}
async function d3ekran(side, ids, ad) {
  await B.must("S2 geri ödeme", side.api.post(`/api/workspace/accounts/${ids.S2}/entries`, { kind: "in", amount: "50", date: "2027-01-03", method: "cash", cashForce: true }));
  const s = await sayfaAc(side, ad);
  try {
    const af = await rapor(s, "acik-faturalar", "acik-faturalar");
    const satir = (af.rows || []).map(row => [row[0], row[1], row[2], row[3], row[5], row[6], row[8]].join(" | ")).sort();
    say(`  [${ad}] Açık Faturalar başlık ${JSON.stringify(af.heads)} · satırlar ${JSON.stringify(af.rows)} · alt ${JSON.stringify(af.foot)}`);
    say(`  [${ad}] rapor metni (özet kısmı): ${JSON.stringify(af.metin.split("\n").filter(x => /Açık Alacak|Açık Borç/.test(x)))}`);
    const mut = await mutabakatEkrani(s, "mutabakat");
    sonuc.ekran[ad] = { satir, rapor: af, mutabakat: mut };
    return { satir, ozetMetin: af.metin.split("\n").filter(x => /Açık Alacak|Açık Borç/.test(x)), mutabakat: mut.temiz };
  } finally {
    await s.kapat();
  }
}
async function d3() {
  say("── d3 KTA-IADE: K'de açık iade belgeleri — devirli = devirsiz Açık Faturalar");
  const NOW = DV.NOW;
  const a = izle(await B.boot({ now: NOW }));
  const ia = await d3veri(a.api);
  await B.must("Dönem Kilidi K", a.api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
  const esi = await d3ekran(a, ia, "d3-devirsiz");
  const first = izle(await B.boot({ now: NOW }));
  const ib = await d3veri(first.api);
  const { job } = await DV.takas(first.api, { option: "borc-alacak" });
  karsilastir("d3 devir işi 'done'", job.state, "done");
  const b = izle(await DV.restart(first, { now: NOW }));
  const got = await d3ekran(b, ib, "d3-devirli");
  const BEKLENEN = [
    "16.12.2026 | FIS2026000000002 | Alacak (Alıştan İade) | İade Tedarikçisi Bir | 120,00 TL | 120,00 TL | 1–30 Gün",
    "16.12.2026 | FIS2026000000003 | Alacak (Alıştan İade) | İade Tedarikçisi İki | 120,00 TL | 70,00 TL | 1–30 Gün",
    "16.12.2026 | IAD2026000000001 | Borç (Satıştan İade) | İade Müşterisi | 120,00 TL | 120,00 TL | 1–30 Gün",
  ].sort();
  karsilastir("d3 devirsiz: Açık Faturalar satırları (elle yazılmış)", esi.satir, BEKLENEN);
  karsilastir("d3 devirli: Açık Faturalar satırları (elle yazılmış)", got.satir, BEKLENEN);
  karsilastir("d3 devirli = devirsiz: Açık Alacak / Açık Borç yazısı", got.ozetMetin, esi.ozetMetin);
  karsilastir("d3 Mutabakat ekranı temiz (devirsiz, devirli)", [esi.mutabakat, got.mutabakat], [true, true]);
}

// ───────────────────────── d4 — KTB: şüpheli alacak devir satırı ─────────────────────────
async function d4veri(api) {
  const ids = {};
  const open = { cash: [], cheques: [], endorse: [], rest: "open" };
  const cari = async name => (await B.must(name, api.post("/api/workspace/accounts", { name, type: "customer" }))).id;
  ids.S1 = await cari("Şüpheli Faturasız");
  ids.S2 = await cari("Şüpheli Faturalı");
  await B.must("S1 Borç Yaz", api.post(`/api/workspace/accounts/${ids.S1}/entries`, { kind: "debt", amount: "1000", date: "2026-10-20", note: "Borç Dekontu", similarOk: true }));
  await B.must("S2 satış", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.S2, issueDate: "2026-09-25", lines: [{ name: "Hizmet", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 0 }], payment: { ...open, dueDate: "2026-11-20" }, force: true }));
  await B.must("S1 şüpheli", api.post(`/api/workspace/accounts/${ids.S1}/doubtful`, { amount: "600", date: "2026-12-20", reason: "lawsuit", note: "Dava" }));
  await B.must("S2 şüpheli", api.post(`/api/workspace/accounts/${ids.S2}/doubtful`, { amount: "600", date: "2026-12-15", reason: "lawsuit", note: "Dava" }));
  return ids;
}
async function d4ekran(side, ad) {
  const s = await sayfaAc(side, ad);
  try {
    const ay = await rapor(s, "alacak-yaslandirma", "alacak-yaslandirma");
    say(`  [${ad}] Alacak Yaşlandırma başlık ${JSON.stringify(ay.heads)} · satırlar ${JSON.stringify(ay.rows)} · alt ${JSON.stringify(ay.foot)}`);
    sonuc.ekran[ad] = ay;
    return ay;
  } finally {
    await s.kapat();
  }
}
async function d4() {
  say("── d4 KTB: şüpheli alacak devir satırı asıl günüyle yaşlanır — Alacak Yaşlandırma devirli = devirsiz");
  const NOW = DV.NOW;
  const a = izle(await B.boot({ now: NOW }));
  await d4veri(a.api);
  await B.must("Dönem Kilidi K", a.api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
  const esi = await d4ekran(a, "d4-devirsiz");
  const first = izle(await B.boot({ now: NOW }));
  await d4veri(first.api);
  const { job } = await DV.takas(first.api, { option: "borc-alacak" });
  karsilastir("d4 devir işi 'done'", job.state, "done");
  const b = izle(await DV.restart(first, { now: NOW }));
  const got = await d4ekran(b, "d4-devirli");
  const hucre = (r, name, col) => (r.rows || []).find(row => row[0] === name)?.[(r.heads || []).indexOf(col)] ?? null;
  for (const [ad, r] of [["devirsiz", esi], ["devirli", got]]) {
    karsilastir(`d4 ${ad}: Şüpheli Faturasız 61–90 Gün / 1–30 Gün / Şüpheli`, [hucre(r, "Şüpheli Faturasız", "61–90 Gün"), hucre(r, "Şüpheli Faturasız", "1–30 Gün"), hucre(r, "Şüpheli Faturasız", "Şüpheli Alacak (dilimlere dahil)")], ["1.000,00 TL", "0,00 TL", "600,00 TL"]);
    karsilastir(`d4 ${ad}: Şüpheli Faturalı 31–60 Gün / 1–30 Gün / Şüpheli`, [hucre(r, "Şüpheli Faturalı", "31–60 Gün"), hucre(r, "Şüpheli Faturalı", "1–30 Gün"), hucre(r, "Şüpheli Faturalı", "Şüpheli Alacak (dilimlere dahil)")], ["1.000,00 TL", "0,00 TL", "600,00 TL"]);
  }
  const kes = r => (r.rows || []).map(row => row.filter((_, i) => i !== (r.heads || []).indexOf("Faturasız Alacak (dilimlere dahil)")));
  karsilastir("d4 devirli = devirsiz (bütün satırlar; 'Faturasız Alacak' sütunu hariç — B5 / D5 bilinen sınırı)", kes(got), kes(esi));
}

// ───────────────────────── k2 — S7B1-B = C dosyası: kilitten sonra Mutabakat ─────────────────────────
async function k2() {
  say("── k2 S7B1-B = C: Excel'den ters sıralı kart, kilit 31.12.2025 → Mutabakat");
  const root = fs.mkdtempSync(path.join(process.env.TMPDIR || "/dev/shm", "k2-"));
  const dirs = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups") };
  const planlar = async api => ((await api.get("/api/workspace/plans?status=all")).data?.plans || []).filter(row => ["Ters Kart", "Düz Kart"].includes(row.name));
  let s1 = await B.boot({ ...dirs, now: { time: "2025-11-10T12:00:00+03:00", fixed: true } });
  try {
    await s1.api.post("/api/workspace/bank/setup/dismiss", {});
    const res = await s1.api.post("/api/workspace/plans/import", {
      matrix: [["Ad Soyad", "Toplam", "Taksit Sayısı", "İlk Vade", "Ödenen", "Kayıt Tarihi"], ["Ters Kart", "3000", "6", "15.02.2026", "600", "10.11.2025"], ["Düz Kart", "3000", "6", "15.02.2026", "600", "15.10.2025"]],
      headerAt: 0, roles: { 0: "name", 1: "total", 2: "count", 3: "firstDue", 4: "paid", 5: "registered" }, fileName: "ters.xlsx", linkRecords: false,
    });
    karsilastir("k2 Excel yükleme 200", res.status, 200);
  } finally {
    await s1.server.close();
  }
  s1 = await B.boot({ ...dirs, now: { time: "2026-01-20T12:00:00+03:00", fixed: true } });
  try {
    const plan = (await planlar(s1.api)).find(row => row.name === "Ters Kart");
    const res = await s1.api.put(`/api/workspace/plans/${plan.id}`, { name: plan.name, phone: plan.phone || "", note: plan.note || "", total: String(plan.total ?? "3000"), refNo: plan.refNo || "", registeredOn: "2026-01-15", accountId: plan.accountId || "", groupId: plan.groupId || "", subgroupId: plan.subgroupId || "", caseKey: plan.caseKey || "", caseSource: plan.caseSource || "", caseTitle: plan.caseTitle || "" });
    karsilastir("k2 Ters Kart Kayıt Tarihi → 15.01.2026 (200)", res.status, 200);
  } finally {
    await s1.server.close();
  }
  const side = izle(await B.boot({ ...dirs, now: { time: "2026-11-10T12:00:00+03:00", fixed: true } }));
  const once = await mutabakatKodlari(side.api);
  say(`  [k2] kilitten ÖNCE Mutabakat API sapma ${JSON.stringify(once.sapma)}`);
  await B.must("kilit 31.12.2025", side.api.put("/api/admin/period-lock", { lockedUntil: "2025-12-31", force: true }));
  const sonra = await mutabakatKodlari(side.api);
  const s = await sayfaAc(side, "k2");
  try {
    const mut = await mutabakatEkrani(s, "mutabakat-kilitten-sonra");
    sonuc.ekran.k2 = { once, sonra, mut };
    say(`  [k2] kilitten SONRA Mutabakat ekranı: ${mut.metin.slice(0, 300)} (sınıf '${mut.sinif}') · API sapma ${JSON.stringify(sonra.sapma)}`);
    karsilastir("k2 kilitten sonra Mutabakat ekranı temiz ('Kilit Günündeki Cari Bakiyeleri' 2.5.3'e — S-BITIS-1 (5))", mut.temiz, true);
    karsilastir("k2 kilitten sonra API: 'party:accounts-at-lock' denetimi yok", sonra.kodlar.includes("party:accounts-at-lock"), false);
  } finally {
    await s.kapat();
  }
}

// ───────────────────────── k34 — S-KTA2-1 = B (2.5.1 verisi) ve S-KLDK-2 (bu kodun yazdığı) ─────────────────────────
const D81_NOW = { time: "2027-01-15T10:00:00+03:00" };
const D81_NOW2 = { time: "2027-01-15T11:00:00+03:00" };
const kucuk = () => new Promise(resolve => setTimeout(resolve, 15));
const okOf = async (label, promise) => {
  const res = await promise;
  if (!(res.status >= 200 && res.status < 300)) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
  return res.data;
};
async function d81kur(api, preLock) {
  const ids = {};
  ids.S = (await okOf("cari", api.post("/api/workspace/accounts", { name: "Sevgi Kilitsiz İade", type: "customer", registeredOn: "2026-09-01" }))).id;
  const skf = await okOf("SKF", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.S, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }));
  ids.SKF = skf.id;
  ids.line = skf.lines?.[0]?.id || (await okOf("SKF oku", api.get(`/api/workspace/invoices/${ids.SKF}`))).lines[0].id;
  const ks = await okOf("KS", api.post("/api/workspace/plans", { name: "Sevgi Kilitsiz İade", registeredOn: "2026-12-02", total: "600", accountId: ids.S, mode: "auto", count: "3", firstDue: "2027-02-01", coversBalance: true }));
  ids.KS = ks.id ?? ks.plan?.id;
  await okOf("10.12 tahsilat", api.post(`/api/workspace/accounts/${ids.S}/entries`, { kind: "in", amount: "300", date: "2026-12-10", method: "cash", cashForce: true, similarOk: true, note: "bağsız" }));
  ids.SKF2 = (await okOf("SKF2", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.S, issueDate: "2027-01-05", lines: [{ name: "Hizmet", qty: 1, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }))).id;
  if (preLock) { await kucuk(); await okOf("kilit", api.put("/api/admin/period-lock", { lockedUntil: preLock, force: true })); await kucuk(); }
  await kucuk();
  ids.SI = (await okOf("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: ids.S, originalId: ids.SKF, issueDate: "2027-01-10", lines: [{ originLineId: ids.line, qty: 1 }], payment: {}, force: true }))).id;
  await kucuk();
  return ids;
}
async function k34ekran(side, ids, ad, beklenen) {
  const api = side.api;
  const no = async id => (await okOf("fatura", api.get(`/api/workspace/invoices/${id}`))).number;
  const skfNo = await no(ids.SKF);
  const skf2No = await no(ids.SKF2);
  const s = await sayfaAc(side, ad);
  try {
    const kart = await cariKarti(s, ids.S, "cari-karti");
    const af = await rapor(s, "acik-faturalar", "acik-faturalar");
    const kalan = fno => (af.rows || []).find(row => row[1] === fno)?.[6] ?? "listede yok";
    // Taksit listesi (Taksit Kartları): kartın satırı ekrandan
    await anaSayfa(s);
    await s.page.click('#hof-sidecard [data-action="plans"]');
    await s.page.waitForSelector(".hof-plans-modal", { timeout: 20000 });
    await bekle(s.page, 1500);
    const taksitBaslik = await s.page.evaluate(() => [...(document.querySelector(".hof-plans-modal table thead tr")?.children || [])].map(th => th.innerText.replace(/\s+/g, " ").trim()));
    const taksitSatir = await s.page.evaluate(() => [...document.querySelectorAll(".hof-plans-modal table tbody tr")].map(tr => [...tr.children].map(td => td.innerText.replace(/\s+/g, " ").trim())).filter(row => row.some(cell => cell.includes("Sevgi Kilitsiz İade"))));
    await s.goruntu("taksit-listesi");
    const plan = await okOf("KS", api.get(`/api/workspace/plans/${ids.KS}`));
    const t = plan.totals || plan.plan?.totals || {};
    const out = {
      kartApi: [Number(t.total), Number(t.remaining), Number(t.paid)],
      skf: kalan(skfNo), skf2: kalan(skf2No), gecikmis: kart.api.gecikmis, bakiye: kart.api.bakiye,
      cariListe: kart.liste, cariBasliklar: kart.basliklar, taksitBaslik, taksitSatir, faturaNo: [skfNo, skf2No], acikFaturalar: af.rows,
    };
    sonuc.ekran[ad] = out;
    say(`  [${ad}] cari listesi ${JSON.stringify(kart.basliklar)} → ${JSON.stringify(kart.liste)} · Açık Faturalar ${JSON.stringify(af.rows)} · taksit ${JSON.stringify(taksitBaslik)} → ${JSON.stringify(taksitSatir)}`);
    const tlOrYok = v => (v === 0 ? "listede yok" : tl(v * 100));
    karsilastir(`${ad}: Açık Faturalar SKF / SKF2 Kalan`, [out.skf, out.skf2], [tlOrYok(beklenen.skf / 100), tlOrYok(beklenen.skf2 / 100)]);
    karsilastir(`${ad}: cari kartı gecikmiş / bakiye (API)`, [Number(out.gecikmis), Number(out.bakiye)], [beklenen.gecikmis / 100, beklenen.bakiye / 100]);
    karsilastir(`${ad}: taksit kartı Toplam / Kalan / Ödenen (API)`, out.kartApi, beklenen.kart.map(v => v / 100));
    return out;
  } finally {
    await s.kapat();
  }
}
async function k34() {
  say("── k34 S-KTA2-1 = B (2.5.1'in kilitliyken yazdığı iade) ve S-KLDK-2 = A (bu kodun kilitliyken yazdığı iade)");
  const ESKI_GIBI = { kart: [60000, 30000, 30000], skf: 30000, skf2: 30000, gecikmis: 30000, bakiye: 60000 };
  const KURAL = { kart: [60000, 60000, 0], skf: 60000, skf2: 0, gecikmis: 0, bakiye: 60000 };
  // K3: veri 2.5.1'in GERÇEK koduyla (kilit 31.12 varken iade 10.01), bu kod açar (göç zinciri)
  const root = fs.mkdtempSync(path.join(process.env.TMPDIR || "/dev/shm", "k3-"));
  const dirs = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups") };
  let ids;
  const old = await SV.bootVersion("v2.5.1", { ...dirs, now: D81_NOW, integrityScan: false });
  try {
    say(`  [k3] 2.5.1 kodu: ${old.commit}`);
    const api = await old.login();
    ids = await d81kur(api, "2026-12-31");
  } finally {
    await old.close();
  }
  const k3 = izle(await B.boot({ ...dirs, now: D81_NOW2 }));
  await k34ekran(k3, ids, "k3-v251-verisi", ESKI_GIBI);
  // K4: bu kod yazar (kilit 31.12 varken iade 10.01) → S-KLDK-2 = A kuralı
  const k4 = izle(await B.boot({ now: D81_NOW }));
  const ids4 = await d81kur(k4.api, "2026-12-31");
  await k34ekran(k4, ids4, "k4-yeni-kod", KURAL);
}

const kapat = async side => { try { await side.server?.close?.(); } catch { /* restart ile zaten kapanmış */ } };
browser = await chromium.launch();
const kosu = { d1, d2s, d2, d3, d4, k2, k34 };
const hatalar = [];
try {
  for (const [ad, fn] of Object.entries(kosu)) {
    if (!kipVar(ad)) continue;
    const t0 = Date.now();
    try {
      await fn();
    } catch (error) {
      uymayan += 1;
      hatalar.push({ ad, hata: String(error?.stack || error).slice(0, 1500) });
      say(`HATA · ${ad} · ${String(error?.stack || error).slice(0, 1500)}`);
    }
    say(`   (${ad} ${Math.round((Date.now() - t0) / 1000)} sn)`);
    for (const side of kapanacak.splice(0)) await kapat(side);
  }
} finally {
  await browser.close();
  for (const side of kapanacak.splice(0)) await kapat(side);
  sonuc.hatalar = hatalar;
  sonuc.uymayan = uymayan;
  say(`SONUÇ: ${sonuc.karsilastirma.length} karşılaştırma, ${uymayan} uymayan/hata`);
  fs.writeFileSync(path.join(OUT, "sonuc.json"), JSON.stringify(sonuc, null, 1));
  fs.writeFileSync(path.join(OUT, "gunluk.txt"), log.join("\n") + "\n");
}
process.exit(uymayan ? 1 : 0);
