// 2.5.5 onizle — KABUL (gizli; kodu yazan ajan görmez): çizici (client/assets/hof-xslt.js) ↔ bağımsız işleyici (python lxml = libxslt; ajanın testi SaxonJS kullanır). Beklenen sayılar elle.
// Belgeler programın KENDİ API'sinden. Kullanım (255-dalga1'den): KOK=<ağaç> bash kos.sh onizle kabul-onizle.mjs [--bugun]. YAMA=1: ana oturumun çağrı satırı yazıldıysa Önizle düğmesi de denenir (E bölümü).
import { existsSync, mkdirSync, writeFileSync } from "node:fs"; import path from "node:path"; import { spawnSync } from "node:child_process";
import { defter, imp, KOK } from "../gunluk/kabul-ortak.mjs";
const { chromium } = await imp("node_modules/playwright/index.mjs");
const { ADMIN_PASSWORD, installPageClock, startTestServer } = await imp("test/helpers.mjs");
const YAMA = process.env.YAMA === "1";
// Bugün çizici yok: çizimi isteyen her hücre kırmızı; kâhinin kendi hücreleri (K) yeşil.
const BUGUN_TUTMAZ = ["O1a", "O1b", "O1c", "O1d", "O1e", "O2", "O3", "O4a", "O4b", "O4c", "O4d", "O4e", "O4f", "O4g", "O4h", "O4i", "O4j", "O5a", "O5b", "O6", "O7a", "O7b", "O7c", "O7d", "O8a", "O8b", "O8c"];
const D = defter(BUGUN_TUTMAZ), { hucre, bolum } = D;
const T = path.resolve("tmp"); mkdirSync(T, { recursive: true });
const W = "/api/workspace", INV = `${W}/invoices`;
// 1×1 JPEG (logo / kaşe): sunucu JPEG ve boyutunu denetler.
const LOGO = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=";
const vkn = dokuz => { const d = String(dokuz).padStart(9, "0").split("").map(Number); let t = 0; d.forEach((x, i) => { const a = (x + (9 - i)) % 10; let b = (a * 2 ** (9 - i)) % 9; if (a !== 0 && b === 0) b = 9; t += b; }); return `${d.join("")}${(10 - (t % 10)) % 10}`; };
const cizici = path.join(KOK, "client/assets/hof-xslt.js"), VAR = existsSync(cizici);
let no = 0;
const kahin = (xml, xslt) => { const a = path.join(T, `b${++no}`); writeFileSync(`${a}.xml`, xml); writeFileSync(`${a}.xsl`, xslt); const r = spawnSync("python3", ["-I", path.resolve("ciz.py"), `${a}.xml`, `${a}.xsl`], { encoding: "utf8", maxBuffer: 1 << 26 }); if (r.status !== 0) throw new Error(`kâhin: ${r.stderr.slice(-300)}`); return r.stdout; };
const gomulu = xml => { const m = xml.match(/filename="[^"]*\.xslt"[^>]*>([^<]*)</); if (!m) throw new Error("belgede şablon yok"); return Buffer.from(m[1].replace(/\s+/g, ""), "base64").toString("utf8"); };

const browser = await chromium.launch();
const bos = await (await browser.newContext()).newPage(); await bos.goto("about:blank");
const istekler = []; bos.on("request", r => { if (!r.url().startsWith("data:")) istekler.push(r.url()); });
let kutu = 0; bos.on("dialog", d => { kutu += 1; d.dismiss(); });
await bos.evaluate(() => { window.HOF = {}; });
if (VAR) await bos.addScriptTag({ path: cizici });
// TAKLIT=1: çizicinin yerine ikinci bağımsız işleyici (SaxonJS) konur. Amaç betiğin dişi: doğru çizimde O1–O6 yeşil olmalı ve iki işleyici aynı sayfayı vermeli (O7, O8 taklitte anlamsız).
if (process.env.TAKLIT === "1") { const { renderView } = await imp("tools/ebelge/dogrula.mjs"); await bos.exposeFunction("__taklit", (x, y) => renderView(x, y)); await bos.evaluate(() => { window.HOF.xslt = { render: (x, y) => window.__taklit(x, y) }; }); }
/** Çizicinin yanıtı: { html } ya da { hata }; çizici yoksa hata. */
const ciz = (xml, xslt) => bos.evaluate(async ([x, s]) => { const once = document.querySelectorAll("*").length, t = performance.now(); try { const html = await window.HOF.xslt.render(x, s); return { html, ms: Math.round(performance.now() - t), sizan: document.querySelectorAll("*").length - once }; } catch (e) { return { hata: String(e?.message || e) }; } }, [xml, xslt]);
/** İki çizimin öğe ağacı (ad, sınıf, src, alt, style + metin) aynı HTML ayrıştırıcısıyla; boşluk dizisi tek boşluk, &#160; korunur, <meta> sayılmaz. Dönüş: "aynı" ya da ilk fark. */
const karsilastir = (a, b) => bos.evaluate(([x, y]) => {
  const dok = h => { const L = []; const git = n => { for (const c of n.childNodes) { if (c.nodeType === 3) { const t = c.nodeValue.replace(/[ \t\r\n]+/g, " ").replace(/^ | $/g, ""); if (t) L.push(`"${t}"`); } else if (c.nodeType === 1 && c.localName !== "meta") { L.push(`<${c.localName}${["class", "src", "alt", "style", "type"].map(k => (c.hasAttribute(k) ? ` ${k}=${c.getAttribute(k)}` : "")).join("")}>`); git(c); L.push(`</${c.localName}>`); } } }; git(new DOMParser().parseFromString(h, "text/html").documentElement); return L; };
  const A = dok(x), B = dok(y); if (B.length < 60) return `kâhinin çizimi boş (${B.length})`;
  for (let i = 0; i < Math.max(A.length, B.length); i += 1) if (A[i] !== B[i]) return `fark ${i}: çizici ${String(A[i]).slice(0, 90)} · kâhin ${String(B[i]).slice(0, 90)}`;
  return "aynı";
}, [a, b]);
const metin = html => bos.evaluate(h => { const d = new DOMParser().parseFromString(h, "text/html"); d.querySelectorAll("style").forEach(s => s.remove()); const L = []; const git = n => { for (const c of n.childNodes) { if (c.nodeType === 3) L.push(c.nodeValue); else if (c.nodeType === 1) { git(c); L.push(" "); } } }; git(d.body); return L.join("").replace(/\s+/g, " ").trim(); }, html);
const ayni = async (xml, xslt) => { const c = await ciz(xml, xslt); return c.hata ? `çizilemedi: ${c.hata.slice(0, 80)}` : karsilastir(c.html, kahin(xml, xslt)); };

await bolum("O", async tut => {
  const s = await startTestServer({ edocEnabled: true, now: { time: "2026-12-09T10:00:00+03:00", fixed: true } }); tut({ kapat: () => s.close() });
  const c = s.client(), ac = r => (r.data && typeof r.data === "object" && r.data.ok === true && "data" in r.data ? r.data.data : r.data);
  const ok = async (ad, istek) => { const r = await istek; if (r.status !== 200) throw new Error(`${ad}: ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`); return ac(r); };
  if ((await c.login("admin", ADMIN_PASSWORD)).status !== 200) throw new Error("giriş");
  const NOT = "Ödemeyi IBAN'a yapınız & fatura no yazınız. <script>alert(1)</script>";
  await ok("ayar", c.put(`${INV}/settings`, { seller: { name: "Deneme Ofis Ltd. Şti.", taxNo: vkn(123456789), taxOffice: "Çankaya", address: "Atatürk Blv. No:1", district: "Çankaya", city: "Ankara", email: "bilgi@deneme.com.tr", logo: LOGO, stamp: LOGO, banks: [{ name: "Örnek Bankası", iban: "TR330006100519786457841326" }] }, efatura: true, earsiv: true, defaults: { footer: NOT } }));
  const cari = async b => { const r = await ok(`cari ${b.name}`, c.post(`${W}/accounts`, b)); return r.id || r.account?.id; };
  const F = await cari({ name: "Alıcı Ticaret A.Ş.", type: "customer", taxNo: vkn(987654321), taxOffice: "Kavaklıdere", address: "Cinnah Cd. 10", district: "Çankaya", city: "Ankara", eInvoice: true, eAlias: "urn:mail:defaultpk@alici.com.tr", phone: "0500 111 22 33" });
  const S = await cari({ name: "Ahmet Yılmaz İnşaat", type: "customer", partyKind: "person", firstName: "Ahmet", familyName: "Yılmaz", taxNo: "10000000146", taxOffice: "Konak", city: "İzmir", address: "Alsancak 3", district: "Konak" });
  const kes = async (ad, b) => ok(ad, c.post(INV, { payment: { rest: "open" }, force: true, ...b })), belge = async id => { const r = await c.get(`${INV}/${id}/ubl.xml`); if (r.status !== 200) throw new Error(`ubl ${r.status} ${JSON.stringify(r.data).slice(0, 200)}`); return typeof r.data === "string" ? r.data : r.text; };
  const K = (tutar, ek = {}) => ({ name: "Danışmanlık", qty: 1, unitPrice: tutar, vatRate: 20, ...ek });

  // K) Kâhinin kendisi: örnek belge elle hesaplanır (2 × 500 %20 + 1 × 250 %10 → 1.250 + 200 + 25 = 1.475). Kâhin yanlışsa karşılaştırma bir şey söylemez.
  const G = {}; for (const [ad, e] of [["a", {}], ["b", { logo: false }], ["c", { banks: false }], ["d", { footer: false }], ["e", { stampEfatura: true }]]) G[ad] = await ok("önizleme ucu", c.post(`${INV}/view-preview`, { eView: e }));
  const SAYILAR = ["Ödenecek Tutar 1.475,00 TL", "Hesaplanan KDV (%20) 200,00 TL", "Hesaplanan KDV (%10) 25,00 TL", "KDV Matrahı (%10) 250,00 TL", "2 Adet", "500,00 TL", "1 Saat", "09.12.2026 10:30"];
  await hucre("K1", "kâhin (libxslt) örnek belgenin elle hesaplanan sayılarını yazıyor (DEĞİŞMEZ)", SAYILAR, async () => { const m = await metin(kahin(G.a.xml, G.a.xslt)); return SAYILAR.filter(x => m.includes(x)); });
  await hucre("K2", "beş görünüm seçimi gerçekten farklı şablon veriyor (DEĞİŞMEZ)", 5, () => new Set(Object.values(G).map(g => g.xslt)).size);
  for (const [k, ad] of [["a", "hepsi açık"], ["b", "logo kapalı"], ["c", "banka kapalı"], ["d", "alt not kapalı"], ["e", "kaşe e-Faturada açık"]]) await hucre(`O1${k}`, `örnek belge, ${ad}: öğe ağacı ve metin libxslt ile`, "aynı", () => ayni(G[k].xml, G[k].xslt));
  // Miktar kalıbını yanlış okuyan kod "2,0000 Adet" / "2,00 Adet"; binliği yazmayan kod "1475,00".
  await hucre("O2", "örnek belgenin sayıları (elle)", SAYILAR, async () => { const r = await ciz(G.a.xml, G.a.xslt); if (r.hata) return r.hata.slice(0, 80); const m = await metin(r.html); return SAYILAR.filter(x => m.includes(x)); });

  // 1.234,5 × 0,0745 = 91,97025; iskonto %12,5. İki haneye yuvarlayan kod "0,07"; "##0,##" kalıbını kesen kod "%12".
  const f3 = await belge((await kes("0,0745", { scenario: "service_sale", accountId: F, lines: [K("0.0745", { qty: 1234.5, discountRate: 12.5 })] })).id);
  await hucre("O3", "birim fiyat 0,0745 · miktar 1.234,5 · iskonto %12,5 (elle)", ["0,0745 TL", "1.234,5 Adet", "%12,5 "], async () => { const r = await ciz(f3, gomulu(f3)); if (r.hata) return r.hata.slice(0, 80); const m = await metin(r.html); return ["0,0745 TL", "1.234,5 Adet", "%12,5 "].filter(x => m.includes(x)); });

  // Şablon yalnız satıcısı biz olan belgeye gömülür (alış ve satıştan iade XML'inde satıcı karşı taraftır) → iade belgesi ALIŞTAN iadedir.
  const TD = await cari({ name: "Tedarik Sanayi A.Ş.", type: "supplier", taxNo: vkn(111222333), taxOffice: "Ulus", address: "Sanayi Cd. 5", district: "Altındağ", city: "Ankara", eInvoice: true, eAlias: "urn:mail:defaultpk@tedarik.com.tr" });
  const alis = await kes("alış", { scenario: "expense_purchase", accountId: TD, number: "TED2026000000001", issueDate: "2026-12-08", lines: [K(1000), K(250, { vatRate: 10, name: "Kurulum", description: "Yerinde kurulum" })] });
  const BELGELER = [
    ["O4a", "e-Arşiv, unvanlı şahıs", () => kes("e-Arşiv", { scenario: "service_sale", accountId: S, profile: "EARSIVFATURA", lines: [K(500, { qty: 2 })] })],
    ["O4b", "alıştan iade (İade Edilen Fatura satırı)", () => ok("alış oku", c.get(`${INV}/${alis.id}`)).then(d => kes("iade", { kind: "purchase_return", originalId: alis.id, lines: [{ originLineId: (d.invoice || d).lines[0].id, qty: 1 }] }))],
    ["O4c", "tevkifatlı", () => kes("tevkifat", { scenario: "service_sale", accountId: F, lines: [K(1000, { name: "Etüt", withholdingCode: "601" })] })],
    ["O4d", "istisnalı (301) + KDV'li", () => kes("istisna", { scenario: "service_sale", accountId: F, lines: [K(100, { vatRate: 0, exemptionCode: "301" }), K(100)] })],
    ["O4e", "dövizli (USD, kur 41,25)", () => kes("döviz", { scenario: "service_sale", accountId: F, currency: "USD", rate: 41.25, lines: [K(100)] })],
    ["O4f", "ileri vadeli (Son Ödeme Tarihi satırı)", () => kes("vade", { scenario: "service_sale", accountId: F, lines: [K(300)], dueDate: "2027-01-15", payment: { rest: "open", dueDate: "2027-01-15" } })],
  ], oku = {};
  for (const [k, ad, is] of BELGELER) await hucre(k, `gerçek belge — ${ad}: libxslt ile`, "aynı", async () => { oku[k] = await belge((await is()).id); return ayni(oku[k], gomulu(oku[k])); });
  // İki ödeme şekli: position()'ı hep 1 sayan kod virgülü yazmaz ("NakitHavale / EFT").
  const iki = await kes("iki ödeme", { scenario: "service_sale", accountId: F, lines: [K(1000)], payment: { cash: [{ method: "cash", amount: "400", date: "2026-12-09" }, { method: "bank", amount: "300", date: "2026-12-09" }], rest: "open" }, cashForce: true }), xi = await belge(iki.id);
  await hucre("O4g", "iki ödeme şekilli belge: libxslt ile", "aynı", () => ayni(xi, gomulu(xi)));
  await hucre("O4h", "ödeme şekilleri virgülle ayrılır (elle)", true, async () => { const r = await ciz(xi, gomulu(xi)); return r.hata ? r.hata.slice(0, 80) : (await metin(r.html)).includes("Ödeme Şekli Nakit, Havale / EFT"); });

  // Yarım kuruş: 0,50 × 41,05 = 20,525 → 20,53 (toFixed ikili değere bakar: 20,52); 0,29 × 34,50 = 10,004999999999999 → 10,00. Gerçek dövizli belgenin iki sayısı değiştirilir.
  const yarim = (tutar, kur) => { const a = oku.O4e.replace(/(<cbc:PayableAmount currencyID="USD">)[^<]*/, `$1${tutar}`).replace(/(<cbc:CalculationRate>)[^<]*/, `$1${kur}`); if (a === oku.O4e || !a.includes(`>${tutar}<`) || !a.includes(`>${kur}<`)) throw new Error("O4i kurulamadı"); return a; };
  // O4i'de ağaç karşılaştırması bu tek yerde ayrışır: libxslt 20,525'i ikili değerinden 20,52 yazar, SaxonJS 20,53; elle hesap (yarım yukarı, iş emri madde 6) 20,53.
  for (const [no, tutar, kur, tl, agac] of [["O4i", "0.5", "41.05", "20,53", `fark 259: çizici "20,53 TL" · kâhin "20,52 TL"`], ["O4j", "0.29", "34.5", "10,00", "aynı"]]) await hucre(no, `ödenecek ${tutar} USD × ${kur}: 'Ödenecek Tutar (TL) ${tl} TL'; libxslt ile ağaç: ${agac}`, [true, agac], async () => { const b = yarim(tutar, kur), r = await ciz(b, gomulu(b)); if (r.hata) return r.hata.slice(0, 80); return [(await metin(r.html)).includes(`Ödenecek Tutar (TL) ${tl} TL`), (await ayni(b, gomulu(b))).replace(/\u00a0/g, " ")]; });

  // Alt not yazıdır: HTML olarak basan kod script öğesi doğurur; & işaretini iki kez kaçıran kod "&amp;" gösterir.
  await hucre("O5a", "alt nottaki etiket ve & YAZI olarak görünür, script öğesi yok", [true, 0], async () => { const r = await ciz(G.a.xml, G.a.xslt); if (r.hata) return r.hata.slice(0, 80); return [(await metin(r.html)).includes(NOT), await bos.evaluate(h => new DOMParser().parseFromString(h, "text/html").querySelectorAll("script").length, r.html)]; });
  await hucre("O5b", "çizerken canlı sayfaya öğe eklenmez, dış istek ve uyarı kutusu yok", [0, [], 0], async () => { const r = await ciz(G.a.xml, G.a.xslt); return r.hata ? r.hata.slice(0, 80) : [r.sizan, istekler, kutu]; });
  // Özniteliği olmayan para birimi BOŞ DÜĞÜM KÜMESİDİR: '' ile eşit değildir → birim yazılmaz (libxslt de böyle). Boş metin sayan kod "TL" yazar.
  const birimsiz = G.a.xml.replace(/(<cbc:PayableAmount) currencyID="TRY"/, "$1"); if (birimsiz === G.a.xml) throw new Error("O6 kurulamadı");
  await hucre("O6", "para birimi özniteliği olmayan Ödenecek Tutar'dan sonra birim yok; libxslt ile aynı", [false, true, "aynı"], async () => { const r = await ciz(birimsiz, G.a.xslt); if (r.hata) return r.hata.slice(0, 80); const m = await metin(r.html); return [m.includes("Ödenecek Tutar 1.475,00 TL"), m.includes("Ödenecek Tutar 1.475,00"), await ayni(birimsiz, G.a.xslt)]; });

  // Desteklenmeyen şablon sessizce atlanmaz. (a) öğe, (b) işlev, (c) öznitelikte {…}, (d) bozuk belge.
  const degistir = (a, b) => { const y = G.a.xslt.replace(a, b); if (y === G.a.xslt) throw new Error(`O7 kurulamadı: ${a}`); return y; }, HATA = /[çğıöşüÇĞİÖŞÜa-z]{4}/i;
  const hatali = async (xml, xslt, desen) => { const r = await ciz(xml, xslt); return r.hata ? [HATA.test(r.hata) && !/is not a function|undefined|cannot|unexpected|failed/i.test(r.hata), desen.test(r.hata)] : `çizdi (${r.html.length} karakter)`; };
  await hucre("O7a", "xsl:sort → Türkçe hata, öğenin adı yazar", [true, true], () => hatali(G.a.xml, degistir('<xsl:for-each select="cac:InvoiceLine">', '<xsl:for-each select="cac:InvoiceLine"><xsl:sort select="cbc:ID"/>'), /desteklenmeyen.*sort/i));
  await hucre("O7b", "bilinmeyen işlev (translate) → Türkçe hata", [true, true], () => hatali(G.a.xml, degistir('<xsl:value-of select="cbc:UUID"/>', "<xsl:value-of select=\"translate(cbc:UUID,'0','1')\"/>"), /desteklenmeyen|translate/i));
  await hucre("O7c", "öznitelikte {…} → Türkçe hata", [true, true], () => hatali(G.a.xml, degistir('<div class="ettn">', '<div class="ettn" title="{cbc:UUID}">'), /desteklenmeyen|\{|öznitelik/i));
  await hucre("O7d", "bozuk belge → hata, boş sayfa dönmez", true, async () => { const r = await ciz(G.a.xml.replace("</Invoice>", ""), G.a.xslt); return Boolean(r.hata) && !/is not a function|undefined/i.test(r.hata) && VAR; });

  await hucre("O8a", "örnek belge 1 saniyenin altında çizilir", true, async () => { const r = await ciz(G.a.xml, G.a.xslt); return r.hata ? r.hata.slice(0, 80) : r.ms < 1000; });
  await hucre("O8b", "çizici tarayıcının XSLT işlemcisini kullanmaz", false, async () => { const { readFileSync } = await import("node:fs"); return VAR ? /XSLTProcessor/.test(readFileSync(cizici, "utf8").replace(/\/\/.*|\/\*[\s\S]*?\*\//g, "")) : "çizici yok"; });
  await hucre("O8c", "index.html'de hof-xslt.js, hof-invoices.js'ten önce", true, async () => { const { readFileSync } = await import("node:fs"); const h = readFileSync(path.join(KOK, "client/index.html"), "utf8"), a = h.indexOf("/assets/hof-xslt.js"), b = h.indexOf("/assets/hof-invoices.js"); return a > 0 && b > 0 && a < b; });

  // E) Yalnız ana oturumun çağrı satırından sonra: gerçek düğme, masaüstü ve telefon genişliği.
  if (YAMA) for (const [k, en] of [["E1", 1360], ["E2", 390]]) await hucre(k, `Önizle düğmesi, ${en} piksel: çerçevede Ödenecek Tutar 1.475,00 TL, sayfa hatası yok`, [true, []], async () => {
    const ctx = await browser.newContext({ viewport: { width: en, height: 900 }, locale: "tr-TR" }), p = await ctx.newPage(), h = []; p.on("pageerror", e => h.push(e.message)); p.setDefaultTimeout(15000);
    await installPageClock(p, s.app.config.now); await p.goto(`${s.base}/`); await p.fill("#hof-auth input[name=username]", "admin"); await p.fill("#hof-auth input[name=password]", ADMIN_PASSWORD);
    await Promise.all([p.waitForEvent("load"), p.click('#hof-auth button[type="submit"]')]); await p.waitForSelector("#hof-sidecard", { state: "attached", timeout: 30000 });
    await p.evaluate(() => window.HOF.invoices.open({})); await p.locator('[data-act="integrator"]').first().click(); await p.locator('[data-integ-tab="view"]').click(); await p.locator('[data-integ-act="preview"]').click();
    const f = p.frameLocator("iframe.hof-integ-preview"); await f.locator(".odenecek").first().waitFor(); const m = (await f.locator("body").innerText()).replace(/\s+/g, " "); await p.screenshot({ path: path.join(T, `onizle-${en}.png`) }); await ctx.close();
    return [m.includes("Ödenecek Tutar 1.475,00 TL"), h];
  });
});
await browser.close();
process.exit(D.bitir());
