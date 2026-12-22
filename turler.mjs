// Belge türleri ve uç dosyalar: sunucu kabul ediyor mu, "viewable" mi, tarayıcı çözüyor mu, yön ve saydamlık.
import { ac, chromium, giris, ciz, yukle, exifli } from "./ortak.mjs";
const { server, admin, kapat } = await ac(); const b = await chromium.launch({ headless: false, args: ["--no-proxy-server"] });
try {
  const cx = await b.newContext(), p = await cx.newPage(); await p.goto("about:blank");
  const jpg = await ciz(p, 1200, 800), saydam = await ciz(p, 600, 400, "image/png", { saydam: true }), webp = await ciz(p, 1200, 800, "image/webp");
  const dev = await ciz(p, 12000, 9000, "image/jpeg", { kalite: .5 }).catch(e => null); console.log("108 MP üretildi:", dev ? (dev.length / 1e6).toFixed(1) + " MB" : "hayır");
  const gif = Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64"), tif = Buffer.concat([Buffer.from([0x49, 0x49, 0x2a, 0]), Buffer.alloc(200)]);
  const D = [["duz.jpg", jpg], ["yon6.jpg", exifli(jpg, 6)], ["yon3.jpg", exifli(jpg, 3)], ["saydam.png", saydam], ["a.webp", webp], ["b.gif", gif], ["c.tiff", tif], ["d.heic", jpg], ["yarim.jpg", jpg.subarray(0, jpg.length >> 1)], ["bozuk.jpg", Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(3000, 7)])], ["bozuk.png", Buffer.concat([saydam.subarray(0, 60), Buffer.alloc(500, 9)])], ["dev.jpg", dev], ["e.pdf", Buffer.from("%PDF-1.4\n%%EOF")]].filter(d => d[1]);
  await giris(p, server.base);
  for (const [ad, g] of D) { const d = await yukle(admin, "tur", ad, g); if (d.hata) { console.log(ad, "→ yükleme", d.hata, d.ileti); continue; }
    const r = await p.evaluate(async id => { try { const bl = await (await fetch(`/api/workspace/documents/${id}/file`)).blob(), t = performance.now(); const m = await createImageBitmap(bl), t1 = performance.now(); const o = Math.min(1, 2200 / Math.max(m.width, m.height)), k = await createImageBitmap(bl, { resizeWidth: Math.max(1, Math.round(m.width * o)), resizeHeight: Math.max(1, Math.round(m.height * o)), resizeQuality: "high" });
        const c = document.createElement("canvas"); c.width = k.width; c.height = k.height; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(k, 0, 0); const n = (a, b) => [...x.getImageData(Math.floor(a * (c.width - 1)), Math.floor(b * (c.height - 1)), 1, 1).data].slice(0, 3); const kose = [n(.05, .05), n(.95, .05), n(.95, .95), n(.05, .95)].map(q => q[0] > 200 && q[1] < 60 ? "KIRMIZI" : q.join("/")); 
        return { boy: m.width + "x" + m.height, kucuk: k.width + "x" + k.height, coz_ms: Math.round(t1 - t), koseler: kose }; } catch (e) { return { hata: e.name + ": " + e.message }; } }, d.id);
    console.log(ad, "tür", d.kind, "viewable", d.viewable, JSON.stringify(r)); }
  // blob çerçevede betik: kural devralınıyor mu (kopya ağacında anlamlı)
  console.log("blob html betiği:", JSON.stringify(await p.evaluate(async () => { const f = document.createElement("iframe"); f.src = URL.createObjectURL(new Blob(["<script>parent.__calisti=1</scr" + "ipt>merhaba"], { type: "text/html" })); await new Promise(z => { f.onload = z; setTimeout(z, 1500); document.body.append(f); }); return { calisti: !!window.__calisti, icerik: f.contentDocument?.body?.textContent ?? null }; })));
} catch (e) { console.log("HATA", e.stack.slice(0, 500)); process.exitCode = 1; } finally { await b.close(); await kapat(); }
