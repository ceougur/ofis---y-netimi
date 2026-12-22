// MI-2 kabul betiklerinin ortak parçası: hücre defteri, sunucu + uydurma veri, sanal ekran + tarayıcı, ölçülebilir resim, sahte WhatsApp, pano okuma.
import net from "node:net"; import path from "node:path"; import os from "node:os"; import zlib from "node:zlib"; import { spawn } from "node:child_process";
import { createRequire } from "node:module"; import { pathToFileURL } from "node:url";
export const KOK = process.env.KOK; if (!KOK) { console.log("KOK verilmedi"); process.exit(2); }
export const H = await import(pathToFileURL(path.join(KOK, "test/helpers.mjs")).href);
export const DIZGI = await import(pathToFileURL(process.env.DIZGI || "/root/destek-ortam/ana-yedek/yedek-ana/254-musteri/resim-yolu/yerlesim.mjs").href); // kullanıcının onayladığı dizgi
export const bekle = ms => new Promise(z => setTimeout(z, ms));

// ---------- Hücre defteri ----------
export class Yok extends Error {}                                        // "özellik yok": TUTMADI sayılır, HATA değil
export function defter(BUGUN_TUTMAZ) {
  const s = []; const satir = (no, ad, bek, gor, d) => { s.push({ no, d }); console.log(`${no} | ${ad} | beklenen ${bek} | görülen ${String(gor).replace(/\s+/g, " ").slice(0, 420)} | ${d}`); };
  const hucre = async (no, ad, beklenen, is) => { // is() → [tuttu mu, görülen]
    try { const [iyi, gor] = await is(); satir(no, ad, beklenen, typeof gor === "string" ? gor : JSON.stringify(gor), iyi ? "TUTTU" : "TUTMADI"); }
    catch (e) { satir(no, ad, beklenen, e instanceof Yok ? `özellik yok: ${e.message}` : `HATA: ${e.message}`, e instanceof Yok ? "TUTMADI" : "HATA"); } };
  const bitir = t0 => { const say = d => s.filter(x => x.d === d).length, kotu = s.filter(x => x.d !== "TUTTU").map(x => x.no); let kod = kotu.length || !s.length ? 1 : 0;
    if (process.argv.includes("--bugun")) { const f = kotu.filter(n => !BUGUN_TUTMAZ.includes(n)), g = BUGUN_TUTMAZ.filter(n => !kotu.includes(n)); kod = f.length || g.length || say("HATA") ? 1 : 0;
      console.log(kod ? `BUGÜN FARKI: listede yok ama tutmadı [${f}] · listede var ama tuttu / koşmadı [${g}]` : "BUGÜN: liste birebir"); }
    console.log(`süre ${((Date.now() - t0) / 1000).toFixed(1)} sn`); console.log(`hücre ${s.length} · tuttu ${say("TUTTU")} · tutmadı ${say("TUTMADI")} · hata ${say("HATA")}`); return kod; };
  return { hucre, bitir };
}

// ---------- Resim: her pikselin rengi resimdeki YERİNİ söyler (kırmızı = soldan pay, yeşil = üstten pay), mavi = resmin kimliği ----------
const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = b => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const parca = (t, d) => { const u = Buffer.alloc(4), k = Buffer.alloc(4), g = Buffer.concat([Buffer.from(t, "latin1"), d]); u.writeUInt32BE(d.length); k.writeUInt32BE(crc(g)); return Buffer.concat([u, g, k]); };
export function png(w, h, mavi) {
  const ham = Buffer.alloc((w * 3 + 1) * h); for (let y = 0, i = 0; y < h; y++) { i++; const g = Math.round(y / (h - 1) * 255); for (let x = 0; x < w; x++) { ham[i++] = Math.round(x / (w - 1) * 255); ham[i++] = g; ham[i++] = mavi; } }
  const b = Buffer.alloc(13); b.writeUInt32BE(w, 0); b.writeUInt32BE(h, 4); b[8] = 8; b[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), parca("IHDR", b), parca("IDAT", zlib.deflateSync(ham, { level: 1 })), parca("IEND", Buffer.alloc(0))]);
}
export const PDF = Buffer.from("%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF");
export const TIFF = Buffer.from([0x49, 0x49, 0x2a, 0, 8, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
export const BOZUK = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(300, 7)]);   // JPEG gibi başlar, çözülemez
export async function belge(cl, key, ad, govde) {
  const r = await cl.raw("POST", `/api/workspace/cases/${encodeURIComponent(key)}/documents?name=${encodeURIComponent(ad)}&title=x`, { body: govde, headers: { "content-type": "application/octet-stream", "x-hof-upload": "1" } });
  if (r.status !== 200) throw Error(`belge ${ad}: ${r.status} ${JSON.stringify(r.data)}`); return r.data.data;
}

