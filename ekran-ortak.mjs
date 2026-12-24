// 2.5.5 gunluk — ekran kabulünün ortak satırları (ikinci ekran betiği kullanır; ilk betikte aynıları kendi içindedir).
import { mkdirSync } from "node:fs";
import path from "node:path";
import { imp } from "./kabul-ortak.mjs";
const { chromium } = await imp("node_modules/playwright/index.mjs");
const { ADMIN_PASSWORD, installPageClock } = await imp("test/helpers.mjs");
export const PAROLA = "Personel-2026!", W = "/api/workspace", BNK = `${W}/bank`;
export const MODAL = ".hof-modal-backdrop.is-visible", UST = `${MODAL}:nth-last-child(1 of ${MODAL})`, inv = `${MODAL} .hof-invoices-modal`;
const RESIM = path.resolve("tmp/ekran"); mkdirSync(RESIM, { recursive: true });
export const browser = await chromium.launch();

/** Yeni sekme; ad verilirse o kullanıcıyla (parolası PAROLA), verilmezse yöneticiyle girer. */
export const oturumAc = async (x, ad = "admin") => {
  await x.ok("kurulum geç", x.api.post(`${BNK}/setup/dismiss`, {}));
  const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 }, locale: "tr-TR" });
  await ctx.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" }))));
  const p = await ctx.newPage(); p.setDefaultTimeout(9000); p.hatalar = []; p.on("pageerror", e => p.hatalar.push(e.message));
  await installPageClock(p, x.s.server.app.config.now); await p.goto(`${x.s.server.base}/`);
  await p.fill("#hof-auth input[name=username]", ad); await p.fill("#hof-auth input[name=password]", ad === "admin" ? ADMIN_PASSWORD : PAROLA);
  await Promise.all([p.waitForEvent("load"), p.click('#hof-auth button[type="submit"]')]); await p.waitForSelector("#hof-sidecard", { timeout: 30000 });
  return p;
};
/** Yalnız verilen yetkileri olan kullanıcı (özel rolle). */
export const kullanici = async (x, ad, permissions) => {
  const rol = await x.ok("rol", x.api.post("/api/admin/roles", { name: `Rol ${ad}`, permissions }));
  await x.ok("kullanıcı", x.api.post("/api/admin/users", { username: ad, name: ad, role: (rol.data || rol).id, password: PAROLA, mustChangePassword: false }));
  return ad;
};
export const yazi = (p, s) => p.locator(s).innerText().then(t => t.replace(/\s+/g, " ").trim());
export const cek = (p, ad) => p.screenshot({ path: path.join(RESIM, `${ad}.png`) }).catch(() => null);
export const kimlik = r => r.invoice?.id || r.id;
export const kapat = async p => {
  for (let i = 0; i < 6 && (await p.locator(MODAL).count()); i += 1) {
    const n = await p.locator(MODAL).count(); await p.keyboard.press("Escape");
    const h = p.locator(`${UST} [data-answer="yes"]`); if (await h.count()) await h.first().click().catch(() => null);
    await p.waitForFunction(([s, k]) => document.querySelectorAll(s).length < k, [MODAL, n], { timeout: 2500 }).catch(() => null);
  }
};
export const bekle = (p, sel, deger, sure = 4000) => p.waitForFunction(([s, d]) => document.querySelector(s)?.value === d, [sel, deger], { timeout: sure }).catch(() => null);
/** Üst pencerede bu düzen (RegExp kaynağı) görünene kadar en çok 4 sn bekler; pencerenin yazısını döndürür. */
export const oku = async (p, re, sure = 4000) => { await p.waitForFunction(([s, k]) => new RegExp(k).test((document.querySelector(s)?.innerText || "").replace(/\s+/g, " ")), [UST, re], { timeout: sure }).catch(() => null); return yazi(p, UST); };
/** Programın para biçimi: "₺300,00" ya da "300,00 TL". */
export const para = t => `₺?\\s?${t.replace(/[.]/g, "\\.")}(?:\\s?TL)?`;
