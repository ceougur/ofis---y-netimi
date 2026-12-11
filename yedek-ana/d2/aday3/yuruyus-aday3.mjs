// 2.5.2 ana oturum — ADAY 3 (f7beac70c) EKRAN YÜRÜYÜŞÜ: yuruyus-ud4586.mjs + UD4586 d / e (S-UD4586-3 = A, S-UD4586-4 = A) için iki durum daha:
//   k2-kaldir — k2 verisi, sonra Dönem Kilidi KALDIRILIR: kart 2.5.1'deki gibi küçülür (KS35-1 = A; S-UD4586-3 = A). ELLE yazılan beklenen (2.5.1 kuralı: iade kartı EN SON
//               taksitten keser): kart 600 / 300 / 300, açık taksit yalnız 01.03 (300), F Kalan 300, D Kalan 1.000, Bakiye 1.300, Gecikmiş 1.000, yaşlandırma 300 / 1.000 / 1.300;
//               iade satırının rozeti BEKLENMEZ (yalnız yazılır) — 2.5.1'in GERÇEK koduyla aynı yürüyüşün 'k2'si (KIP=k2, ROOT=v2.5.1) ayrıca koşulur, rozet ve sayılar onunla karşılaştırılır.
//   k2-yeniden — k2 verisi, kilit kaldırılıp AYNI güne yeniden konur: kart kilitteki hâline döner (S-UD4586-4 = A) → k2'nin beklenenleri AYNEN (açık taksit 01.04, rozet 'Bağlı').
// (aşağısı yuruyus-ud4586.mjs'ten AYNEN)
// 2.5.2 ana oturum — UD #4586 DÜZELTME TURU DAR EKRAN YÜRÜYÜŞÜ (anayasa 'kalite çıtası' + şikâyet 1; BM-UD4586B-AY (3): yan etki — iadenin kendi kartının taksitini kapatışı
// 'Otomatik' yerine 'Bağlı' — ekrandan okunur). Depoya girmez (ana yedek dalı). Veri programın KENDİ API'siyle kurulur (ajanın testindeki kur() ile AYNI çağrılar; test dosyası
// test/ud4586b-iade-kart-252.test.mjs — kurulum aynı, beklentiler aşağıda ELLE yazıldı, programdan türetilmedi).
// Beklenenler (kaynak: kullanıcı kararları S-UD4586-1 = A, S-KS35-2 = A, baş mimar kararı BM-UD4586-AJ-1 = A ve 2.5.1'in GERÇEK kodunun açık kalemleri — iş listesi D BM-UD4586-AJ-R):
//   k2 — F 01.12.2026 900 = kendi kartı 3 × 300 (01.02 / 01.03 / 01.04.2027), 10.12 kart tahsilatı 300, D 01.11.2026 1.000 açık hesap, kilit 31.12, 10.01.2027 F'ye bağlı iade 1 adet (300):
//        kart 900 / 600 / 300 (yalnız 01.04 açık), F Kalan 300, D Kalan 1.000, cari Bakiye 1.300, Gecikmiş Borç 1.000; Alacak Yaşlandırma: Vadesi Gelmemiş 300, 61–90 Gün 1.000, Toplam 1.300.
//   b2 — aynı veri, iade 3 adet (900): kart 900 / 900 / 0, F açık değil, D Kalan 700, Bakiye 700, Gecikmiş 700; Alacak Yaşlandırma Toplam 700.
//   Fatura kartı 'Bu Faturayı Kapatanlar': kapatanların toplamı = faturanın ödeneni (k2 600, b2 900); iadenin satırı 'Bağlı' rozetiyle (karar A: iade faturanın KENDİ kartının taksitini kapatır).
// Kullanım: ROOT=<kod kökü> OUT=<klasör> TZ=<tz> KIP=<k2,b2 | hepsi> node yuruyus-ud4586.mjs   (TMPDIR belleğe — sarıcı betik verir)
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
const H = await imp("test/helpers.mjs");
const { chromium } = createRequire(path.join(ROOT, "package.json"))("playwright");

