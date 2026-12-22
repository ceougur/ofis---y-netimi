// EH-4 kabul: Altyapı kartındaki çubuk, güvenlik başlığı açıkken yüzdesi kadar dolar (ana oturum yazdı; kodu yazan görmez). Taklit uç, gerçek admin.html + admin.js.
import { createRequire } from "node:module";
import { duzen } from "./ortak-kabul.mjs";
import { ac } from "./taklit-uc.mjs";
const { chromium } = createRequire("/home/user/ofis---y-netimi/package.json")("playwright");
const { hucre, bitir } = duzen(["C1", "C2", "C3"]);
const { adres, kapat } = await ac(), b = await chromium.launch(), c = await b.newContext({ locale: "tr-TR", viewport: { width: 1280, height: 900 } }), p = await c.newPage();
p.setDefaultTimeout(6000); const hata = []; p.on("pageerror", e => hata.push(e.message));
await p.route("**/api/operator", async r => { if (JSON.parse(r.request().postData() || "{}").action !== "infra") return r.continue(); const y = await r.fetch(), v = await y.json();
  Object.assign(v.vercel, { requestsPct: 10, transferPct: 85 }); Object.assign(v.supabase, { dbPct: 0, egressPct: 100 }); await r.fulfill({ response: y, json: v }); });
const yanit = await p.goto(`${adres}/admin#overview`), baslik = yanit.headers()["content-security-policy"] || "";
await p.locator(".meter .bar i").first().waitFor({ state: "attached" }); await p.waitForTimeout(900);   // genişlik geçişi 0,3 sn
const o = await p.$$eval(".meter", l => l.map(m => { const k = m.querySelector(".bar").getBoundingClientRect().width, i = m.querySelector(".bar i"); return { sinif: [...m.classList].at(-1), yazi: m.querySelector("small").textContent.split(" ")[0], pay: Math.round(i.getBoundingClientRect().width / k * 1000) / 10, renk: getComputedStyle(i).backgroundColor }; }));
await hucre("C1", "%10 kullanım: çubuğun dolu payı", 10, () => o[0].pay);
await hucre("C2", "%85 kullanım: dolu pay ve uyarı sınıfı", [85, "warn"], () => [o[1].pay, o[1].sinif]);
await hucre("C3", "%0 kullanım: çubuk neredeyse boş", true, () => o[2].pay <= 1);
await hucre("C4", "DEĞİŞMEZ %100 kullanım dolu ve kırmızı sınıf", [100, "bad"], () => [o[3].pay, o[3].sinif]);
await hucre("C5", "DEĞİŞMEZ yazılar", ["%10", "%85", "%0", "%100"], () => o.map(x => x.yazi));
await hucre("C6", "DEĞİŞMEZ güvenlik başlığı gevşetilmedi", [true, false], () => [/style-src 'self'(;|$)/.test(baslik), /unsafe-inline/.test(baslik)]);
await hucre("C7", "DEĞİŞMEZ sayfada betik hatası yok", [], () => hata);
await b.close(); kapat(); process.exit(bitir());
