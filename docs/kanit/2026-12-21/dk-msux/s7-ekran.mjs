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
  // ---- E2
  const onayaGit = async pg => { await pg.goto("about:blank"); await pg.goto(`${BASE}/admin.html#devir`); await uyu(1500); if (await pg.$(`${d} [data-devir-vazgec]`)) await pg.click(`${d} [data-devir-vazgec]`); await pg.click(`${d} [data-devir-basla]`); await pg.waitForSelector(`${d} [data-adim="1"]`); await pg.click(`${d} [data-devir-ileri]`); };
  const ileri = async (pg, n) => { await pg.waitForSelector(`${d} [data-adim="${n}"] [data-devir-ileri]:not([disabled])`, { timeout: 60000 }); await pg.click(`${d} [data-devir-ileri]`); };
  const basla = async pg => { await pg.waitForSelector(`${d} [data-adim="5"]`); const k = pg.locator(`${d} [data-devir-onay-kod]`); if (await k.count()) await k.fill("002"); await ileri(pg, 5); };
  await onayaGit(p); for (const n of [2, 3, 4]) await ileri(p, n);
  // araya KDV'li fatura girer: hem ön izleme bayat hem yeni gerçek neden (Aralık KDV mahsubu yapılmamış)
  await w.kilit("2026-11-30"); await w.post("kdvli", "/api/workspace/invoices", { kind: "sale", accountId: a, issueDate: "2026-12-28", lines: L(1000, 1, 20), payment: PAY, force: true });
  await basla(p); await p.waitForSelector(`${d} [data-devir-bayat]`); await p.waitForSelector(`${d} [data-devir-on-denetim]`, { timeout: 60000 }); await uyu(1500);
  console.log("BAYAT + GERÇEK NEDEN:", (await txt(p, `${d} .hof-devir-govde`)).slice(0, 2600)); await shot(p, "01-bayat-ve-neden");
  console.log("İleri kapalı mı:", await p.$eval(`${d} [data-devir-ileri]`, b => b.disabled));
  await p.click(`${d} [data-devir-yeniden]`); await p.waitForSelector(`${d} [data-devir-on-denetim]`); await uyu(800); console.log("Yeniden Denetle sonrası kart:", await p.$$eval(`${d} [data-devir-bayat]`, x => x.length));
  await w.post("mahsup", "/api/workspace/tax/vat-offset", { month: "2026-12" }); await w.kilit(K);
  // on-izleme-gerekli: ön izleme bellekten düşer (başka ön izlemeler)
  await onayaGit(p); for (const n of [2, 3, 4]) await ileri(p, n);
  for (let i = 0; i < 10; i += 1) await previewOf(s.api, { company: s.company });
  await basla(p); await uyu(2500); console.log("GEREKLİ:", (await txt(p, `${d} [data-devir-bayat]`)).slice(0, 900), "| adım", await p.$eval(`${d} [data-devir-sihirbaz]`, x => x.dataset.adim).catch(() => "sihirbaz yok"));
  await shot(p, "02-gerekli");
  if (await p.$(`${d} [data-devir-vazgec]`)) { await p.click(`${d} [data-devir-vazgec]`); await p.click(`${d} [data-devir-basla]`); await p.click(`${d} [data-devir-ileri]`); await p.waitForSelector(`${d} [data-devir-on-denetim]`, { timeout: 60000 }); console.log("Vazgeç → yeniden başla: kart", await p.$$eval(`${d} [data-devir-bayat]`, x => x.length)); }
  // ---- devir + oturum
  await devret(s);
  const st = await must("yenile", s.api.post("/api/admin/devir/yenile", { company: s.company, gerekce: "ekran denemesi", uyari: true })); const job = st.state === "oturum" ? st : await yenileBekle(s.api, st.id);
  const url = `${BASE}${job.oturum.adres}`;
  await p.goto(url); await p.waitForSelector("[data-renew-lock]"); await uyu(800); await shot(p, "03-serit");
  // klavye: düğmeye odak → Enter → tarih → Enter
  await p.focus("[data-renew-lock]"); await p.keyboard.press("Enter"); await p.waitForSelector(`${TOP} input[name=kilit]`); await uyu(400);
  console.log("odak alanda mı:", await p.evaluate(() => document.activeElement?.name)); await p.keyboard.type("29122026", { delay: 60 }); await p.keyboard.press("Enter");
  await p.waitForFunction(() => !document.querySelector(".hof-modal-backdrop.is-visible [data-renew-lock-form]")); console.log("oturum kilidi", await p.evaluate(() => HOF.api("/api/workspace/ledger/lock").then(v => v.lockedUntil)), "canlı", lockOf(liveOf(s, s.company)));
  // dar ekran
  await p.setViewportSize({ width: 390, height: 800 }); await uyu(500); await shot(p, "04-serit-390");
  await p.click("[data-renew-lock]"); await p.waitForSelector(`${TOP} input[name=kilit]`); await uyu(500); await shot(p, "05-pencere-390"); console.log("yatay taşma", await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)); await p.keyboard.press("Escape"); await p.setViewportSize({ width: 1366, height: 900 });
  // dondurma uzun: kilit geri konur; pencere kapanır; kullanıcı Yönetim › Yıl Sonu Devri'ndeki Bitir'e basar
  hook.fn = async f => { if (f === "batch" || f === "before-done") await uyu(4000); };
  await p.click("[data-renew-lock]"); await p.waitForSelector(`${TOP} input[name=kilit]`); await uyu(300); await p.click(`${TOP} input[name=kilit]`); await p.keyboard.type("31122026", { delay: 60 }); await p.keyboard.press("Enter");
  await p.waitForSelector(`${TOP} [data-renew-lock-donma]`, { timeout: 15000 }); console.log("pencere:", await txt(p, `${TOP} [data-devir-oturum-kilidi]`)); await shot(p, "06-donduruluyor");
  const yonetimBitir = async ad => {
    await p.goto("about:blank"); await p.goto(`${BASE}/admin.html#devir`); await uyu(1500);
    if (!(await p.$(`${d} [data-devir-yenile-bitir]`))) { await p.click(`${d} [data-devir-yenile-izle], ${d} [data-devir-yenile]`).catch(() => null); await p.waitForSelector(`${d} [data-devir-yenile-bitir]`); }
    await p.click(`${d} [data-devir-yenile-bitir]`); await p.waitForSelector(`${TOP} [data-answer="yes"]`); console.log(`${ad} onay metni:`, await txt(p, TOP)); await p.click(`${TOP} [data-answer="yes"]`);
    await uyu(6000); console.log(`${ad} ekran:`, (await txt(p, d)).slice(0, 2300)); await shot(p, ad);
  };
  await yonetimBitir("07-yonetim-bitir-1");
  hook.fn = null; await uyu(9000);
  await yonetimBitir("08-yonetim-bitir-2-bekledikten-sonra");
  const link = await p.$(`${d} [data-devir-git="admin:period-lock"]`); if (link) { await link.click(); await uyu(800); console.log("Nereye bağlantısı → sekme:", await p.evaluate(() => location.hash)); await shot(p, "09-nereye"); }
  await p.goto(url); await p.waitForSelector("[data-renew-lock]"); await uyu(800); await p.click("[data-renew-lock]"); await p.waitForSelector(`${TOP} [data-renew-lock-durum]`); console.log("şeritteki pencere:", await txt(p, `${TOP} [data-devir-oturum-kilidi]`)); await shot(p, "10-pencere-dondurulmadi"); await p.keyboard.press("Escape"); await uyu(300);
  await p.click("[data-renew-finish]"); await p.waitForSelector(`${TOP} [data-answer="yes"]`, { timeout: 5000 }).then(async () => console.log("şeritteki Bitir onayı:", await txt(p, TOP))).catch(async () => console.log("şeritteki Bitir bekletti")); await p.keyboard.press("Escape").catch(() => null); await uyu(300);
  // Muhasebe
  const m = await ctx("muh", "Personel-2026!").catch(e => (console.log("muh giriş", e.message.slice(0, 100)), null));
  if (m) { await m.goto(url); await uyu(2500); console.log("Muhasebe oturum adresi: düğme", await m.$$eval("[data-renew-lock]", x => x.map(b => b.disabled)), "|", (await txt(m, "body")).slice(0, 400)); await shot(m, "11-muhasebe"); }
  await s.api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {}); await uyu(500);
  await p.goto(`${BASE}/?hofCompany=${s.company}&hofArchive=2026`); await p.waitForSelector("#hof-archive-bar"); await uyu(800); console.log("arşiv görüntüsü şeridi:", await txt(p, "#hof-archive-bar"), "| kilit düğmesi", (await p.$$("[data-renew-lock]")).length); await shot(p, "12-arsiv");
} catch (e) { console.log("HATA", e.message.slice(0, 1500)); for (const c of browser.contexts()) for (const [i, pg] of c.pages().entries()) await shot(pg, `hata-${i}`).catch(() => {}); }
await browser.close(); await kapat(); process.exit(0);
