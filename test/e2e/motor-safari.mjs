// DENEME: Mac'teki GERÇEK Safari (safaridriver, W3C WebDriver; ek paket yok). Excel yükle → analiz → sayfayı yenile (WebKit denemesinde çöken adım) → günlük ekranlar.
import { spawn } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { agAdresi, bekle, cokusRaporu, komut, PASS, programAc } from "./motor-ortak.mjs";

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "artifacts", "safari"); rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });
const W = "http://127.0.0.1:4723"; const modal = ".hof-modal-backdrop.is-visible"; const top = `${modal}:nth-last-child(1 of ${modal})`;
console.log(`macOS ${komut("sw_vers -productVersion")} · Safari ${komut("defaults read /Applications/Safari.app/Contents/Info CFBundleShortVersionString")}`);
const drv = spawn("safaridriver", ["-p", "4723"], { stdio: ["ignore", "inherit", "inherit"] }); await bekle(1500);
const istek = async (yontem, yol, govde) => { const r = await fetch(W + yol, { method: yontem, headers: { "content-type": "application/json" }, body: yontem === "POST" ? JSON.stringify(govde || {}) : undefined, signal: AbortSignal.timeout(60000) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(`${yol.split("/").slice(3).join("/") || yol}: ${j.value?.error} ${String(j.value?.message || "").slice(0, 160)}`); return j.value; };
let no = 0;
const kos = async (ad, adres) => {
  const { app, excel, BASE } = await programAc(adres); const o = await istek("POST", "/session", { capabilities: { alwaysMatch: { browserName: "safari" } } }); const S = `/session/${o.sessionId}`; console.log(`\n■ ${ad}: ${BASE} · Safari ${o.capabilities.browserVersion}`);
  const js = (kod, ...args) => istek("POST", `${S}/execute/sync`, { script: kod, args }); const el = async sec => Object.values(await istek("POST", `${S}/element`, { using: "css selector", value: sec }))[0];
  const tikla = async sec => istek("POST", `${S}/element/${await el(sec)}/click`); const yaz = async (sec, metin) => istek("POST", `${S}/element/${await el(sec)}/value`, { text: metin });
  const var_ = async (sec, sn = 20) => { const t = Date.now(); while (Date.now() - t < sn * 1000) { if (await js("return !!document.querySelector(arguments[0]);", sec).catch(() => false)) return Date.now() - t; await bekle(150); } throw new Error(`gelmedi: ${sec}`); };
  const cek = async adi => writeFileSync(path.join(OUT, `${String(++no).padStart(2, "0")}-${adi}.png`), Buffer.from(await istek("GET", `${S}/screenshot`), "base64"));
  const denetim = async (adi, is) => { try { const e = await is(); console.log(`✓ ${adi}${e ? ` (${e})` : ""}`); return true; } catch (e) { console.log(`✗ ${adi}: ${String(e.message).slice(0, 260)}`); await cek(`hata-${adi.replace(/[^a-zA-Z0-9]+/g, "-").slice(0, 30)}`).catch(() => null); return false; } };
  try {
    await istek("POST", `${S}/window/rect`, { width: 1440, height: 1000 }).catch(() => null);
    await denetim("giriş ekranı", async () => { await istek("POST", `${S}/url`, { url: `${BASE}/` }); await var_("#hof-auth input[name=username]"); await yaz("#hof-auth input[name=username]", "admin"); await yaz("#hof-auth input[name=password]", PASS); await tikla('#hof-auth button[type="submit"]'); return `${await var_("#hof-start .hof-drop")} ms`; });
    await cek("bos-ekran");
    await denetim("Excel yükleme", async () => { await yaz("#hof-start .hof-drop input[type=file]", excel); await var_(`${modal} .hof-mapping`); await tikla(`${modal} [data-mode="replace"]`); await var_(".hof-analysis-result:not([hidden])", 30); });
    await cek("analiz"); await denetim("analiz sonucu uygulanır", async () => { await tikla(".hof-analysis-result .hof-actions .hof-button:last-child"); await bekle(1200); });
    for (let i = 1; i <= 5; i += 1) await denetim(`sayfa yenileme ${i}`, async () => { await js("window.__eski = 1;"); await istek("POST", `${S}/refresh`); const ms = await var_(".dynamic-table tbody tr", 40); if (await js("return !!window.__eski;")) throw new Error("sayfa yenilenmedi"); return `tablo ${ms} ms, ${await js("return document.querySelectorAll('.dynamic-table tbody tr').length;")} kayıt`; });
    await cokusRaporu(); await cek("tablo");
    for (const adi of ["Cari", "Kasa", "Stok", "Fatura", "Çek / Senet", "Taksitler", "Banka", "Raporlar"]) await denetim(`${adi} penceresi`, async () => { await js("const b=[...document.querySelectorAll('#hof-sidecard .hof-side-item')].find(n=>n.textContent.trim().startsWith(arguments[0])); if(!b) throw new Error('düğme yok'); b.click();", adi); await var_(`${top} .hof-modal-title`, 15); await bekle(900); await cek(adi.replace(/[^A-Za-zÇŞÖÜĞİçşöüğı]+/g, "-")); const baslik = await js("return document.querySelector(arguments[0]).textContent.trim();", `${top} .hof-modal-title`); await tikla(`${top} .hof-modal-close`); await bekle(500); return baslik; });
  } finally { await istek("DELETE", S).catch(() => null); await app.close?.(); }
};
let cikis = 0;
for (const [ad, adres] of [["ofisteki ikinci bilgisayar gibi (ağ adresi)", agAdresi()], ["aynı bilgisayarda (127.0.0.1)", "127.0.0.1"]]) try { await kos(ad, adres); } catch (e) { cikis = 1; console.log(`HATA ${ad}: ${String(e.message).slice(0, 300)}`); await cokusRaporu(); }
drv.kill(); console.log("safari bitti"); process.exit(cikis);
