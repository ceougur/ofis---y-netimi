// v2.5.7 ile devredilmiş dosya → yeni kodla açılır → Devri Yenile (düzeltmesiz) → ikinci devir. node eski.mjs <devreden> <açan>
import { mkdtempSync } from "node:fs"; import path from "node:path"; import { tmpdir } from "node:os";
const [a1, a2] = process.argv.slice(2); const kok = mkdtempSync(path.join(tmpdir(), "eski-")); let C, F, P, company, s;
const oku = async (p, ad) => { const t = (await p.ok("c", p.api.get(p.w(`accounts/${C}`)))).totals; const d = (await p.ok("d", p.api.get(p.w(`accounts/${C}/doubtful`)))).records[0]; const l = async q => { const r = await p.ok("l", p.api.get(p.w(`invoices?${q}&limit=1`))); return r.totals.open + (r.carried?.open || 0); };
  let m = "yeşil"; try { await p.mutabakat("x"); } catch (e) { m = e.message.slice(0, 200); }
  console.log(`${ad}: kart ${t.debit}/${t.credit}=${t.balance} · şüpheli tahsil ${d.collectedMinor / 100} değersiz ${d.writtenOffMinor / 100} kalan ${d.remainingMinor / 100} · Fatura kutusu satış ${await l("tab=sale&pay=open")} alış ${await l("tab=purchase&pay=open")} · Mutabakat ${m}`); };
for (const [i, agac] of [a1, a2].entries()) {
  const { devret } = await import(`${agac}/test/fixtures/ikiz-255-ortak.mjs`); const { islemler, saat } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`); const { boot } = await import(`${agac}/test/banka-210-ortak.mjs`); const { createLogger } = await import(`${agac}/server/lib/logger.mjs`);
  const { yenileBaslat, bitir } = await import(`${agac}/test/fixtures/${process.env.YF || "d4c2-yenile-ortak.mjs"}`);
  s = saat(i ? "2027-01-28" : "2026-11-01"); const side = await boot({ log: createLogger("silent"), now: s.now, dataDir: path.join(kok, "data"), backupDir: path.join(kok, "yedek") });
  const p = i ? islemler(side.api, company) : null;
  if (!i) { company = (await side.api.post("/api/companies", { name: "Deneme" })).data.company.id; const p = islemler(side.api, company); C = await p.cari("Bir"); F = await p.cari("Faturalı"); P = await p.cari("Tedarikçi", "supplier");
    await p.kayit(C, "debt", 3600, "2026-11-01"); s.gun("2026-11-02"); await p.kayit(C, "in", 50, "2026-11-02"); s.gun("2026-11-10"); await p.supheli(C, 3000, "2026-11-10"); await p.degersiz(C, 500, "2026-11-10"); await p.fatura(F, "2026-11-10", 1, { rest: "open" }, { fiyat: 1400 }); await p.fatura(P, "2026-11-10", 1, { rest: "open" }, { kind: "purchase", fiyat: 650 }); await oku(p, "devirden önce (eski kod)");
    s.gun("2027-01-05"); await devret(side.api, company); await oku(p, "devirden sonra (eski kod)"); }
  else { await p.kayit(C, "in", 700, "2027-01-28"); await oku(p, "yeni kodla açıldı, 700 tahsilat"); const is = await yenileBaslat(side.api, company); await bitir(side.api, is); await oku(p, "Devri Yenile (düzeltmesiz)");
    s.gun("2027-06-01"); await p.degersiz(C, 200, "2027-06-01"); await oku(p, "2027'de 200 Değersiz"); s.gun("2028-01-05"); await devret(side.api, company, "2027-12-31"); await oku(p, "ikinci devir"); }
  await side.server.close();
}
process.exit(0);
