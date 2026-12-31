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
for (const dosya of (process.env.YOK || "").split(",").filter(Boolean)) await page.route(`**/${dosya}*`, route => route.abort());
await installPageClock?.(page, NOW).catch(() => {});
await page.goto(`${server.base}/`);
await page.fill("input[name=username]", "admin");
await page.fill("input[name=password]", ADMIN_PASSWORD);
await page.click("button[type=submit]");
await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
await page.waitForSelector(".dynamic-table tbody tr", { timeout: 60000 });

for (const [w, h] of [[1920, 1080], [1536, 864], [1366, 768], [1280, 720]]) {
  await page.setViewportSize({ width: w, height: h });
  await page.waitForTimeout(300);
  const s = await page.evaluate(() => {
    const bar = document.querySelector(".sidebar");
    const oge = [...document.querySelectorAll("#hof-sidecard .hof-side-item")].filter(n => n.getClientRects().length);
    const user = document.querySelector("#hof-sidecard .hof-user").getBoundingClientRect();
    const son = oge.at(-1).getBoundingClientRect();
    return { adet: oge.length, kalem: oge[0].getBoundingClientRect().height, tasma: bar.scrollHeight - bar.clientHeight, sonAlt: Math.round(son.bottom), kullaniciUst: Math.round(user.top) };
  });
  console.log(`${w}x${h}`, JSON.stringify(s));
  if (w === 1536) await page.screenshot({ path: path.join(OUT, `yedek-${w}.png`), clip: { x: 0, y: 0, width: 420, height: h } });
}
await browser.close();
process.exit(0);