// ---------- Sunucu ve veri ----------
export const SEKME = "SATILIK DAİRE";
export async function sunucu(sayfalar, secenek = {}) {
  const server = await H.startTestServer(secenek), admin = await H.loginAdmin(server); if (sayfalar) await tabloYukle(admin, sayfalar);
  const ic = Number(new URL(server.base).port), ag = net.createServer(a => { const y = net.connect(ic, "127.0.0.1"); a.pipe(y).pipe(a); a.on("error", () => y.destroy()); y.on("error", () => a.destroy()); });
  await new Promise(z => ag.listen(0, "0.0.0.0", z)); const ip = Object.values(os.networkInterfaces()).flat().find(a => a.family === "IPv4" && !a.internal)?.address; // ofis ağı: http, güvenli olmayan adres
  return { server, admin, base: server.base, lan: ip ? `http://${ip}:${ag.address().port}` : "", kapat: async () => { ag.close(); await server.close(); } };
}
export async function tabloYukle(admin, sayfalar, mode = "replace") {
  const st = await admin.post("/api/workspace/dataset/stage", { kind: "excel", fileName: "ornek.xlsx", sheets: Object.entries(sayfalar).map(([name, matrix]) => ({ name, matrix })) }); if (st.status !== 200) throw Error("önizleme " + st.status);
  const r = await admin.post("/api/workspace/dataset/commit", { stageId: st.data.data.stageId, mode, confirm: true }); if (r.status !== 200) throw Error(`yükleme ${r.status} ${JSON.stringify(r.data).slice(0, 200)}`);
}
export const satirlar = async c => (await c.get(`/api/trpc/sheets.getRows?input=${encodeURIComponent(JSON.stringify({ json: { sheetUrl: "dataset://ofis" } }))}`)).data.result.data.json.rows;
export const anahtar = async (c, bul) => { const r = (await satirlar(c)).find(x => Object.values(x).includes(bul)); if (!r) throw Error("satır yok: " + bul); return r.__hofKey; };

