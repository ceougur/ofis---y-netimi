// Bugünkü telefon ekranı: 60 cari + 60 ürün. node ekran-60.mjs <ağaç> [önek]
const [agac, onek = "bugun"] = process.argv.slice(2);
const { boot } = await import(`${agac}/test/banka-210-ortak.mjs`);
const { ADMIN_PASSWORD } = await import(`${agac}/test/helpers.mjs`);
const { createRequire } = await import("node:module");
const { chromium } = createRequire(`${agac}/test/e2e/x.mjs`)("playwright");
const side = await boot({});
const must = async (n, p) => { const r = await p; if (r.status !== 200) throw Error(`${n} ${r.status} ${JSON.stringify(r.data).slice(0, 200)} ${r.error || ""}`); return r.data; };
const p2 = n => String(n).padStart(2, "0");
for (let i = 1; i <= 60; i++) {
  const a = await must("cari", side.api.post("/api/workspace/accounts", { name: `Örnek Cari ${p2(i)}`, type: "customer", ...(i === 60 ? { phone: "0500 111 22 33" } : {}) }));
  await must("borç", side.api.post(`/api/workspace/accounts/${a.id}/entries`, { kind: "debt", amount: String(1000 + i), note: "Hizmet" }));
  await must("stok", side.api.post("/api/workspace/stock", { name: `Örnek Ürün ${p2(i)}`, code: `U${p2(i)}`, unit: "Adet", unitPrice: "5", openingQty: String(i), openingPay: "none" }));
}
const b = await chromium.launch();
const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "tr-TR" });
const page = await c.newPage(); const istek = [];
page.on("request", r => { if (/\/api\/mobil\/(accounts|stock)/.test(r.url())) istek.push(r.url().replace(/^.*\/api\/mobil/, "").replace(/&?company=[^&]*/, "")); });
page.on("pageerror", e => console.log("SAYFA HATASI", e.message));
await page.goto(`${side.server.base || side.server.url}/mobil/`);
await page.fill("#username", "admin"); await page.fill("#password", ADMIN_PASSWORD); await page.click("#login-submit");
await page.waitForSelector("#content .summary-grid");
const oku = () => page.evaluate(() => ({ sayi: document.querySelector("[data-count]")?.textContent, satir: document.querySelectorAll(".list-item").length, son: [...document.querySelectorAll(".list-item strong")].at(-1)?.textContent || "" }));
const yaz = async (q) => { await page.fill("#list-search", q); await page.waitForTimeout(1200); return oku(); };
console.log("Genel Bakış cari", await page.textContent('[data-stat="accounts"] .metric-value'), "stok", await page.textContent('[data-stat="stock"] .metric-value'));
for (const [n, ad] of [["accounts", "cari"], ["stock", "stok"]]) {
  await page.click(`.bottom-nav [data-nav="${n}"]`); await page.waitForSelector(".list-item");
  console.log(ad, "açılış", JSON.stringify(await oku()));
  await page.screenshot({ path: `${onek}-${ad}-ust.png` });
  await page.evaluate(() => { const l = [...document.querySelectorAll(".list-item")].at(-1); l.scrollIntoView({ block: "center" }); }); await page.waitForTimeout(900);
  await page.screenshot({ path: `${onek}-${ad}-alt.png` });
  console.log(ad, "alta kaydırınca", JSON.stringify(await oku()));
  if (n === "accounts") {
    console.log("arama 'Cari 60'", JSON.stringify(await yaz("Cari 60"))); console.log("arama telefon '0500 111'", JSON.stringify(await yaz("0500 111")));
    console.log("arama 'örnek'", JSON.stringify(await yaz("örnek"))); console.log("arama silindi", JSON.stringify(await yaz("")));
  }
}
const co = (await side.api.get("/api/mobil/accounts?limit=20&offset=50")).data; console.log("sunucu offset=50:", co.accounts.length, "satır, ilk", co.accounts[0].name, "total", co.total, "hasMore", co.hasMore);
console.log("sunucu q=0500 111:", (await side.api.get("/api/mobil/accounts?limit=50&q=0500%20111")).data.total);
console.log("istekler", istek.join("  "));
await b.close(); await side.server.close(); process.exit(0);
