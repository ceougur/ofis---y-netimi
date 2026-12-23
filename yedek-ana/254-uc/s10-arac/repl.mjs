// Tarayıcı oturumu: POST gövdesindeki kodu page/ctx/S ile çalıştırır.
import { createRequire } from "node:module";
import http from "node:http";
const require = createRequire("/home/user/ofis---y-netimi/node_modules/x.js");
const { chromium } = require("playwright");
const b = await chromium.launch({ headless: true, handleSIGTERM: false, handleSIGINT: false });
for (const x of ["SIGTERM", "SIGINT"]) process.on(x, async () => { await b.close().catch(() => {}); process.exit(0); });
const S = { log: [] };
async function ac(ad, url, saat) {
  if (S[ad]) await S[ad].ctx.close().catch(() => {});
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, locale: "tr-TR", timezoneId: "Europe/Istanbul", acceptDownloads: true, reducedMotion: "reduce" }); // kayan yazı boşta işlemci harcamasın
  const page = await ctx.newPage(); page.setDefaultTimeout(6000);
  await page.clock.install({ time: new Date(saat) });
  const o = { ctx, page, url, net: [], err: [] };
  page.on("request", r => { const u = r.url(); if (u.includes("/api/") && r.method() !== "GET") o.net.push(r.method() + " " + u.replace(url, "") + " " + (r.postData() || "").slice(0, 1500)); else if (u.includes("/api/")) o.net.push("GET " + u.replace(url, "")); });
  page.on("pageerror", e => o.err.push(String(e)));
  S[ad] = o;
  await page.goto(url);
  return o;
}
http.createServer((q, r) => {
  let g = ""; q.on("data", d => g += d); q.on("end", async () => {
    try {
      const f = new (Object.getPrototypeOf(async function () {}).constructor)("S", "ac", "require", "b", g);
      S.o = []; const v = await f(S, ac, require, b);
      if (v === undefined) return r.end(S.o.join("\n")); r.end(typeof v === "string" ? v : JSON.stringify(v, null, 1) ?? "undefined");
    } catch (e) { r.end((S.o||[]).join("\n") + "\nHATA " + String(e.message || e).slice(0, 700)); }
  });
}).listen(Number(process.env.S10_PORT), "127.0.0.1", () => console.log("REPL hazır"));
