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
import { bagSenaryosu } from "./fixtures/devir-d4a7-bag.mjs";

const offsetCheck = async api => (await must("Mutabakat Testi", api.get("/api/workspace/ledger/integrity"))).checks.find(check => check.code === "invoice:offset");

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
    // Devir 31.12'ye Dönem Kilidi koyar; devredilmemiş dosyada da aynı gün konur (2.5.5 para-1: borç sırası kilidi okur, D BM-255-PARA1-BEKLENTI).
    await must("Dönem Kilidi", devirsiz.api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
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

// Mutasyon M06'da bulundu (yaşayan mutant = eksik test): sınıf kalktıktan sonra YALNIZ yeni yılın Mutabakat'ı tutmayan devirde KURU KOŞU da durmalı ('bekleyen' diye 'done' bitmemeli —
// kullanıcı kuru koşuda "geçti" görüp takasta durmasın). Bozma yalnız test kancasıyla (ders 20): yeni yıl kopyasında K sonrası son evrak bağı var olmayan devir kalemine yönelir; bakiyeler
// değişmez → öbür değişmezler yeşil, tek kırmızı mutabakat-yeni-yil › invoice:offset. TABANDA BEKLENEN KIRMIZI: kuru koşu 'done' (değişmez kabul false).
const devirRoutes = await import("../server/routes/devir.mjs");
describe("D4a TUR 7 — İş 2: yalnız yeni yılın Mutabakat'ı tutmayınca kuru koşu da DURUR ('done' değil)", () => {
  const opened = [];
  after(async () => {
    devirRoutes.__devirUygulamaTest.boz = "";
    for (const side of opened) await side.server.close().catch(() => {});
  });
  it("kuru koşu 'stopped'; tek kırmızı değişmez mutabakat-yeni-yil (invoice:offset 'evrak bağı …'); ileti 'Devir Denetimi Tutmuyor' dört alanla", async () => {
    const side = await boot({ now: NOW });
    opened.push(side);
    await bagSenaryosu(side);
    devirRoutes.__devirUygulamaTest.boz = "bag";
    let job;
    try {
      ({ job } = await applyDry(side.api, { option: "borc-alacak" }));
    } finally {
      devirRoutes.__devirUygulamaTest.boz = "";
    }
    const reds = (job.sonuc?.degismezler || []).filter(row => !row.ok);
    assert.deepEqual(reds.map(row => row.kod), ["mutabakat-yeni-yil"], JSON.stringify(reds).slice(0, 800));
    assert.match(JSON.stringify(reds[0].ayrinti || reds[0]), /evrak bağı/);
    assert.equal(job.state, "stopped", JSON.stringify(job).slice(0, 600));
    assert.equal(job.nedenler?.[0]?.kod, "degismez");
    assert.ok(job.nedenler[0].neOldu && job.nedenler[0].neden && job.nedenler[0].neYapmali?.length, JSON.stringify(job.nedenler[0]).slice(0, 600));
  });
});
