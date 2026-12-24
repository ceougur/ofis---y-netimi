// 2.5.2 D4a TUR 6 — İş 2 (S-D4A4-1 = A + S-D4B1-1 = A; tasarım docs/devir/2.5.2-DEVAM/d4a6-tasarim.md (c) 2): stok açılışı ürün başına TEK satır, değeri arşivin kapanış değeriyle
// kuruşu kuruşuna aynı (birim fiyat yalnız gösterim); stok açılış denetimi DEĞER üzerinden; faturasız girişli ürünün K değeri K'deki kart fiyatıyla (kart fiyatı K'den sonra değişse de).
// Senaryo (girdilerden elle — ders 5):
//   R: Kasa'dan 999 Adet @ 1,00 (999,00) + 1 Adet @ 1,07 (1,07) → K'de 1.000 Adet, değer 1.000,07 (ortalama 1,00007).
//      Tabanda: Mutabakat stock:opening (birim fiyat 4 haneye yuvarlanıp 1,0001 × 1.000 = 1.000,10 ≠ defter 1.000,07) ve opening:519 (fark 0,03) kırmızı → takas durur.
//   Q: faturasız (yalnız miktar) giriş 7 Adet, kart fiyatı 100,00 (K'de); 05.01.2027'de (devirden önce) kart fiyatı 120,00 yapılır → K değeri 700,00 (tabanda 840,00).
//   2.5.5 (S-255-28 = A; KULLANICI 24.12.2026: "kartında 31.12'de hiç fiyat olmayan ürün, o yıla tarihli son girişin fiyatıyla devredilsin"): kartında fiyat olmayan üç ürün, girişleri 05.01.2027'de yazılır.
//   A: 29.12 tarihli 10 × 25 → 250,00 (önceden 0,00) · B: 28.12 10 × 25, 29.12 10 × 30, 04.01 10 × 40 → 20 × 30 = 600,00, kartı 40 · C: 29.12 5 Adet fiyatsız → 0,00.
//   D: 20.12 tarihli 10 Adet açılış stoku fiyatsız, 28.12 1 × 30 → 0,00 (2.5.4'teki gibi: açılışlı ürünün değeri ağırlıklı ortalama); arşivin kartı da fiyatsız (30 yazılırsa arşivin Stok ekranı 330, yeni yıl 0).
//   Yanlış kod: bugünkü kart fiyatını alan → B 800 · ilk girişi alan → B 500 · 31.12'de fiyatı olanı da değiştiren → Q (05.01'de yazılan 30.12 tarihli 1 × 90 girişiyle 8 × 90 = 720 yerine 8 × 100 = 800)
// Veri programın API'sinden (ders 17); saat sahte (ders 13); sayılar veri tabanından / yanıttan (ders 3); iki TZ'de koşulur.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { applyDry, NOW } from "./fixtures/devir-d4b1-ortak.mjs";
import path from "node:path";
import { readAll, restart, startTakas, waitJob } from "./fixtures/devir-d4b2-ortak.mjs";

