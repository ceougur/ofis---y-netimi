import { writeFileSync, readFileSync, mkdirSync } from "node:fs"; import { createRequire } from "node:module"; import path from "node:path";
import * as O from "./ortak.mjs";
const R = "/root/destek-ortam/ana-yk/tasarim-255", F = `${R}/client/assets/fonts`, H = path.dirname(new URL(import.meta.url).pathname);
const f64 = n => readFileSync(`${F}/${n}`).toString("base64");
const E = "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF", L = "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD";
const font = [["Manrope", "manrope", "200 800"], ["DM Sans", "dm-sans", "100 1000"]].flatMap(([a, d, w]) => [["latin-ext", E], ["latin", L]].map(([s, u]) => `@font-face{font-family:"${a}";font-weight:${w};src:url(data:font/woff2;base64,${f64(`${d}-${s}-wght-normal.woff2`)}) format("woff2");unicode-range:${u}}`)).join("");
export const ortakCss = O.KOK_CSS + O.TABLO_CSS + O.SUTUN_CSS + O.CIZGI_CSS + O.YAS_CSS + O.KAYIT_CSS + O.AJANDA_CSS + O.EK_CSS;
const hangi = (process.argv[2] || "a").split(","), boylar = (process.argv[3] || "1920x1080").split(",").map(x => x.split("x").map(Number)), olcek = Number(process.argv[4] || 1);
mkdirSync(`${H}/cikti`, { recursive: true });
const { chromium } = createRequire(`${R}/package.json`)("playwright"); const b = await chromium.launch();
for (const h of hangi) {
  const m = await import(`./${h}.mjs`);
  const html = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>${m.ad}</title><style>${font}body{margin:0}${(m.uyarla || (x => x))(ortakCss + m.css)}.kok{width:100%;height:100vh}</style></head><body><div class="kok ${m.sinif || h[0]}">${m.govde()}</div></body></html>`;
  writeFileSync(`${H}/cikti/${h}.html`, html);
  for (const [w, y] of boylar) {
    const c = await b.newContext({ viewport: { width: w, height: y }, deviceScaleFactor: olcek, locale: "tr-TR" }), p = await c.newPage(); const er = []; p.on("pageerror", e => er.push(e.message));
    await p.goto(`file://${H}/cikti/${h}.html`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150);
    await p.screenshot({ path: `${H}/cikti/${h}-${w}${olcek > 1 ? "@" + olcek : ""}.png` });
    console.log(h, `${w}x${y}`, JSON.stringify(await p.evaluate(() => {
      const t = document.querySelector(".t tbody tr"), k = document.querySelector(".tb-g"), r = t && t.getBoundingClientRect(), g = k && k.getBoundingClientRect();
      const tas = [...document.querySelectorAll(".kok *")].filter(n => { const s = getComputedStyle(n); return n.children.length === 0 && n.textContent.trim() && s.overflow === "hidden" && n.scrollWidth > n.clientWidth + 1; }).map(n => n.textContent.trim().slice(0, 28));
      const disari = [...document.querySelectorAll(".kok button,.kok section,.kok aside,.kok h1,.kok h2,.kok b,.kok small,.kok span")].filter(n => { const q = n.getBoundingClientRect(); return q.width && (q.right > innerWidth + 1); }).map(n => n.className + ":" + n.textContent.trim().slice(0, 20)).slice(0, 5);
      const sar = [...document.querySelectorAll(".kok button,.kok h1,.kok h2,.kok h3")].filter(n => n.scrollWidth > n.clientWidth + 2).map(n => n.textContent.trim().slice(0, 28)).slice(0, 8);
      return { ilkSatir: r && Math.round(r.top), satir: r && g && Math.floor((g.bottom - r.top) / r.height), kesik: tas.slice(0, 8), disari, sar, sayfa: [document.documentElement.scrollWidth, document.documentElement.scrollHeight] };
    })), er.length ? er : "");
    await c.close();
  }
}
await b.close();
