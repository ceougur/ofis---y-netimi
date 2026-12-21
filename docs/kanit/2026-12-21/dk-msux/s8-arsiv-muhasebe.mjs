// s7'nin kısaltması: arşiv görüntüsünde düğme yok; şirket yetkili Muhasebe oturum adresinde.
// (2)(4)(5)(6) EKRAN: E2 kartı (bayat + gerekli + gerçek neden birlikte, iki sekme); oturum şeridi / kilit penceresi klavye + 390 px; Yönetim'deki İKİNCİ Bitir düğmesi dondurma sürerken; arşiv görüntüsü; Muhasebe.
await import("../../../../test/fixtures/surec-saati-sabah.mjs");
import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const { chromium } = await import("playwright");
import { ac, devret, istemci, kapat, K, L, PAY, lockOf, liveOf, must, at, previewOf, yenileBekle } from "./ort.mjs";
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "ekran"); mkdirSync(OUT, { recursive: true });
const hook = { fn: null }; const uyu = ms => new Promise(r => setTimeout(r, ms));
const s = await ac("MSUX DK", { __testFreezeHook: hook, freezeBatchLines: 5, adminPassword: "Prova-Admin-2026!" }).catch(async () => ac("MSUX DK", { __testFreezeHook: hook, freezeBatchLines: 5 }));
const { ADMIN_PASSWORD } = await import("../../../../test/helpers.mjs");
const w = istemci(s); const BASE = s.server.base;
const a = (await w.post("cari", "/api/workspace/accounts", { name: "Zeta", type: "customer" })).id;
for (let i = 1; i <= 12; i += 1) await w.post("b", `/api/workspace/accounts/${a}/entries`, { kind: "debt", amount: "100", date: `2026-12-${10 + i}`, note: `n${i}`, similarOk: true });
await w.kilit(K); await s.api.post("/api/companies/select", { id: s.company });
await must("muh", s.api.post("/api/admin/users", { username: "muh", name: "Muh", role: "muhasebe", password: "Personel-2026!", mustChangePassword: false })).catch(e => console.log("muh:", e.message.slice(0, 200)));
const browser = await chromium.launch({ env: { ...process.env, LANG: "tr_TR.UTF-8" } });
const ctx = async (user, pass, viewport = { width: 1366, height: 900 }) => {
  const c = await browser.newContext({ viewport, locale: "tr-TR" }); await c.clock.setFixedTime(new Date("2027-01-05T10:00:00+03:00"));
  await c.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" }))));
  const p = await c.newPage(); p.setDefaultTimeout(25000); p.on("pageerror", e => console.log("PAGEERROR", e.message));
  await p.goto(`${BASE}/`); await p.fill("#hof-auth input[name=username]", user); await p.fill("#hof-auth input[name=password]", pass);
  await Promise.all([p.waitForEvent("load"), p.click('#hof-auth button[type="submit"]')]); await p.waitForSelector("#hof-start, #hof-sidecard", { timeout: 60000 }); return p;
};
const M = ".hof-modal-backdrop.is-visible", TOP = `${M}:nth-last-child(1 of ${M})`;
const txt = (p, sel) => p.$eval(sel, n => n.innerText.replace(/\s+/g, " ").trim()).catch(() => "(yok)");
const shot = (p, n) => p.screenshot({ path: path.join(OUT, `${n}.png`) });
try {
  const p = await ctx("admin", ADMIN_PASSWORD); const d = "#adm-devir";
  // ---- devir + oturum
  await devret(s);
  const st = await must("yenile", s.api.post("/api/admin/devir/yenile", { company: s.company, gerekce: "ekran denemesi", uyari: true })); const job = st.state === "oturum" ? st : await yenileBekle(s.api, st.id);
  const url = `${BASE}${job.oturum.adres}`;
  await p.goto(url); await p.waitForSelector("[data-renew-lock]"); await uyu(800); await shot(p, "03-serit");
  // Muhasebe
  await must("yetki", s.api.put(`/api/companies/access/${(await s.api.get("/api/companies/access")).data.users.find(u => u.name === "Muh").id}`, { companies: ["sirket-001", s.company] })).catch(e => console.log("yetki", e.message.slice(0, 300)));
  const m = await ctx("muh", "Personel-2026!").catch(e => (console.log("muh giriş", e.message.slice(0, 100)), null));
  if (m) { await m.goto(url); await uyu(2500); console.log("Muhasebe oturum adresi: düğme", await m.$$eval("[data-renew-lock]", x => x.map(b => b.disabled)), "|", (await txt(m, "body")).slice(0, 400)); await shot(m, "11-muhasebe"); }
  await s.api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {}); await uyu(500);
  await p.goto(`${BASE}/?arsiv=2026&sirket=${s.company}`); await uyu(4000); console.log("arşiv görüntüsü şeridi:", await txt(p, "#hof-archive-bar"), "| kilit düğmesi", (await p.$$("[data-renew-lock]")).length); await shot(p, "12-arsiv");
} catch (e) { console.log("HATA", e.message.slice(0, 1500)); for (const [j, c] of browser.contexts().entries()) for (const [i, pg] of c.pages().entries()) await shot(pg, `hata-${j}-${i}`).catch(() => {}); }
await browser.close(); await kapat(); process.exit(0);
