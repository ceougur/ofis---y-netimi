// İkinci deneme sayfası uçtan uca: numara → düğme → sohbet sekmesi (web.whatsapp.com yerine yerel taklit; ağa çıkılmaz) → bilgiler kutuda → Ctrl+V → gelen tek resim.
// Açılır pencere engeli AÇIK bırakılır (Playwright varsayılanı kapatır). Taklit yalnız bağlantıyı ve yapıştırılanı denetler; gerçek WhatsApp'ın yazıyı resim altına alıp almadığını GÖSTERMEZ.
import { createRequire } from "node:module";
import http from "node:http";
import os from "node:os";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright");
const HTML = path.resolve(process.argv[2]), CIKTI = process.argv[3], kanal = process.env.PROGRAM_KANAL || "";
const lan = Object.values(os.networkInterfaces()).flat().find(a => a.family === "IPv4" && !a.internal)?.address;
const SOHBET = `<!doctype html><meta charset=utf-8><title>sohbet</title><div id=alan contenteditable style="height:80vh;border:4px dashed #888;white-space:pre-wrap"></div><script>const q=new URLSearchParams(location.search);window.telefon=q.get('phone');document.getElementById('alan').textContent=q.get('text')||'';window.gelen=[];document.addEventListener('paste',async e=>{e.preventDefault();const f=[...e.clipboardData.files],k=[];for(const x of f){const m=await createImageBitmap(x);k.push({tur:x.type,bayt:x.size,boy:m.width+'x'+m.height})}gelen.push(k)});</script>`;
const srv = http.createServer((q, y) => { y.writeHead(200, { "content-type": "text/html; charset=utf-8" }); y.end(fs.readFileSync(HTML)); });
await new Promise(z => srv.listen(0, "0.0.0.0", z)); const PORT = srv.address().port;
const b = await chromium.launch({ ...(kanal ? { channel: kanal } : {}), headless: false, args: ["--no-proxy-server"], ignoreDefaultArgs: ["--disable-popup-blocking"] });
console.log(`platform ${os.platform()} · ${kanal || "chromium"} ${b.version()}`);
let hata = 0;
const olc = async ([yer, adres]) => {
  const cx = await b.newContext({ viewport: { width: 1180, height: 1000 } }), hatalar = [];
  await cx.route("https://web.whatsapp.com/**", r => r.fulfill({ contentType: "text/html; charset=utf-8", body: SOHBET }));
  const s = await cx.newPage(); s.on("pageerror", e => hatalar.push(e.message)); s.on("console", m => m.type() === "error" && hatalar.push(m.text()));
  await s.goto(adres); const hazir = () => s.waitForFunction(() => window.basladi && !document.getElementById("ac").disabled, null, { timeout: 60000 }); await hazir();
  for (const kip of ["yazi", "icinde"]) {                                  // numarasız: WhatsApp İçin Kopyala → sohbeti kişi açar → Ctrl+V; bilgiler resmin içinde
    await s.check(`input[name=yol][value=${kip}]`); await hazir(); const onceki = await s.evaluate(() => boyut); await s.bringToFront(); await s.click("#kopya");
    await s.waitForFunction(() => /^Kopyalan/.test(document.getElementById("sonuc").textContent), null, { timeout: 15000 }); const k = await cx.newPage(); await k.goto("https://web.whatsapp.com/"); await k.click("#alan"); await k.keyboard.press("Control+V"); await k.waitForFunction(() => gelen.length > 0, null, { timeout: 20000 }).catch(() => {});
    const g = await k.evaluate(() => gelen.at(-1) || []), m = await s.evaluate(() => ({ boyut, kip: document.querySelector("input[name=yol]:checked").value, yol, sonuc: document.getElementById("sonuc").textContent }));
    const iyi = g.length === 1 && g[0].boy === m.boyut && m.kip === "icinde" && (kip === "yazi") === /resmin içine alındı/.test(m.sonuc) && (kip === "icinde" || m.boyut !== onceki); if (!iyi) hata++;
    console.log(JSON.stringify({ yer, kopyala: kip, iyi, boyut: m.boyut, ...(iyi ? {} : { g, m, onceki }) })); if (CIKTI && kip === "yazi") await s.screenshot({ path: path.join(CIKTI, `${yer}-kopyala.png`), fullPage: true }); await k.close(); await s.bringToFront();
  }
  await s.click("#ac"); const bos = await s.textContent("#sonuc"); await s.fill("#no", "12345"); await s.click("#ac"); const yanlis = await s.textContent("#sonuc");
  if (cx.pages().length !== 1 || !/05xx/.test(bos) || !/05xx/.test(yanlis)) { hata++; console.log(yer, "NUMARASIZ", cx.pages().length, bos, yanlis); }
  await s.fill("#no", "0500 111 22 33");
  for (const kip of (process.env.KIP || "yazi,icinde").split(",")) {
    await s.setChecked("#doldur", process.env.DOLDUR !== "0"); await s.check(`input[name=yol][value=${kip}]`);
    for (const isaretsiz of [0, 2, 3]) {
      for (let i = 0; i < isaretsiz; i++) await s.locator("#liste input").nth(i).uncheck();
      await hazir(); if (CIKTI) await s.screenshot({ path: path.join(CIKTI, `${yer}-${kip}-${process.env.DOLDUR === "0" ? "kirpmasiz-" : ""}${4 - isaretsiz}.png`), fullPage: true });
      const once = cx.pages().length, t0 = Date.now(), gelis = once === 1 ? cx.waitForEvent("page", { timeout: 15000 }) : null; if (once > 1) await cx.pages().find(p => p !== s).evaluate(() => { window.eski = true; }); await s.bringToFront(); await s.click("#ac");
      const w = gelis ? await gelis.catch(() => null) : cx.pages().find(p => p !== s); if (!w) { hata++; console.log(yer, kip, "SEKME AÇILMADI", await s.textContent("#sonuc")); continue; }
      await s.waitForFunction(() => /kopyalandı/.test(document.getElementById("sonuc").textContent)); await w.waitForFunction(() => !window.eski && window.gelen && document.getElementById("alan"), null, { timeout: 15000 });
      const t1 = Date.now(); await w.bringToFront(); await w.click("#alan"); await w.keyboard.press("Control+V"); await w.waitForFunction(() => gelen.length > 0, null, { timeout: 20000 }).catch(() => {});
      const g = await w.evaluate(() => ({ telefon, yazi: document.getElementById("alan").innerText.trim(), gelen: gelen.at(-1) || [] })), m = await s.evaluate(() => ({ boyut, yol, sonuc: document.getElementById("sonuc").textContent }));
      const satir = g.yazi ? g.yazi.split("\n").length : 0, iyi = g.telefon === "905001112233" && g.gelen.length === 1 && g.gelen[0].boy === m.boyut && (kip === "yazi" ? satir === 7 && !/Ev Sahibi|0500 000/.test(g.yazi) : !g.yazi) && cx.pages().length === 2; if (!iyi) hata++;
      console.log(JSON.stringify({ yer, kip, resim: 4 - isaretsiz, iyi, sekme: cx.pages().length, ac_ms: t1 - t0, yol: m.yol, boyut: m.boyut, MB: +(g.gelen[0]?.bayt / 1e6).toFixed(1), yazi_satir: satir, ...(iyi ? {} : { g, m }) }));
      for (let i = 0; i < isaretsiz; i++) await s.locator("#liste input").nth(i).check(); await hazir();
    }
  }
  console.log(`${yer}: sayfa hatası ${hatalar.length}${hatalar.length ? " " + hatalar.join(" | ").slice(0, 300) : ""}`); hata += hatalar.length; await cx.close();
};
const YER = (process.env.YER || "dosya,lan").split(",");                 // parçalı koşu: her parça kendi ekranında (EKRAN=:98), pano ekrana aittir
for (const y of [["dosya", pathToFileURL(HTML).href], ["lan", `http://${lan}:${PORT}/`]]) if (YER.includes(y[0])) await olc(y);
await b.close(); srv.close(); console.log(hata ? `KIRMIZI ${hata}` : "YEŞİL"); process.exit(hata ? 1 : 0);
