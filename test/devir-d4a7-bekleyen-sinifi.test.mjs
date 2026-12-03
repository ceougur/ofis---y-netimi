// 2.5.2 D4a TUR 7 — İş 2 (BM-D4A6-1 (4) (g); BM-D4A3-1 (1) = ÖNERİ A; d4a7-tasarim.md §2): 'BEKLEYEN' SINIFININ KALDIRILMASI.
// İş 0 (b) yeniden üretimi (d4a7-tasarim.md §0b): TUR 4'ün 2c senaryosu (devir-d4a4-bekleyen — Ocak'ta yalnız NAKİT Kapatılacak Fatura ve Mahsup Et) tabanda takas 'done'; TUR 6 §18-2'nin
// "takas hâlâ DURUR" dediği yol ÇEK ile Kapatılacak Fatura: Ocak'ta alınan çek ≤K'de açık faturaya bağlanır → devir bağı devir kalemine yöneltir → Mutabakat'ın 'Fatura kapama bağı ve
// mahsup fişleri' denetiminin evrak bağı alt sorgusu devir kalemini tanımıyordu → yeni yıl kopyasında 'evrak bağı <olay>' kırmızısı → takas "Devir Denetimi Tutmadı" ile DURUR.
// Senaryo d3-bag deseni (Ocak'ta ≤K faturaya nakit / çek / havale ile Kapatılacak Fatura, K'de kapanmış faturaya nakit ve çek bağı, iki tarafı ≤K mahsup, karşısı ≤K mahsup, iade → asıl).
// Veri programın KENDİ API'sinden (ders 17); saat sahte (ders 13); sayılar yanıttan / veri tabanından (ders 3); devirsiz eşi ayrı sunucuda (kâhin: programın devirsiz sayıları — ders 5).
// TABANDA (t252-d4a7-taban) BEKLENEN KIRMIZI: kuru koşunun tek kırmızısı mutabakat-yeni-yil › invoice:offset "evrak bağı …" (sınıfı 'bekleyen' — kabul false) ve takas "Devir Denetimi
// Tutmadı" ile DURUR; değişmezlerin üçü kabul false.
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { applyDry, NOW } from "./fixtures/devir-d4b1-ortak.mjs";
import { restart, startTakas, waitJob } from "./fixtures/devir-d4b2-ortak.mjs";

const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const line = (price, qty = 1) => [{ name: "Hizmet", qty, unitPrice: price, discountRate: 0, vatRate: 0 }];
const offsetCheck = async api => (await must("Mutabakat Testi", api.get("/api/workspace/ledger/integrity"))).checks.find(check => check.code === "invoice:offset");

