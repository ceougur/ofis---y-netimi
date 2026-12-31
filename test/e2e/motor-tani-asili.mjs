// DENEME (yalnız claude/ajan-258-motor dalı): öneri uygulandıktan sonra sayfa NE ZAMAN yanıt vermez oluyor, son çalışan betik hangisi, ağ mı bekleniyor yoksa işlemci mi dönüyor?
import http from "node:http";
import { execSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createApp } from "../../server/app.mjs";
import { okulServisiXlsx } from "../fixtures/okul-servisi-ornek.mjs";
import { motorAdi, tarayiciAc } from "./tarayici.mjs";

const PASS = "Prova-Admin-2026!"; const modal = ".hof-modal-backdrop.is-visible";
let t0 = Date.now(); const s = () => `${((Date.now() - t0) / 1000).toFixed(2)}s`;
const acik = new Map(); let no = 0; let istekler = []; let baglanti = 0;
const asil = http.Server.prototype.emit;
http.Server.prototype.emit = function emit(ad, ...a) {
  if (ad === "connection") { baglanti += 1; a[0].once("close", () => { baglanti -= 1; }); }
  if (ad === "request") { const [req, res] = a; const k = ++no; acik.set(k, `${req.method} ${req.url.slice(0, 50)}`); istekler.push(`${s()} ${acik.get(k)}`); res.once("close", () => acik.delete(k)); }
  return asil.call(this, ad, ...a);
};
// Her betik geri çağrısının girişi ve çıkışı: girip çıkmayan, dönen betiktir.
const IZ = () => {
  let derin = 0; const yer = fn => String(fn).replace(/\s+/g, " ").slice(0, 110);
  const sar = (ad, fn) => function (...a) { const t = performance.now(); derin += 1; console.log(`GIR ${ad} ${yer(fn)}`); try { return fn.apply(this, a); } finally { derin -= 1; console.log(`CIK ${ad} ${Math.round(performance.now() - t)}ms`); } };
  for (const ad of ["setTimeout", "setInterval", "requestAnimationFrame", "requestIdleCallback"]) { const f = window[ad]; if (f) window[ad] = (fn, ...k) => f.call(window, typeof fn === "function" ? sar(ad, fn) : fn, ...k); }
  for (const ad of ["MutationObserver", "ResizeObserver", "IntersectionObserver"]) { const A = window[ad]; if (A) window[ad] = class extends A { constructor(fn, ...k) { super(sar(ad, fn), ...k); } }; }
  addEventListener("beforeunload", e => console.log(`BEFOREUNLOAD engellendi=${e.defaultPrevented}`)); addEventListener("pagehide", () => console.log("PAGEHIDE"));
};
const kos = async (ad, secenek = {}) => {
  t0 = Date.now(); istekler = []; const son = [];
  const root = mkdtempSync(path.join(tmpdir(), "destekofis-asili-")); const excel = path.join(root, "ornek.xlsx"); writeFileSync(excel, okulServisiXlsx());
  const app = createApp({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false } });
  const { port } = await app.listen(0, "127.0.0.1"); const BASE = `http://127.0.0.1:${port}`;
  const browser = await tarayiciAc(); const b = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "tr-TR", ...(secenek.baglam || {}) });
  if (secenek.iz) await b.addInitScript(IZ);
  const page = await b.newPage();
  page.on("console", m => { son.push(`${s()} ${m.text().slice(0, 190)}`); if (son.length > 4000) son.splice(0, 2000); }); page.on("dialog", d => { console.log(`   [${s()}] SORU ${d.type()} "${d.message()}"`); d.accept().catch(() => null); });
  page.on("pageerror", e => console.log(`   [${s()}] sayfa hatası ${String(e.message).slice(0, 200)}`)); page.on("crash", () => console.log(`   [${s()}] SAYFA ÇÖKTÜ`));
  const canli = async () => Promise.race([page.evaluate(() => 1).then(() => true, () => false), new Promise(r => setTimeout(() => r(false), 1500))]);
  let sonuc = "tamam"; const adimlar = [];
  try {
    await page.goto(`${BASE}/`); await page.fill("#hof-auth input[name=username]", "admin"); await page.fill("#hof-auth input[name=password]", PASS);
    await Promise.all([page.waitForEvent("load", { timeout: 15000 }), page.click('#hof-auth button[type="submit"]')]); await page.waitForSelector("#hof-start .hof-drop", { timeout: 10000 });
    await (await page.$("#hof-start .hof-drop input[type=file]")).setInputFiles(excel); await page.waitForSelector(`${modal} .hof-mapping`, { timeout: 15000 });
    await Promise.all([page.waitForEvent("load", { timeout: 15000 }), page.click(`${modal} [data-mode="replace"]`)]);
    await page.waitForSelector(".hof-analysis-result:not([hidden])", { timeout: 15000 }); adimlar.push(`öneri hazır@${s()}`);
    await page.click(secenek.dugme || ".hof-analysis-result [data-apply]"); adimlar.push(`tıklandı@${s()}`);
    let dondu = "";
    for (let i = 0; i < 12 && !dondu; i += 1) { if (!(await canli())) dondu = s(); else await new Promise(r => setTimeout(r, 200)); }
    adimlar.push(dondu ? `YANIT YOK@${dondu}` : `canlı@${s()}`);
    const n = istekler.length;
    if (!dondu) { const r = page.reload({ timeout: 6000 }).then(() => "yüklendi", e => String(e.message).split("\n")[0]); await new Promise(x => setTimeout(x, 3000)); const c = await canli(); adimlar.push(`yenileme: 3 sn sonra canlı=${c}, yeni istek ${istekler.length - n} (${istekler.slice(n, n + 3).join(" | ")}), açık bağlantı ${baglanti}, yanıtsız ${[...acik.values()].join(" ; ") || "yok"}`); sonuc = await r; }
  } catch (error) { sonuc = `HATA ${String(error.message || error).split("\n")[0]}`; }
  console.log(`DENEY ${ad}: ${sonuc} · ${adimlar.join(" · ")} · ${s()}`);
  if (sonuc !== "yüklendi") {
    console.log(`   son konsol: ${son.slice(-14).join(" || ")}`);
    if (motorAdi === "webkit") {
      const ps = execSync("ps -eo pid,pcpu,stat,comm --sort=-pcpu | head -8").toString(); console.log(ps);
      const pid = /(\d+)\s+[\d.]+\s+\S+\s+\S*Web(?:Kit)?.*Proc/i.exec(ps)?.[1];
      if (pid && secenek.gdb) try { console.log(execSync(`sudo timeout 60 gdb -p ${pid} -batch -ex "thread apply 1 bt 45" 2>/dev/null | grep '^#' | cut -c1-190`, { maxBuffer: 1e7 }).toString()); } catch (e) { console.log(`gdb ${String(e.message).slice(0, 200)}`); }
    }
  }
  await Promise.race([browser.close().catch(() => null), new Promise(r => setTimeout(r, 4000))]); await app.close?.();
};
await kos("Evet, Uygula", { gdb: true });
await kos("Evet, Uygula (izli)", { iz: true, gdb: true });
await kos("Genel Kullan", { dugme: ".hof-analysis-result [data-general]" });
await kos("Evet, Uygula, hareketsiz", { baglam: { reducedMotion: "reduce" } });
console.log(`motor ${motorAdi} bitti`);
process.exit(0);