// ---------- Tarayıcı ----------
let xvfb = null;
export async function tarayici() {                                       // kendi sanal ekranı: pano başka koşularla karışmaz; açılır pencere engeli AÇIK
  const no = await new Promise((z, r) => { xvfb = spawn("Xvfb", ["-displayfd", "3", "-screen", "0", "1600x1200x24"], { stdio: ["ignore", "ignore", "ignore", "pipe"] }); xvfb.on("error", r); xvfb.stdio[3].once("data", d => z(String(d).trim())); });
  const { chromium } = createRequire("/home/user/ofis---y-netimi/package.json")("playwright");
  return chromium.launch({ headless: false, args: ["--no-proxy-server"], ignoreDefaultArgs: ["--disable-popup-blocking"], env: { ...process.env, DISPLAY: ":" + no } });
}
export const ekraniKapat = () => xvfb?.kill();
// Sahte WhatsApp: yalnız ülke kodlu rakam telefon kabul eder; adresten resim almaz; kendiliğinden göndermez. Yapışanı ölçer, istenen noktaların rengini verir.
const SOHBET = `<!doctype html><meta charset=utf-8><title>sohbet</title><div id=alan contenteditable style="height:80vh"></div><script>window.gelen=[];window.acan=window.opener===null;document.addEventListener('paste',async e=>{e.preventDefault();const f=[...e.clipboardData.files],k=[];for(const x of f){const m=await createImageBitmap(x),c=document.createElement('canvas');c.width=m.width;c.height=m.height;const t=c.getContext('2d',{willReadFrequently:true});t.drawImage(m,0,0);window.__t=t;k.push({tur:x.type,w:m.width,h:m.height})}gelen.push(k)});window.renk=l=>l.map(([x,y])=>[...__t.getImageData(Math.round(x),Math.round(y),1,1).data].slice(0,3));</script>`;
export async function baglam(b, secenek = {}) {
  const cx = await b.newContext({ viewport: { width: 1500, height: 1000 }, locale: "tr-TR", ...secenek }); cx.setDefaultTimeout(8000); cx.acilan = [];
  for (const d of ["https://web.whatsapp.com/**", "https://wa.me/**", "https://api.whatsapp.com/**"]) await cx.route(d, r => { const u = r.request().url(); if (r.request().isNavigationRequest()) cx.acilan.push(u); const t = new URL(u).searchParams.get("phone");
    return t !== null && !/^[1-9]\d{7,14}$/.test(t) ? r.fulfill({ status: 400, contentType: "text/html", body: "numara biçimi" }) : r.fulfill({ contentType: "text/html; charset=utf-8", body: SOHBET }); });
  // Yalnız GÖZLEM: tuvale yazılan yazılar ve çizilen resimlerin alt kenarı, görsel üretildiği anda (toBlob) kaydedilir.
  await cx.addInitScript(() => { const k = new WeakMap(), al = c => { if (!k.has(c)) k.set(c, { yazi: [], alt: 0 }); return k.get(c); }; window.__cizim = [];
    const P = CanvasRenderingContext2D.prototype, f = P.fillText, d = P.drawImage; P.fillText = function (t, x, y, ...r) { al(this.canvas).yazi.push([String(t), Math.round(y)]); return f.call(this, t, x, y, ...r); };
    P.drawImage = function (...a) { const q = a.length === 9 ? a[6] + a[8] : a.length === 5 ? a[2] + a[4] : 0; al(this.canvas).alt = Math.max(al(this.canvas).alt, q); return d.apply(this, a); };
    const t = HTMLCanvasElement.prototype.toBlob; HTMLCanvasElement.prototype.toBlob = function (...a) { __cizim.push({ w: this.width, h: this.height, ...structuredClone(al(this)) }); k.delete(this); return t.apply(this, a); }; });
  return cx;
}
export async function giris(cx, adres, ad = "admin", par = H.ADMIN_PASSWORD) {
  const p = await cx.newPage(); await p.goto(adres + "/"); await p.fill("#hof-auth input[name=username]", ad); await p.fill("#hof-auth input[name=password]", par);
  await Promise.all([p.waitForEvent("load"), p.click('#hof-auth button[type="submit"]')]); await p.waitForSelector(".dynamic-table tbody tr"); await p.waitForFunction(() => window.HOF?.data?.rows?.length); return p;
}
// ---------- Ekran: öğeler GÖRÜNEN adlarıyla bulunur ----------
export const MODAL = ".hof-modal-backdrop.is-visible";
export const gerek = async (l, ad, ms = 1200) => { try { await l.first().waitFor({ state: "visible", timeout: ms }); } catch { throw new Yok(ad); } return l.first(); };
export const kart = async (p, yazi, belgeSayisi) => {                    // tabloda satıra tıkla → kart ve belgeleri gelsin
  await p.locator(".dynamic-table tbody tr", { hasText: yazi }).first().locator("td").nth(1).click(); const k = await anahtarBekle(p, yazi);
  if (belgeSayisi !== undefined) await p.waitForFunction(n => (document.querySelector("#hof-documents h3 em")?.textContent || "0").trim() === String(n), belgeSayisi); return k; };
