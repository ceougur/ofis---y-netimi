// 1) Gizli çerçeve bugünkü güvenlik kuralına takılıyor mu; en dar izin hangisi; 2) kopyalama http / 127.0.0.1; 3) adlı sekme yeniden kullanılıyor mu.
import { ac, chromium, lanIp, giris, ciz, yukle, SOHBET } from "./ortak.mjs";
const { server, admin, lan, kapat } = await ac();
const b = await chromium.launch({ headless: process.env.BASSIZ === "1", args: ["--no-proxy-server"], ignoreDefaultArgs: ["--disable-popup-blocking"] });
console.log("tarayıcı", b.version(), "başsız", process.env.BASSIZ === "1", "sunucu", server.base, "lan", lan);
const cerceveDene = (p, src) => p.evaluate(async src => {
  const c = document.createElement("canvas"); c.width = 300; c.height = 200; const x = c.getContext("2d"); x.fillStyle = "#0a0"; x.fillRect(0, 0, 300, 200);
  const bl = await new Promise(z => c.toBlob(z, "image/png")); window.__blob = bl; const ihlal = []; document.addEventListener("securitypolicyviolation", e => ihlal.push(e.effectiveDirective + " ← " + e.blockedURI));
  const f = document.createElement("iframe"); f.src = src === "blob" ? URL.createObjectURL(bl) : src; f.style.cssText = "position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;border:0";
  await new Promise(z => { f.onload = z; f.onerror = z; setTimeout(z, 3000); document.body.append(f); }); window.__f = f; await new Promise(z => setTimeout(z, 200));
  let tur = null; try { tur = f.contentDocument?.contentType ?? "erişilemez"; } catch (e) { tur = e.name; }
  return { tur, resim: f.contentDocument?.images?.length ?? 0, ihlal };
}, src);
const kopyala = async (cx, p, yol) => {
  await p.evaluate(yol => { const d = document.createElement("button"); d.id = "dn"; d.textContent = "x"; d.style.cssText = "position:fixed;left:10px;top:10px;z-index:999999"; document.body.append(d);
    d.onclick = async () => { try { if (yol === "api") { await navigator.clipboard.write([new ClipboardItem({ "image/png": __blob })]); window.__s = "api tamam"; } else { __f.contentWindow.focus(); window.__s = "execCommand " + __f.contentDocument.execCommand("copy"); window.focus(); } } catch (e) { window.__s = "HATA " + e.name + ": " + e.message; } }; }, yol);
  await p.bringToFront(); await p.click("#dn"); await p.waitForFunction(() => window.__s); const s = await p.evaluate(() => __s);
  const w = await cx.newPage(); await w.goto("https://web.whatsapp.com/"); await w.click("#alan"); await w.keyboard.press("Control+V"); await w.waitForTimeout(700); const g = await w.evaluate(() => gelen); await w.close(); return { s, gelen: JSON.stringify(g) };
};
try {
  const g0 = await b.newContext(), p0 = await g0.newPage(); await p0.goto("about:blank"); const jpg = await ciz(p0, 800, 600); await g0.close();
  const key = (await admin.get("/api/workspace/records")).data?.data?.[0]?.caseKey || "deneme-1"; const bel = await yukle(admin, key, "a.jpg", jpg);
  for (const [ad, host] of [["http-lan", lan], ["127", server.base]]) for (const izin of [process.env.IZIN || "bugünkü"]) {
    const cx = await b.newContext(); await cx.route("https://web.whatsapp.com/**", r => r.fulfill({ contentType: "text/html", body: SOHBET }));
    const p = await cx.newPage(); await giris(p, host + "/");
    const guvenli = await p.evaluate(() => [isSecureContext, !!navigator.clipboard?.write]);
    console.log(`\n[${ad} · ${izin}] güvenli bağlam / pano API: ${guvenli}`);
    if (izin === "bugünkü") console.log("  resim adresi çerçevede:", JSON.stringify(await cerceveDene(p, `/api/workspace/documents/${bel.id}/file`)));
    console.log("  blob çerçevede:", JSON.stringify(await cerceveDene(p, "blob")));
    console.log("  çerçeveyle kopya:", JSON.stringify(await kopyala(cx, p, "cerceve")));
    if (guvenli[1] && izin === "bugünkü") { await p.evaluate(() => { document.getElementById("dn").remove(); window.__s = null; }); console.log("  pano API kopya:", JSON.stringify(await kopyala(cx, p, "api"))); }
    if (izin === "bugünkü") {                                            // adlı sekme: iki kez aç
      await p.evaluate(() => { document.getElementById("dn").remove(); const d = document.createElement("button"); d.id = "ac"; d.style.cssText = "position:fixed;left:10px;top:10px;z-index:999999"; d.textContent = "x"; document.body.append(d); d.onclick = () => { const w = window.open("https://web.whatsapp.com/send?phone=905001112233", "destekofis-whatsapp"); window.__w = [!!w, w?.closed]; setTimeout(() => window.__w.push(w?.closed), 800); }; });
      const n0 = cx.pages().length; await p.click("#ac"); await p.waitForTimeout(1200); const n1 = cx.pages().length, w1 = await p.evaluate(() => __w); await p.bringToFront(); await p.click("#ac"); await p.waitForTimeout(1200); console.log(`  adlı sekme: ${n0} → ${n1} → ${cx.pages().length}; dönen pencere [var, kapalı, 0,8 sn sonra kapalı] ${JSON.stringify(w1)} (COOP ${ad})`);
    }
    await cx.close();
  }
} finally { await b.close(); await kapat(); }
