// Adlı sekme yeniden kullanılınca: ikinci numaranın sayfası GEÇ gelirken (3 sn) kullanıcı hemen Ctrl+V basarsa resim kimin sohbetine düşer?  Karşılaştırma: her seferinde yeni sekme.
const { ac, chromium, giris } = await import("/root/destek-ortam/254-hazirlik/mi2/ortak.mjs");
const { server, lan, kapat } = await ac(); const b = await chromium.launch({ headless: false, args: ["--no-proxy-server"], ignoreDefaultArgs: ["--disable-popup-blocking"] });
try { for (const [ad, adres] of [["ofis-agi", lan], ["127", server.base]]) for (const hedef of ["hof-whatsapp", "_blank"]) {
  const cx = await b.newContext(); let n = 0; const gelen = [];
  await cx.exposeFunction("__yapisti", x => { gelen.push(x); });
  await cx.route("https://web.whatsapp.com/**", async r => { if (++n > 1) await new Promise(z => setTimeout(z, 3000)); await r.fulfill({ contentType: "text/html", body: `<!doctype html><meta charset=utf-8><div id=alan contenteditable style="height:80vh"></div><script>const kim=new URL(location.href).searchParams.get("phone");document.title=kim;document.getElementById("alan").focus();document.addEventListener("paste",e=>{e.preventDefault();__yapisti(kim+" sohbetine yapıştı")})</script>` }).catch(() => {}); });
  const p = await cx.newPage(); await giris(p, adres + "/");
  await p.evaluate(h => { const d = document.createElement("button"); d.id = "dn"; d.style.cssText = "position:fixed;left:10px;top:10px;z-index:999999"; d.textContent = "x"; document.body.append(d); let k = 0; d.onclick = () => { const w = window.open("https://web.whatsapp.com/send?phone=" + ["905001112233", "905004445566"][k++], h); window.__w = !!w; }; }, hedef);
  await p.click("#dn"); await p.waitForTimeout(1200); await p.bringToFront(); await p.click("#dn"); await p.waitForTimeout(700);
  const on = []; for (const q of cx.pages()) if (q !== p) on.push(await Promise.race([q.evaluate(() => [document.title, document.visibilityState, document.hasFocus()]).catch(() => ["yükleniyor"]), new Promise(z => setTimeout(() => z(["yükleniyor"]), 500))]));
  const son = cx.pages().filter(q => q !== p).at(-1); await son.keyboard.press("Control+V").catch(() => {}); await p.waitForTimeout(400);
  console.log(ad, hedef, "| 2. basıştan 0,7 sn sonra açık sohbetler", JSON.stringify(on), "| hemen Ctrl+V →", gelen.join(", ") || "hiçbir yere yapışmadı"); await cx.close();
}
  // noopener ile dönen değer
  const cx = await b.newContext(); await cx.route("https://web.whatsapp.com/**", r => r.fulfill({ contentType: "text/html", body: "x" })); const p = await cx.newPage(); await giris(p, lan + "/");
  await p.evaluate(() => { const d = document.createElement("button"); d.id = "dn"; d.style.cssText = "position:fixed;left:10px;top:10px;z-index:999999"; d.textContent = "x"; document.body.append(d); d.onclick = () => { window.__w = String(window.open("https://web.whatsapp.com/", "_blank", "noopener")); }; });
  await p.click("#dn"); await p.waitForTimeout(800); console.log("noopener ile açılan sekme sayısı", cx.pages().length - 1, "dönen değer", await p.evaluate(() => __w));
} catch (e) { console.log("HATA", e.stack.slice(0, 500)); process.exitCode = 1; } finally { await b.close(); await kapat(); }
