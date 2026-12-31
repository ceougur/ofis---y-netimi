// Sol menünün her ekran boyunda sığması: kaydırma var mı, simge ve kalem boyu, üst üste binen kalem.
import path from "node:path";
import { mkdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const ROOT = path.resolve(process.env.DEPO);
const OUT = process.env.CIKTI;
mkdirSync(OUT, { recursive: true });
const { chromium } = await import(pathToFileURL(path.join(ROOT, "node_modules", "playwright", "index.mjs")).href);
const { startTestServer, loginAdmin, installPageClock, ADMIN_PASSWORD } = await import(pathToFileURL(path.join(ROOT, "test", "helpers.mjs")).href);
const NOW = { time: "2026-12-28T10:24:00+03:00", fixed: true };
const server = await startTestServer({ now: NOW });
const api = await loginAdmin(server);
const W = "/api/workspace";
const must = async (ad, soz) => { const y = await soz; if (y.status !== 200) throw new Error(`${ad}: ${y.status} ${JSON.stringify(y.data).slice(0, 200)}`); return y.data.data; };
await must("kurulum geç", api.post(`${W}/bank/setup/dismiss`, {}));
const sahne = await must("yükle", api.post(`${W}/dataset/stage`, { kind: "excel", fileName: "Liste.xlsx", sheets: [{ name: "Liste", matrix: [["Dosya No", "Müşteri", "Durum", "Alacak"], ["2026/1", "Kaya Yapı", "İcra aşamasında", "9000"], ["2026/2", "Taş Mobilya", "Beklemede", "4000"]] }] }));
await must("uygula", api.post(`${W}/dataset/commit`, { stageId: sahne.stageId, mode: "replace", confirm: true }));
const browser = await chromium.launch({ args: ["--no-proxy-server"] });
const context = await browser.newContext({ viewport: { width: 1536, height: 864 }, deviceScaleFactor: 2 });
const page = await context.newPage();
await installPageClock?.(page, NOW).catch(() => {});
await page.goto(`${server.base}/`);
await page.fill("input[name=username]", "admin");
await page.fill("input[name=password]", ADMIN_PASSWORD);
await page.click("button[type=submit]");
await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
await page.waitForSelector(".dynamic-table tbody tr", { timeout: 60000 });
const BOYLAR = [[1920, 1080], [1920, 1040], [1920, 1039], [1920, 960], [1536, 864], [1536, 860], [1536, 859], [1440, 800], [1366, 768], [1280, 720], [1280, 719], [1366, 657], [1280, 640], [1280, 639], [1093, 614], [1280, 600], [1280, 599], [1200, 550], [911, 512], [768, 1024], [390, 844]];
const olc = async ad => {
  for (const [w, h] of BOYLAR) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(250);
    if (w < 1100) await page.evaluate(() => { const b = document.querySelector(".topbar .mobile-menu"); if (b && b.offsetParent && document.querySelector(".sidebar").getBoundingClientRect().left < 0) b.click(); });
    await page.waitForTimeout(w < 1100 ? 450 : 50);
    const s = await page.evaluate(() => {
      const bar = document.querySelector(".sidebar");
      const kart = document.querySelector("#hof-sidecard");
      const oge = [...document.querySelectorAll("#hof-sidecard .hof-side-item, #hof-side-settings")].filter(n => n.getClientRects().length);
      const kutu = oge.map(n => n.getBoundingClientRect());
      const user = document.querySelector("#hof-sidecard .hof-user-toggle").getBoundingClientRect();
      let bin = 0;
      for (let i = 1; i < kutu.length; i += 1) if (kutu[i].top < kutu[i - 1].bottom - 0.6) bin += 1;
      const ic = oge.map(n => { const s = n.querySelector("svg").parentElement.matches("#hof-side-settings") ? n.querySelector("svg") : n.querySelector(".hof-side-icon"); const y = n.querySelector(".hof-side-text, :scope > span:last-child").getBoundingClientRect(); const r = s.getBoundingClientRect(); return { simge: Math.round(r.height * 10) / 10, bin: r.bottom > y.top + 1 }; });
      const kaydirma = [bar, kart, ...document.querySelectorAll(".sidebar *")].filter(n => n.scrollHeight > n.clientHeight + 1 && ["auto", "scroll"].includes(getComputedStyle(n).overflowY)).map(n => `${n.id || n.className}:${n.scrollHeight - n.clientHeight}`);
      return { adet: oge.length, kalem: Math.round(kutu[0].height * 10) / 10, simge: ic[0].simge, ayar: ic.at(-1).simge, bin, ustuste: ic.filter(x => x.bin).length, kaydirma, alt: Math.round(innerHeight - user.bottom), bosluk: Math.round(user.top - kutu.at(-1).bottom) };
    });
    console.log(`${ad} ${w}x${h}: ${s.adet} kalem, kalem ${s.kalem}, simge ${s.simge}/${s.ayar}, üst üste ${s.bin}/${s.ustuste}, kullanıcı altı ${s.alt}, boşluk ${s.bosluk}, kaydırma ${s.kaydirma.join(" ") || "yok"}`);
    if (["1536x864", "1366x768", "1280x720", "1280x600", "911x512", "390x844"].includes(`${w}x${h}`)) await page.screenshot({ path: path.join(OUT, `${ad}-${w}x${h}.png`), clip: { x: 0, y: 0, width: Math.min(w, 420), height: h } });
  }
};
const HAL = process.env.HAL || "ofis";
const EK = process.env.EK || "sade";
try {
  if (HAL === "icra") await must("sektör", api.post(`${W}/insight/sector`, { sectorId: "hukuk-icra", source: "manual" }));
  if (EK === "baslik") for (const [key, value] of [["side.title", "Günlük İşler"], ["brand.subtitle", "Mobilya ve Dekorasyon Atölyesi"], ["side.offers", "Fiyat Teklifi ve Siparişler"]]) await api.put(`${W}/labels`, { key, value });
  await page.setViewportSize({ width: 1536, height: 864 });
  await page.reload();
  await page.waitForSelector(".dynamic-table tbody tr", { timeout: 60000 });
  await page.waitForTimeout(500);
  if (EK === "arsiv") await page.evaluate(() => { document.documentElement.classList.add("hof-has-archive-bar"); document.body.insertAdjacentHTML("afterbegin", '<div style="position:fixed;top:0;left:0;right:0;height:44px;background:#c90;z-index:9"></div>'); });
  await olc(`${HAL}-${EK}`);
} finally {
  await browser.close();
  await server.close?.();
}
process.exit(0);
