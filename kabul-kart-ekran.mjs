// KABUL (EKRANDAN) — kart penceresi, Taksitler listesi ve cari kartı: Kalan gerçek borçtur; "Alacak Yaz ile Kapanan" ve "Alış ile Kapanan" kendi adıyla, yalnız varsa (plan F; adlar iş emri para-3).
// Yeni kutu komşusuyla aynı yazı ailesi / punto / kalınlık / yükseklik (ders 57); 1.366 ve 390 genişlikte pencere yana taşmaz. Beklenen ELLE (kabul-kart.mjs K1, K3, K4, K9).
import path from "node:path"; import { createRequire } from "node:module";
import { boot, saat, islemler, al, guvenli, bitis } from "./ortak-kabul.mjs";
const { chromium } = createRequire(path.join(process.env.KOK, "package.json"))("playwright"); const { installPageClock, ADMIN_PASSWORD } = await al("test/helpers.mjs");
const s = saat("2026-09-01"), side = await boot({ now: s.now }), api = side.api, p = islemler(api, "sirket-001"), C = {};
let sira = 0; const gun = () => { const g = `2026-09-${String((sira += 1)).padStart(2, "0")}`; s.gun(g); return g; }; // saat hiç geri gitmez
const kur = async (ad, adimlar) => { const g0 = gun(), id = await p.cari(ad), k = (await p.ok("kart", api.post(p.w("plans"), { name: `Kartı ${ad}`, registeredOn: g0, total: "1200", accountId: id, mode: "auto", count: "4", firstDue: "2027-01-15" }))); for (const f of adimlar) await f(id, gun()); C[ad] = { id, kart: k.id ?? k.plan.id }; };
const alacak = t => (c, g) => p.kayit(c, "credit", t, g), tah = t => (c, g) => p.kayit(c, "in", t, g), al1 = t => (c, g) => p.fatura(c, g, 1, { rest: "open" }, { fiyat: t, kind: "purchase" });
await kur("Ayşe Alacak", [alacak(150)]); await kur("Berk Alış", [al1(130)]); await kur("Cem Karma", [alacak(150), tah(350), al1(70)]); await kur("Deniz Sade", []);
s.gun("2026-09-20");
const B = { // [Kalan, Tahsil Edilen, Alacak Yaz ile Kapanan, Alış ile Kapanan]; "-" = kutu yok
  "Ayşe Alacak": ["1.050,00", "0,00", "150,00", "-"], "Berk Alış": ["1.070,00", "0,00", "-", "130,00"], "Cem Karma": ["630,00", "350,00", "150,00", "70,00"], "Deniz Sade": ["1.200,00", "0,00", "-", "-"] };