const anahtarBekle = (p, yazi) => p.waitForFunction(y => { const s = HOF.selectedCase(); return s && s.panel.innerText.includes(y) && s.key; }, yazi).then(h => h.jsonValue());
export const wa = p => p.locator(".hof-case-actions button", { hasText: /^WhatsApp/ });
export const kartTik = (p, ad) => gerek(p.locator("#hof-documents").getByRole("checkbox", { name: `Seç: ${ad}`, exact: true }), `kartta “Seç: ${ad}” kutusu`);
export const tikle = async (p, ...adlar) => { for (const a of adlar) await isle(await kartTik(p, a)); };
export async function isle(l, v = true) { if (await l.isChecked() !== v) await l.click(); for (let i = 0; i < 60 && await l.isChecked() !== v; i++) await bekle(50); if (await l.isChecked() !== v) throw Error("kutu değişmedi"); } // tıklayınca liste yeniden çizilse de çalışır
export const pencere = p => p.getByRole("dialog", { name: "WhatsApp İçin Hazırla" });
export const dugme = (p, ad) => pencere(p).getByRole("button", { name: ad, exact: true });
export const hazir = async p => { const d = await gerek(dugme(p, "WhatsApp İçin Kopyala"), "“WhatsApp İçin Kopyala” düğmesi", 3000); await p.waitForFunction(e => !e.disabled, await d.elementHandle(), { timeout: 15000 }); return d; };
export const ac = async p => { await wa(p).click(); await gerek(pencere(p), "“WhatsApp İçin Hazırla” penceresi", 2500); };
export const kapat = async p => { for (let i = 0; i < 4 && await p.locator(MODAL).count(); i++) { await p.keyboard.press("Escape"); await p.waitForFunction(n => document.querySelectorAll(".hof-modal-backdrop").length < n, i ? 1 : 99, { timeout: 300 }).catch(() => {}); await p.waitForFunction(() => !document.querySelector(".hof-modal-backdrop:not(.is-visible)"), null, { timeout: 1500 }).catch(() => {}); } };
export const temiz = async (p, yazi, n) => { for (const q of p.context().pages()) if (q !== p) await q.close(); await p.bringToFront(); await p.reload(); await p.waitForSelector(".dynamic-table tbody tr"); await p.waitForFunction(() => window.HOF?.data?.rows?.length); if (yazi && !(await p.locator(".dynamic-table tbody tr", { hasText: yazi }).count())) { await p.locator(".category-bar button.category-tab").first().click(); await p.locator(".dynamic-table tbody tr", { hasText: yazi }).first().waitFor(); } return yazi ? kart(p, yazi, n) : ""; };
export const alan = (p, ad) => pencere(p).getByRole("group", { name: "Kart Bilgileri" }).locator("label").filter({ has: p.locator("b", { hasText: new RegExp(`^${ad.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}:?$`) }) }).locator("input[type=checkbox]");
export const alanlar = async p => { const g = await gerek(pencere(p).getByRole("group", { name: "Kart Bilgileri" }), "“Kart Bilgileri” bölümü"); await p.waitForFunction(e => !e.matches(":disabled"), await g.elementHandle(), { timeout: 4000 }); return g.locator("label").evaluateAll(l => l.filter(x => x.querySelector("input[type=checkbox]")).map(x => [x.querySelector("b")?.textContent.replace(/:?\s*$/, "") || x.textContent.trim(), x.querySelector("input").checked])); };
export const isaretli = async p => (await alanlar(p)).filter(a => a[1]).map(a => a[0]);
// Panoya ÖNCE başka görsel konur (60 × 44, gri): hiç kopyalamayan kod eski pano sayesinde yeşil görünmesin.
export async function panoyaBaska(cx, ek = 0) { const q = await cx.newPage(); await q.goto("https://web.whatsapp.com/"); await q.bringToFront(); await q.evaluate(async ek => { const c = document.createElement("canvas"); c.width = 60 + ek; c.height = 44; const x = c.getContext("2d"); x.fillStyle = "#777"; x.fillRect(0, 0, 99, 99); const b = await new Promise(z => c.toBlob(z)); await navigator.clipboard.write([new ClipboardItem({ "image/png": b })]); }, ek); await q.close(); }
export async function yapistir(cx, sayfa, noktalar = []) {                // gerçek Ctrl+V
  const q = sayfa || await cx.newPage(); if (!sayfa) await q.goto("https://web.whatsapp.com/"); await q.bringToFront(); await q.click("#alan"); await q.keyboard.press("Control+V"); await q.waitForFunction(() => gelen.length, null, { timeout: 8000 }).catch(() => {});
  const g = await q.evaluate(() => gelen.at(-1) || []), renk = g.length && noktalar.length ? await q.evaluate(l => renk(l), noktalar) : []; if (!sayfa) await q.close(); return { adet: g.length, ...g[0], renk }; }
export const boy = g => g.adet ? `${g.w}x${g.h}` : "RESİM YOK";
export const onayli = (olc, { kirp = olc.length > 1 ? 0.2 : 0 } = {}) => DIZGI.yerlestir(olc, { uzun: 3200, ekran: 1.9, kirp }); // bilgisiz görselin onaylı dizgisi
export const kesik = (y, g, i) => { const [sol, sag, ust, alt] = [0, 1, 2, 3].map(j => g.renk[i * 5 + j]); return { sol: sol[0] / 255, sag: 1 - sag[0] / 255, ust: ust[1] / 255, alt: 1 - alt[1] / 255, kimlik: g.renk[i * 5 + 4][2] }; };
export const noktalar = y => y.kutu.flatMap(q => { const ox = q.x + q.w / 2, oy = q.y + q.h / 2; return [[q.x + 2, oy], [q.x + q.w - 3, oy], [ox, q.y + 2], [ox, q.y + q.h - 3], [ox, oy]]; });
