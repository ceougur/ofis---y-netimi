// Ekran betiklerinin yardımcıları: görünen adla bul, tıkla / yaz, durum oluşana kadar yokla (sabit bekleme yok).
import { chromium, giris, j } from "./ortak.mjs";
export const P = ".hof-modal-backdrop.is-visible";
export const tarayici = () => chromium().launch();
export async function ac(br, base, kim) { const c = await br.newContext({ viewport: { width: 1500, height: 900 }, locale: "tr-TR" });
  await c.addInitScript(() => { window.__acilan = []; window.open = u => { window.__acilan.push(String(u)); return null; }; });
  const p = await c.newPage(); p.setDefaultTimeout(4000);
  // Alttaki deneme-lisansı çubuğu satırın üstüne gelince kullanıcı gibi × ile kapatılır.
  await p.addLocatorHandler(p.locator("#hof-license-bar .hof-license-close"), async () => { await p.locator("#hof-license-bar .hof-license-close").click({ timeout: 1500 }).catch(() => {}); });
  await giris(p, base, ...(kim || [])); return p; }
// fn'in sonucu beklenene eşit olana kadar yoklar; süre dolunca son görüleni döner (hücre TUTMADI yazar).
export async function gor(fn, bek, ms = 5000) { const son = Date.now() + ms; let x; do { try { x = await fn(); } catch (e) { x = `okunamadı: ${e.message.split("\n")[0].slice(0, 80)}`; } if (j(x) === j(bek)) return x; await new Promise(r => setTimeout(r, 80)); } while (Date.now() < son); return x; }
export const dene = async is => { try { const x = await is(); return x === undefined ? "oldu" : x; } catch (e) { return `olmadı: ${e.message.split("\n")[0].slice(0, 90)}`; } };
const temiz = "t => { const k = t.cloneNode(true); k.querySelectorAll('button, .hof-col-grip').forEach(x => x.remove()); return k.textContent.replace(/\\s+/g, ' ').trim(); }";
const oku = (p, s) => p.evaluate(`[...document.querySelectorAll(${j(s)})].map(${temiz})`);
export const tablo = p => oku(p, ".dynamic-table thead th"); export const kart = p => oku(p, ".detail-panel .dynamic-detail-grid .detail-label");
export const baslik = async p => (await oku(p, ".detail-panel .detail-header .detail-title"))[0];
// Öğe ortaya kaydırılır, yeri iki okumada aynı kalınca döner (sayfa otururken yer oynuyor).
export async function yeri(k) { await k.evaluate(x => x.scrollIntoView({ block: "center" })); let e = ""; for (let i = 0; i < 40; i += 1) { const b = await k.boundingBox(); if (j(b) === e) return b; e = j(b); await new Promise(r => setTimeout(r, 120)); } return k.boundingBox(); }
export const sec = async (p, metin) => { await p.locator(".dynamic-table tbody tr", { hasText: metin }).first().click({ position: { x: 24, y: 10 } }); /* sol uç: satır ortasında yüzen ✎ var */ await p.locator(".dynamic-table tbody tr.selected", { hasText: metin }).first().waitFor(); };
export const formAc = async p => { await p.click(".hof-toolbar-new"); await p.waitForSelector(`${P} .hof-form .hof-field`); return formAlan(p); };
export const formAlan = p => p.$$eval(`${P} .hof-form .hof-field`, l => l.map(x => (x.querySelector("span")?.textContent || "").replace(/\s+/g, " ").replace(/\s*\*$/, "").trim()));
export const kutu = (p, ad) => p.locator(`${P} .hof-field`).filter({ has: p.locator("span", { hasText: new RegExp(`^\\s*${ad}\\s*\\*?\\s*$`) }) }).first().locator("input, textarea, select").first();
export const yaz = async (p, ad, deger) => { const k = kutu(p, ad); await k.click(); await k.fill(""); await p.keyboard.type(deger, { delay: 8 }); await p.keyboard.press("Tab"); };
export const kapat = async p => { for (let i = 0; i < 4 && await p.locator(P).count(); i += 1) { const n = await p.locator(P).count(); await p.locator(`${P} .hof-modal-close`).last().click().catch(() => {}); await p.waitForFunction(([s, k]) => document.querySelectorAll(s).length < k, [P, n], { timeout: 1500 }).catch(() => {}); } };
export const yeniKayit = async (p, d) => { await formAc(p); for (const [a, v] of Object.entries(d)) await yaz(p, a, v); await p.locator(`${P} button[type=submit]`).last().click(); await p.waitForSelector(P, { state: "detached" }); };
export const cubuk = async (p, sutun) => { await p.mouse.move(5, 5); await p.locator(".dynamic-table thead th", { hasText: new RegExp(`^${sutun}`) }).first().hover(); return p.locator(".hof-colops.is-visible button").allInnerTexts(); };
export const siralaAc = async (p, sutun = "TİP") => { await cubuk(p, sutun); await p.locator(".hof-colops.is-visible button", { hasText: "Sırala" }).click({ timeout: 1500 }); await p.locator(`${P} h2`, { hasText: "Sütunları Sırala" }).waitFor(); };
export const oge = (p, ad) => p.locator(`${P} li`).filter({ hasText: new RegExp(`(^|\\s)${ad}(\\s|$|↑)`) }).first();
export const dugme = (p, ad) => p.locator(`${P} button`, { hasText: ad }).last();