const MODAL = ".hof-modal-backdrop.is-visible", TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`, KUTU = `${TOP} .hof-plans-kpis > div`, norm = t => String(t || "").replace(/\s+/g, " ").trim();
const browser = await chromium.launch(), hatalar = [], ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, locale: "tr-TR", timezoneId: "Europe/Istanbul" }), page = await ctx.newPage();
await installPageClock(page, side.server.app.config.now); page.on("pageerror", e => hatalar.push(e.message)); page.setDefaultTimeout(15000);
await page.goto(`${side.server.base}/`); await page.fill("#hof-auth input[name=username]", "admin"); await page.fill("#hof-auth input[name=password]", ADMIN_PASSWORD); await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
await page.waitForFunction(() => Boolean(window.HOF?.plans?.open && window.HOF?.accounts?.open)); 
const kapat = async () => { for (let i = 0; i < 6 && (await page.locator(MODAL).count()); i += 1) { const n = await page.locator(MODAL).count(); await page.keyboard.press("Escape"); await page.waitForFunction(([m, k]) => document.querySelectorAll(m).length < k, [MODAL, n], { timeout: 3000 }).catch(() => {}); } };
/** Taksitler listesinden kartı gerçekten tıklayarak açar. */
const listeyiAc = async () => { await kapat(); await page.evaluate(() => window.HOF.plans.open()); await page.locator(TOP).getByText("Kartı Deniz Sade").first().waitFor(); };
const kartAc = async ad => { await listeyiAc(); await page.locator(TOP).getByText(`Kartı ${ad}`).first().click(); await page.locator(`${TOP} .hof-plan-facts`).getByText(ad).first().waitFor(); };
const kutular = async () => Object.fromEntries((await page.$$eval(KUTU, D => D.map(d => [d.querySelector("span")?.textContent || "", d.querySelector("strong")?.textContent || ""]))).map(([a, t]) => [norm(a), norm(t).replace("₺", "")]));
const bul = (k, ad) => { const x = Object.keys(k).find(a => a === ad || a.startsWith(`${ad} `) || a.startsWith(ad)); return x ? k[x] : "-"; };
/** Görünen tablo satırındaki son tutar = Kalan sütunu. */
const satirKalan = async ad => { const t = norm(await page.locator(TOP).locator("tr", { hasText: `Kartı ${ad}` }).first().textContent()); return (t.match(/[\d.]+,\d\d/g) || ["tutar yok"]).at(-1); };
for (const [ad, [kalan, tahsil, note, alis]] of Object.entries(B)) {
  await guvenli(`E-${ad}`, "kart penceresi: Kalan · Tahsil Edilen · Alacak Yaz ile Kapanan · Alış ile Kapanan · İade ile Kapanan", `${kalan} · ${tahsil} · ${note} · ${alis} · -`, async () => { await kartAc(ad); const k = await kutular(); await page.screenshot({ path: `ekran-${ad.split(" ")[0]}.png` }).catch(() => {}); return ["Kalan", "Tahsil Edilen", "Alacak Yaz ile Kapanan", "Alış ile Kapanan", "İade ile Kapanan"].map(x => bul(k, x)).join(" · "); });
  await guvenli(`E-${ad}-liste`, "Taksitler listesindeki satırda Kalan", kalan, async () => { await listeyiAc(); return satirKalan(ad); });
  await guvenli(`E-${ad}-cari`, "cari kartındaki kart satırında Kalan", kalan, async () => { await kapat(); await page.evaluate(id => window.HOF.accounts.open(id), C[ad].id); await page.locator(TOP).getByText(`Kartı ${ad}`).first().waitFor(); return satirKalan(ad); });
}
await guvenli("E-görünüm", "yeni kutu 'Tahsil Edilen' kutusuyla aynı görünür", "aynı", async () => { await kartAc("Cem Karma"); return page.$$eval(KUTU, D => { const st = n => { const a = getComputedStyle(n.querySelector("strong")), b = getComputedStyle(n.querySelector("span")); return JSON.stringify([a.fontFamily, a.fontSize, a.fontWeight, b.fontFamily, b.fontSize, b.fontWeight, Math.round(n.getBoundingClientRect().height)]); }, bul = ad => D.find(d => d.querySelector("span").textContent.trim().startsWith(ad)); const t = bul("Tahsil Edilen"), y = ["Alacak Yaz ile Kapanan", "Alış ile Kapanan"].map(bul); return y.some(x => !x) ? "kutu yok" : y.every(x => st(x) === st(t)) ? "aynı" : `farklı ${st(t)} ↔ ${y.map(st).join(" , ")}`; }); });
for (const w of [1366, 390]) await guvenli(`DEĞİŞMEZ-taşma-${w}`, "kart penceresi ve kutular yana taşmaz", "taşma yok", async () => { await kartAc("Cem Karma"); await page.setViewportSize({ width: w, height: 900 }); return page.$$eval(KUTU, D => { const g = document.documentElement.clientWidth, t = D.filter(d => d.scrollWidth > d.clientWidth + 1 || d.getBoundingClientRect().right > g + 1); return t.length ? `taşan ${t.map(d => d.textContent.trim().slice(0, 40)).join(" , ")}` : "taşma yok"; }); });
await guvenli("DEĞİŞMEZ-sayfa-hatası", "tarayıcıda hata yok", "0", () => (hatalar.length ? hatalar.join(" // ").slice(0, 300) : "0"));
// Bugün: Kalan düşmez, yeni kutular yok.
const BUGUN_TUTMAZ = [...["Ayşe Alacak", "Berk Alış", "Cem Karma"].flatMap(a => [`E-${a}`, `E-${a}-liste`, `E-${a}-cari`]), "E-görünüm"];
await browser.close(); await side.server.close(); bitis(BUGUN_TUTMAZ);
