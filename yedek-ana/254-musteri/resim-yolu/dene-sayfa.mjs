// Deneme sayfası (kullanıcıya giden dosya) uçtan uca: dosya olarak ve LAN http'den açılır → düğme → öbür tarayıcıda Ctrl+V → gelen tek resmin ölçüsü ve renkleri.
import { createRequire } from "node:module";
import http from "node:http";
import os from "node:os";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright");
const HTML = path.resolve(process.argv[2] || "whatsapp-resim-deneme.html"), CIKTI = process.argv[3] || ".";
const lan = Object.values(os.networkInterfaces()).flat().find(a => a.family === "IPv4" && !a.internal)?.address;
const SOHBET = `<!doctype html><meta charset=utf-8><title>sohbet</title><div id=alan contenteditable style="height:80vh;border:4px dashed #888"></div><script>window.gelen=[];document.addEventListener('paste',async e=>{e.preventDefault();const f=[...e.clipboardData.files],k={turler:[...e.clipboardData.types],dosya:[]};for(const x of f){const m=await createImageBitmap(x);const c=new OffscreenCanvas(m.width,m.height),g=c.getContext('2d');g.drawImage(m,0,0);const p=(a,b)=>[...g.getImageData(Math.floor(m.width*a),Math.floor(m.height*b),1,1).data.slice(0,3)].join(',');k.dosya.push({ad:x.name,tur:x.type,bayt:x.size,boy:m.width+'x'+m.height,sol_ust:p(.02,.02),sag_alt:p(.98,.98)})}gelen.push(k)});</script>`;
const srv = http.createServer((q, y) => { y.writeHead(200, { "content-type": "text/html; charset=utf-8" }); y.end(q.url.startsWith("/sohbet") ? SOHBET : fs.readFileSync(HTML)); });
await new Promise(z => srv.listen(5198, "0.0.0.0", z));
const ac = kanal => chromium.launch({ ...(kanal ? { channel: kanal } : {}), headless: false, args: ["--no-proxy-server"] });
const pk = process.env.PROGRAM_KANAL || "", sk = process.env.SOHBET_KANAL || "";
const bp = await ac(pk), bs = await ac(sk);
console.log(`platform ${os.platform()} · sayfa: ${pk || "chromium"} ${bp.version()} · sohbet: ${sk || "chromium"} ${bs.version()}`);
const sohbet = await (await bs.newContext()).newPage(); await sohbet.goto("http://127.0.0.1:5198/sohbet");
let hata = 0;
for (const [yer, adres] of [["dosyadan açılınca", pathToFileURL(HTML).href], ["LAN http (öbür bilgisayarlar)", `http://${lan}:5198/`]]) {
  const cx = await bp.newContext({ viewport: { width: 1100, height: 1000 } }), s = await cx.newPage(), hatalar = []; s.on("pageerror", e => hatalar.push(e.message)); s.on("console", m => m.type() === "error" && hatalar.push(m.text()));
  await s.goto(adres); await s.waitForFunction(() => window.basladi && !document.getElementById("kopyala").disabled, null, { timeout: 60000 });
  for (const isaretsiz of [0, 1, 2, 3]) {
    for (let i = 0; i < isaretsiz; i++) await s.locator("#liste input").nth(i).uncheck();
    await s.waitForFunction(() => !document.getElementById("kopyala").disabled); if (CIKTI) await s.screenshot({ path: path.join(CIKTI, `sayfa-${yer.startsWith("LAN") ? "lan" : "dosya"}-${4 - isaretsiz}.png`), fullPage: true });
    const n = await sohbet.evaluate(() => gelen.length), t0 = Date.now(); await s.bringToFront(); await s.click("#kopyala"); await s.waitForFunction(() => document.getElementById("sonuc").textContent); const t1 = Date.now();
    const m = await s.evaluate(() => ({ yol: window.yol, sonuc: document.getElementById("sonuc").textContent, boyut: window.boyut, guvenli: isSecureContext }));
    await sohbet.bringToFront(); await sohbet.click("#alan"); await sohbet.keyboard.press("Control+V"); let g = null; try { await sohbet.waitForFunction(k => gelen.length > k, n, { timeout: 20000 }); g = await sohbet.evaluate(() => gelen.at(-1)); } catch { /* yok */ }
    const iyi = g?.dosya.length === 1 && g.dosya[0].boy === m.boyut; if (!iyi) hata++;
    console.log(JSON.stringify({ yer, resim: 4 - isaretsiz, iyi, kopya_ms: t1 - t0, yapistirma_ms: Date.now() - t1, ...m, gelen: g?.dosya ?? "yok" }));
    for (let i = 0; i < isaretsiz; i++) await s.locator("#liste input").nth(i).check();
    await s.waitForFunction(() => !document.getElementById("kopyala").disabled);
  }
  console.log(`${yer}: sayfa hatası ${hatalar.length}${hatalar.length ? " " + hatalar.join(" | ").slice(0, 300) : ""}`); hata += hatalar.length; await cx.close();
}
await bp.close(); await bs.close(); srv.close(); console.log(hata ? `KIRMIZI ${hata}` : "YEŞİL"); process.exit(hata ? 1 : 0);
