// 2.5.2 D4a TUR 6 — İş 3 (BM-6; BAŞ MİMAR KARARI 03.12.2026 09:04 UTC BM-D4A3-1 (2) = ÖNERİ B: AYRI İŞARET SÜTUNU, göç 62): devrin ÖDEME rolündeki açık kalemi (netleşmemiş borç yönlü
// bağsız ödeme — tedarikçiye avans, müşteriye para iadesi) yeni yıl dosyasında borç / alacak satırı olarak kalır (Tahsilat / Ödeme raporları, kasa / banka okuyucuları onu hiç saymaz), ama
// `account_entries.devir_role = 'odeme'` işaretiyle tek borç sırasına ÖDEME olarak girer (yükümlülük olarak değil).
// Kâhin: aynı senaryo DEVİRSİZ ayrı sunucuda (programın kendi sayıları; ders 5). Devirli dosya programın KENDİ takaslı devriyle (ölçüm şartı ATLANMAZ).
// Senaryo (girdilerden elle):
//   T1, T2 (tedarikçi): 10.11.2026 Ödeme 1.000 (bağsız avans) → K'de netleşmemiş borç yönlü ödeme (plan rolü 'odeme'). 04.01.2027 alış faturası T1 1.500, T2 600 (vadesiz).
//      Devirsiz: avans faturayı kapatır → T1 faturası ödenen 1.000 / açık 500; T2 faturası Ödendi (600 / 0), artan avans 400 borç yönlü bağsız ödeme olarak gecikmiş (vade 10.11.2026).
//      Tabanda (işaret yok): devir kalemi Borç Yaz gibi yükümlülük → iki fatura da ödenmemiş (T1 0 / 1.500, T2 0 / 600) — gerçek veride görülen netleşme sırası farkı (plan.mjs notu).
//   M (müşteri, kıyas): 15.11.2026 Borç Yaz 400 vadeli 30.11.2026 → K'de açık yükümlülük (rol 'yukumluluk'): işaret ALMAZ, iki dosyada da gecikmiş 400.
// Veri programın API'sinden (ders 17); saat sahte (ders 13); sayılar yanıttan / veri tabanından (ders 3); iki TZ'de koşulur.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { applyDry, NOW } from "./fixtures/devir-d4b1-ortak.mjs";
import { restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";

const JAN = "from=2027-01-01&to=2027-01-31";
async function build(side) {
  const api = side.api;
  const clock = side.server.clock;
  clock.set("2026-11-01T10:00:00+03:00");
  await api.post("/api/workspace/bank/setup/dismiss", {});
  await must("kasa", api.post("/api/workspace/cash", { kind: "in", amount: 5000, date: "2026-11-01", description: "Kasa girişi" }));
  const t1 = await must("tedarikçi 1", api.post("/api/workspace/accounts", { name: "Avans Tedarikçisi Bir", type: "supplier" }));
  const t2 = await must("tedarikçi 2", api.post("/api/workspace/accounts", { name: "Avans Tedarikçisi İki", type: "supplier" }));
  const m = await must("müşteri", api.post("/api/workspace/accounts", { name: "Kıyas Müşterisi", type: "customer" }));
  clock.set("2026-11-10T10:00:00+03:00");
  for (const t of [t1, t2]) await must("avans", api.post(`/api/workspace/accounts/${t.id}/entries`, { kind: "out", amount: "1000", date: "2026-11-10", method: "cash", note: "Avans", cashForce: true, similarOk: true }));
  clock.set("2026-11-15T10:00:00+03:00");
  await must("Borç Yaz", api.post(`/api/workspace/accounts/${m.id}/entries`, { kind: "debt", amount: "400", date: "2026-11-15", dueDate: "2026-11-30", note: "Hizmet", similarOk: true }));
  clock.set("2027-01-04T10:00:00+03:00");
  const purchase = (t, number, price) => must(`alış ${number}`, api.post("/api/workspace/invoices", { kind: "purchase", accountId: t.id, number, issueDate: "2027-01-04", lines: [{ name: "Mal", qty: 1, unitPrice: price, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }));
  await purchase(t1, "AL-1", 1500);
  await purchase(t2, "AL-2", 600);
  clock.set(NOW.time);
  return { t: t1.id, t2: t2.id, m: m.id };
}

/** Ada göre (kimliksiz) kuyruk ve rapor sayıları. */
async function snapshot(api) {
  const list = await must("Cari Listesi", api.get("/api/workspace/accounts?status=all&limit=5000"));
  const cari = {};
  for (const a of list.accounts) {
    const detail = await must("cari kartı", api.get(`/api/workspace/accounts/${a.id}`));
    const t = detail.totals || {};
    const faturalar = [];
    for (const row of (await must("faturalar", api.get(`/api/workspace/invoices?account=${a.id}&limit=50`))).invoices || []) {
      const view = await must("fatura", api.get(`/api/workspace/invoices/${row.id}`));
      faturalar.push([view.number, view.payState, view.paid, view.open]);
    }
    cari[a.name] = { bakiye: a.balance, gecikmis: a.overdue, gecikmisAdet: a.overdueCount, kartBakiye: t.balance, kartGecikmis: t.overdueDebt, kartGecikmisAdet: t.overdueDebtCount, faturalar };
  }
  const dues = await must("Vade Takip", api.get("/api/workspace/dues"));
  const takvim = (dues.items || [])
    .filter(item => ["invoice", "account", "plan"].includes(item.source))
    .map(item => `${item.person}|${item.dueDate ?? item.date}|${item.amount ?? item.remaining}|${item.state ?? ""}`)
    .sort();
  const report = async id => {
    const r = await must(id, api.get(`/api/workspace/report-center/${id}?${JAN}`));
    return { satir: (r.rows || []).length, ozet: r.summary };
  };
  return { cari, takvim, tahsilat: await report("cari-tahsilat"), kasa: await report("kasa-hareketleri") };
}

describe("D4a TUR 6 — İş 3 / BM-6: ödeme rolündeki açık kalem işaretle (devir_role) tek borç sırasına ÖDEME olarak girer; devirli = devirsiz", () => {
  let devirsiz;
  let kaynak;
  let devirli;
  let dry;
  let done;
  let ids;
  before(async () => {
    devirsiz = await boot({ now: NOW });
    await build(devirsiz);
    kaynak = await boot({ now: NOW });
    ids = await build(kaynak);
    dry = await applyDry(kaynak.api, { option: "borc-alacak" });
    done = await takas(kaynak.api);
    if (done.job.state === "done") devirli = await restart(kaynak);
  });
  after(async () => {
    await devirsiz?.server.close();
    if (devirli) await devirli.server.close();
    else await kaynak?.server.close();
  });

  it("kuru koşu biter ('done')", () => {
    assert.equal(dry.job?.state, "done", JSON.stringify(dry.job?.nedenler || dry.job?.error || {}).slice(0, 800));
  });

  it("takaslı devir biter ('done'; ölçüm şartı atlanmadan)", () => {
    assert.equal(done.job.state, "done", JSON.stringify(done.job.error || done.job.nedenler || done.job.sonuc?.degismezler?.filter(row => !row.ok) || {}).slice(0, 1200));
    assert.ok(devirli);
  });

  it("yeni yıl dosyası: T1 / T2'nin açık kalemi borç satırı + devir_role 'odeme'; M'ninki ve öbür bütün satırlar işaretsiz ('')", () => {
    const store = devirli.app.store;
    const rows = store.all("SELECT account_id AS cari, kind, amount, devir_role AS rol FROM account_entries WHERE id LIKE 'devir-%-kalem-%' ORDER BY account_id");
    assert.deepEqual(rows.filter(r => r.cari === ids.t).map(r => [r.kind, r.amount, r.rol]), [["debt", 1000, "odeme"]]);
    assert.deepEqual(rows.filter(r => r.cari === ids.t2).map(r => [r.kind, r.amount, r.rol]), [["debt", 1000, "odeme"]]);
    assert.deepEqual(rows.filter(r => r.cari === ids.m).map(r => [r.kind, r.amount, r.rol]), [["debt", 400, ""]]);
    assert.equal(store.get("SELECT COUNT(*) AS n FROM account_entries WHERE devir_role <> '' AND id NOT LIKE 'devir-%-kalem-%'").n, 0);
  });

  it("faturalar (Ödenen / Açık / durum), Cari Listesi, cari kartı, Vade Takip, Ocak Tahsilat raporu ve Kasa Hareketleri: devirli = devirsiz", async () => {
    const a = await snapshot(devirsiz.api);
    const b = await snapshot(devirli.api);
    // Devirsiz dosyanın kendi sayıları (kâhin girdilerden elle): T1 faturası 1.000 ödenmiş / 500 açık; T2 faturası Ödendi; T2'nin artan avansı 400.
    assert.deepEqual(a.cari["Avans Tedarikçisi Bir"].faturalar.map(f => [f[0], f[2], f[3]]), [["AL-1", 1000, 500]]);
    assert.deepEqual(a.cari["Avans Tedarikçisi İki"].faturalar, [["AL-2", "paid", 600, 0]]);
    assert.equal(a.cari["Avans Tedarikçisi İki"].bakiye, 400);
    assert.deepEqual(b.cari["Avans Tedarikçisi Bir"].faturalar, a.cari["Avans Tedarikçisi Bir"].faturalar, "T1 faturası");
    assert.deepEqual(b.cari["Avans Tedarikçisi İki"].faturalar, a.cari["Avans Tedarikçisi İki"].faturalar, "T2 faturası");
    assert.deepEqual(b.cari, a.cari, "Cari Listesi / cari kartı");
    assert.deepEqual(b.takvim, a.takvim, "Vade Takip");
    assert.deepEqual(b.tahsilat, a.tahsilat, "Ocak Cari Bazında Tahsilat");
    assert.deepEqual(b.kasa.ozet, a.kasa.ozet, "Ocak Kasa Hareketleri özeti (devir satırı kasa hareketi değil)");
  });

  it("yeni yıl Mutabakat Testi yeşil", async () => {
    const result = await must("Mutabakat", devirli.api.get("/api/workspace/ledger/integrity"));
    assert.deepEqual(result.checks.filter(check => !check.ok).map(check => check.code), []);
  });
});
