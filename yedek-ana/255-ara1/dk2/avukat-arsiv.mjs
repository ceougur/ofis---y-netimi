// Kullanım: node e1.mjs <kök> <ad>  — E-1 çürütme: kart cümlesi × rol × cari, devirden önce ve sonra; arşiv; istek kodları.
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";
const kok = path.resolve(process.argv[2]), ad = process.argv[3], out = process.argv[4];
const im = p => import(pathToFileURL(path.join(kok, p)).href);
await im("test/fixtures/surec-saati-sabah.mjs");
const { boot, restart, takas, must } = await im("test/fixtures/devir-d4b2-ortak.mjs");
const { ADMIN_PASSWORD, installPageClock } = await im("test/helpers.mjs");
const { chromium } = createRequire(path.join(kok, "package.json"))("playwright");
const W = "/api/workspace", PW = "Personel-2026!";
const yaz = (...a) => console.log(`[${ad}]`, ...a);
let t = await boot({ now: { time: "2027-01-05T10:00:00+03:00", fixed: true } });
const br = await chromium.launch();
let hata = 0;
try {
  const kur = async (name, amount, tahsil) => {
    const id = (await must(name, t.api.post(`${W}/accounts`, { name, type: "customer", registeredOn: "2026-06-01" }))).id;
    if (amount) await must("fatura", t.api.post(`${W}/invoices`, { kind: "sale", accountId: id, issueDate: "2026-12-12", lines: [{ name: "Hizmet", qty: 1, unitPrice: amount, vatRate: 0 }], payment: { rest: "open" } }));
    if (tahsil) await must("tahsilat", t.api.post(`${W}/accounts/${id}/entries`, { kind: "in", amount: tahsil, date: "2026-12-15", method: "cash" }));
    return id;
  };
  const c = { odenmis: await kur("Ödeyen Müşteri", 700, 700), acik: await kur("Açık Müşteri", 900, 0), bos: await kur("Faturasız Müşteri", 0, 0) };
  const ids = {};
  for (const [u, role] of [["avukat1", "avukat"], ["avukat2", "avukat"], ["muhasebe1", "muhasebe"]]) {
    const r = await t.api.post("/api/admin/users", { username: u, name: u, role, password: PW, mustChangePassword: false });
    if (r.status !== 200) throw new Error(u + JSON.stringify(r.data));
    ids[u] = r.data.user?.id || r.data.id;
  }
  const g = await t.api.client.patch(`/api/admin/users/${ids.avukat2}`, { grants: { "overview.view": true } });
  yaz("avukat2'ye Finans Raporları yetkisi:", g.status, JSON.stringify(g.data).slice(0, 300));
  const bak = async (asama, u, yol = "/", cariler = Object.keys(c)) => {
    const cx = await br.newContext({ viewport: { width: 1366, height: 900 }, locale: "tr-TR" });
    const s = await cx.newPage();
    const kod = [];
    s.on("response", r => { if (/ledger\/lock|arsiv-bilgi/.test(r.url())) kod.push(`${new URL(r.url()).pathname.split("/").pop()}=${r.status()}`); });
    await installPageClock(s, t.server.clock);
    await s.goto(t.server.base + "/");
    await s.fill("#hof-auth input[name=username]", u);
    await s.fill("#hof-auth input[name=password]", u === "admin" ? ADMIN_PASSWORD : PW);
    await Promise.all([s.waitForEvent("load"), s.click('#hof-auth button[type="submit"]')]);
    await s.waitForSelector("#hof-sidecard", { timeout: 60000 });
    if (yol !== "/") { await s.goto(t.server.base + yol); await s.waitForSelector("#hof-sidecard", { timeout: 60000 }); }
    for (const k of cariler) {
      await s.evaluate(v => void window.HOF.accounts.open(v), c[k]);
      await s.waitForFunction(() => { const n = [...document.querySelectorAll("[data-acc-invoices]")].at(-1); return n && !n.textContent.includes("Yükleniyor"); }, null, { timeout: 20000 });
      await s.waitForTimeout(900);
      const r = await s.evaluate(() => { const n = [...document.querySelectorAll("[data-acc-invoices]")].at(-1); const m = n.closest(".hof-modal") || document; return { fatura: n.textContent.replace(/\s+/g, " ").trim(), not: [...m.querySelectorAll("[data-devir-arsiv-not]")].map(x => x.textContent.replace(/\s+/g, " ").trim()), devirSatiri: /devir/i.test(m.querySelector(".hof-plans-entries")?.textContent || "") , hareket: (m.querySelector(".hof-plans-entries")?.textContent || "").replace(/\s+/g, " ").trim().slice(0, 160)}; });
      yaz(asama, "|", u, "|", k, "|", JSON.stringify(r));
      await s.screenshot({ path: path.join(out, `${ad}-${asama}-${u}-${k}.png`) });
    }
    yaz(asama, "|", u, "| istekler:", kod.join(" ") || "yok");
    await cx.close();
  };
  const { job } = await takas(t.api);
  yaz("devir:", job.state);
  t = await restart(t);
  // Avukat: şirket seçici → 2026 (Arşiv) → cari kartı (tıklayarak; adres yazmadan).
  const cx = await br.newContext({ viewport: { width: 1366, height: 900 }, locale: "tr-TR", deviceScaleFactor: 1 });
  let s = await cx.newPage();
  await installPageClock(s, t.server.clock);
  await s.goto(t.server.base + "/");
  await s.fill("#hof-auth input[name=username]", "avukat1");
  await s.fill("#hof-auth input[name=password]", PW);
  await Promise.all([s.waitForEvent("load"), s.click('#hof-auth button[type="submit"]')]);
  await s.waitForSelector("#hof-sidecard", { timeout: 60000 });
  await s.waitForTimeout(1500);
  const dugme = await s.evaluate(() => [...document.querySelectorAll("button")].filter(x => /hof-session|hof-company/.test(x.className + " " + (x.closest("[class*=hof-session],[class*=hof-company]")?.className || ""))).map(x => x.className + " | " + x.textContent.replace(/\s+/g, " ").trim().slice(0, 80)).slice(0, 12));
  yaz("seçici düğmeleri", JSON.stringify(dugme));
  await s.evaluate(() => { const n = [...document.querySelectorAll(".hof-session-current,.hof-session-toggle,[data-session-toggle],[aria-haspopup=menu]")].find(x => x.closest("[class*=hof-session]")); n?.click(); });
  await s.waitForSelector("[data-pick-archive]", { timeout: 8000 });
  yaz("arşiv satırı", (await s.innerText("[data-pick-archive]")).replace(/\s+/g, " "));
  await s.screenshot({ path: path.join(out, "avukat-secici.png") });
  const [yeni] = await Promise.all([Promise.race([cx.waitForEvent("page", { timeout: 9000 }).catch(() => null), s.waitForEvent("load", { timeout: 9000 }).then(() => null).catch(() => null)]), s.click("[data-pick-archive]")]);
  if (yeni) s = yeni;
  await s.waitForSelector("#hof-sidecard", { timeout: 60000 });
  yaz("adres", s.url().replace(t.server.base, ""));
  await s.evaluate(v => void window.HOF.accounts.open(v), c.odenmis);
  await s.waitForFunction(() => { const n = [...document.querySelectorAll("[data-acc-invoices]")].at(-1); return n && !n.textContent.includes("Yükleniyor"); }, null, { timeout: 20000 });
  yaz("arşivde kart", await s.evaluate(() => [...document.querySelectorAll("[data-acc-invoices]")].at(-1).textContent.replace(/\s+/g, " ").trim()));
  await s.screenshot({ path: path.join(out, "avukat-arsiv-kart.png") });
  await cx.close();
} catch (e) { hata = 1; console.error(e.stack); } finally { await br.close(); await t.server.close(); }
yaz("BİTTİ hata=" + hata); process.exitCode = hata;
