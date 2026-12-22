// D1b: ESKİ sürümle (ESKI = devri yapan kod kökü) devredilmiş dosyada devirden önce yazılmış Ocak iadesi; yeni kodla açılır, Devri Yenile'den sonra devredilmemiş eşiyle aynı. Beklenen sayılar elle (satış 900 = 3 × 300, vade 01.02 / 01.03 / 01.04; D = 1.000 borç, vadesi 11.12).
import path from "node:path"; import { mkdtempSync, rmSync } from "node:fs"; import { pathToFileURL } from "node:url"; import { ac, al, defter } from "./ortak.mjs";
const BUGUN_TUTMAZ = "V1s V7s S1s K1s".split(" "), D = defter(), E = await import(pathToFileURL(path.join(process.env.ESKI || process.env.KOK, "test/helpers.mjs")).href), Y = await al("test/helpers.mjs");
const { yenileBaslat, bitir } = await al("test/fixtures/d4c2-yenile-ortak.mjs");
const kok = mkdtempSync(path.join(process.env.TMPDIR, "yb-")), dizin = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups") }, O = {}, S = {}; let acik = null;
// V1: ödeme 300, iade 2 adet · V7: ödeme 600, iade 1 · S1: V1 + 500 şüpheli · K1: ödeme 300, iade 2, yenilemeden ÖNCE Ocak'ta kart seçilmeden 100 tahsilat (devirli dosyada yazılmış kayıt)
const TAKSIT = { count: 3, firstDue: "2027-02-01", everyMonths: 1 };
const H = { V1: [300, 2], V7: [600, 1], S1: [300, 2], K1: [300, 2] };
const oku = async d => { const s = {}; for (const h in O) { const r = await d.cariOku(O[h].C), c = r.totals, k = (r.plans || [])[0], p = k ? (await d.kartOku(k.id)).totals : null; s[h] = `bak ${c.balance} gec ${c.overdueDebt} şüp ${c.doubtfulQueue ?? 0} kart ${p ? `${p.total}/${p.queueRemaining ?? p.remaining}` : "yok"}`; } s.mut = await d.mutabakat(); return s; };
try {
  const a = (acik = await ac("2026-01-02", { yardimci: E, dizin })), co = await a.sirket("Eski Devir");
  for (const h in H) O[h] = { C: await a.cari(`Cari ${h}`) };
  a.gun("2026-12-01"); for (const h in O) { O[h].f = await a.fatura(O[h].C, "2026-12-01", 3, 300, { rest: "installments", installments: TAKSIT }); }
  a.gun("2026-12-10"); for (const h in O) await a.kayit(O[h].C, "in", H[h][0], "2026-12-10");
  a.gun("2026-12-11"); for (const h in O) await a.kayit(O[h].C, "debt", 1000, "2026-12-11");
  a.gun("2026-12-15"); await a.supheli(O.S1.C, 500, "2026-12-15");
  a.gun("2027-01-03"); for (const h in O) await a.iade(O[h].f, "2027-01-03", H[h][1]);
  a.gun("2027-01-04"); S.devirsiz = await oku(a);
  a.gun("2027-01-05"); await a.devir(); await a.s.app.close(); acik = null;
  const b = await ac("2027-01-06", { yardimci: Y, dizin, sirket: co });
  try { await b.kayit(O.K1.C, "in", 100, "2027-01-06"); S.once = await oku(b); const is = await yenileBaslat(b.api, co), son = await bitir(b.api, is); S.durum = son.state + (son.nedenler?.length ? ` ${JSON.stringify(son.nedenler).slice(0, 300)}` : ""); S.son = await oku(b); } finally { await b.kapat(); }
} catch (e) { S.hata = e; if (acik) await acik.s.app.close().catch(() => {}); }
const al1 = f => { if (S.hata) throw S.hata; return f(); };
await D.hucre("Y0", "DEĞİŞMEZ: Devri Yenile tamamlanır, Mutabakat Testi temiz", () => al1(() => ["done · temiz · temiz", `${S.durum} · ${S.once.mut} · ${S.son.mut}`]));
for (const [h, ad, b] of [["V1", "ödeme 300, iade 600", "bak 1000 gec 1000 şüp 0 kart 300/0"], ["V7", "ödeme 600, iade 300", "bak 1000 gec 1000 şüp 0 kart 600/0"], ["S1", "ödeme 300, iade 600, 500 şüpheli", "bak 1000 gec 1000 şüp 0 kart 300/0"]]) {
  await D.hucre(`${h}d`, `DEĞİŞMEZ: devirden önce (devirsiz hâl) — ${ad}`, () => al1(() => [b, S.devirsiz[h]]));
  await D.hucre(`${h}s`, `Devri Yenile'den sonra devirsizle aynı — ${ad}`, () => al1(() => [b, S.son[h]]));
}
await D.hucre("K1s", "yenilemeden önce Ocak'ta kart seçilmeden 100 tahsilat: en eski borçtan (D) düşer, kart kapalı kalır", () => al1(() => ["bak 900 gec 900 şüp 0 kart 300/0", S.son.K1]));
console.log("bilgi | yenilemeden önce (eski sürümün devri):", JSON.stringify(S.once || {}));
rmSync(kok, { recursive: true, force: true }); process.exitCode = D.bitir(BUGUN_TUTMAZ);