export async function bagSenaryosu(side) {
  const api = side.api;
  const clock = side.server.clock;
  await api.post("/api/workspace/bank/setup/dismiss", {});
  const ids = {};
  clock.set("2026-11-01T10:00:00+03:00");
  for (const [key, name, type] of [["a1", "Bağ Bir", "customer"], ["a2", "Bağ İki", "customer"], ["a4", "Bağ Dört", "customer"], ["a5", "Bağ Beş", "customer"], ["a6", "Bağ Altı", "customer"], ["a9", "Bağ Dokuz", "customer"], ["b1", "Mahsup Bir", "other"], ["b2", "Mahsup İki", "other"]]) {
    ids[key] = (await must(key, api.post("/api/workspace/accounts", { name, type }))).id;
  }
  ids.bank = (await must("banka", api.post("/api/workspace/bank/accounts", { bankName: "Ziraat Bankası", name: "Ana TL Hesabı", kind: "demand", currency: "TRY", useCheque: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } }))).id;
  const sale = async (label, account, issueDate, price, dueDate, qty = 1) => (await must(label, api.post("/api/workspace/invoices", { kind: "sale", accountId: account, issueDate, lines: line(price, qty), payment: dueDate ? { ...pay, dueDate } : pay, force: true }))).id;
  const purchase = async (label, account, number, issueDate, price) => (await must(label, api.post("/api/workspace/invoices", { kind: "purchase", accountId: account, number, issueDate, lines: line(price), payment: pay, force: true }))).id;
  const entry = (label, account, body) => must(label, api.post(`/api/workspace/accounts/${account}/entries`, { similarOk: true, cashForce: true, ...body }));
  clock.set("2026-12-20T10:00:00+03:00");
  ids.f1 = await sale("F1", ids.a1, "2026-11-01", 1000, "2026-12-01");
  ids.f10 = await sale("F10", ids.a9, "2026-11-02", 250, "2026-11-10");
  ids.f2 = await sale("F2", ids.a2, "2026-11-05", 500, "2026-11-10");
  ids.f2b = await sale("F2b", ids.a2, "2026-11-06", 300, "2026-12-15");
  await entry("A2 bağsız", ids.a2, { kind: "in", amount: "500", date: "2026-11-20", note: "Bağsız", method: "cash" });
  await entry("A9 ≤K kapatan", ids.a9, { kind: "in", amount: "250", date: "2026-11-15", note: "Kapattı", method: "cash", invoiceId: ids.f10 });
  ids.fb1 = await sale("FB1", ids.b1, "2026-12-01", 700, "2026-12-20");
  ids.fb2 = await purchase("FB2", ids.b1, "AL-B2", "2026-12-02", 200);
  ids.fb5 = await sale("FB5", ids.b2, "2026-12-02", 400, "2026-12-20");
  ids.fb4 = await purchase("FB4", ids.b2, "AL-B4", "2026-12-03", 150);
  ids.f5 = await sale("F5", ids.a4, "2026-12-10", 300, "2027-01-10", 2);
  ids.f6 = await sale("F6", ids.a5, "2026-12-15", 400, "2026-12-25");
  ids.f7 = await sale("F7", ids.a6, "2026-12-18", 200, "2026-12-18");
  clock.set(NOW.time);
  ids.chq = (await must("A5 çek (Kapatılacak Fatura F6 — K'de açık)", api.post("/api/workspace/cheques", { direction: "in", instrument: "cheque", accountId: ids.a5, amount: "400", issueDate: "2027-01-02", dueDate: "2027-03-05", serialNo: "D4A7-BAG-1", bank: "Ziraat", invoiceId: ids.f6 }))).id;
  ids.chq2 = (await must("A9 çek (Kapatılacak Fatura F10 — K'de kapanmış)", api.post("/api/workspace/cheques", { direction: "in", instrument: "cheque", accountId: ids.a9, amount: "100", issueDate: "2027-01-02", dueDate: "2027-03-05", serialNo: "D4A7-BAG-2", bank: "Ziraat", invoiceId: ids.f10 }))).id;
  await entry("A6 havale F7", ids.a6, { kind: "in", amount: "200", date: "2027-01-02", note: "Havale", method: "bank", bankAccountId: ids.bank, invoiceId: ids.f7 });
  await entry("A1 nakit F1", ids.a1, { kind: "in", amount: "400", date: "2027-01-02", note: "Ocak", method: "cash", invoiceId: ids.f1 });
  await entry("A2 kapanmış F2", ids.a2, { kind: "in", amount: "500", date: "2027-01-03", note: "Ocak", method: "cash", invoiceId: ids.f2 });
  await must("B1 mahsup ≤K belgeler", api.post(`/api/workspace/invoices/${ids.fb1}/offsets`, { counterType: "invoice", counterId: ids.fb2, amount: "200", date: "2027-01-03" }));
  ids.fb3 = await sale("FB3", ids.b2, "2027-01-03", 300, "2027-01-30");
  await must("B2 mahsup karşı ≤K", api.post(`/api/workspace/invoices/${ids.fb3}/offsets`, { counterType: "invoice", counterId: ids.fb4, amount: "150", date: "2027-01-04" }));
  const f5 = await must("F5 oku", api.get(`/api/workspace/invoices/${ids.f5}`));
  ids.r5 = (await must("A4 iade F5", api.post("/api/workspace/invoices", { kind: "sale_return", originalId: ids.f5, issueDate: "2027-01-04", lines: [{ originLineId: f5.lines[0].id, qty: 1 }], payment: {} }))).id;
  return ids;
}

