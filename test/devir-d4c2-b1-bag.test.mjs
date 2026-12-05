// 2.5.2 D4c TUR 2 (B1; BM-D4A4-1 (4); docs/devir/2.5.2-DEVAM/d4c2-tasarim.md §A b): devirden sonra cari hareket DÜZELTMESİ devir kalemine yönelen bağı GEÇERLİ sayar (sessizce boşaltmaz).
// Aralık faturası 1.000,00 açık kalem olarak devredildi; Ocak'ta (devirden önce girilen) 800,00 tahsilat faturaya bağlı (Kapatılacak Fatura) → yeni yılda bağ devir kalemine yönelir.
// Tahsilat 700,00'e düzeltilir: bağ kalır, kalemin kalanı 300,00 (devirsiz dosyada aynı düzeltmeyle faturanın kalanı da 300,00). Cari değişiminde: devirsizdeki ret (bağ önce kaldırılır,
// aynı ileti) devirli dosyada da.
// DERS 59: tabandaki kod bağı '' yapar (kalem kalanı 1.000,00, tahsilat bağsız) — bağ alanı ve kalan kırmızı; bağı koruyup tutarı yazmayan kod tutar alanında (800) kırmızı;
// devirsizde ölçülen sayı (300,00) yazılı (kodu kopyalamaz).
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";

const K = "2026-12-31";
const NOW = { time: "2027-01-05T10:00:00+03:00", fixed: true };
const read = (file, sql, ...args) => {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    return db.prepare(sql).all(...args);
  } finally {
    db.close();
  }
};
/** Carinin açık fatura listesi (Kapatılacak Fatura seçicisinin isteği) — devirsizde faturanın kalanı. */
const openOf = async (api, account) => (await must("açık faturalar", api.get(`/api/workspace/invoices?tab=all&status=issued&pay=open&side=sale&account=${encodeURIComponent(account)}&limit=200`)));

