// DENEME (yalnız claude/ajan-258-motor dalı): WebKit'te ilk kurulum akışı neden asılıyor / çöküyor? Sayfaya sayaç konur: gözlemci (MutationObserver / ResizeObserver) döngüsü ve ölçüm okuyan
// bitmeyen döngü yerini (kaynak satırı) yazar ve kesilir; sayfa sürerse neden odur.
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createApp } from "../../server/app.mjs";
import { okulServisiXlsx } from "../fixtures/okul-servisi-ornek.mjs";
import { motorAdi, tarayiciAc } from "./tarayici.mjs";

const PASS = "Prova-Admin-2026!";
const modal = ".hof-modal-backdrop.is-visible";
const SAYAC = () => {
  const iz = () => (new Error().stack || "").split("\n").slice(2, 8).map(s => s.replace(/https?:\/\/[^/]+/, "").trim()).join(" < ");
  const sayac = new Map();
  let kurulu = false;
  const say = (ad, sinir, yer, kes) => {
    if (!kurulu) { kurulu = true; setTimeout(() => { for (const [k, n] of sayac) if (n > sinir / 4) console.log(`SAYAC ${k.slice(0, 300)} = ${n}`); sayac.clear(); kurulu = false; }, 0); }
    const k = `${ad} ${yer}`; const n = (sayac.get(k) || 0) + 1; sayac.set(k, n);
    if (n === sinir) console.log(`DONGU ${k}`);
    if (n > sinir) kes();
  };
  for (const ad of ["MutationObserver", "ResizeObserver", "IntersectionObserver"]) {
    const Asil = window[ad]; if (!Asil) continue;
    window[ad] = class extends Asil {
      constructor(fn, ...kalan) {
        const yer = iz();
        super((kayit, kendi) => {
          say(ad, 2000, yer, () => { const r = kayit[0]; console.log(`KESILDI ${ad} ${r?.type || ""} ${r?.attributeName || ""} ${r?.target?.id || r?.target?.className || r?.target?.nodeName || ""}`); kendi.disconnect(); throw new Error("döngü kesildi"); });
          return fn(kayit, kendi);
        }, ...kalan);
      }
    };
  }
  const olc = (proto, ad) => {
    const t = Object.getOwnPropertyDescriptor(proto, ad); if (!t) return;
    let n = 0; let acik = false;
    const bak = () => { if (!acik) { acik = true; setTimeout(() => { n = 0; acik = false; }, 0); } n += 1; if (n === 60000) { console.log(`DONGU ${ad} ${iz()}`); throw new Error(`ölçüm döngüsü kesildi: ${ad}`); } };
    Object.defineProperty(proto, ad, t.get ? { ...t, get() { bak(); return t.get.call(this); } } : { ...t, value(...a) { bak(); return t.value.apply(this, a); } });
  };
  olc(Element.prototype, "getBoundingClientRect"); for (const a of ["scrollHeight", "scrollWidth", "clientHeight", "clientWidth"]) olc(Element.prototype, a); for (const a of ["offsetHeight", "offsetWidth"]) olc(HTMLElement.prototype, a);
  console.log(`YUKLENIYOR ${location.pathname}`);
  addEventListener("load", () => console.log(`YUKLENDI ${Math.round(performance.now())}`));
};
const kos = async (ad, sayacli, dolu) => {
  const root = mkdtempSync(path.join(tmpdir(), "destekofis-motor-"));
  const excel = path.join(root, "ornek.xlsx"); writeFileSync(excel, okulServisiXlsx());
  const app = createApp({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false } });
  const { port } = await app.listen(0, "127.0.0.1"); const BASE = `http://127.0.0.1:${port}`;
  const browser = await tarayiciAc(); const baglam = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "tr-TR" });
  if (sayacli) await baglam.addInitScript(SAYAC);
  const page = await baglam.newPage(); const t0 = Date.now(); const s = () => `${((Date.now() - t0) / 1000).toFixed(1)}s`;
  const adimlar = []; const adim = x => adimlar.push(`${x}@${s()}`);
  page.on("console", m => /DONGU|KESILDI|SAYAC|YUKLEN/.test(m.text()) && console.log(`   [${s()}] ${m.text().slice(0, 700)}`));
  page.on("pageerror", e => console.log(`   [${s()}] sayfa hatası: ${String(e.message || e).slice(0, 200)}`)); page.on("crash", () => console.log(`   [${s()}] SAYFA ÇÖKTÜ`));
  let sonuc = "tamam";
  try {
    await page.goto(`${BASE}/`); await page.fill("#hof-auth input[name=username]", "admin"); await page.fill("#hof-auth input[name=password]", PASS); adim("form");
    await Promise.all([page.waitForEvent("load", { timeout: 15000 }), page.click('#hof-auth button[type="submit"]')]); adim("giriş");
    await page.waitForSelector("#hof-start .hof-drop", { timeout: 10000 }); adim("boş ekran");
    if (dolu) {
      await (await page.$("#hof-start .hof-drop input[type=file]")).setInputFiles(excel);
      await page.waitForSelector(`${modal} .hof-mapping`, { timeout: 15000 }); adim("eşleme");
      await Promise.all([page.waitForEvent("load", { timeout: 15000 }), page.click(`${modal} [data-mode="replace"]`)]); adim("yüklendi");
      await page.waitForSelector(".hof-analysis-result:not([hidden])", { timeout: 15000 }); await page.click(".hof-analysis-result [data-apply]"); adim("öneri");
      await page.waitForTimeout(1200); await page.reload({ timeout: 15000 }); adim("yeniden");
      await page.waitForSelector(".dynamic-table tbody tr", { timeout: 15000 }); adim("tablo");
    } else for (let i = 0; i < 3; i += 1) { await page.reload({ timeout: 15000 }); await page.waitForSelector("#hof-start .hof-drop", { timeout: 10000 }); adim("yeniden"); }
  } catch (error) { sonuc = `HATA ${String(error.message || error).split("\n")[0]}`; }
  console.log(`DENEY ${ad}: ${sonuc} · ${adimlar.join(" ")} · ${s()}`);
  await Promise.race([browser.close().catch(() => null), new Promise(r => setTimeout(r, 5000))]); await app.close?.();
};
for (let i = 1; i <= 3; i += 1) await kos(`boş ekran, sayaçsız ${i}`, false, false);
for (let i = 1; i <= 2; i += 1) await kos(`Excel akışı, sayaçsız ${i}`, false, true);
for (let i = 1; i <= 2; i += 1) await kos(`boş ekran, sayaçlı ${i}`, true, false);
for (let i = 1; i <= 2; i += 1) await kos(`Excel akışı, sayaçlı ${i}`, true, true);
console.log(`motor ${motorAdi} bitti`);
process.exit(0);
