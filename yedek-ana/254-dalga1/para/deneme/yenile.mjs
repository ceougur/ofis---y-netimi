// ESKI = devri yapan kod; KOK = yeni kod. Eski kodla devir → aynı klasör yeni kodla → liste → Devri Yenile → liste.
import path from "node:path"; import { pathToFileURL } from "node:url"; import { mkdtempSync } from "node:fs"; import { ac, al } from "../ortak.mjs";
const E = await import(pathToFileURL(path.join(process.env.ESKI, "test/helpers.mjs")).href); const Y = await al("test/helpers.mjs"); const { yenileBaslat, bitir } = await al("test/fixtures/d4c2-yenile-ortak.mjs");
const kok = mkdtempSync(path.join(process.env.TMPDIR, "yn-")), dizin = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups") };
const a = await ac("2026-01-02", { yardimci: E, dizin }); const O = {}; let co;
const goster = async (d, ad) => { for (const h in O) { const af = await d.acikFaturalar(O[h].C), c = (await d.cariOku(O[h].C)).totals; console.log(ad, h, af.satir.map(s => `${s.no.slice(-2)} ${s.tutar}/${s.kalan}`).join(" · ") || "(boş)", "| seçici", (await d.secici(O[h].C)).map(s => `${s.no.slice(-2)} ${s.kalan}`).join(" · ") || "(boş)", "| bak", c.balance, "gec", c.overdueDebt, "şüp", c.doubtfulQueue); } console.log(ad, await d.mutabakat(), "120", await d.hesap("120"), "128", await d.hesap("128")); };
co = await a.sirket("Eski Devir"); for (const h of ["S1", "S5"]) O[h] = { C: await a.cari(h) };
a.gun("2026-06-01"); for (const h in O) O[h].x = await a.fatura(O[h].C, "2026-06-01", 36, 100, { vade: "2026-07-01" }); a.gun("2026-06-15"); for (const h in O) O[h].y = await a.fatura(O[h].C, "2026-06-15", 24, 100, { vade: "2026-08-01" });
a.gun("2026-12-20"); for (const h in O) await a.supheli(O[h].C, 6000, "2026-12-20"); a.gun("2027-01-04"); await a.kayit(O.S5.C, "in", 1000, "2027-01-04", { invoiceId: O.S5.y.id });
a.gun("2027-01-05"); await a.devir(); await goster(a, "ESKİ KOD devirli   "); await a.s.app.close();
const b = await ac("2027-01-06", { yardimci: Y, dizin, sirket: co });
try { await goster(b, "YENİ KOD yenilemeden"); const job = await yenileBaslat(b.api, co); const son = await bitir(b.api, job); console.log("yenile", son.state, JSON.stringify(son.nedenler || son.error || "").slice(0, 600)); await goster(b, "YENİ KOD yenilendi   "); }
catch (e) { console.log("HATA", String(e.message).slice(0, 900)); } finally { await b.kapat(); }
