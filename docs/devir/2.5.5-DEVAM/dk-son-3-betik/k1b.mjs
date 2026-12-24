// K1b: cümlenin yolu ('eksikse taksit ekleyin') ve öbür yollar; ekrandan ve API'den.
import { mkdirSync } from "node:fs"; import { chromium } from "/home/user/ofis---y-netimi/node_modules/playwright/index.mjs";
const T = "/home/user/ofis---y-netimi/.claude/worktrees/agent-a34a2d33cee999732/test/"; const { ADMIN_PASSWORD } = await import(T + "helpers.mjs");
const { bitir, yenileBaslat } = await import(T + "fixtures/d4c2-yenile-ortak.mjs"); const { elle, iade, kos, once, taksitliFatura, taksitVadesi } = await import(T + "fixtures/ikiz-255-ortak.mjs");
const iadeIptali = gun => elle(gun, (p, o) => p.iptal(o.i[0].id ?? o.i[0])); const E = "/root/destek-ortam/dk-son-3/ekran"; mkdirSync(E, { recursive: true });
const adim = [taksitliFatura("02.12", 600, 2, "10.01"), once(iade("03.01", 0, 200)), iadeIptali("08.01"), taksitVadesi("09.01", 0, 2, "25.02")];
const oku = async (p, o) => { const k = (await p.api.get(p.w(`plans/${o.k[0]}`))).data; const c = (await p.api.get(p.w(`accounts/${o.C}`))).data; return `kart toplam ${k.totals.total} kalan ${k.totals.remaining} · ${k.items.map(i => `${i.dueDate}:${i.amount} kalan ${i.remaining}`).join(" | ")} · cari ${c.totals.balance} · kartlar ${(c.plans || []).map(x => `${x.name}/${x.total ?? x.totals?.total}`).join()}`; };
await kos({ devirli: true, raporlu: false, okumalar: ["2027-01-20"], hucreler: { A: { adim }, B: { adim }, C: { adim }, D: { adim } }, sonra: async ({ p, O, side, company }) => {
  const job = await yenileBaslat(side.api, company); const son = await bitir(side.api, job); console.log(son.state, (son.uyarilar || []).map(u => u.kod + " " + u.neYapmali));
  const dene = async (ne, o, pr) => { const r = await pr; console.log(ne, r.status, String(r.data?.error || "").slice(0, 330), "\n   →", await oku(p, o)); return r; };
  console.log("başta", await oku(p, O.A));
  await dene("B: kartın Toplam Borç'unu 600 yap", O.B, p.api.put(p.w(`plans/${O.B.k[0]}`), { name: "Cari B", total: "600" }));
  await dene("B: Otomatik Dağıt 600", O.B, p.api.post(p.w(`plans/${O.B.k[0]}/distribute`), { total: "600", count: 2, firstDue: "2027-02-10", everyMonths: 1 }));
  await dene("C: Mevcut Borcu Taksitlendir 200", O.C, p.api.post(p.w("plans"), { name: "Eksik", registeredOn: "2027-01-20", total: "200", accountId: O.C.C, mode: "auto", count: "1", firstDue: "2027-03-10", coversBalance: true }));
  await dene("D: taksit ekle 200", O.D, p.api.post(p.w(`plans/${O.D.k[0]}/items`), { dueDate: "2027-03-10", amount: "200", note: "" })); { const k = (await p.api.get(p.w(`plans/${O.D.k[0]}`))).data; await dene("D: eklenen taksite 200 tahsilat", O.D, p.api.post(p.w(`plans/${O.D.k[0]}/entries`), { kind: "in", amount: "200", method: "cash", date: "2027-01-20", itemId: k.items.at(-1).id, similarOk: true })); }
  // Ekrandan: A kartına taksit ekle
  const b = await chromium.launch(); const pg = await (await b.newContext({ viewport: { width: 1366, height: 900 }, locale: "tr-TR" })).newPage(); pg.setDefaultTimeout(12000);
  try {
    await pg.goto(side.server.base + "/"); await pg.fill("#hof-auth input[name=username]", "admin"); await pg.fill("#hof-auth input[name=password]", ADMIN_PASSWORD); await Promise.all([pg.waitForEvent("load"), pg.click('#hof-auth button[type="submit"]')]); await pg.waitForSelector("#hof-sidecard", { timeout: 60000 });
    await pg.goto(`${side.server.base}/?company=${company}`).catch(() => {}); await pg.waitForFunction(() => window.HOF?.plans?.open); console.log("adres", pg.url());
    await pg.evaluate(id => window.HOF.plans.open(id), O.A.k[0]); await pg.waitForTimeout(1500); await pg.screenshot({ path: E + "/k1-kart-once.png" });
    const d = await pg.$$eval(".hof-modal-backdrop.is-visible button", x => x.map(y => `${y.dataset.act || y.dataset.action || ""}:${y.textContent.trim()}`)); console.log("düğmeler", d.join(" | ").slice(0, 900));
    await p.ok("ekle", p.api.post(p.w(`plans/${O.A.k[0]}/items`), { dueDate: "2027-03-10", amount: "200", note: "" })); await pg.waitForTimeout(1500); await pg.evaluate(id => window.HOF.plans.open(id), O.A.k[0]); await pg.waitForTimeout(1500); await pg.screenshot({ path: E + "/k1-kart-sonra.png" });
  } catch (e) { console.log("EKRAN HATA", String(e).slice(0, 400)); await pg.screenshot({ path: E + "/k1-hata.png" }).catch(() => {}); }
  await b.close(); try { await p.mutabakat("sonunda"); console.log("Mutabakat yeşil"); } catch (e) { console.log(String(e).slice(0, 500)); }
} }); process.exit(0);
