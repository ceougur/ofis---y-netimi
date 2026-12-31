// DENEME: Mac'teki GERÇEK Safari (safaridriver). 1) yenileyince ana ekran eski düzende mi kalıyor (bugünkü ↔ çözüm adayı)  2) Excel yüklenmiş ekran yenilenince çöküyor mu.
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { agAdresi, ayar, bekle, cokusRaporu, cozumluIstemci, komut, PASS, programAc } from "./motor-ortak.mjs";

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "artifacts", "safari"); rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });
const W = "http://127.0.0.1:4723"; const modal = ".hof-modal-backdrop.is-visible";
console.log(`macOS ${komut("sw_vers -productVersion")} · Safari ${komut("defaults read /Applications/Safari.app/Contents/Info CFBundleShortVersionString")}`);
const drv = spawn("safaridriver", ["-p", "4723"], { stdio: ["ignore", "inherit", "inherit"] }); await bekle(1500);
const istek = async (yontem, yol, govde) => { const r = await fetch(W + yol, { method: yontem, headers: { "content-type": "application/json" }, body: yontem === "POST" ? JSON.stringify(govde || {}) : undefined, signal: AbortSignal.timeout(60000) }); const j = await r.json().catch(() => ({})); if (!r.ok || j.value?.error) throw new Error(`${yol.split("/").slice(3).join("/")}: ${j.value?.error || r.status} ${j.value?.message || ""}`); return j.value; };
let no = 0;
const kos = async (ad, adres, ek, { gecikmeler, excelDene }) => {
  ayar.bicemGecikme = 0; const { app, excel, BASE } = await programAc(adres, ek); const o = await istek("POST", "/session", { capabilities: { alwaysMatch: { browserName: "safari" } } }); const S = `/session/${o.sessionId}`; console.log(`\n■ ${ad}: ${BASE} · Safari ${o.capabilities.browserVersion}`);
  const js = (kod, ...args) => istek("POST", `${S}/execute/sync`, { script: kod, args }); const el = async sec => Object.values(await istek("POST", `${S}/element`, { using: "css selector", value: sec }))[0];
  const tikla = async sec => istek("POST", `${S}/element/${await el(sec)}/click`); const yaz = async (sec, metin) => istek("POST", `${S}/element/${await el(sec)}/value`, { text: metin });
  const var_ = async (sec, sn = 20) => { const t = Date.now(); while (Date.now() - t < sn * 1000) { if (await js("return !!document.querySelector(arguments[0]);", sec).catch(() => false)) return Date.now() - t; await bekle(100); } throw new Error(`gelmedi: ${sec}`); };
  const cek = async adi => writeFileSync(path.join(OUT, `${String(++no).padStart(2, "0")}-${adi}.png`), Buffer.from(await istek("GET", `${S}/screenshot`), "base64"));
  const yenile = async sec => { await js("window.__eski = 1;"); await istek("POST", `${S}/refresh`); await var_(sec, 30); if (await js("return !!window.__eski;")) throw new Error("sayfa yenilenmedi"); };
  const olcum = () => js(`const k = ad => performance.getEntriesByType("resource").find(e => e.name.includes(ad)); const c = k("hof-home.css"), j = k("hof-home.js"), son = k("hof-devir.js");
    return { yeni: document.documentElement.classList.contains("hof-home"), css: Math.round(c?.responseEnd ?? -1), js: Math.round(j?.responseEnd ?? -1), son: Math.round(son?.responseEnd ?? -1), dcl: Math.round(performance.getEntriesByType("navigation")[0]?.domContentLoadedEventStart ?? -1) };`);
  try {
    await istek("POST", `${S}/window/rect`, { width: 1440, height: 1000 }).catch(() => null);
    await istek("POST", `${S}/url`, { url: `${BASE}/` }); await var_("#hof-auth input[name=username]"); console.log(`ilk açılış (önbellek boş): ${JSON.stringify(await olcum())}`);
    await yaz("#hof-auth input[name=username]", "admin"); await yaz("#hof-auth input[name=password]", PASS); await tikla('#hof-auth button[type="submit"]'); await var_("#hof-start .hof-drop"); console.log(`girişten sonra: ${JSON.stringify(await olcum())}`);
    for (const [ms, N] of gecikmeler) {
      ayar.bicemGecikme = ms; let eski = 0, iz = ""; const ornek = [];
      for (let i = 0; i < N; i += 1) { await yenile("#hof-start"); const m = await olcum(); if (!m.yeni) eski += 1; iz += m.yeni ? "." : "X"; if (ornek.filter(x => x.yeni === m.yeni).length < 2) ornek.push(m); if (!m.yeni && eski === 1) { await bekle(2500); await cek(`eski-ekran-${ms}ms`); } }
      console.log(`DENEY yenileme, hof-home.css ${ms} ms gecikmeli: eski ekran ${eski} / ${N} ${iz}`); for (const m of ornek) console.log(`     ${JSON.stringify(m)}`);
    }
    ayar.bicemGecikme = 0;
    if (excelDene) {
      const kutu = "#hof-start .hof-drop input[type=file]"; await yaz(kutu, excel).catch(e => console.log(`sürücünün dosya vermesi: ${e.message}`)); await bekle(1500); console.log(`sürücü dosya verdi mi: ${await js("return document.querySelector(arguments[0])?.files.length ?? 'kutu yok';", kutu)} · pencere: ${await js("return !!document.querySelector(arguments[0]);", `${modal} .hof-mapping`)}`);
      if (!(await js("return !!document.querySelector(arguments[0]);", `${modal} .hof-mapping`))) { await js(`const b = atob(arguments[1]); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i += 1) u[i] = b.charCodeAt(i); const dt = new DataTransfer(); dt.items.add(new File([u], "ornek.xlsx", { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" })); const k = document.querySelector(arguments[0]); k.files = dt.files; k.dispatchEvent(new Event("change", { bubbles: true })); return k.files.length;`, kutu, readFileSync(excel).toString("base64")); }
      await var_(`${modal} .hof-mapping`, 20); await cek("eslestirme"); await tikla(`${modal} [data-mode="replace"]`); await var_(".hof-analysis-result:not([hidden])", 30); await cek("analiz"); console.log("✓ Excel yüklendi, analiz geldi");
      let cokme = 0, iz = ""; for (let i = 0; i < 10; i += 1) { try { await yenile(".dynamic-table tbody tr"); iz += "."; } catch (e) { cokme += 1; iz += "X"; console.log(`   yenileme ${i + 1}: ${String(e.message).slice(0, 160)}`); } }
      console.log(`DENEY Excel yüklü ekran yenilenir: açılmayan ${cokme} / 10 ${iz} · ${await js("return document.querySelectorAll('.dynamic-table tbody tr').length;")} kayıt`); await cokusRaporu(); await cek("tablo");
    }
  } finally { await istek("DELETE", S).catch(() => null); await app.close?.(); }
};
let cikis = 0; const cozum = cozumluIstemci();
for (const [ad, adres, ek, is] of [
  ["bugünkü, aynı bilgisayar", "127.0.0.1", {}, { gecikmeler: [[0, 25], [300, 6]], excelDene: true }],
  ["bugünkü, ofisteki ikinci bilgisayar", agAdresi(), {}, { gecikmeler: [[0, 25]], excelDene: false }],
  ["ÇÖZÜM ADAYI, aynı bilgisayar", "127.0.0.1", { publicDir: cozum }, { gecikmeler: [[0, 25], [300, 6]], excelDene: true }],
  ["ÇÖZÜM ADAYI, ofisteki ikinci bilgisayar", agAdresi(), { publicDir: cozum }, { gecikmeler: [[0, 25]], excelDene: false }],
]) try { await kos(ad, adres, ek, is); } catch (e) { cikis = 1; console.log(`HATA ${ad}: ${String(e.message).slice(0, 300)}`); await cokusRaporu(); }
drv.kill(); console.log("safari bitti"); process.exit(cikis);
