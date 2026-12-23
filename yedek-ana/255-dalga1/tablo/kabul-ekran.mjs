// 2.5.5 `tablo` — EKRAN, PDF ve EXCEL kabul betiği: Gelir Tablosu, Bilanço, Büyük Defter, Yevmiye süzgeci. Gerçek tıklama ve klavye, sahte saat 31.12.2026.
// Beklenen sayılar elle (dökümleri kabul-gelir / -bilanco / -buyuk-defter.mjs başında): Dönem Net −17,50 (önceki 3.000) · Aktif = Pasif 35.092,50 (30.06: 36.042,50; 31.12.2025: 3.600) ·
//   120 son bakiye 6.210 · 770 Dönem 4.500 · Yevmiye 391 süzgeci 13 satır. Canlı denemede Kasa'dan 100 gider: Kasa 7.150 → 7.050, Aktif 34.992,50.
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { ADMIN_PASSWORD, KOK, SAAT, W, boot, defter, imp, installPageClock, must, pdfText, rapor, satirlar, senaryo, sorgu, tl, tutar, xlsxSheets } from "./kabul-ortak.mjs";
const { chromium } = createRequire(path.join(KOK, "package.json"))("playwright");
const { readZip } = await imp("server/lib/zip.mjs");
const BUGUN_TUTMAZ = Array.from({ length: 36 }, (_, i) => `E${String(i + 1).padStart(2, "0")}`);
const { hucre, bolum, bitir } = defter(BUGUN_TUTMAZ);
const GORUNTU = path.join(process.cwd(), "tmp", "ekran"); mkdirSync(GORUNTU, { recursive: true });
const MODAL = ".hof-modal-backdrop.is-visible", TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`, RC = `${MODAL} .hof-rc`;
const Y26 = { from: "2026-01-01", to: "2026-12-31" };
// LANG: tarih kutusunun bölüm sırası gg.aa.yyyy olsun (senaryo-bkt2 ile aynı).
const browser = await chromium.launch({ env: { ...process.env, LANG: "tr_TR.UTF-8" } }), hatalar = [];
async function giris(server) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "tr-TR" });
  await context.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-toasts,#hof-license-bar,.hof-intro-card{pointer-events:none!important}" }))));
  const page = await context.newPage(); page.setDefaultTimeout(6000);
  page.on("pageerror", e => hatalar.push(e.message));
  page.istekler = []; page.on("request", r => { const u = new URL(r.url()); if (/\/report-center\/[^/]+$/.test(u.pathname) && r.method() === "GET") page.istekler.push(u.pathname.split("/").pop() + u.search); });
  await installPageClock(page, server.clock);
  await page.goto(`${server.base}/`);
  await page.fill("#hof-auth input[name=username]", "admin"); await page.fill("#hof-auth input[name=password]", ADMIN_PASSWORD);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-sidecard", { timeout: 30000 });
  return page;
}
/** Raporlar › Tüm Raporlar. */
async function raporlar(page) {
  await page.click('.hof-side-item[data-action="analytics"]'); await page.waitForSelector(`${MODAL} .hof-rep .hof-rep-tabs`);
  await page.click(`${MODAL} .hof-rep [data-tab="all"]`); await page.waitForSelector(`${RC} .hof-rc-item`);
}
const kapat = async page => { for (let i = 0; i < 6 && (await page.$(MODAL)); i += 1) { await page.keyboard.press("Escape"); await page.waitForTimeout(200); } };
const hazir = page => page.waitForFunction(s => { const m = document.querySelector(`${s} [data-rc-main]`); return m?.getAttribute("aria-busy") === "false" && !/hazırlanıyor/.test(m.querySelector(".hof-empty")?.textContent || ""); }, RC, { timeout: 15000 });
/** Rapor listesinden ADIYLA açar; listede yoksa beklemeden hata. */
async function ac(page, ad) {
  const d = page.locator(`${RC} .hof-rc-item`).filter({ hasText: new RegExp(`^${ad}$`) });
  if (!(await d.count())) throw new Error(`listede yok: ${ad}`);
  await d.first().click(); await hazir(page);
}
const dugme = (page, ad) => page.locator(`${RC} .hof-rep-presets button`).filter({ hasText: new RegExp(`^${ad}$`) });
const bas = async (page, ad) => { if (!(await dugme(page, ad).count())) throw new Error(`düğme yok: ${ad}`); await dugme(page, ad).click(); await hazir(page); };
const onIzle = async page => { await page.locator(`${RC} [data-rc-run]`).click(); await hazir(page); };
const yanik = page => page.$$eval(`${RC} .hof-rep-presets .is-on`, n => n.map(x => x.textContent.trim()).join(",") || "yok");
const metin = (page, s) => page.locator(`${RC} ${s}`).first().innerText({ timeout: 2500 }).then(t => t.replace(/\s+/g, " ").trim(), () => "yok");
/** Ekrandaki tablo: gövde ve alt satırların para hücreleri (kuruş), sırayla. */
const ekranPara = page => page.$$eval(`${RC} .hof-rc-table tbody tr, ${RC} .hof-rc-table tfoot tr`, tr => tr.map(r => [...r.querySelectorAll("td.num")].map(d => d.textContent.trim()))).then(r => r.map(x => x.map(tutar)));
const alt = page => page.$$eval(`${RC} .hof-rc-table tfoot tr`, tr => tr.map(r => [...r.querySelectorAll("td")].map(d => d.textContent.trim()).filter(Boolean).join(" ")).join(" ¦ "));
/** Tarih kutusuna klavyeyle yazar (gün bölümüne tıklanır). */
async function yaz(page, etiket, rakam) {
  const k = page.locator(`${RC} .hof-rc-range label`).filter({ hasText: new RegExp(`^\\s*${etiket}\\s*$`) }).locator("input[type=date]");
  if (!(await k.count())) throw new Error(`kutu yok: ${etiket}`);
  const h = (await k.boundingBox()).height; await k.click({ position: { x: 14, y: h / 2 } });
  if (rakam) await page.keyboard.type(rakam, { delay: 40 }); else await k.fill("");
}
const satirDugmesi = (page, hesap) => page.locator(`${RC} .hof-rc-table tbody tr`).filter({ has: page.locator("td:first-child", { hasText: new RegExp(`^${hesap.replace(".", "\\.")}$`) }) }).first().locator("td.hof-rc-link button");

// ---------- PDF / Excel okuma ----------
const indir = async (api, id, ext, o) => { const r = await api.raw("GET", `${W}/report-center/${id}/${ext}?${sorgu(o)}`); if (r.status !== 200) throw new Error(`${id}.${ext} ${r.status}`); return r.buffer; };
const paraKol = r => r.types.map((t, i) => (t === "money" ? i : -1)).filter(i => i >= 0);
const apiPara = r => [...r.rows, ...r.footers].map(x => paraKol(r).map(i => tutar(x[i])));
const duz = m => m.flat().filter(x => x !== null);
/** PDF'teki tutar dizisi, API'nin tutar dizisini ARDIŞIK içeriyor mu. */
const pdfIcerir = (metinHali, dizi) => { const p = [...metinHali.matchAll(/[-−]?\d{1,3}(?:\.\d{3})*,\d{2} TL/g)].map(m => tutar(m[0])).join("|"); return `|${p}|`.includes(`|${dizi.join("|")}|`); };
const excelSatir = (buf, r) => { const s = Object.values(xlsxSheets(buf))[0], b = s.findIndex(x => r.headers.every((h, i) => (x[i] ?? "") === h)); if (b < 0) throw new Error("Excel başlık satırı yok"); return s.slice(b + 1); };
async function ucCikti(page, api, id, o) {
  const r = await rapor(api, id, o), beklenen = apiPara(r), ek = await ekranPara(page), pdf = pdfText(await indir(api, id, "pdf", o)), xs = excelSatir(await indir(api, id, "xlsx", o), r).slice(0, beklenen.length);
  const x = xs.map(s => paraKol(r).map(i => (typeof s[i] === "number" ? tutar(s[i]) : s[i] === "" || s[i] === undefined ? null : `METİN ${s[i]}`)));
  return `${r.rows.length ? "dolu" : "BOŞ"} · ekran ${JSON.stringify(ek) === JSON.stringify(beklenen) ? "aynı" : "FARKLI"} · PDF ${pdfIcerir(pdf, duz(beklenen)) ? "aynı" : "FARKLI"} · Excel ${JSON.stringify(x) === JSON.stringify(beklenen) ? "aynı" : "FARKLI"}`;
}
/** Excel "Kalem" hücrelerinin girintisi (hücre stili) ve metnin başında boşluk. */
function excelGirinti(buf, adlar) {
  const z = readZip(buf), f = n => z.find(e => e.name === n)?.data.toString("utf8") || "";
  const xf = [...(/<cellXfs[\s\S]*?<\/cellXfs>/.exec(f("xl/styles.xml"))?.[0] || "").matchAll(/<xf [^>]*?(?:\/>|>[\s\S]*?<\/xf>)/g)].map(m => Number(/indent="(\d+)"/.exec(m[0])?.[1] || 0));
  const sh = f("xl/worksheets/sheet1.xml"), ss = [...f("xl/sharedStrings.xml").matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => m[1].replace(/<[^>]+>/g, ""));
  const h = [...sh.matchAll(/<c r="B\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)].map(m => ({ s: Number(/s="(\d+)"/.exec(m[1])?.[1] || 0), t: (/t="s"/.test(m[1]) ? ss[Number(/<v>(\d+)/.exec(m[2])?.[1])] : (m[2] || "").replace(/<[^>]+>/g, "")).replaceAll("&amp;", "&") }));
  return adlar.map(ad => { const c = h.find(x => x.t.trim() === ad); return c ? `${xf[c.s]}${c.t !== c.t.trim() ? "+boşluk" : ""}` : "yok"; }).join(" ");
}
/** PDF'te metin parçalarının x'i: { x, y, t }. */
async function pdfParca(buf) {
  const { inflateSync } = await import("node:zlib"), text = buf.toString("latin1"), obj = new Map([...text.matchAll(/(\d+) 0 obj\n?([\s\S]*?)\nendobj/g)].map(m => [Number(m[1]), m[2]]));
  const ak = b => { const m = /stream\n([\s\S]*?)\nendstream/.exec(b || ""); try { return !m ? "" : /FlateDecode/.test(b) ? inflateSync(Buffer.from(m[1], "latin1")).toString("latin1") : m[1]; } catch { return ""; } };
  const font = new Map(); for (const b of obj.values()) for (const [, ad, no] of (/\/Font << ([^>]*) >>/.exec(b)?.[1] || "").matchAll(/\/(\w+) (\d+) 0 R/g)) { if (font.has(ad)) continue; const c = new Map(); for (const [, g, h] of ak(obj.get(Number(/\/ToUnicode (\d+) 0 R/.exec(obj.get(Number(no)) || "")?.[1]))).matchAll(/<([0-9A-F]{4})> <([0-9A-F]+)>/g)) c.set(g, String.fromCodePoint(...h.match(/.{4}/g).map(p => parseInt(p, 16)))); font.set(ad, c); }
  const out = []; for (const b of obj.values()) if (/\/Length/.test(b) && !/ToUnicode|FontFile|beginbfchar|DCTDecode/.test(b)) for (const m of ak(b).matchAll(/\/(\w+) [\d.]+ Tf 1 0 0 1 ([\d.-]+) ([\d.-]+) Tm <([0-9A-F]*)> Tj/g)) out.push({ f: m[1], x: Number(m[2]), y: Number(m[3]), t: (m[4].match(/.{4}/g) || []).map(g => font.get(m[1])?.get(g) ?? "?").join("") });
  return out;
}

const ctx = await boot({ now: SAAT }), { api } = ctx;
await bolum("ana", async () => {
  await senaryo(api);
  const page = await giris(ctx.server); await raporlar(page);
  const goruntu = ad => page.screenshot({ path: path.join(GORUNTU, `${ad}.png`) }).catch(() => null);
  // --- Değişmeyen komşu: Kasa Hareketleri (ekran = PDF = Excel) ve yazı boyu ölçüsü
  await ac(page, "Kasa Hareketleri"); await bas(page, "Bu Yıl");
  const punto = () => page.$eval(`${RC} .hof-rc-table tbody td`, n => getComputedStyle(n).fontSize), kasaPunto = await punto();
  await hucre("D01", "DEĞİŞMEZ: Kasa Hareketleri ekranı, PDF'i, Excel'i aynı sayılar", "dolu · ekran aynı · PDF aynı · Excel aynı", () => { const id = "kasa-hareketleri"; return ucCikti(page, api, id, Y26); });
  await hucre("D02", "DEĞİŞMEZ: eski raporun dönem düğmeleri", "Bu Ay · Geçen Ay · Son 30 Gün · Bu Yıl · Tüm Zamanlar", () => page.$$eval(`${RC} .hof-rep-presets button`, n => n.map(x => x.textContent.trim()).join(" · ")));
  // --- Gelir Tablosu
  await hucre("E01", "listede Mali Tablolar grubu: iki rapor, hemen ardından Ana Defter", "Mali Tablolar[Gelir Tablosu, Bilanço] → Ana Defter", () => page.$$eval(`${RC} .hof-rc-group`, n => { const g = n.map(x => [x.querySelector("p").lastChild.textContent.trim(), [...x.querySelectorAll("button")].map(b => b.textContent.trim())]); const i = g.findIndex(x => x[0] === "Mali Tablolar"); return i < 0 ? "grup yok" : `${g[i][0]}[${g[i][1].join(", ")}] → ${g[i + 1]?.[0]}`; }));
  await hucre("E02", "Gelir Tablosu ilk açılış: Bu Yıl yanık, alt satır", "Bu Yıl · Dönem Net Kârı (Zararı) ₺3.000,00 -₺17,50", async () => { await ac(page, "Gelir Tablosu"); return `${await yanik(page)} · ${await alt(page)}`; });
  const gt = async () => { if ((await metin(page, ".hof-rc-head h3")) !== "Gelir Tablosu") throw new Error("Gelir Tablosu açık değil"); };
  await hucre("E03", "dönem düğmeleri (Tüm Zamanlar yok)", "Bu Ay · Geçen Ay · Bu Çeyrek · Geçen Çeyrek · Bu Yıl · Geçen Yıl", async () => { await gt(); return page.$$eval(`${RC} .hof-rep-presets button`, n => n.map(x => x.textContent.trim()).join(" · ")); });
  await hucre("E04", "Gelir Tablosu: ekran = PDF = Excel (Excel'de SAYI)", "dolu · ekran aynı · PDF aynı · Excel aynı", async () => { await gt(); await goruntu("gelir"); return ucCikti(page, api, "gelir-tablosu", Y26); });
  await hucre("E05", "ekranda girinti (kalem → hesap → alt, px) ve yazı öbür raporla aynı punto", "18 · 36 · punto aynı · kalem kalın, hesap değil", async () => {
    await gt(); const o = await page.$$eval(`${RC} .hof-rc-table tbody tr`, tr => { const x = r => { const td = r.children[1], g = document.createRange(); g.selectNodeContents(td); return g.getClientRects()[0].left; }, b = r => Number(getComputedStyle(r.children[1]).fontWeight); const [k, h, a] = ["is-kalem", "is-hesap", "is-alt"].map(c => tr.find(r => r.classList.contains(c))); return { h: Math.round(x(h) - x(k)), a: Math.round(x(a) - x(k)), kalin: b(k) >= 600 && b(h) < 600 }; });
    return `${o.h} · ${o.a} · punto ${(await punto()) === kasaPunto ? "aynı" : `FARKLI ${await punto()}/${kasaPunto}`} · ${o.kalin ? "kalem kalın, hesap değil" : "KALINLIK YANLIŞ"}`;
  });
  const uclu = async () => { const s = satirlar(await rapor(api, "gelir-tablosu", Y26)); return [s.find(x => x.kalem === "Faaliyet Giderleri (−)"), s.find(x => x.hesap === "632"), s.find(x => x.hesap === "770.90")].map(x => x.kalem); };
  await hucre("E06", "Excel'de girinti hücre stiliyle (0 / 1 / 2), metne boşluk eklenmez", "0 1 2", async () => excelGirinti(await indir(api, "gelir-tablosu", "xlsx", Y26), await uclu()));
  await hucre("E07", "PDF'te girinti x kaymasıyla (8 / 16 punto)", "8 16", async () => { const p = await pdfParca(await indir(api, "gelir-tablosu", "pdf", Y26)); const [k, h, a] = (await uclu()).map(ad => p.find(x => x.t.length > 5 && ad.startsWith(x.t.trim()))); if (!k || !h || !a) return "satır bulunamadı"; return `${Math.round(h.x - k.x)} ${Math.round(a.x - k.x)}`; });
  await hucre("E08", "dipnotlar üç çıktıda (başlık ekranda; 770.90 tutarı)", "ekran var · PDF var · Excel var", async () => { await gt(); const ara = "Sınıflandırılmamış giderler (2.500,00 TL"; const e = await metin(page, ".hof-rc-dipnot"), p = pdfText(await indir(api, "gelir-tablosu", "pdf", Y26)).replace(/\s+/g, " "), x = JSON.stringify(xlsxSheets(await indir(api, "gelir-tablosu", "xlsx", Y26))); return `ekran ${/Dipnotlar/.test(e) && /Sınıflandırılmamış giderler \([₺2]/.test(e) ? "var" : "yok"} · PDF ${p.includes(ara) ? "var" : "yok"} · Excel ${x.includes(ara) ? "var" : "yok"}`; });
  await hucre("E09", "neden cümlesi üç çıktıda, tablonun üstünde", "ekran var · PDF var · Excel var", async () => { await gt(); const ara = "Satışların Maliyeti Tahminidir"; const e = await metin(page, ".hof-rc-summary.is-kdv-notes"); return `ekran ${e.includes(ara) ? "var" : "yok"} · PDF ${pdfText(await indir(api, "gelir-tablosu", "pdf", Y26)).includes(ara) ? "var" : "yok"} · Excel ${JSON.stringify(xlsxSheets(await indir(api, "gelir-tablosu", "xlsx", Y26))).includes(ara) ? "var" : "yok"}`; });
  await hucre("E10", "Geçen Yıl: cari 3.000, önceki 0", "Geçen Yıl · Dönem Net Kârı (Zararı) ₺0,00 ₺3.000,00", async () => { await gt(); await bas(page, "Geçen Yıl"); return `${await yanik(page)} · ${await alt(page)}`; });
  await hucre("E11", "son dönem hatırlanır (başka rapora gidip dönünce)", "Geçen Yıl", async () => { await gt(); await ac(page, "Kasa Hareketleri"); await ac(page, "Gelir Tablosu"); return yanik(page); });
  const not = () => metin(page, "[data-rc-range-note]");
  await hucre("E12", "iki yıla taşan aralık: istek GİTMEZ, neden yazılır", "0 istek · Gelir Tablosu tek mali yıl içinde hazırlanır; başlangıç ve bitişi aynı yıldan seçin…", async () => { await gt(); await yaz(page, "Başlangıç", "01122025"); await yaz(page, "Bitiş", "31012026"); const n = page.istekler.length; await onIzle(page); return `${page.istekler.length - n} istek · ${await not()}`; }, g => g.startsWith("0 istek · Gelir Tablosu tek mali yıl içinde hazırlanır; başlangıç ve bitişi aynı yıldan seçin"));
  await hucre("E13", "boş kutu: istek GİTMEZ, neden yazılır", "0 istek · Başlangıç ve bitiş tarihini yazın…", async () => { await gt(); await yaz(page, "Başlangıç", ""); const n = page.istekler.length; await onIzle(page); return `${page.istekler.length - n} istek · ${await not()}`; }, g => g.startsWith("0 istek · Başlangıç ve bitiş tarihini yazın"));
  await hucre("E14", "kayıtsız yıl 2024: ipucu; Tüm Zamanları Göster yok", "Bu dönemde deftere geçen kayıt yok. Başka bir dönem seçin.", async () => { await gt(); await yaz(page, "Başlangıç", "01012024"); await yaz(page, "Bitiş", "31122024"); await onIzle(page); return metin(page, ".hof-rc-table .hof-empty"); });
  await hucre("E15", "632 satırının düğmesi: Büyük Defter 770, dönem 2026, Bu Yıl yanık DEĞİL", "Büyük Defter · 770 · yanık yok · ₺4.500,00 Borç", async () => { await gt(); await bas(page, "Bu Yıl"); await satirDugmesi(page, "632").click(); await page.waitForFunction(s => document.querySelector(`${s} .hof-rc-head h3`)?.textContent === "Büyük Defter", RC); await hazir(page); await goruntu("buyuk-defter-770"); return `${await metin(page, ".hof-rc-head h3")} · ${await page.$eval(`${RC} select[data-param="glAccount"]`, n => n.value)} · yanık ${await yanik(page)} · ${(await alt(page)).split("Dönem Sonu Bakiyesi ")[1]}`; });
  // --- Büyük Defter
  const bd = async kod => { if ((await metin(page, ".hof-rc-head h3")) !== "Büyük Defter") throw new Error("Büyük Defter açık değil"); if (kod) { await page.locator(`${RC} select[data-param="glAccount"]`).selectOption(kod); await hazir(page); } };
  await hucre("E16", "bağdan açılış hafızayı değiştirmez: listeden açınca 100, Bu Yıl", "100 · Bu Yıl", async () => { await bd(); await ac(page, "Kasa Hareketleri"); await ac(page, "Büyük Defter"); return `${await page.$eval(`${RC} select[data-param="glAccount"]`, n => n.value)} · ${await yanik(page)}`; });
  await hucre("E17", "120 seçilir: iki alt satır", "Dönem Toplamı ₺11.640,00 ₺9.030,00 ¦ Dönem Sonu Bakiyesi ₺6.210,00 Borç", async () => { await bd("120"); await goruntu("buyuk-defter-120"); return alt(page); });
  await hucre("E18", "Büyük Defter 120: ekran = PDF = Excel (Devreden ve iki alt satır dahil)", "dolu · ekran aynı · PDF aynı · Excel aynı", async () => { await bd("120"); return ucCikti(page, api, "buyuk-defter", { ...Y26, glAccount: "120" }); });
  await hucre("E19", "son seçilen hesap hatırlanır", "120", async () => { await bd(); await ac(page, "Kasa Hareketleri"); await ac(page, "Büyük Defter"); return page.$eval(`${RC} select[data-param="glAccount"]`, n => n.value); });
  await hucre("E20", "Hesap kutusu Cari / dönem denetimleriyle aynı görünüm (yazı ailesi, punto)", "aynı", async () => { await bd(); return page.evaluate(s => { const st = q => { const n = document.querySelector(`${s} ${q}`); if (!n) return "yok"; const c = getComputedStyle(n); return `${c.fontFamily}|${c.fontSize}`; }; const a = st('select[data-param="glAccount"]'), b = st('input[data-param="from"]'); return a === b ? "aynı" : `${a} ≠ ${b}`; }, RC); });
  await hucre("E21", "Kayda Git: satış satırı fatura penceresini açar (8.640)", "Kayda Git · pencere açıldı · 8.640", async () => { await bd("120"); const d = page.locator(`${RC} .hof-rc-table tbody tr`).nth(1).locator("td.hof-rc-link button"); const yazi = (await d.innerText()).trim(), n = await page.locator(MODAL).count(); await d.click(); await page.waitForFunction(([m, k]) => document.querySelectorAll(m).length > k && /8\.640,00/.test([...document.querySelectorAll(m)].at(-1).textContent), [MODAL, n]); await page.keyboard.press("Escape"); await page.waitForFunction(([m, k]) => document.querySelectorAll(m).length === k, [MODAL, n]); return `${yazi} · pencere açıldı · 8.640`; });
  await hucre("E22", "şüpheli satırında düğme yok; Devreden satırında da", "0 · 0", async () => { await bd("120"); const t = page.locator(`${RC} .hof-rc-table tbody tr`); return `${await t.nth(0).locator("button").count()} · ${await t.nth(8).locator("button").count()}`; });
  // --- Yevmiye süzgeci
  await hucre("E23", "Yevmiye: Hesap kutusu Tüm Hesaplar'la açılır; 391 seçilince 13 satır; yeniden açılınca yine Tüm Hesaplar", "Tüm Hesaplar · 13 · Tüm Hesaplar", async () => { await ac(page, "Yevmiye Defteri"); const k = page.locator(`${RC} select[data-param="glAccount"]`); if (!(await k.count())) throw new Error("Hesap kutusu yok"); const sec = () => k.evaluate(n => n.selectedOptions[0].textContent.trim()); const a = await sec(); await k.selectOption("391"); await hazir(page); const n = await page.locator(`${RC} .hof-rc-table tbody tr`).count(); await ac(page, "Kasa Hareketleri"); await ac(page, "Yevmiye Defteri"); return `${a} · ${n} · ${await sec()}`; });
  // --- Bilanço
  const bl = async () => { if ((await metin(page, ".hof-rc-head h3")) !== "Bilanço") throw new Error("Bilanço açık değil"); };
  await hucre("E24", "Bilanço ilk açılış: Bugün yanık, tek kutu Tarih, üç düğme", "Bugün · Tarih · Bugün/Geçen Ay Sonu/Geçen Yıl Sonu", async () => { await ac(page, "Bilanço"); return `${await yanik(page)} · ${await page.$$eval(`${RC} .hof-rc-range label`, n => n.map(x => x.textContent.trim()).join(","))} · ${await page.$$eval(`${RC} .hof-rep-presets button`, n => n.map(x => x.textContent.trim()).join("/"))}`; });
  await hucre("E25", "alt satırlar: önceki / cari", "Aktif Toplamı ₺3.600,00 ₺35.092,50 ¦ Pasif Toplamı ₺3.600,00 ₺35.092,50", async () => { await bl(); await goruntu("bilanco"); return alt(page); });
  await hucre("E26", "Bilanço: ekran = PDF = Excel", "dolu · ekran aynı · PDF aynı · Excel aynı", async () => { await bl(); return ucCikti(page, api, "bilanco", { from: "2026-12-31", to: "2026-12-31" }); });
  await hucre("E27", "geçmiş tarih klavyeyle yazılır: 30.06.2026; 'Başlangıç tarihi…' reddi çıkmaz", "Aktif Toplamı ₺3.600,00 ₺36.042,50 ¦ Pasif Toplamı ₺3.600,00 ₺36.042,50 · yanık yok · not yok", async () => { await bl(); await yaz(page, "Tarih", "30062026"); await onIzle(page); return `${await alt(page)} · yanık ${await yanik(page)} · not ${await not()}`; });
  await hucre("E28", "boş tarih: istek gitmez", "0 istek · Tarihi yazın…", async () => { await bl(); await yaz(page, "Tarih", ""); const n = page.istekler.length; await onIzle(page); return `${page.istekler.length - n} istek · ${await not()}`; }, g => g.startsWith("0 istek · Tarihi yazın"));
  await hucre("E29", "Geçen Yıl Sonu", "Aktif Toplamı ₺0,00 ₺3.600,00 ¦ Pasif Toplamı ₺0,00 ₺3.600,00", async () => { await bl(); await bas(page, "Geçen Yıl Sonu"); return alt(page); });
  await hucre("E30", "kayıtsız gün: ipucu", "Bu tarihte deftere geçen kayıt yok. Başka bir tarih seçin.", async () => { await bl(); await yaz(page, "Tarih", "31122024"); await onIzle(page); return metin(page, ".hof-rc-table .hof-empty"); });
  // Başka oturum Kasa'dan 100 gider yazar: açık tablo kendiliğinden yeniden hesaplanmaz; not çıkar; Ön İzle ile 34.992,50.
  await hucre("E31", "canlı kayıt: yeniden hesap yok, tek not; Ön İzle'den sonra yeni sayı, not kalkar", "0 istek · ₺35.092,50 · 1 not · ₺34.992,50 · 0 not", async () => {
    await bl(); await bas(page, "Bugün"); const son = async () => (await alt(page)).split(" ¦ ")[0].split(" ").at(-1), n = page.istekler.length, N = `${RC} .hof-rc-degisti`;
    for (const t of ["60", "40"]) await must("gider", api.post(`${W}/cash`, { kind: "out", amount: t, description: "Kargo", date: "2026-12-30" }));
    await page.locator(N).filter({ hasText: "Kayıtlar değişti; yeni sayılar için Ön İzle'ye basın." }).first().waitFor(); await page.waitForTimeout(2600); // yenileyicinin en sık aralığı 2 sn: bu sürede istek gitmediği gösterilir
    const a = `${page.istekler.length - n} istek · ${await son()} · ${await page.locator(N).count()} not`; await onIzle(page); return `${a} · ${await son()} · ${await page.locator(N).count()} not`;
  });
  await hucre("E32", "yeni raporlarda sayfa hatası yok", "rapor açık · 0", async () => { await ac(page, "Bilanço"); return `rapor açık · ${hatalar.length ? hatalar.join(" ¦ ") : 0}`; });
  await page.context().close();
});
await ctx.server.close().catch(() => {});
await bolum("defter türü", async () => {
  const c = await boot({ now: SAAT }); await senaryo(c.api, { defterTuru: null });
  const pencere = page => page.locator(TOP).filter({ hasText: "Mali müşavirinizin tuttuğu defter türünü seçin." });
  const p = await giris(c.server); await raporlar(p);
  await hucre("E33", "Seçilmedi: ilk açılışta soru; hiçbir seçenek seçili değil", "pencere · 3 seçenek · seçili yok", async () => { await ac(p, "Gelir Tablosu"); await pencere(p).waitFor(); await p.screenshot({ path: path.join(GORUNTU, "defter-turu.png") }); const t = await pencere(p).innerText() + (await pencere(p).locator("option").allTextContents()).join(" "); const n = ["Bilanço Esası", "İşletme Hesabı Esası", "Serbest Meslek Kazanç Defteri"].filter(x => t.includes(x)).length; const s = await pencere(p).evaluate(m => [...m.querySelectorAll("input[type=radio]:checked")].length + [...m.querySelectorAll("select")].filter(x => x.value).length); return `pencere · ${n} seçenek · seçili ${s || "yok"}`; });
  await hucre("E34", "Vazgeç → tablo 'Bilgi Amaçlı'; yeniden açılışta ve Bilanço'da sorulmaz", "Seçilmedi — Bilgi Amaçlı · 0 pencere · 0 pencere", async () => { if (!(await pencere(p).count())) throw new Error("soru penceresi yok"); await pencere(p).getByRole("button", { name: "Vazgeç" }).click(); await pencere(p).waitFor({ state: "detached" }); const m = /Seçilmedi — Bilgi Amaçlı/.exec(await metin(p, "[data-rc-main]"))?.[0] || "başlık yok"; const o = []; for (const ad of ["Gelir Tablosu", "Bilanço"]) { await ac(p, "Kasa Hareketleri"); await ac(p, ad); await p.waitForTimeout(600); o.push(`${await pencere(p).count()} pencere`); } return `${m} · ${o.join(" · ")}`; });
  await p.context().close();
  const q = await giris(c.server); await raporlar(q); // başka tarayıcı: Vazgeç yalnız o tarayıcı içindi
  await hucre("E35", "başka tarayıcıda Bilanço'da sorulur; Bilanço Esası → Kaydet: ayar yazılır, başlık düzelir", "balance · Bilgi Amaçlı yok", async () => { await ac(q, "Bilanço"); await pencere(q).waitFor(); const s = pencere(q).locator("select"); if (await s.count()) await s.first().selectOption({ label: "Bilanço Esası" }); else await pencere(q).getByText("Bilanço Esası", { exact: true }).click(); await pencere(q).getByRole("button", { name: "Kaydet" }).click(); await q.waitForFunction(k => { const m = document.querySelector(`${k} [data-rc-main]`); return m?.getAttribute("aria-busy") === "false" && !/Bilgi Amaçlı/.test(m.textContent); }, RC); return `${(await must("ayar", c.api.get(`${W}/invoices/settings`))).bookType} · Bilgi Amaçlı yok`; });
  await hucre("E36", "kaydettikten sonra öbür fatura ayarları değişmez, soru yinelenmez", "0 pencere", async () => { if ((await metin(q, ".hof-rc-head h3")) !== "Bilanço") throw new Error("Bilanço açık değil"); await ac(q, "Gelir Tablosu"); await q.waitForTimeout(600); return `${await pencere(q).count()} pencere`; });
  await q.context().close(); await c.server.close().catch(() => {});
});
await browser.close();
process.exit(bitir());
