// Deneme: node dene.mjs <ağaç> — 230 cari, 60 ürün; kaydırma, aynı anda ekleme / silme, hızlı kaydırma, arama, hata.
const [agac] = process.argv.slice(2);
const { boot } = await import(`${agac}/test/banka-210-ortak.mjs`); const { ADMIN_PASSWORD } = await import(`${agac}/test/helpers.mjs`);
const { createRequire } = await import("node:module"); const { chromium } = createRequire("/home/user/ofis---y-netimi/test/e2e/x.mjs")("playwright");
const side = await boot({}); const p3 = n => String(n).padStart(3, "0");
const ok = async p => { const r = await p; if (r.status !== 200) throw Error(JSON.stringify(r).slice(0, 300)); return r.data; };
const rows = []; for (let i = 1; i <= 230; i++) rows.push([String(i * 10), `Örnek Cari ${p3(i)}`, `0500 1${String(i).padStart(6, "0")}`, i >= 20 && i <= 24 ? "" : String(1000 + i)]);
const yuk = await ok(side.api.post("/api/workspace/accounts/import", { matrix: [["Cari No", "Ad Soyad / Unvan", "Telefon", "Bakiye"], ...rows], headerAt: 0, roles: { 0: "seq", 1: "name", 2: "phone", 3: "balance" }, type: "customer", mode: "skip" }));
for (let i = 1; i <= 60; i++) await ok(side.api.post("/api/workspace/stock", { name: `Örnek Ürün ${p3(i)}`, unit: "Adet", unitPrice: "5", openingQty: String(i), openingPay: "none" }));
console.log("yüklenen", yuk.created);
const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); const page = await c.newPage();
const istek = []; page.on("request", r => { if (/mobil\/(accounts|stock)\?/.test(r.url())) istek.push(r.url().replace(/^.*mobil/, "").replace(/&?company=[^&]*/, "")); }); page.on("pageerror", e => console.log("SAYFA HATASI", e.message));
await page.goto(`${side.server.base}/mobil/`); await page.fill("#username", "admin"); await page.fill("#password", ADMIN_PASSWORD); await page.click("#login-submit"); await page.waitForSelector(".summary-grid");
const oku = () => page.evaluate(() => { const l = [...document.querySelectorAll(".list-item strong")].map(x => x.textContent); return { sayi: document.querySelector("[data-count]")?.textContent, satir: l.length, tekil: new Set(l).size, son: l.at(-1), dugme: document.querySelector("[data-action=more]")?.textContent || "" }; });
const adlar = () => page.evaluate(() => [...document.querySelectorAll(".list-item strong")].map(x => x.textContent));
const dip = async () => { await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await page.waitForTimeout(700); };
const git = async n => { await page.click(`.bottom-nav [data-nav="${n}"]`); await page.waitForSelector(".list-item"); await page.waitForTimeout(500); };
const w = (n, x) => console.log(n.padEnd(34), typeof x === "string" ? x : JSON.stringify(x));
await git("accounts"); w("açılış", await oku()); await dip(); w("1. kaydırma", await oku());
// araya cari eklenir (no 15 → 2. sıra), sonra 3 cari silinir (yüklenen kısımdan)
await ok(side.api.post("/api/workspace/accounts", { name: "Araya Giren", type: "customer", refNo: "15" })); await dip(); w("araya ekleme sonrası", await oku());
const hepsi = (await ok(side.api.get("/api/workspace/accounts?limit=500"))).accounts;
for (const x of hepsi.slice(20, 23)) { const r = await side.api.del(`/api/workspace/accounts/${x.id}`); if (r.status !== 200) console.log("silme", r.status, r.error, r.code); }
await dip(); await dip(); await dip(); const son = await oku(); w("silme sonrası dip", son);
const sunucu = (await ok(side.api.get("/api/workspace/accounts?limit=500"))).accounts.map(a => a.name); const ekran = await adlar();
w("sunucuda olup ekranda olmayan", sunucu.filter(n => !ekran.includes(n))); w("ekranda fazladan (silinen)", ekran.filter(n => !sunucu.includes(n)));
// yenile + çok hızlı kaydırma: 12 kez 30 ms arayla
await page.click('[data-action="refresh"]'); await page.waitForSelector(".list-item"); istek.length = 0; for (let i = 0; i < 12; i++) { await page.evaluate(() => { window.scrollTo(0, document.body.scrollHeight); document.querySelector("[data-action=more]")?.click(); document.querySelector("[data-action=more]")?.click(); }); await page.waitForTimeout(30); } await page.waitForTimeout(1500); await dip(); await dip();
w("hızlı kaydırma", await oku()); w("istekler", istek.join(" ")); w("yinelenen istek", String(istek.length - new Set(istek).size)); w("sıra sunucuyla aynı", String(JSON.stringify(await adlar()) === JSON.stringify(sunucu)));
await page.evaluate(() => window.scrollTo(0, 0)); await page.fill("#list-search", "0500 100"); await page.waitForTimeout(900); w("telefonla arama", await oku()); await dip(); await dip(); await dip(); await dip(); w("aramada dip", await oku());
await page.fill("#list-search", "Cari 230"); await page.waitForTimeout(900); w("tek sonuç", await oku()); await page.fill("#list-search", ""); await page.waitForTimeout(900); w("arama silindi", await oku());
// bağlantı hatası: düğme kalır, elle yeniden
await page.route(/offset=/, r => r.abort()); await dip(); w("hata", await oku()); w("ileti", (await page.textContent("#toasts")).slice(0, 90)); await page.unroute(/offset=/); await page.click("[data-action=more]"); await page.waitForTimeout(700); w("düğmeyle yeniden", await oku());
await git("stock"); w("stok açılış", await oku()); await dip(); w("stok dip", await oku());
await git("accounts"); await page.route(/offset=/, r => r.abort()); await dip(); await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await page.waitForTimeout(400); await page.screenshot({ path: "deneme-dugme.png" });
await b.close(); await side.server.close(); process.exit(0);
