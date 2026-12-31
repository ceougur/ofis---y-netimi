// DENEME: Mac'teki GERÇEK Safari (safaridriver): stokta "Ürünü Aç" düğmesine bir kez basınca ürün kaydoluyor mu (bugünkü ↔ çözüm adayı).
import { spawn } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bekle, bugunkuIstemci, komut, PASS, programAc } from "./motor-ortak.mjs";

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "artifacts", "safari"); rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });
const W = "http://127.0.0.1:4723"; const modal = ".hof-modal-backdrop.is-visible";
console.log(`macOS ${komut("sw_vers -productVersion")} · Safari ${komut("defaults read /Applications/Safari.app/Contents/Info CFBundleShortVersionString")}`);
const drv = spawn("safaridriver", ["-p", "4723"], { stdio: ["ignore", "inherit", "inherit"] }); await bekle(1500);
const istek = async (yontem, yol, govde) => { const r = await fetch(W + yol, { method: yontem, headers: { "content-type": "application/json" }, body: yontem === "POST" ? JSON.stringify(govde || {}) : undefined, signal: AbortSignal.timeout(60000) }); const j = await r.json().catch(() => ({})); if (!r.ok || j.value?.error) throw new Error(`${yol.split("/").slice(3).join("/")}: ${j.value?.error || r.status} ${j.value?.message || ""}`); return j.value; };
let no = 0;
const kos = async (ad, ek) => {
  const { app, BASE } = await programAc("127.0.0.1", ek); const o = await istek("POST", "/session", { capabilities: { alwaysMatch: { browserName: "safari" } } }); const S = `/session/${o.sessionId}`; console.log(`\n■ ${ad}: ${BASE} · Safari ${o.capabilities.browserVersion}`);
  const js = (kod, ...args) => istek("POST", `${S}/execute/sync`, { script: kod, args }); const el = async sec => Object.values(await istek("POST", `${S}/element`, { using: "css selector", value: sec }))[0];
  const tikla = async sec => istek("POST", `${S}/element/${await el(sec)}/click`); const yaz = async (sec, metin) => istek("POST", `${S}/element/${await el(sec)}/value`, { text: metin });
  const var_ = async (sec, sn = 20) => { const t = Date.now(); while (Date.now() - t < sn * 1000) { if (await js("return !!document.querySelector(arguments[0]);", sec).catch(() => false)) return Date.now() - t; await bekle(100); } throw new Error(`gelmedi: ${sec}`); };
  const cek = async adi => writeFileSync(path.join(OUT, `${String(++no).padStart(2, "0")}-${adi}.png`), Buffer.from(await istek("GET", `${S}/screenshot`), "base64"));
  const urunler = async () => { const { cookies } = { cookies: await istek("GET", `${S}/cookie`) }; const r = await fetch(`${BASE}/api/workspace/stock`, { headers: { cookie: cookies.map(c => `${c.name}=${c.value}`).join("; ") } }); return (await r.json()).data.items.map(x => `${x.name}/${x.unit}`); };
  // İnsan gibi: fare düğmenin ortasına gider, basar, 80 ms sonra bırakır.
  const fare = async (sec, ms) => { const id = await el(sec); await istek("POST", `${S}/actions`, { actions: [{ type: "pointer", id: "fare", parameters: { pointerType: "mouse" }, actions: [{ type: "pointerMove", duration: 120, origin: { "element-6066-11e4-a52e-4f735466cecf": id }, x: 0, y: 0 }, { type: "pointerDown", button: 0 }, ...(ms ? [{ type: "pause", duration: ms }] : []), { type: "pointerUp", button: 0 }] }] }); };
  try {
    await istek("POST", `${S}/window/rect`, { width: 1440, height: 1000 }).catch(() => null);
    await istek("POST", `${S}/url`, { url: `${BASE}/` }); await var_("#hof-auth input[name=username]"); await yaz("#hof-auth input[name=username]", "admin"); await yaz("#hof-auth input[name=password]", PASS); await tikla('#hof-auth button[type="submit"]'); await var_("#hof-sidecard"); await bekle(1500);
    const SURELER = [0, 0, 10, 10, 30, 30, 60, 60, 120, 120, -1];
    for (const [i, ms] of SURELER.entries()) {
      const urun = `Ürün${i}x`, yol = ms < 0 ? "sürücü" : `parmak ${ms} ms basılı`;
      await js(`[...document.querySelectorAll('${modal} .hof-modal-close')].reverse().forEach(b => b.click());`); await bekle(900);
      await js("document.querySelector('#hof-sidecard [data-action=\"stock\"]').click();"); await var_(".hof-stock-modal [data-act=new]"); await bekle(600); await tikla(".hof-stock-modal [data-act=new]"); await var_(`${modal} select[name="unit"]`); await bekle(600);
      await yaz(`${modal} input[name="name"]`, urun); await tikla(`${modal} select[name="unit"] option[value="Kg"]`).catch(e => console.log(`   birim: ${e.message.slice(0, 120)}`)); await yaz(`${modal} input[name="unitPrice"]`, "100");
      await js(`document.querySelector('${modal} form button[type="submit"]').scrollIntoView({ block: "center" });`); await bekle(400); if (i === 0) await cek("form-dolu");
      let basis = 0; for (; basis < 3; ) { if (!(await js(`return !!document.querySelector('${modal} form button[type="submit"]');`))) break; basis += 1; await (ms < 0 ? tikla(`${modal} form button[type="submit"]`) : fare(`${modal} form button[type="submit"]`, ms)); await bekle(1500); const l = await urunler(); if (l.some(x => x.startsWith(`${urun}/`))) break; if (basis === 1) await cek(`basildi-acilmadi-${i}`); }
      const son = (await urunler()).find(x => x.startsWith(`${urun}/`)); console.log(`DENEY "Ürünü Aç" (${yol}): ${son || "KAYDOLMADI"} · ${basis}. basışta`);
    }
    await cek("son");
  } finally { await istek("DELETE", S).catch(() => null); await app.close?.(); }
};
let cikis = 0;
for (const [ad, ek] of [["bugünkü", { publicDir: bugunkuIstemci() }], ["ÇÖZÜM ADAYI", {}]]) try { await kos(ad, ek); } catch (e) { cikis = 1; console.log(`HATA ${ad}: ${String(e.message).slice(0, 300)}`); }
drv.kill(); console.log("safari bitti"); process.exit(cikis);