const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const RC = `${TOP} .hof-rc`;
const NOW = { time: "2027-01-15T10:00:00+03:00", fixed: true };
const CARI = "Kart İade Kilit Aşan";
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
// Ekrandaki para metni → kuruş ("₺1.300,00", "1.300,00 TL", "-300,00 TL"); para yoksa null.
const kurusOf = text => {
  const m = String(text ?? "").replace(/\s+/g, " ").match(/-?\s*₺?\s*-?\d{1,3}(?:\.\d{3})*,\d{2}/);
  if (!m) return null;
  const neg = /-/.test(m[0]);
  const digits = m[0].replace(/[^\d,]/g, "").replace(",", ".");
  return Math.round(Number(digits) * 100) * (neg ? -1 : 1);
};
const kurus = value => Math.round((Number(value) || 0) * 100);
const kapanacak = [];
const izle = side => (kapanacak.push(side), side);

let browser;
let sayfaNo = 0;
/** Yeni tarayıcı bağlamı: sunucunun sahte saati sayfaya kurulur, yönetici girer (yuruyus-birlesik.mjs'teki ile aynı). */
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
  await page.waitForFunction(() => Boolean(window.HOF?.accounts?.open && window.HOF?.invoices?.openDoc && window.HOF?.plans?.open), null, { timeout: 30000 });
  await page.evaluate(() => localStorage.setItem(`hof-notices-off:${window.HOF.user.id}`, "1"));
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
async function kapatModallar(page) {
  for (let i = 0; i < 5 && (await page.$(MODAL)); i += 1) { await page.keyboard.press("Escape"); await bekle(page, 300); }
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
/** Rapor Merkezi → Tüm Raporlar → rapor (yuruyus-birlesik.mjs'teki ile aynı). */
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
  const resim = await s.goruntu(isim, TOP);
  return { ...t, resim };
}
/** Cari → listedeki satır + cari kartı (ekranın aldığı API yanıtıyla; yuruyus-birlesik.mjs'teki ile aynı). */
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
  page.off("response", dinle);
  const govde = yanitlar.at(-1) || null;
  const data = govde && "ok" in govde ? govde.data ?? govde : govde;
  if (!govde) say(`  (cari kartı ${accId}: ekranın API yanıtı yakalanmadı — ders 4: 'okunamadı')`);
  const resim = await s.goruntu(isim);
  const metin = await page.$eval(".hof-accounts-modal", el => el.innerText);
  const satirlar = metin.split("\n").map(x => x.trim()).filter(x => /Bakiye|Gecikmiş|Vadesi|Açık|Toplam|Kalan/.test(x)).slice(0, 30);
  await kapatModallar(page);
  return { basliklar, liste, satirlar, api: { bakiye: data?.totals?.balance ?? null, gecikmis: data?.totals?.overdueDebt ?? null }, resim };
}
/** Fatura kartı: 'Bu Faturayı Kapatanlar' satırları (tarih · ad · tutar · rozet) + kartın üstündeki kalan / durum satırı. */
async function faturaKarti(s, invId, isim) {
  const { page } = s;
  await anaSayfa(s);
  await page.waitForFunction(() => Boolean(window.HOF?.invoices?.openDoc), null, { timeout: 30000 });
  await page.evaluate(id => window.HOF.invoices.openDoc(id), invId);
  await page.waitForSelector(`${TOP} .hof-inv-closers`, { timeout: 30000 });
  await bekle(page, 800);
  const kapatanlar = await page.$$eval(`${TOP} .hof-inv-closers li`, items => items.map(li => ({
    metin: li.innerText.replace(/\s+/g, " ").trim(),
    tutar: (li.querySelector("b")?.textContent || "").trim(),
    rozet: (li.querySelector("em")?.textContent || "").trim(),
  })));
  const kartMetni = await page.$eval(TOP, el => el.innerText);
  const kalanSatiri = kartMetni.split("\n").map(x => x.trim()).filter(x => /^(Açık:|Kapandı|Ödendi|Taksitli|Kalan)|Mahsup edilmemiş/.test(x)).slice(0, 6);
  await page.locator(`${TOP} .hof-inv-closers`).scrollIntoViewIfNeeded();
  const resim = await s.goruntu(isim);
  await kapatModallar(page);
  return { kapatanlar, kalanSatiri, resim };
}
/** Taksit kartı: taksit tablosu (No / Vade / Tutar / … ) ekrandan; Toplam / Ödenen / Kalan ekranın kartı açarken aldığı API yanıtından. */
async function taksitKarti(s, planId, isim) {
  const { page } = s;
  const yanitlar = [];
  const dinle = async r => {
    if (r.request().method() !== "GET" || new URL(r.url()).pathname !== `/api/workspace/plans/${planId}`) return;
    try { yanitlar.push(await r.json()); } catch { /* gövde yok */ }
  };
  page.on("response", dinle);
  await anaSayfa(s);
  await page.evaluate(id => window.HOF.plans.open(id), planId);
  await page.waitForSelector(`${TOP} table.hof-plan-items`, { timeout: 30000 });
  await bekle(page, 1000);
  page.off("response", dinle);
  const baslik = await page.$$eval(`${TOP} table.hof-plan-items thead th`, ths => ths.map(th => th.innerText.replace(/\s+/g, " ").trim()));
  const satirlar = await page.$$eval(`${TOP} table.hof-plan-items tbody tr`, trs => trs.map(tr => [...tr.children].map(td => td.innerText.replace(/\s+/g, " ").trim())));
  const govde = yanitlar.at(-1) || null;
  const data = govde && "ok" in govde ? govde.data ?? govde : govde;
  const totals = data?.totals || data?.plan?.totals || null;
  if (!govde) say(`  (taksit kartı ${planId}: ekranın API yanıtı yakalanmadı — ders 4: 'okunamadı')`);
  const ozetMetni = (await page.$eval(TOP, el => el.innerText)).split("\n").map(x => x.trim()).filter(x => /Toplam|Ödenen|Kalan/.test(x)).slice(0, 10);
  const resim = await s.goruntu(isim);
  await kapatModallar(page);
  return { baslik, satirlar, ozetMetni, api: totals ? [kurus(totals.total), kurus(totals.paid), kurus(totals.remaining)] : null, resim };
}