/** Ada göre (kimliksiz) cari bakiyeleri, faturaların Ödenen / Açık / durumu (yalnız K sonrası faturalar — ≤K faturalar devirli dosyada arşivde) ve evrak listesi. */
async function snapshot(api) {
  const list = await must("Cari Listesi", api.get("/api/workspace/accounts?status=all&limit=5000"));
  const cari = Object.fromEntries(list.accounts.map(a => [a.name, [a.balance, a.overdue, a.overdueCount]]));
  const invoices = [];
  for (const row of (await must("faturalar", api.get("/api/workspace/invoices?limit=200&from=2027-01-01"))).invoices || []) {
    const view = await must("fatura", api.get(`/api/workspace/invoices/${row.id}`));
    invoices.push([view.number, view.payState, view.paid, view.open]);
  }
  const cheques = ((await must("evraklar", api.get("/api/workspace/cheques?limit=50"))).cheques || []).map(row => [row.serialNo, row.amount, row.status]).sort();
  return { cari, invoices: invoices.sort(), cheques };
}

describe("D4a TUR 7 — İş 2: 'bekleyen' sınıfı kalktı; Ocak'ta eski yıl faturasına çek / nakit / havale ile Kapatılacak Fatura ve Mahsup Et olan şirkette takas DURMAZ", () => {
  let devirsiz;
  let kaynak;
  let devirli;
  let ids;
  let dry;
  let takasJob;
  before(async () => {
    devirsiz = await boot({ now: NOW });
    await bagSenaryosu(devirsiz);
    kaynak = await boot({ now: NOW });
    ids = await bagSenaryosu(kaynak);
    dry = await applyDry(kaynak.api, { option: "borc-alacak" });
    const { started } = await startTakas(kaynak.api);
    assert.equal(started.status, 200, `takas başlatma: ${started.status} ${JSON.stringify(started.data).slice(0, 600)}`);
    takasJob = await waitJob(kaynak.api, started.data.id);
    if (takasJob.state === "done") devirli = await restart(kaynak);
  });
  after(async () => {
    await devirsiz?.server.close().catch(() => {});
    if (devirli) await devirli.server.close().catch(() => {});
    else await kaynak?.server.close().catch(() => {});
  });

  it("kuru koşu 'done' ve BÜTÜN değişmezler yeşil (tabanda: mutabakat-yeni-yil › invoice:offset 'evrak bağı …')", () => {
    assert.equal(dry.job?.state, "done", JSON.stringify(dry.job?.nedenler || dry.job?.error || {}).slice(0, 800));
    const red = (dry.job?.sonuc?.degismezler || []).filter(row => !row.ok).map(row => ({ kod: row.kod, ayrinti: row.ayrinti }));
    assert.deepEqual(red, []);
  });

  it("'bekleyen' sınıfı YOK: kuru koşunun her değişmezi kabul koşulu (tabanda üçü kabul false: yeni-k-oncesi-madde, devirli-devirsiz-bekleyen, mutabakat-yeni-yil)", () => {
    const rows = dry.job?.sonuc?.degismezler || [];
    assert.ok(rows.length >= 15, `değişmez sayısı ${rows.length}`);
    assert.deepEqual(rows.filter(row => row.kabul !== true).map(row => row.kod), []);
  });

  it("takas ölçüm kancası OLMADAN 'done' (tabanda: Devir Denetimi Tutmadı — Mutabakat Testi (Yeni Yıl))", () => {
    assert.equal(takasJob.state, "done", JSON.stringify(takasJob.error || takasJob.nedenler || {}).slice(0, 1200));
  });

  it("yeni yılın Mutabakat'ı yeşil; çekin bağı aynı carinin devir kalemine, K'de kapanmış faturaya bağlanan çek '' + arşiv başvurusu", async () => {
    assert.ok(devirli, "devir yapıldı");
    const result = await must("Mutabakat", devirli.api.get("/api/workspace/ledger/integrity"));
    assert.deepEqual(result.checks.filter(check => !check.ok).map(check => [check.code, check.sample]), []);
    const db = new DatabaseSync(devirli.server.app.config.dbPath, { readOnly: true });
    try {
      const bonds = db.prepare("SELECT c.serial_no AS serial, ev.invoice_id AS target FROM cheque_events ev JOIN cheques c ON c.id = ev.cheque_id WHERE ev.kind = 'receive' ORDER BY c.serial_no").all().map(row => [row.serial, row.target]);
      assert.deepEqual(bonds, [["D4A7-BAG-1", `devir-2026-kalem-inv:${ids.f6}`], ["D4A7-BAG-2", ""]]);
      const ref = db.prepare("SELECT year, doc_no AS no, doc_date AS tarih FROM archive_refs WHERE src_table = 'cheque_events' AND field = 'invoice_id'").all().map(row => ({ ...row }));
      assert.equal(ref.length, 1, JSON.stringify(ref));
      assert.equal(ref[0].tarih, "2026-11-02");
    } finally {
      db.close();
    }
  });

  it("devirli = devirsiz: Cari Listesi (bakiye, gecikmiş), K sonrası faturaların Ödenen / Açık / durumu, evrak listesi", async () => {
    assert.ok(devirli, "devir yapıldı");
    const a = await snapshot(devirsiz.api);
    const b = await snapshot(devirli.api);
    assert.deepEqual(b.cari, a.cari, "Cari Listesi");
    assert.deepEqual(b.invoices, a.invoices, "K sonrası faturalar");
    assert.deepEqual(b.cheques, a.cheques, "evraklar");
  });

  it("yeni yılda devir kalemine bağlı çekle iş yapılır (Bankaya Tahsile Ver — kapıdan geçer) ve Mutabakat yeşil kalır", async () => {
    assert.ok(devirli, "devir yapıldı");
    const res = await devirli.api.post(`/api/workspace/cheques/${ids.chq}/actions`, { action: "bank-deposit", date: "2027-01-05", bankAccountId: ids.bank, method: "cash", cashForce: true });
    assert.equal(res.status, 200, `${res.status} ${JSON.stringify(res.data).slice(0, 600)}`);
    const check = await offsetCheck(devirli.api);
    assert.equal(check.ok, true, JSON.stringify(check));
  });

  it("DİŞ (devirli): çekin bağı BAŞKA carinin devir kalemine ya da var olmayan devir kalemine yönelirse 'evrak bağı' KIRMIZI; geri yazılınca yeşil", async () => {
    assert.ok(devirli, "devir yapıldı");
    const file = devirli.server.app.config.dbPath;
    const rewrite = value => restart(devirli, {
      whileClosed: async () => {
        const db = new DatabaseSync(file);
        try {
          db.prepare("UPDATE cheque_events SET invoice_id = ? WHERE cheque_id = ? AND kind = 'receive'").run(value, ids.chq);
        } finally {
          db.close();
        }
      },
    });
    for (const wrong of [`devir-2026-kalem-inv:${ids.f7}`, "devir-2026-kalem-inv:yok"]) {
      devirli = await rewrite(wrong);
      const check = await offsetCheck(devirli.api);
      assert.equal(check.ok, false, `${wrong}: ${JSON.stringify(check)}`);
      assert.ok(check.sample.some(text => text.startsWith("evrak bağı ")), JSON.stringify(check.sample));
    }
    devirli = await rewrite(`devir-2026-kalem-inv:${ids.f6}`);
    assert.equal((await offsetCheck(devirli.api)).ok, true, "doğru bağ geri yazılınca yeşil");
  });

  it("DİŞ (devirsiz): devir kalemi kalıbındaki evrak bağı devirsiz dosyada KIRMIZI (denetim öncekiyle aynı)", async () => {
    const file = devirsiz.server.app.config.dbPath;
    const chq = (await must("evrak", devirsiz.api.get("/api/workspace/cheques?q=D4A7-BAG-1"))).cheques[0];
    devirsiz = await restart(devirsiz, {
      whileClosed: async () => {
        const db = new DatabaseSync(file);
        try {
          db.prepare("UPDATE cheque_events SET invoice_id = 'devir-2026-kalem-inv:yok' WHERE cheque_id = ? AND kind = 'receive'").run(chq.id);
        } finally {
          db.close();
        }
      },
    });
    const check = await offsetCheck(devirsiz.api);
    assert.equal(check.ok, false);
    assert.ok(check.sample.some(text => text.startsWith("evrak bağı ")), JSON.stringify(check.sample));
  });
});
