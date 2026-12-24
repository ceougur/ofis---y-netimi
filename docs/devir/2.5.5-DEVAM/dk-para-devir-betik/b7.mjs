// Ekran: kart penceresi ve cari kartı, ilk şirket 001; ikiz ↔ devirli metin farkı + ekran görüntüsü.
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
import * as x from "./ortak.mjs";
const { chromium } = await import(pathToFileURL(path.join(process.argv[2], "node_modules/playwright/index.mjs")).href);
const ik = await import(`file://${x.YENI}/test/fixtures/ikiz-255-ortak.mjs`);
const { fatura, taksitliFatura, kart, taksite, tahsilat, iade, dagit, borcKarti, kartiKapat, borcYaz } = ik;
const { buildXlsx } = await x.al("server/lib/xlsx-write.mjs"); const { ROOT, restart, takas } = await x.al("test/fixtures/devir-d4b2-ortak.mjs"); const { ADMIN_PASSWORD } = await x.al("test/helpers.mjs");
const OUT = `/root/destek-ortam/dk-para-devir/ekran-${process.argv[3] || "yeni"}`; fs.mkdirSync(OUT, { recursive: true });
const tablo = path.join(x.tmp("b7"), "b.xlsx"); fs.writeFileSync(tablo, buildXlsx([{ name: "Kayıtlar", columns: ["Ad Soyad", "Telefon"], rows: [{ "Ad Soyad": "Örnek Kişi", Telefon: "0532 000 00 09" }] }], { title: "Kayıtlar" }));
const MODAL = ".hof-modal-backdrop.is-visible", TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`; const uyu = ms => new Promise(r => setTimeout(r, ms));
const H = {
  P01: [kart("01.12", 3, 300, "01.02"), taksite("10.12", 0, 3, 300)],
  SAT: [kart("01.12", 1, 300, "01.03"), fatura("05.12", 300, "15.01"), tahsilat("20.12", 300), dagit("06.01", 0, 1, "10.01")],
  BOR: [borcYaz("01.12", 600), borcKarti("02.12", "02.12", 600, 3, "10.01"), taksite("10.12", 0, 2, 200)],
  FAT: [taksitliFatura("01.12", 600, 3, "10.01"), taksite("10.12", 0, 3, 200), iade("12.01", 0, 100)],
  KAP: [kart("01.12", 2, 300, "10.01"), taksite("10.12", 0, 2, 300), kartiKapat("15.12", 0)],
  BAG: [kart("01.12", 3, 100, "10.01"), tahsilat("10.12", 150)],
};
const browser = await chromium.launch({ env: { ...process.env, LANG: "tr_TR.UTF-8" } });
async function yuru(devirli) {
  const ad = devirli ? "devirli" : "ikiz"; const s = x.saat("2026-11-01"); let side = await x.boot({ log: x.log, now: s.now });
  const context = await browser.newContext({ viewport: { width: 1366, height: 960 }, locale: "tr-TR" }); const out = {};
  try {
    await context.clock.setFixedTime(s.now());
    await context.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" }))));
    const page = await context.newPage(); page.setDefaultTimeout(30000); const hatalar = []; page.on("pageerror", e => hatalar.push(e.message));
    const gir = async () => { await page.goto(`${side.server.base}/`); await page.waitForSelector("#hof-auth input[name=username], #hof-sidecard"); if (!(await page.$("#hof-auth input[name=username]"))) return; await page.fill("#hof-auth input[name=username]", "admin"); await page.fill("#hof-auth input[name=password]", ADMIN_PASSWORD); await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]); };
    await gir(); await page.waitForSelector("#hof-start .hof-drop"); await (await page.$("#hof-start .hof-drop input[type=file]")).setInputFiles(tablo); await page.waitForSelector(`${MODAL} .hof-mapping`); await Promise.all([page.waitForEvent("load"), page.click(`${MODAL} [data-mode="replace"]`)]); await page.waitForSelector("#hof-sidecard", { timeout: 60000 }); await page.waitForFunction(() => !/Verinizi tanıyoruz/.test(document.body.innerText), null, { timeout: 60000 }); await uyu(1500);
    let p = x.islemler(side.api, ROOT); const O = Object.fromEntries(Object.keys(H).map(no => [no, { ad: `Cari ${no}`, k: [], f: [] }])); for (const o of Object.values(O)) o.C = await p.cari(o.ad);
    const T = await p.cari("Tedarikçi TED", "supplier"); const kp = await p.ok("tedarikçi kartı", p.api.post(p.w("plans"), { name: "TED kartı", registeredOn: "2026-11-01", total: "300", accountId: T, mode: "auto", count: "3", firstDue: "2027-01-10", coversBalance: false })); O.TED = { ad: "TED", C: T, k: [kp.id ?? kp.plan.id], f: [] };
    for (const gun of [...new Set([...Object.values(H).flatMap(h => h.map(([g]) => g)), "2027-01-05"])].sort()) { s.gun(gun);
      if (gun === "2027-01-05") { if (devirli) { const { job } = await takas(side.api); if (job.state !== "done") throw new Error("devir " + x.kes(job, 700)); side = await restart(side, { now: s.now }); p = x.islemler(side.api, ROOT); for (const o of Object.values(O)) for (const f of o.f) f.arsiv = `arsiv:2026:${f.id}`; } else await p.kilit("2026-12-31"); }
      for (const [no, adim] of Object.entries(H)) for (const [g, f] of adim) if (g === gun) try { await f(p, O[no]); } catch (e) { console.log("!!", ad, no, gun, e.message.slice(0, 250)); } }
    s.gun("2027-01-20"); await side.api.post("/api/workspace/bank/setup/dismiss", {}); await context.clock.setFixedTime(s.now()); await gir(); await page.waitForSelector("#hof-sidecard", { timeout: 60000 }); await page.waitForFunction(() => window.HOF?.accounts?.open && window.HOF?.plans?.open);
    for (const boy of ["masa", "telefon"]) { await page.setViewportSize(boy === "masa" ? { width: 1366, height: 960 } : { width: 390, height: 844 });
      for (const [no, o] of Object.entries(O)) for (const tur of ["plans", "accounts"]) { if (boy === "telefon" && !["P01", "SAT"].includes(no)) continue;
        for (let i = 0; i < 6 && (await page.$(MODAL)); i += 1) { await page.keyboard.press("Escape"); await uyu(350); }
        await page.evaluate(([t, id]) => { window.HOF[t].open(id); }, [tur, tur === "plans" ? o.k[0] : o.C]); await page.waitForSelector(TOP); await uyu(900);
        out[`${boy} ${no} ${tur}`] = await page.$eval(TOP, n => n.innerText.split("\n").map(t => t.trim()).filter(Boolean));
        await page.screenshot({ path: `${OUT}/${ad}-${boy}-${no}-${tur}.png` });
        if (tur === "plans" && boy === "masa") out[`${no} düğme`] = await page.$$eval(`${TOP} [data-item], ${TOP} [data-collect-item], ${TOP} tr button`, ns => ns.map(n => `${n.closest("tr")?.innerText.replace(/\s+/g, " ").slice(0, 60) || ""}|${n.title || n.innerText}`));
        if (no === "SAT" && tur === "accounts" && boy === "masa") { await page.$eval(`${TOP} .hof-modal-body, ${TOP}`, n => { n.scrollTop = 500; }).catch(() => {}); console.log(ad, "SAT satırları:", await page.$$eval(`${TOP} tr`, ns => ns.map(n => `${n.innerText.replace(/\s+/g, " ")} [${[...n.querySelectorAll("button,a")].map(b => b.title || b.innerText || b.getAttribute("aria-label")).join(";")}]`))); }
      } }
    console.log(ad, "sayfa hatası:", hatalar);
  } catch (e) { console.log(ad, "HATA", e.stack.slice(0, 700)); } finally { await context.close(); await side.server.close(); }
  return out;
}
const a = await yuru(false), b = await yuru(true); await browser.close();
for (const k of Object.keys(a)) { const [m, n] = [a[k], b[k] || []]; const c = [...m]; const fazla = []; for (const r of n) { const i = c.indexOf(r); if (i >= 0) c.splice(i, 1); else fazla.push(r); } if (c.length || fazla.length) console.log(`\n${k}\n  yalnız ikiz: ${JSON.stringify(c).slice(0, 700)}\n  yalnız devirli: ${JSON.stringify(fazla).slice(0, 700)}`); }
process.exit(0);
