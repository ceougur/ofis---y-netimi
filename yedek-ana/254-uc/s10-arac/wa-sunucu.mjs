// Son inceleme için: programı YEREL SAHTE Meta ile, bağlı ve şablonları onaylı açar (gerçek servise istek yok). Kullanım: s10.sh <ad> wa <kod ağacı> <saat ISO>
// Giden iletiler <klasör>/wa-giden.json dosyasına yazılır (alıcı, şablon, değişkenler).
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const imp = p => import(pathToFileURL(`${process.env.KOD}/${p}`).href);
const { ADMIN_PASSWORD } = await imp("test/helpers.mjs");
const { URLS, startWa } = await imp("test/whatsapp-248-ortak.mjs");
const ctx = await startWa({ now: { time: process.argv[2], fixed: true } });
for (const [ad, r] of [["bağlantı", await ctx.api.post(`${URLS.conn}/test`, {})], ["şablon", await ctx.api.post("/api/workspace/whatsapp/templates/ensure", {})]]) if (r.status !== 200) throw new Error(`${ad} ${r.status}`);
console.log(`HAZIR ${ctx.server.base} kullanıcı: admin parola: ${ADMIN_PASSWORD}`);
let n = -1;
let mesgul = false;
setInterval(async () => {
  if (mesgul) return;
  mesgul = true;
  try {
    await ctx.drain();
    const m = ctx.messages();
    if (m.length !== n) writeFileSync(`${process.env.S10_KLASOR}/wa-giden.json`, JSON.stringify(m.map(x => ({ alici: x.to, sablon: x.template, degisken: x.params })), null, 1)), (n = m.length);
  } catch (e) { console.log("işçi:", e.message); }
  mesgul = false;
}, 1500);
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => process.exit(0));
