// Yalnız TAŞIMA katmanı: kapsayıcının HTTPS vekili üzerinden istek (Node 22 fetch vekili desteklemiyor). Güncelleyicinin mantığı değişmez.
import https from "node:https"; import http from "node:http"; import { Readable } from "node:stream"; import { createRequire } from "node:module";
const require = createRequire("/home/user/ofis---y-netimi/package.json");
const { HttpsProxyAgent } = require("https-proxy-agent");
const agent = process.env.HTTPS_PROXY ? new HttpsProxyAgent(process.env.HTTPS_PROXY) : undefined;
export async function tasimaFetch(url, opts = {}, hops = 0) {
  const u = new URL(url);
  const lib = u.protocol === "https:" ? https : http;
  const res = await new Promise((resolve, reject) => {
    const req = lib.request(u, { method: "GET", headers: opts.headers || {}, agent: u.protocol === "https:" ? agent : undefined, signal: opts.signal }, resolve);
    req.on("error", reject); req.end();
  });
  if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location && opts.redirect !== "manual") {
    res.resume(); if (hops > 10) throw new Error("çok yönlendirme");
    return tasimaFetch(new URL(res.headers.location, u).href, opts, hops + 1);
  }
  const h = new Headers(); for (const [k, v] of Object.entries(res.headers)) h.set(k, Array.isArray(v) ? v.join(", ") : String(v));
  const r = new Response([204, 304].includes(res.statusCode) ? null : Readable.toWeb(res), { status: res.statusCode, headers: h });
  Object.defineProperty(r, "url", { value: u.href });
  return r;
}