// ── Kurulum: ajanın testindeki kur() ile AYNI çağrılar (test/ud4586b-iade-kart-252.test.mjs) ──
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const bekleMs = () => new Promise(resolve => setTimeout(resolve, 15));
const okOf = async (label, promise) => {
  const res = await promise;
  if (!(res.status >= 200 && res.status < 300)) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
  return res.data;
};
const lockTo = async (api, day) => {
  await bekleMs();
  await okOf(`kilit ${day || "kaldır"}`, api.put("/api/admin/period-lock", { lockedUntil: day, force: true }));
  await bekleMs();
};
const sale = (api, C, date, amount, qty = 1, name = "Eski Hizmet") =>
  okOf(`fatura ${date}`, api.post("/api/workspace/invoices", { kind: "sale", accountId: C, issueDate: date, lines: [{ name, qty, unitPrice: amount, discountRate: 0, vatRate: 0 }], payment: { ...pay, rest: "open" }, force: true, cashForce: true }));
async function kur(api, { diger = 0, adet = 3 } = {}) {
  const ids = {};
  ids.C = (await okOf("cari", api.post("/api/workspace/accounts", { name: CARI, type: "customer", registeredOn: "2026-10-01" }))).id;
  if (diger) ids.D = (await sale(api, ids.C, "2026-11-01", diger)).id;
  const f = await okOf("taksitli fatura", api.post("/api/workspace/invoices", {
    kind: "sale", accountId: ids.C, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }],
    payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true,
  }));
  ids.F = f.id;
  ids.P = f.planId || f.plan?.id;
  if (!ids.P) throw new Error("faturanın kendi kartı açılmadı");
  ids.line = f.lines?.[0]?.id || (await okOf("fatura", api.get(`/api/workspace/invoices/${ids.F}`))).lines[0].id;
  await okOf("kart tahsilatı", api.post(`/api/workspace/plans/${ids.P}/entries`, { kind: "in", amount: "300", method: "cash", date: "2026-12-10", cashForce: true }));
  await lockTo(api, "2026-12-31");
  ids.R = (await okOf("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: ids.C, originalId: ids.F, issueDate: "2027-01-10", lines: [{ originLineId: ids.line, qty: adet }], payment: {}, force: true }))).id;
  return ids;
}

async function durum(ad, { diger, adet, sonra = "" }, bek) {
  say(`── ${ad}: D ${diger} · iade ${adet} adet (${adet * 300})${sonra ? ` · sonra kilit ${sonra}` : ""}`);
  const side = izle(await B.boot({ now: NOW }));
  const ids = await kur(side.api, { diger, adet });
  if (sonra === "kaldir" || sonra === "yeniden") await lockTo(side.api, "");
  if (sonra === "yeniden") await lockTo(side.api, "2026-12-31");
  const no = async id => (await okOf("fatura no", side.api.get(`/api/workspace/invoices/${id}`))).number;
  const fNo = await no(ids.F);
  const dNo = await no(ids.D);
  const s = await sayfaAc(side, ad);
  try {
    const kart = await cariKarti(s, ids.C, "cari-karti");
    say(`  [${ad}] cari listesi ${JSON.stringify(kart.basliklar)} → ${JSON.stringify(kart.liste)} · kart satırları ${JSON.stringify(kart.satirlar)}`);
    karsilastir(`${ad}: cari kartı Bakiye / Gecikmiş Borç (ekranın aldığı API yanıtı)`, [kurus(kart.api.bakiye), kurus(kart.api.gecikmis)], [bek.bakiye, bek.gecikmis]);

    const fk = await faturaKarti(s, ids.F, "fatura-karti");
    say(`  [${ad}] fatura ${fNo} kapatanlar ${JSON.stringify(fk.kapatanlar)} · kalan satırı ${JSON.stringify(fk.kalanSatiri)}`);
    const toplam = fk.kapatanlar.reduce((sum, k) => sum + (kurusOf(k.tutar) || 0), 0);
    karsilastir(`${ad}: Bu Faturayı Kapatanlar toplamı (= faturanın ödeneni)`, toplam, bek.fOdenen);
    const iadeSatiri = fk.kapatanlar.filter(k => /İade/i.test(k.metin));
    if (bek.rozet === null) say(`  [${ad}] iadenin kapatan satırlarının rozeti (yalnız yazılır — 2.5.1 koşusuyla karşılaştırılır): ${JSON.stringify([...new Set(iadeSatiri.map(k => k.rozet))])}`);
    else karsilastir(`${ad}: iadenin kapatan satırlarının rozeti`, [...new Set(iadeSatiri.map(k => k.rozet))], ["Bağlı"]);
    karsilastir(`${ad}: iadenin kapatan satırlarının toplamı`, iadeSatiri.reduce((sum, k) => sum + (kurusOf(k.tutar) || 0), 0), bek.fOdenen - 30000);

    const tk = await taksitKarti(s, ids.P, "taksit-karti");
    say(`  [${ad}] taksit kartı ${JSON.stringify(tk.baslik)} → ${JSON.stringify(tk.satirlar)} · özet ${JSON.stringify(tk.ozetMetni)}`);
    karsilastir(`${ad}: taksit kartı Toplam / Ödenen / Kalan (ekranın aldığı API yanıtı)`, tk.api, bek.kart);
    const kalanSutun = tk.baslik.findIndex(h => /^Kalan$/i.test(h));
    const vadeSutun = tk.baslik.findIndex(h => /^Vade$/i.test(h));
    const acik = kalanSutun < 0 ? "Kalan sütunu yok" : tk.satirlar.filter(r => (kurusOf(r[kalanSutun]) || 0) > 0).map(r => `${r[vadeSutun]}:${kurusOf(r[kalanSutun])}`);
    karsilastir(`${ad}: taksit tablosunda açık taksitler (Vade:Kalan)`, acik, bek.acikTaksit);

    const af = await rapor(s, "acik-faturalar", "acik-faturalar");
    const heads = af.heads || [];
    const kalanH = heads.findIndex(h => /^Kalan/i.test(h));
    const satir = fno => (af.rows || []).find(row => row.includes(fno));
    const kalanOf = fno => { const r = satir(fno); return r ? kurusOf(r[kalanH]) : "listede yok"; };
    say(`  [${ad}] Açık Faturalar ${JSON.stringify(heads)} → ${JSON.stringify(af.rows)} · alt ${JSON.stringify(af.foot)}`);
    karsilastir(`${ad}: Açık Faturalar F / D Kalan`, [kalanOf(fNo), kalanOf(dNo)], [bek.f, bek.d]);

    const ay = await rapor(s, "alacak-yaslandirma", "alacak-yaslandirma");
    const ayRow = (ay.rows || []).find(row => row.some(c => c.includes(CARI)));
    say(`  [${ad}] Alacak Yaşlandırma ${JSON.stringify(ay.heads)} → ${JSON.stringify(ayRow)} · alt ${JSON.stringify(ay.foot)}`);
    const dilim = ad2 => { const i = (ay.heads || []).findIndex(h => h.replace(/\s+/g, " ").trim() === ad2); return i < 0 || !ayRow ? `sütun/satır yok (${ad2})` : kurusOf(ayRow[i]) ?? 0; };
    karsilastir(`${ad}: Alacak Yaşlandırma Vadesi Gelmemiş / 61–90 Gün / Toplam`, [dilim("Vadesi Gelmemiş"), dilim("61–90 Gün"), dilim("Toplam")], bek.yaslandirma);
    sonuc.ekran[ad] = { ids, fNo, dNo, kart, fk, tk, acikFaturalar: af, yaslandirma: { heads: ay.heads, row: ayRow, foot: ay.foot } };
  } finally {
    await s.kapat();
  }
}

const kosu = {
  k2: () => durum("k2", { diger: 1000, adet: 1 }, { bakiye: 130000, gecikmis: 100000, fOdenen: 60000, kart: [90000, 60000, 30000], acikTaksit: ["01.04.2027:30000"], f: 30000, d: 100000, yaslandirma: [30000, 100000, 130000] }),
  "k2-kaldir": () => durum("k2-kaldir", { diger: 1000, adet: 1, sonra: "kaldir" }, { bakiye: 130000, gecikmis: 100000, fOdenen: 60000, kart: [60000, 30000, 30000], acikTaksit: ["01.03.2027:30000"], f: 30000, d: 100000, yaslandirma: [30000, 100000, 130000], rozet: null }),
  "k2-yeniden": () => durum("k2-yeniden", { diger: 1000, adet: 1, sonra: "yeniden" }, { bakiye: 130000, gecikmis: 100000, fOdenen: 60000, kart: [90000, 60000, 30000], acikTaksit: ["01.04.2027:30000"], f: 30000, d: 100000, yaslandirma: [30000, 100000, 130000] }),
  b2: () => durum("b2", { diger: 1000, adet: 3 }, { bakiye: 70000, gecikmis: 70000, fOdenen: 90000, kart: [90000, 90000, 0], acikTaksit: [], f: "listede yok", d: 70000, yaslandirma: [0, 70000, 70000] }),
};
const kapat = async side => { try { await side.server?.close?.(); } catch { /* zaten kapanmış */ } };
browser = await chromium.launch();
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
