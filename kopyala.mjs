// 1) CSP bugün / önerilen; 2) programın GERÇEK penceresi (HOF.modal) içinden, foto benzeri (gürültülü) 2400x3200 görselle kopya + sekme süresi; 3) çerçevesiz (CSP'ye dokunmayan) yollar; 4) panodaki html ne taşıyor.
const { ac, chromium, giris, SOHBET } = await import("/root/destek-ortam/254-hazirlik/mi2/ortak.mjs");
const { server, lan, kapat } = await ac(); console.log("KOK", process.env.KOK);
const b = await chromium.launch({ headless: false, args: ["--no-proxy-server"], ignoreDefaultArgs: ["--disable-popup-blocking"] });
const SAYFA = SOHBET.replace("gelen.push({t,k})", "gelen.push({t,k,html:e.clipboardData.getData('text/html')})").replace("const f=[...e.clipboardData.files]", "const html0=e.clipboardData.getData('text/html');const f=[...e.clipboardData.files]").replace("html:e.clipboardData.getData('text/html')", "html:html0");
let n = 0;
try { for (const [ad, adres] of [["ofis-agi", lan], ["127", server.base]]) for (const yol of (process.env.YOLLAR || "cerceve,api,secim-img,copy-olayi,bos-cerceve").split(",")) {
  if (yol === "api" && ad !== "127") continue;
  const cx = await b.newContext(); await cx.route("https://web.whatsapp.com/**", r => r.fulfill({ contentType: "text/html", body: SAYFA })); const p = await cx.newPage(); await giris(p, adres + "/");
  const en = 2300 + 2 * ++n;
  const mb = await p.evaluate(async ([yol, en]) => {
    window.__ihlal = []; document.addEventListener("securitypolicyviolation", e => __ihlal.push(e.effectiveDirective + " " + e.blockedURI));
    const c = document.createElement("canvas"); c.width = en; c.height = 3200; const x = c.getContext("2d"), d = x.createImageData(en, 3200); let s = 7; for (let i = 0; i < d.data.length; i += 4) { s = (s * 1103515245 + 12345) & 0x7fffffff; const v = 90 + ((i / 4 / en) >> 4) % 100 + (s >> 16) % 24; d.data[i] = v; d.data[i + 1] = v + (s >> 8) % 9; d.data[i + 2] = 255 - v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0);
    const bl = await new Promise(z => c.toBlob(z, "image/png")), url = URL.createObjectURL(bl); let f, im;
    if (yol === "cerceve") { f = document.createElement("iframe"); f.style.cssText = "position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;border:0"; f.src = url; await new Promise(z => { f.onload = z; setTimeout(z, 4000); document.body.append(f); }); }
    if (yol === "bos-cerceve") { f = document.createElement("iframe"); f.style.cssText = "position:fixed;left:0;top:0;width:1px;height:1px;border:0"; document.body.append(f); im = f.contentDocument.createElement("img"); im.src = url; f.contentDocument.body.append(im); await new Promise(z => { im.onload = im.onerror = z; }); }
    if (yol === "secim-img") { im = document.createElement("img"); im.src = url; im.style.cssText = "position:fixed;left:0;top:0;width:2px"; document.body.append(im); await new Promise(z => { im.onload = z; }); }
    const w = HOF.modal({ title: "WhatsApp İçin Hazırla", body: '<button type="button" class="hof-button" id="dn">Kopyala</button>' });
    w.dialog.querySelector("#dn").onclick = async () => { const t = performance.now(); let ok; try {
      if (yol === "api") { await navigator.clipboard.write([new ClipboardItem({ "image/png": bl })]); ok = true; }
      else if (yol === "cerceve") { f.contentWindow.focus(); ok = f.contentDocument.execCommand("copy"); window.focus(); }
      else if (yol === "copy-olayi") { const h = e => { e.preventDefault(); e.stopImmediatePropagation(); e.clipboardData.items.add(new File([bl], "a.png", { type: "image/png" })); }; document.addEventListener("copy", h, true); ok = document.execCommand("copy"); document.removeEventListener("copy", h, true); }
      else { const dc = im.ownerDocument, r = dc.createRange(); r.selectNode(im); const se = dc.getSelection(); se.removeAllRanges(); se.addRange(r); dc.defaultView.focus(); ok = dc.execCommand("copy"); }
    } catch (e) { ok = e.name + ": " + e.message; } const t1 = performance.now(); const s = window.open("https://web.whatsapp.com/send?phone=905001112233", "cz"); window.__s = { ok, ms: Math.round(t1 - t), sekme: !!s, odak: document.activeElement?.id || document.activeElement?.tagName }; };
    return +(bl.size / 1e6).toFixed(1); }, [yol, en]);
  await p.waitForTimeout(400); await p.click("#dn"); await p.waitForFunction(() => window.__s, null, { timeout: 15000 }); const s = await p.evaluate(() => __s), ih = await p.evaluate(() => __ihlal);
  await p.waitForTimeout(500); const w = cx.pages().find(q => q !== p); let g = []; if (w) { await w.bringToFront(); await w.click("#alan"); await w.keyboard.press("Control+V"); await w.waitForFunction(() => gelen.length, null, { timeout: 8000 }).catch(() => {}); g = await w.evaluate(() => gelen); }
  const boy = g[0]?.k[0]?.boy; console.log(ad, yol, mb + " MB", JSON.stringify(s), "yapışan", boy || "RESİM YOK", boy === en + "x3200" ? "DOĞRU" : "≠ " + en, "| türler", g[0]?.t.join("+"), "| ihlal", ih.join(";") || "-", "| html", JSON.stringify((g[0]?.html || "").slice(0, 160))); await cx.close();
} } catch (e) { console.log("HATA", e.stack.slice(0, 600)); process.exitCode = 1; } finally { await b.close(); await kapat(); }
