// Ana oturum — S1 kök neden: arşivde ürün kartı fiyatı, fiyat geçmişi, donmuş kartlar, stok değeri; gerçekçi saat seçeneği (kart 2026'da açılır, kilit ve fiyat değişikliği Ocak 2027'de).
import path from "node:path"; import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const DEPO = process.env.DEPO; const im = p => import(pathToFileURL(path.join(DEPO, p)).href);
const { boot, takas, restart, at, K, must } = await im("test/fixtures/devir-d4b2-ortak.mjs");
const { liveOf, dataDirOf } = await im("test/fixtures/devir-d4c1-ortak.mjs");
const { read } = await im("test/fixtures/d4c2-yenile-ortak.mjs");
const { archiveFileOf } = await im("server/lib/devir/archives.mjs");
const saat = t => ({ time: `${t}T10:00:00+03:00`, fixed: true });
const KIP = process.argv[2] || "tek-saat"; // tek-saat: her şey 05.01.2027 saatiyle; gercekci: kart 01.06.2026, kilit 02.01.2027, fiyat 03.01.2027, devir 05.01.2027
const BAS = { gercekci: "2026-06-01", ocak: "2027-01-01", "ayni-gun": "2027-01-05" }[KIP] || "2027-01-05";
let s = await boot({ now: KIP === "ayni-gun" ? { time: "2027-01-05T09:00:00+03:00", fixed: true } : saat(BAS) });
const co = (await must("002", s.api.post("/api/companies", { name: "Fiyat" }))).company.id;
const u = p => at(p, co);
await must("kasa", s.api.post(u("/api/workspace/cash/opening"), { amount: "5000", date: "2026-01-01" }));
const urun = (await must("ürün", s.api.post(u("/api/workspace/stock"), { name: "Kart Ürünü", unit: "Adet", minQty: "", unitPrice: "100", openingQty: "", openingCash: false, openingDate: "" }))).id;
await must("giriş", s.api.post(u(`/api/workspace/stock/${urun}/moves`), { pay: "none", note: "sayım", kind: "in", qty: "7", date: "2026-06-01" }));
let dk = 0; // ocak: kart da Ocak'ta açılır; ayni-gun: hepsi 05.01.2027, her adım bir dakika sonra (akan saat)
const gec = async t => {
  if (KIP === "gercekci" || KIP === "ocak") s = await restart(s, { now: saat(t) });
  if (KIP === "ayni-gun") s = await restart(s, { now: { time: `2027-01-05T09:0${++dk}:00+03:00`, fixed: true } });
};
await gec("2027-01-02");
if (process.argv[3] !== "kilitsiz") await must("kilit K", s.api.put(u("/api/admin/period-lock"), { lockedUntil: K }));
await gec("2027-01-03");
await must("fiyat 199", s.api.put(u(`/api/workspace/stock/${urun}`), { unitPrice: "199" }));
await gec("2027-01-05");
const deger = async p => { const v = await must("stok", s.api.get(`${u(`/api/workspace/financial-statements/stock-valuation?date=${K}`)}${p}`)); const b = await must("bilanço", s.api.get(`${u(`/api/workspace/financial-statements/balance-sheet?date=${K}`)}${p}`)); return { stok: v.totals.dssMinor, birim: v.products?.[0]?.unitCost, aktif: b.toplamlar.aktifMinor }; };
const once = await deger("");
const d = await takas(s.api, { company: co });
const ars = archiveFileOf(dataDirOf({ server: s.server }, co), "2026");
console.log(`KİP ${KIP} ${process.argv[3] || "kilitli"} · devir ${d.job.state}`);
console.log(" devirden önce", JSON.stringify(once), "· arşiv", JSON.stringify(await deger("&hofArchive=2026")));
console.log(" arşiv kartı", JSON.stringify(read(ars, "SELECT unit_price, updated_at FROM stock_items")), "geçmiş", JSON.stringify(read(ars, "SELECT old_price, new_price, changed_at FROM stock_price_history")));
console.log(" donmuş kartlar", JSON.stringify(read(ars, "SELECT c.run, c.unit_price AS f, r.kind, r.state, r.from_date AS a, r.through AS b FROM ledger_valuation_cards c JOIN ledger_snapshot_runs r ON r.no = c.run ORDER BY c.run")));
console.log(" koşular", JSON.stringify(read(ars, "SELECT no, kind, state, from_date AS a, through AS b FROM ledger_snapshot_runs ORDER BY no")));
console.log(" yeni yıl açılışı", JSON.stringify(read(liveOf({ server: s.server }, co), "SELECT qty, amount, unit_price AS p FROM stock_moves WHERE devir_run <> ''")));
await s.server.app.close(); process.exit(0);
