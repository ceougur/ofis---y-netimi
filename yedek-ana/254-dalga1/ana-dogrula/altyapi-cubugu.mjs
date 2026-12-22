// Ana oturumun kendi ölçümü: Operatör Merkezi'nin Altyapı çubukları yüzdeye göre mi doluyor? (site deposu a5ca5b4, sayfanın kendi güvenlik başlığıyla, taklit uç)
import { createRequire } from "node:module";
const { chromium } = createRequire("/home/user/ofis---y-netimi/")("playwright");
const { ac } = await import("/root/destek-ortam/254-hazirlik/dalga1/operator/taklit-uc.mjs");
const { s, adres, kapat } = await ac();
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const konsol = []; p.on("console", m => { if (/style|Content Security/i.test(m.text())) konsol.push(m.text().slice(0, 160)); });
await p.goto(`${adres}/admin#overview`);
await p.waitForSelector(".meter .bar i", { state: "attached", timeout: 20000 });
const olcu = await p.$$eval(".meter", ms => ms.map(m => { const k = m.querySelector(".bar"), i = k.querySelector("i"); return { ad: m.querySelector(".meter-head span").textContent, yazi: m.querySelector("small").textContent.slice(0, 22), stil: i.getAttribute("style"), kutu: Math.round(k.getBoundingClientRect().width * 10) / 10, dolu: Math.round(i.getBoundingClientRect().width * 10) / 10 }; }));
for (const o of olcu) console.log(`${o.ad} | ${o.yazi} | yazılan stil ${o.stil} | kutu ${o.kutu} px | dolu ${o.dolu} px | %${Math.round(o.dolu / o.kutu * 100)}`);
console.log("tarayıcının uyarısı:", konsol[0] || "yok");
await b.close(); kapat();
