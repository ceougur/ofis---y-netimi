// Görsel hazırlama ölçümü, PROGRAMIN içinden (belge uçları, giriş yapılmış sayfa). YOL=tam: çözülen resimler tam boy tutulur (deneme sayfası gibi); YOL=kucuk: tek tek çözülür, hemen küçültülür, bırakılır.
import fs from "node:fs"; import { ac, chromium, giris, ciz, yukle, exifli } from "./ortak.mjs";
const yer = fs.readFileSync("/root/destek-ortam/ana-yedek/yedek-ana/254-musteri/resim-yolu/yerlesim.mjs", "utf8").replaceAll("export function", "function");
const { server, admin, kapat } = await ac(); const YOL = process.env.YOL || "kucuk", ADET = (process.env.ADET || "1,4,10,20").split(",").map(Number);
const srv = await chromium.launchServer({ headless: false, args: ["--no-proxy-server"] }); const b = await chromium.connect(srv.wsEndpoint()); const kok = srv.process().pid;
const agac = () => { const cocuk = {}; for (const d of fs.readdirSync("/proc")) if (/^\d+$/.test(d)) try { const s = fs.readFileSync(`/proc/${d}/stat`, "utf8"); const pp = s.slice(s.lastIndexOf(")") + 2).split(" ")[1]; (cocuk[pp] ||= []).push(d); } catch { } const l = []; const g = p => { l.push(p); (cocuk[p] || []).forEach(g); }; g(String(kok)); return l; };
const bellek = () => { let t = 0; for (const p of agac()) try { t += Number(/^Pss:\s+(\d+)/m.exec(fs.readFileSync(`/proc/${p}/smaps_rollup`, "utf8"))[1]); } catch { } return Math.round(t / 1024); };
try {
  const cx = await b.newContext({ viewport: { width: 1366, height: 768 } }), p = await cx.newPage(); await p.goto("about:blank");
  const jpg = [await ciz(p, 4032, 3024, "image/jpeg", { renk: 10 }), await ciz(p, 4032, 3024, "image/jpeg", { renk: 200 })]; const id = []; let toplam = 0;
  for (let i = 0; i < Math.max(...ADET); i++) { const g = Buffer.concat([exifli(jpg[i % 2], i % 3 ? 1 : 6), Buffer.from("u" + i)]); toplam += g.length; const d = await yukle(admin, "olcum", `foto-${i}.jpg`, g); if (!d.id) throw Error(JSON.stringify(d)); id.push(d.id); }
  console.log("tek dosya MB", (jpg[0].length / 1e6).toFixed(1), (jpg[1].length / 1e6).toFixed(1)); await giris(p, server.base); await p.addScriptTag({ content: "" }).catch(() => {}); await p.evaluate(yer + ";window.yerlestir=yerlestir;window.kaynak=kaynak"); await p.waitForTimeout(500);
  for (const n of ADET) { const once = bellek(); let tepe = once; const z = setInterval(() => { tepe = Math.max(tepe, bellek()); }, 120);
    const r = await p.evaluate(async ([ids, yol]) => {
      const t0 = performance.now(), s = []; let agir = 0, son = performance.now(), dur = false; (function kare() { const t = performance.now(); agir = Math.max(agir, t - son); son = t; if (!dur) setTimeout(kare, 0); })();
      const hedef = ids.length > 1 ? 2200 : 3200;
      for (const i of ids) { const bl = await (await fetch(`/api/workspace/documents/${i}/file`)).blob(); let m = await createImageBitmap(bl); const w = m.width, h = m.height; if (yol === "kucuk") { const o = Math.min(1, hedef / Math.max(w, h)); if (o < 1) { const k = await createImageBitmap(m, { resizeWidth: Math.round(w * o), resizeHeight: Math.round(h * o), resizeQuality: "high" }); m.close(); m = k; } } s.push({ m, w, h }); }
      const t1 = performance.now(); const y = yerlestir(s.map(q => ({ w: q.w, h: q.h })), { uzun: 3200, ekran: 1.9, kirp: s.length > 1 ? .2 : 0 }); const t2 = performance.now();
      const c = document.createElement("canvas"); c.width = y.w; c.height = y.h; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = "high"; s.forEach((q, i) => { const k = y.kutu[i]; x.drawImage(q.m, ...kaynak(q.m.width, q.m.height, k), k.x, k.y, k.w, k.h); });
      const t3 = performance.now(); const png = await new Promise(z => c.toBlob(z, "image/png")); const t4 = performance.now(); const jpeg = await new Promise(z => c.toBlob(z, "image/jpeg", .92)); const t5 = performance.now(); s.forEach(q => q.m.close()); dur = true;
      const enBuyuk = Math.max(...y.kutu.map((k, i) => Math.max(k.w, k.h))); const v = t => Math.round(t);
      return { boy: y.w + "x" + y.h, coz: v(t1 - t0), yerlesim: v(t2 - t1), ciz: v(t3 - t2), png: v(t4 - t3), pngMB: +(png.size / 1e6).toFixed(1), jpeg: v(t5 - t4), jpegMB: +(jpeg.size / 1e6).toFixed(1), toplam_png: v(t4 - t0), en_uzun_takilma: v(agir), enBuyukKutu: enBuyuk, ilk: s[0].w + "x" + s[0].h };
    }, [id.slice(0, n), YOL]); await p.waitForTimeout(300); clearInterval(z); console.log(JSON.stringify({ yol: YOL, resim: n, ...r, bellek_once_MB: once, bellek_tepe_MB: tepe })); }
} catch (e) { console.log("HATA", e.message.slice(0, 400)); process.exitCode = 1; } finally { await b.close().catch(() => {}); await srv.close(); await kapat(); }
console.log("yük", fs.readFileSync("/proc/loadavg", "utf8").trim());