const JAN = "from=2027-01-01&to=2027-01-31";
async function build(side, ids) {
  const api = side.api;
  const clock = side.server.clock;
  clock.set("2026-06-01T10:00:00+03:00");
  await api.post("/api/workspace/bank/setup/dismiss", {});
  await must("kasa", api.post("/api/workspace/cash", { kind: "in", amount: 5000, date: "2026-06-01", description: "Kasa girişi" }));
  const item = name => must(name, api.post("/api/workspace/stock", { name, unit: "Adet", minQty: "", unitPrice: "", openingQty: "", openingCash: false, openingDate: "" }));
  ids.r = (await item("Değer Ürünü R")).id;
  ids.q = (await item("Kart Fiyatlı Ürün Q")).id;
  await must("R alış 1", api.post(`/api/workspace/stock/${ids.r}/moves`, { kind: "in", qty: "999", unitPrice: "1", pay: "cash", method: "cash", date: "2026-06-01", note: "R alış 1", cashForce: true }));
  clock.set("2026-06-02T10:00:00+03:00");
  await must("R alış 2", api.post(`/api/workspace/stock/${ids.r}/moves`, { kind: "in", qty: "1", unitPrice: "1.07", pay: "cash", method: "cash", date: "2026-06-02", note: "R alış 2", cashForce: true }));
  clock.set("2026-06-03T10:00:00+03:00");
  await must("Q faturasız giriş", api.post(`/api/workspace/stock/${ids.q}/moves`, { kind: "in", qty: "7", unitPrice: "100", pay: "none", date: "2026-06-03", note: "Q giriş" }));
  // K'den sonra (devirden önce) kart fiyatı 120,00.
  clock.set("2027-01-05T09:00:00+03:00");
  await must("Q kart fiyatı 120", api.put(`/api/workspace/stock/${ids.q}`, { unitPrice: "120" }));
  const giris = (id, qty, unitPrice, date) => must(`giriş ${date}`, api.post(`/api/workspace/stock/${id}/moves`, { kind: "in", qty, unitPrice, pay: "none", date, note: "faturasız" }));
  [ids.a, ids.b, ids.c] = [(await item("Fiyatsız Kart A")).id, (await item("Fiyatsız Kart B")).id, (await item("Fiyatsız Kart C")).id];
  ids.d = (await must("D açılış", api.post("/api/workspace/stock", { name: "Fiyatsız Açılış D", unit: "Adet", minQty: "", unitPrice: "", openingQty: "10", openingCash: false, openingDate: "2026-12-20" }))).id;
  let saat = 0;
  for (const [id, ...hareket] of [[ids.a, "10", "25", "2026-12-29"], [ids.b, "10", "25", "2026-12-28"], [ids.b, "10", "30", "2026-12-29"], [ids.b, "10", "40", "2027-01-04"], [ids.c, "5", "", "2026-12-29"], [ids.d, "1", "30", "2026-12-28"], [ids.q, "1", "90", "2026-12-30"]]) {
    clock.set(`2027-01-05T09:0${(saat += 1)}:00+03:00`);
    await giris(id, ...hareket);
  }
  clock.set(NOW.time);
}
const integrity = async api => {
  const result = await must("Mutabakat Testi", api.get("/api/workspace/ledger/integrity"));
  return { ok: result.ok, red: result.checks.filter(check => !check.ok).map(check => ({ code: check.code, sample: (check.sample || []).slice(0, 3), difference: check.difference })) };
};
const trial153 = async api => {
  const trial = (await must("mizan", api.get("/api/workspace/ledger"))).trial;
  return Object.fromEntries(trial.accounts.filter(row => /^(153|519)$/.test(row.code)).map(row => [row.code, row.balance]));
};

