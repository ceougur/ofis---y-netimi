// D1 + S-254-D1: ESKİ sürümle devredilmiş dosya (ESKI = devri yapan kod kökü; verilmezse KOK'un kendisi) yeni kodla açılır; Devri Yenile'den sonra liste tam, Ocak tahsilatının fatura bağı yerinde.
import path from "node:path"; import { mkdtempSync, rmSync } from "node:fs"; import { pathToFileURL } from "node:url"; import { ac, al, defter } from "./ortak.mjs";
const BUGUN_TUTMAZ = "N1b N1c N5b N5c N0".split(" "), D = defter(), E = await import(pathToFileURL(path.join(process.env.ESKI || process.env.KOK, "test/helpers.mjs")).href), Y = await al("test/helpers.mjs");
const { yenileBaslat, bitir } = await al("test/fixtures/d4c2-yenile-ortak.mjs");
const kok = mkdtempSync(path.join(process.env.TMPDIR, "yn-")), dizin = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups") }, O = {}, S = {};
const oku = async d => { const s = {}; for (const h in O) { const ad = x => (x.endsWith(O[h].x.no.slice(-6)) ? "X" : "Y"), c = (await d.cariOku(O[h].C)).totals; s[h] = { af: (await d.acikFaturalar(O[h].C)).satir.map(r => `${ad(r.no)} ${r.kalan}`).join(" · "), not: ((await d.acikFaturalar(O[h].C)).ham.notes || []).join(" "), se: (await d.secici(O[h].C)).map(r => `${ad(r.no)} ${r.kalan}`).sort().join(" · "), para: `${c.balance}/${c.overdueDebt}/${c.doubtfulQueue}` }; } s.mut = `${await d.mutabakat()} 128 ${await d.hesap("128")}`; return s; };
try {
  const a = await ac("2026-01-02", { yardimci: E, dizin }), co = await a.sirket("Eski Devir");
  for (const h of ["N1", "N5"]) O[h] = { C: await a.cari(`Cari ${h}`) };
  a.gun("2026-06-01"); for (const h in O) O[h].x = await a.fatura(O[h].C, "2026-06-01", 36, 100, { vade: "2026-07-01" }); a.gun("2026-06-15"); for (const h in O) O[h].y = await a.fatura(O[h].C, "2026-06-15", 24, 100, { vade: "2026-08-01" });
  a.gun("2026-12-20"); for (const h in O) await a.supheli(O[h].C, 6000, "2026-12-20"); a.gun("2027-01-04"); await a.kayit(O.N5.C, "in", 1000, "2027-01-04", { invoiceId: O.N5.y.id });
  a.gun("2027-01-05"); await a.devir(); await a.s.app.close();
  const b = await ac("2027-01-06", { yardimci: Y, dizin, sirket: co });
  try { S.once = await oku(b); const is = await yenileBaslat(b.api, co), son = await bitir(b.api, is); S.durum = son.state; S.son = await oku(b); } finally { await b.kapat(); }
} catch (e) { S.hata = e; }
const al1 = f => { if (S.hata) throw S.hata; return f(); };
await D.hucre("Na", "DEĞİŞMEZ: Devri Yenile tamamlanır; Mutabakat Testi ve 128 (6.000 + 5.000) önce / sonra", () => al1(() => ["done · temiz 128 11000 · temiz 128 11000", `${S.durum} · ${S.once.mut} · ${S.son.mut}`]));
for (const [h, ad, b, p] of [["N1", "iki faturanın tamamı şüpheli", "X 3600 · Y 2400", "6000/0/6000"], ["N5", "Ocak'ta (devirden önce) Y'ye bağlı 1.000", "X 3600 · Y 1400", "5000/0/5000"]]) {
  await D.hucre(`${h}a`, `DEĞİŞMEZ: bakiye / gecikmiş / şüpheli, yenilemeden önce ve sonra — ${ad}`, () => al1(() => [`${p} · ${p}`, `${S.once[h].para} · ${S.son[h].para}`]));
  await D.hucre(`${h}b`, `yenilemeden sonra Açık Faturalar — ${ad}`, () => al1(() => [b, S.son[h].af]));
  await D.hucre(`${h}c`, `yenilemeden sonra Kapatılacak Fatura — ${ad}`, () => al1(() => [b, S.son[h].se]));
}
const cumle = "2026'dan devreden 6.000,00 TL şüpheli alacağın faturaları bu listede yok; bu devir eski sürümle yapıldı. Görmek için: Yönetim › Yıl Sonu Devri › Devri Yenile.";
await D.hucre("N0", "eski sürümün devri (ESKI verilince): yenilemeden önce cümle var, sonra yok — iki faturanın tamamı şüpheli", () => al1(() => [`${cumle} | yok`, `${S.once.N1.not || "yok"} | ${S.son.N1.not || "yok"}`]));
rmSync(kok, { recursive: true, force: true }); process.exitCode = D.bitir(BUGUN_TUTMAZ);
