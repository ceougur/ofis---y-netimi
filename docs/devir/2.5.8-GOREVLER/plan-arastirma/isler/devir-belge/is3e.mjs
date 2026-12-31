// İş 3: v2.5.7 koduyla devredilmiş dosya yeni kodla açılır (Devri Yenile gerekmez). node is3e.mjs <devreden> <açan>
import { mkdtempSync } from "node:fs"; import path from "node:path"; import { tmpdir } from "node:os";
const [a1, a2] = process.argv.slice(2); const kok = mkdtempSync(path.join(tmpdir(), "is3e-")); let C, company, s;
for (const [i, agac] of [a1, a2].entries()) {
  const { devret } = await import(`${agac}/test/fixtures/ikiz-255-ortak.mjs`); const { islemler, saat } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`); const { boot } = await import(`${agac}/test/banka-210-ortak.mjs`); const { createLogger } = await import(`${agac}/server/lib/logger.mjs`);
  s = saat(i ? "2027-01-11" : "2026-12-01"); const side = await boot({ log: createLogger("silent"), now: s.now, dataDir: path.join(kok, "data"), backupDir: path.join(kok, "yedek") });
  if (!i) { company = (await side.api.post("/api/companies", { name: "Deneme" })).data.company.id; const p = islemler(side.api, company); C = await p.cari("Bir"); s.gun("2026-12-05"); await p.fatura(C, "2026-12-05", 1, { rest: "open" }, { fiyat: 400, vade: "2026-12-20" }); s.gun("2026-12-10"); await p.fatura(C, "2026-12-10", 1, { rest: "open" }, { kind: "purchase", fiyat: 400, vade: "2026-12-20" }); s.gun("2027-01-05"); await devret(side.api, company); console.log("v2.5.7 ile devredildi; satış listesi", (await p.secici(C)).length); }
  else { const p = islemler(side.api, company); const l = await p.secici(C); console.log("yeni kodla açıldı; satış listesi", l.map(x => x.kalan / 100)); await p.kayit(C, "in", 400, "2027-01-11", { invoiceId: l[0].id }); console.log("bağlı 400 tahsilat; bakiye", (await p.oku(C)).bakiye / 100, "satış listesi", (await p.secici(C)).length, "alış", (await p.secici(C, "purchase")).map(x => x.kalan / 100)); await p.mutabakat("x"); console.log("Mutabakat yeşil"); }
  await side.server.close();
}
process.exit(0);