describe("D4a TUR 6 — İş 2: stok açılışı değeri kuruşu kuruşuna (S-D4A4-1 = A) ve faturasız girişin K değeri K'deki kart fiyatıyla (S-D4B1-1 = A)", () => {
  const ids = {};
  let devirsiz;
  let kaynak;
  let devirli;
  let dry;
  let started;
  let takasJob;
  before(async () => {
    devirsiz = await boot({ now: NOW });
    await build(devirsiz, {});
    kaynak = await boot({ now: NOW });
    await build(kaynak, ids);
    dry = await applyDry(kaynak.api, { option: "borc-alacak" });
    ({ started } = await startTakas(kaynak.api));
    if (started.status === 200) {
      takasJob = await waitJob(kaynak.api, started.data.id);
      if (takasJob.state === "done") devirli = await restart(kaynak);
    }
  });
  after(async () => {
    await devirsiz?.server.close();
    if (devirli) await devirli.server.close();
    else await kaynak?.server.close();
  });

  it("ön koşul (devirsiz, bugün): R 1.000 Adet / 1.000,07; Q kart fiyatı 90,00; fiyat geçmişinde Q'nun 05.01.2027 değişikliği (100 → 120)", () => {
    const store = devirsiz.app.store;
    const r = store.get("SELECT SUM(qty) AS q, ROUND(SUM(amount), 2) AS v FROM stock_moves m JOIN stock_items i ON i.id = m.item_id WHERE i.name = 'Değer Ürünü R'");
    assert.deepEqual({ ...r }, { q: 1000, v: 1000.07 });
    assert.equal(store.get("SELECT unit_price AS p FROM stock_items WHERE name = 'Kart Fiyatlı Ürün Q'").p, 90);
    const history = store.all("SELECT h.old_price AS o, h.new_price AS n, substr(h.changed_at, 1, 10) AS d FROM stock_price_history h JOIN stock_items i ON i.id = h.item_id WHERE i.name = 'Kart Fiyatlı Ürün Q' ORDER BY h.id");
    assert.deepEqual(history.slice(-2).map(row => [row.o, row.n]), [[100, 120], [120, 90]]);
  });

  it("kuru koşu biter ('done')", () => {
    assert.equal(dry.job?.state, "done", JSON.stringify(dry.job?.nedenler || dry.job?.error || {}).slice(0, 800));
  });


  it("kuru koşu: BÜTÜN değişmezler yeşil (tabanda mutabakat-yeni-yil stock:opening / opening:519 kırmızı)", () => {
    const red = (dry.job?.sonuc?.degismezler || []).filter(row => !row.ok).map(row => ({ kod: row.kod, ayrinti: JSON.stringify(row.ayrinti || {}).slice(0, 600) }));
    assert.deepEqual(red, []);
  });

  it("takaslı devir biter ('done')", () => {
    assert.equal(started.status, 200, JSON.stringify(started.data).slice(0, 600));
    assert.equal(takasJob?.state, "done", JSON.stringify(takasJob?.nedenler || takasJob?.error || {}).slice(0, 1200));
    assert.ok(devirli, "yeni yıl dosyası açıldı");
  });

  it("yeni yıl: ürün başına TEK açılış satırı; tutar R 1.000,07, Q 800,00 (devir izli); Q'nun kartı bugünkü fiyat 90,00", () => {
    const store = devirli.app.store;
    const rows = store.all("SELECT item_id AS item, qty, amount, devir_run AS run FROM stock_moves WHERE is_opening = 1 ORDER BY item_id");
    const of = id => rows.filter(row => row.item === id);
    assert.equal(of(ids.r).length, 1);
    assert.equal(of(ids.q).length, 1);
    assert.deepEqual([of(ids.r)[0].qty, of(ids.r)[0].amount, Boolean(of(ids.r)[0].run)], [1000, 1000.07, true]);
    assert.deepEqual([of(ids.q)[0].qty, of(ids.q)[0].amount, Boolean(of(ids.q)[0].run)], [8, 800, true]);
    assert.equal(store.get("SELECT unit_price AS p FROM stock_items WHERE id = ?", ids.q).p, 90);
  });
  it("31.12'de kartında fiyat olmayan ürün, Aralık tarihli son fiyatlı girişin fiyatıyla açılır (S-255-28 = A)", () => {
    const store = devirli.app.store;
    const of = id => { const row = store.get("SELECT qty, amount FROM stock_moves WHERE is_opening = 1 AND item_id = ?", id); return [row.qty, row.amount, store.get("SELECT unit_price AS p FROM stock_items WHERE id = ?", id).p]; };
    assert.deepEqual({ a: of(ids.a), b: of(ids.b), c: of(ids.c), d: of(ids.d) }, { a: [10, 250, 25], b: [20, 600, 40], c: [5, 0, 0], d: [11, 0, 30] });
  });

  it("yeni yıl: Mutabakat YEŞİL (stock:opening ve opening:519 dahil); Ana Defter 153 = 1.000,07 + 800 + 250 + 600 = 2.650,07 (B), 519 = 0", async () => {
    assert.deepEqual(await integrity(devirli.api), { ok: true, red: [] });
    const t = await trial153(devirli.api);
    assert.equal(t[153], 2650.07);
    assert.equal(t[519] || 0, 0);
  });

  it("Stok Hareketleri (Ocak): Açılış Stoku Değeri 2.650,07; satır tutarları 1.000,07 ve 800,00", async () => {
    const report = await must("stok hareketleri", devirli.api.get(`/api/workspace/report-center/stok-hareketleri?${JAN}`));
    const summary = Object.fromEntries(report.summary);
    assert.equal(summary["Açılış Stoku Değeri"], "2.650,07 TL");
    const text = JSON.stringify(report.rows);
    assert.match(text, /1\.000,07/);
    assert.match(text, /800,00/);
  });

  it("arşiv: Q'nun kartı K fiyatıyla (100,00) — kapanışta dondurulan kart da 100,00; R'nin kartı değişmez", () => {
    const file = path.join(devirli.server.dataDir, "arsiv", "2026", "destekofis.sqlite");
    assert.equal(readAll(file, "SELECT unit_price AS p FROM stock_items WHERE id = ?", ids.q)[0].p, 100);
    assert.deepEqual([ids.a, ids.b, ids.c, ids.d].map(id => readAll(file, "SELECT unit_price AS p FROM stock_items WHERE id = ?", id)[0].p), [25, 30, 0, 0]);
    const frozen = readAll(file, "SELECT c.unit_price AS p FROM ledger_valuation_cards c JOIN ledger_snapshot_runs r ON r.no = c.run WHERE c.item_id = ? ORDER BY r.no DESC LIMIT 1", ids.q);
    assert.equal(frozen[0]?.p, 100, JSON.stringify(frozen));
    assert.equal(readAll(file, "SELECT unit_price AS p FROM stock_items WHERE id = ?", ids.r)[0].p, devirsiz.app.store.get("SELECT unit_price AS p FROM stock_items WHERE name = 'Değer Ürünü R'").p);
  });
});