describe("D4c TUR 2 — B1: devir kalemine bağlı tahsilatın düzeltmesi bağı korur", () => {
  let devirsiz;
  let devirli;
  const ids = {};
  before(async () => {
    devirsiz = await boot({ now: NOW });
    const api = devirsiz.api;
    devirsiz.server.clock.set("2026-12-15T10:00:00+03:00");
    ids.c = (await must("müşteri", api.post("/api/workspace/accounts", { name: "Bağlı Müşteri", type: "customer" }))).id;
    ids.d = (await must("öbür müşteri", api.post("/api/workspace/accounts", { name: "Öbür Müşteri", type: "customer" }))).id;
    await must("kasa açılışı", api.post("/api/workspace/cash/opening", { amount: "5000", date: "2026-01-01" }));
    ids.inv = (await must("Aralık faturası", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.c, issueDate: "2026-12-10", lines: [{ name: "Hizmet", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2027-01-31" }, force: true }))).id;
    devirsiz.server.clock.set(NOW.time);
    const entry = await must("Ocak tahsilatı", api.post(`/api/workspace/accounts/${ids.c}/entries`, { kind: "in", amount: "800", date: "2027-01-02", note: "Ocak tahsilatı", method: "cash", cashForce: true, invoiceId: ids.inv }));
    ids.e = entry.entry?.id || entry.entryId || entry.id || read(devirsiz.server.app.config.dbPath, "SELECT id FROM account_entries WHERE kind = 'in' AND date = '2027-01-02'")[0]?.id;
    assert.ok(ids.e, "ön koşul: tahsilatın kimliği");
    devirli = await devirliKur(devirsiz, { K, now: NOW });
  });
  after(async () => {
    await devirli?.server.close();
    await devirsiz?.server.close();
  });

  it("ön koşul: devirli dosyada tahsilat devir kalemine bağlı (devir-2026-kalem-inv:<fatura>)", () => {
    const rows = read(devirli.server.app.config.dbPath, "SELECT invoice_id AS bag, amount FROM account_entries WHERE id = ?", ids.e);
    assert.deepEqual(rows.map(row => ({ ...row })), [{ bag: `devir-2026-kalem-inv:${ids.inv}`, amount: 800 }]);
  });

  it("devirsiz: 800,00 → 700,00 düzeltmesinde fatura bağlı kalır, faturanın kalanı 300,00 (ölçülen beklenti)", async () => {
    const api = devirsiz.api;
    await must("devirsiz düzelt", api.put(`/api/workspace/accounts/${ids.c}/entries/${ids.e}`, { kind: "in", amount: "700", date: "2027-01-02", note: "Ocak tahsilatı", method: "cash", invoiceId: ids.inv, cashForce: true }));
    const [row] = read(devirsiz.server.app.config.dbPath, "SELECT invoice_id AS bag, amount FROM account_entries WHERE id = ?", ids.e);
    assert.deepEqual({ ...row }, { bag: ids.inv, amount: 700 });
    const list = await openOf(api, ids.c);
    const invoice = (list.items || list.rows || list.invoices || list).find?.(item => item.id === ids.inv);
    assert.ok(invoice, `fatura açık listede: ${JSON.stringify(list).slice(0, 400)}`);
    assert.equal(Math.round(Number(invoice.remaining ?? invoice.open ?? invoice.kalan ?? NaN) * 100), 30000, JSON.stringify(invoice).slice(0, 400));
  });

  it("devirli: aynı düzeltme (gövdede bağ yok / bağ devir kalemi) → bağ KALIR, tutar 700, kalem kalanı 300,00", async () => {
    const api = devirli.api;
    const kalem = `devir-2026-kalem-inv:${ids.inv}`;
    const first = await api.put(`/api/workspace/accounts/${ids.c}/entries/${ids.e}`, { kind: "in", amount: "750", date: "2027-01-02", note: "Ocak tahsilatı", method: "cash", cashForce: true });
    assert.equal(first.status, 200, `${first.status} ${JSON.stringify(first.data).slice(0, 400)}`);
    let [row] = read(devirli.server.app.config.dbPath, "SELECT invoice_id AS bag, amount FROM account_entries WHERE id = ?", ids.e);
    assert.deepEqual({ ...row }, { bag: kalem, amount: 750 }, "gövdede bağ yokken bağ sessizce boşalmaz");
    const second = await api.put(`/api/workspace/accounts/${ids.c}/entries/${ids.e}`, { kind: "in", amount: "700", date: "2027-01-02", note: "Ocak tahsilatı", method: "cash", invoiceId: kalem, cashForce: true });
    assert.equal(second.status, 200, `${second.status} ${JSON.stringify(second.data).slice(0, 400)}`);
    [row] = read(devirli.server.app.config.dbPath, "SELECT invoice_id AS bag, amount FROM account_entries WHERE id = ?", ids.e);
    assert.deepEqual({ ...row }, { bag: kalem, amount: 700 }, "gövdedeki bağ devir kalemi: geçerli");
    const [item] = read(devirli.server.app.config.dbPath, "SELECT amount FROM account_entries WHERE id = ?", kalem);
    const bonded = read(devirli.server.app.config.dbPath, "SELECT COALESCE(SUM(amount), 0) AS s FROM account_entries WHERE invoice_id = ? AND devir_run = ''", kalem)[0].s;
    assert.equal(Math.round((item.amount - bonded) * 100), 30000, "kalem kalanı 300,00 (devirsiz ile aynı)");
  });

  it("devirli: bağlı tahsilatın carisi değişirse devirsizdeki ret (bağ önce kaldırılır) — bağ ve cari aynen", async () => {
    const api = devirli.api;
    const kalem = `devir-2026-kalem-inv:${ids.inv}`;
    const moved = await api.put(`/api/workspace/accounts/${ids.c}/entries/${ids.e}`, { kind: "in", amount: "700", date: "2027-01-02", note: "Ocak tahsilatı", method: "cash", accountId: ids.d, cashForce: true });
    assert.equal(moved.status, 409, `${moved.status} ${JSON.stringify(moved.data).slice(0, 400)}`);
    assert.equal(moved.code, "entry-link-first");
    assert.match(moved.error, /carisini değiştirmeden önce bağı kaldırın/);
    const [row] = read(devirli.server.app.config.dbPath, "SELECT invoice_id AS bag, account_id AS cari, amount FROM account_entries WHERE id = ?", ids.e);
    assert.deepEqual({ ...row }, { bag: kalem, cari: ids.c, amount: 700 });
    const plain = await devirsiz.api.put(`/api/workspace/accounts/${ids.c}/entries/${ids.e}`, { kind: "in", amount: "700", date: "2027-01-02", note: "Ocak tahsilatı", method: "cash", accountId: ids.d, cashForce: true });
    assert.equal(plain.status, 409, "devirsizde de aynı ret");
    assert.equal(plain.code, "entry-link-first");
  });
});
