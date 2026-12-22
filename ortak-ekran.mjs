// 'ekran' paketinin kabul betiklerinin ortak yardımcıları. KOK = program kökü (kos.sh verir). Yalnız uydurma veri.
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
export const KOK = process.env.KOK;
if (!KOK) throw new Error("KOK verilmedi");
export const al = yol => import(pathToFileURL(path.join(KOK, yol)).href);
export const { startTestServer, loginAdmin, createUser, ADMIN_PASSWORD, installPageClock } = await al("test/helpers.mjs");
export const BUGUN = "2026-12-22T09:48:00+03:00"; // sahte saat (ders 13)
export const TOP = ".hof-modal-backdrop:nth-last-child(1 of .hof-modal-backdrop)";

export const chromium = () => createRequire(path.join(KOK, "package.json"))("playwright").chromium;
export const tarayici = () => chromium().launch({ args: ["--lang=tr-TR"], env: { ...process.env, LANG: "tr_TR.UTF-8", LANGUAGE: "tr", LC_ALL: "tr_TR.UTF-8" } });
export const veri = r => r.data?.data ?? r.data;
export const olsun = (ad, r) => { if (r.status > 299) throw new Error(`${ad}: ${r.status} ${JSON.stringify(r.data).slice(0, 200)}`); return veri(r); };
export async function yukle(c, dosya, sayfalar, mode = "session") {
  const st = olsun("stage", await c.post("/api/workspace/dataset/stage", { kind: "excel", fileName: dosya, sheets: Object.entries(sayfalar).map(([name, matrix]) => ({ name, matrix })) }));
  return olsun("commit", await c.post("/api/workspace/dataset/commit", { stageId: st.stageId, mode, confirm: true }));
}
export const analiz = async c => { const a = olsun("insight", await c.get("/api/workspace/insight")); return a.analysis || a; };
export async function girisYap(page, base, kullanici, parola) {
  await page.goto(`${base}/`);
  await page.waitForSelector("#hof-auth input[name=username]");
  await page.fill("#hof-auth input[name=username]", kullanici);
  await page.fill("#hof-auth input[name=password]", parola);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-sidecard .hof-side-item", { timeout: 20000 });
}
export async function sayfaAc(br, server, { width = 1904, height = 1040, kullanici = "admin", parola = ADMIN_PASSWORD, saat = true } = {}) {
  const ctx = await br.newContext({ viewport: { width, height }, locale: "tr-TR", timezoneId: "Europe/Istanbul" });
  // Lisans şeridi ve tanıtım kutusu ölçüyü örtmesin; takvim şeridi kaymasın (davranışa dokunmaz).
  await ctx.addInitScript(() => document.addEventListener("DOMContentLoaded", () => { const st = document.createElement("style"); st.textContent = "#hof-intro{display:none!important} .hof-payment-promises-track{animation:none!important}"; document.head.appendChild(st); }));
  const page = await ctx.newPage();
  page.setDefaultTimeout(10000);
  page.hatalar = [];
  page.on("pageerror", e => page.hatalar.push(e.message));
  if (saat) await installPageClock(page, server.clock);
  await girisYap(page, server.base, kullanici, parola);
  return { page, ctx };
}
// Ana ekran yerine oturana dek bekler: şeritlerin yeri art arda 5 okumada (her okuma bir çizim karesi grubu) aynı kalınca biter.
export async function otur(page) {
  await page.waitForSelector(".cases-panel .panel-heading", { timeout: 20000, state: "attached" });
  await page.waitForFunction(() => {
    const y = s => { const n = document.querySelector(s); return n ? Math.round(n.getBoundingClientRect().top + scrollY) : "-"; };
    const k = [".hof-payment-promises", "#hof-pages", ".category-bar", ".cases-panel", "#hof-summary", "#hof-pulse"].map(y).join("|") + document.querySelectorAll("#hof-summary .hof-summary-card, #hof-pages.is-pending").length;
    window.__k = window.__k?.v === k ? { v: k, n: window.__k.n + 1 } : { v: k, n: 0 };
    return window.__k.n >= 8;
  }, null, { timeout: 20000, polling: 120 });
}
export const yenile = async page => { await page.goto(page.url().split("#")[0], { waitUntil: "load" }); await page.waitForSelector("#hof-sidecard .hof-side-item", { timeout: 20000 }); await otur(page); };
export const kutu = (page, s) => page.evaluate(s => { const n = document.querySelector(s); if (!n) return null; const k = n.getBoundingClientRect(); return k.height ? { ust: Math.round(k.top + scrollY), alt: Math.round(k.bottom + scrollY), sol: Math.round(k.left), sag: Math.round(k.right), en: Math.round(k.width), boy: Math.round(k.height) } : null; }, s);
export const metin = (page, s) => page.$eval(s, n => n.innerText.replace(/\s+/g, " ").trim()).catch(() => null);
export const baslik = page => page.$eval(`${TOP} .hof-modal-title`, n => n.textContent.trim()).catch(() => null);
export const pencereSayisi = page => page.locator(".hof-modal-backdrop").count();
export async function kapat(page) { for (let i = 0; i < 5 && (await pencereSayisi(page)); i += 1) { const n = await pencereSayisi(page); await page.keyboard.press("Escape"); await page.waitForFunction(n => document.querySelectorAll(".hof-modal-backdrop").length < n, n, { timeout: 5000 }).catch(() => {}); } }
// Tablo başlığındaki Veri Sağlığı düğmesi: ekranda okunan / duyulan adıyla.
export const saglikDugmesi = page => page.locator(".cases-panel > .panel-heading").getByRole("button", { name: /Veri Sağlığı/ });

// ---- hücre defteri ----
export function defter(BUGUN_TUTMAZ) {
  const satir = [];
  const yaz = (no, ad, beklenen, gorulen, durum) => { satir.push({ no, durum }); console.log(`${no} | ${ad} | beklenen ${beklenen} | görülen ${gorulen} | ${durum}`); };
  return {
    async hucre(no, ad, beklenen, fn) {
      try { const { tuttu, gorulen } = await fn(); yaz(no, ad, beklenen, typeof gorulen === "string" ? gorulen : JSON.stringify(gorulen), tuttu ? "TUTTU" : "TUTMADI"); }
      catch (e) { yaz(no, ad, beklenen, "—", `HATA: ${String(e.message || e).split("\n")[0].slice(0, 220)}`); }
    },
    bitir() {
      const tuttu = satir.filter(s => s.durum === "TUTTU"), kirmizi = satir.filter(s => s.durum !== "TUTTU"), hata = satir.filter(s => s.durum.startsWith("HATA"));
      let kod = kirmizi.length ? 1 : 0;
      if (process.argv.includes("--bugun")) {
        const g = kirmizi.map(s => s.no), eksik = BUGUN_TUTMAZ.filter(n => !g.includes(n)), fazla = g.filter(n => !BUGUN_TUTMAZ.includes(n));
        kod = eksik.length || fazla.length ? 1 : 0;
        console.log(kod ? `BUGÜN LİSTESİYLE FARK — beklenmeyen kırmızı: ${fazla.join(", ") || "yok"} · kırmızı olması gerekirken yeşil: ${eksik.join(", ") || "yok"}` : `bugün listesiyle birebir aynı (${BUGUN_TUTMAZ.length} kırmızı)`);
      }
      console.log(`hücre ${satir.length} · tuttu ${tuttu.length} · tutmadı ${kirmizi.length - hata.length} · hata ${hata.length}`);
      return kod;
    },
  };
}
