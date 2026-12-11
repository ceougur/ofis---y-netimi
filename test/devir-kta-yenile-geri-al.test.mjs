// 2.5.2 KTA-HAZIR — İş 9 + KS36-2 × Devri Yenile / Devri Geri Al (BM-KTA-1 (b)(c); NASIL BOZULUR B9-7, B9-8, BS-5, BS-6). 002 şirketi (günlüklü takas; ders 17 — durumlu iş sırası):
//   devir → yeni yılda alış + Mahsup Et (devir kalemiyle) → tür değiştirme reddi → Devri Yenile (düzeltmesiz bitir) → aynı → Devri Geri Al → eski yıl dosyası AYNEN (işaret yok, devir öncesi veri).
// KÂHİN: elle yazılmış sayılar (600 / 0 / 600; kalem 1.200 → 600) + devir öncesi dosyanın özeti (dataDigest — Geri Al'ın sözleşmesi). Sayılar yanıt gövdesinden ve veri tabanından (ders 3).
// TABANDA BEKLENEN KIRMIZI (t252-d2b): alış faturası açık 600 (Mahsup kuyrukta yok sayılır) ve 'Sıfır Bakiyeli Cari' tür değişikliği 200 (işaret yok).
// DERS 59 — hangi yanlış kod bu testi geçerdi?
//   · Yenile'de işareti silmeyip yeniden yazmayan kod (eski çalışmanın işareti kalır): işaretin devir_run'ı yeni çalışma değil — kırmızı; İKİ kez yazan: işaret sayısı 2 — kırmızı.
//   · Yenile'de devir kalemi kimliğini değiştiren kod: Mahsup satırının counter_id'si yenilenen kalemi göstermez, alış yeniden açık 600 — kırmızı.
//   · Geri Al'da işareti eski yıla taşıyan kod: eski yıl dosyasında archive_refs 1 — kırmızı; devir öncesi özet (dataDigest) ayrışır.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { removeTestDir } from "./helpers.mjs";
import { NOW, at, boot, dataDigest, devirYearsOf, must, readAll, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { bitir, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { geriAl, liveOf } from "./fixtures/devir-d4c1-ortak.mjs";

const tracked = [];
after(async () => {
  for (const side of tracked) {
    await side.server.app.close().catch(() => {});
    removeTestDir(side.server.root);
  }
});
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };

describe("KTA-HAZIR — İş 9 + KS36-2: Devri Yenile ve Devri Geri Al", () => {
  let side;
  let company;
  const ids = {};
  let digestOncesi;
  const adimlar = {};
  const get = url => side.api.get(at(url, company));
  const post = (label, url, body) => must(label, side.api.post(at(url, company), body));
  const file = () => liveOf(side, company);
  const marks = () => readAll(file(), "SELECT src_id AS id, field, devir_run AS run FROM archive_refs WHERE src_table = 'accounts' ORDER BY src_id");
  async function durum() {
    const d = await must("alış", get(`/api/workspace/invoices/${ids.PA}`));
    const inv = d.invoice || d;
    const offset = readAll(file(), "SELECT counter_type AS tur, counter_id AS karsi, amount FROM invoice_offsets WHERE invoice_id = ?", ids.PA);
    const kalem = readAll(file(), "SELECT id, amount, devir_run AS run FROM account_entries WHERE id LIKE 'devir-%-kalem-inv:%'");
    const r = await side.api.put(at(`/api/workspace/accounts/${ids.Z}`, company), { name: "Sıfır Bakiyeli Cari", type: "supplier" });
    return { alis: [inv.open, inv.paid], offset, kalem, tur: [r.status, r.data?.code || ""], isaret: marks(), runs: devirYearsOf(file()).map(row => row.runId) };
  }
  before(async () => {
    side = await boot({ now: NOW });
    tracked.push(side);
    company = (await must("002", side.api.post("/api/companies", { name: "KTA Şirketi" }))).company.id;
    await post("kasa", "/api/workspace/cash/opening", { amount: "5000", date: "2026-01-01" });
    ids.Z = (await post("Z", "/api/workspace/accounts", { name: "Sıfır Bakiyeli Cari", type: "customer" })).id;
    ids.X = (await post("X", "/api/workspace/accounts", { name: "Hem Müşteri Hem Tedarikçi", type: "customer" })).id;
    await post("Z borç", `/api/workspace/accounts/${ids.Z}/entries`, { kind: "debt", amount: "100", date: "2026-11-05", note: "Kasım satışı" });
    await post("Z tahsilat", `/api/workspace/accounts/${ids.Z}/entries`, { kind: "in", amount: "100", date: "2026-11-20", note: "Kasım tahsilatı", method: "cash", cashForce: true });
    ids.S1 = (await post("S1", "/api/workspace/invoices", { kind: "sale", accountId: ids.X, issueDate: "2026-12-10", lines: [{ name: "Hizmet", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 20 }], payment: pay, force: true })).id;
    await post("Aralık KDV mahsubu", "/api/workspace/tax/vat-offset", { month: "2026-12" });
    digestOncesi = dataDigest(file());
    const done = await takas(side.api, { company });
    assert.equal(done.job.state, "done", JSON.stringify(done.job.nedenler || []).slice(0, 800));
    ids.PA = (await post("PA", "/api/workspace/invoices", { kind: "purchase", number: "A-PA", accountId: ids.X, issueDate: "2027-01-05", lines: [{ name: "Malzeme", qty: 1, unitPrice: 500, discountRate: 0, vatRate: 20 }], payment: pay, force: true })).id;
    await post("Mahsup Et (devir kalemi)", `/api/workspace/invoices/${ids.PA}/offsets`, { counterType: "entry", counterId: `devir-2026-kalem-inv:${ids.S1}`, amount: "600", date: "2027-01-05" });
  });

  it("devirden sonra: alış 0 / 600 (Mahsup devir kalemiyle); Z türü 409 devir-account-type; işaret 1 (bu çalışmanın)", async () => {
    const d = (adimlar.ilk = await durum());
    assert.deepEqual(d.alis, [0, 600], JSON.stringify(d));
    assert.deepEqual(d.offset, [{ tur: "entry", karsi: `devir-2026-kalem-inv:${ids.S1}`, amount: 600 }]);
    assert.deepEqual(d.tur, [409, "devir-account-type"]);
    assert.deepEqual(d.isaret.map(row => [row.id, row.field, row.run]), [[ids.Z, "type", d.runs[0]]]);
  });

  it("Devri Yenile (düzeltmesiz bitir) → kalem kimliği AYNI, Mahsup bağı korunur (alış 0 / 600); işaret yeni çalışmayla TEK; tür yine 409", async () => {
    const job = await yenileBaslat(side.api, company);
    const done = await bitir(side.api, job);
    assert.equal(done.state, "done", JSON.stringify(done.nedenler || done.error || {}).slice(0, 800));
    const d = (adimlar.yenile = await durum());
    assert.notDeepEqual(d.runs, adimlar.ilk.runs, "yeni çalışma");
    assert.deepEqual(d.alis, [0, 600], JSON.stringify(d));
    assert.deepEqual(d.offset, adimlar.ilk.offset);
    assert.deepEqual(d.kalem.map(row => [row.id, row.amount]), adimlar.ilk.kalem.map(row => [row.id, row.amount]));
    assert.deepEqual(d.tur, [409, "devir-account-type"]);
    assert.deepEqual(d.isaret.map(row => [row.id, row.field, row.run]), [[ids.Z, "type", d.runs[0]]], "işaret tek ve yeni çalışmayla");
  });

  it("Devri Geri Al → eski yıl dosyası AYNEN: devir yılı yok, arşiv başvurusu (işaret) yok, veri devir öncesiyle AYNI (dataDigest); S1 1.200 açık", async () => {
    const { job } = await geriAl(side.api, { company, code: "002" });
    assert.equal(job.state, "done", JSON.stringify(job.nedenler || job.error || {}).slice(0, 800));
    assert.deepEqual(devirYearsOf(file()), []);
    assert.equal(readAll(file(), "SELECT COUNT(*) AS n FROM archive_refs")[0].n, 0, "eski yıl dosyasında işaret yok");
    assert.equal(dataDigest(file()), digestOncesi, "veri devir öncesiyle AYNI");
    const s1 = await must("S1", get(`/api/workspace/invoices/${ids.S1}`));
    adimlar.geriAl = { s1: [(s1.invoice || s1).open, (s1.invoice || s1).paid] };
    assert.deepEqual(adimlar.geriAl.s1, [1200, 0]);
    console.log(`KTA-YENILE-GERIAL ${JSON.stringify({ tz: process.env.TZ || "", adimlar })}`);
  });
});
