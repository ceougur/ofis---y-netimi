// 2.5.8 (15/1 … 15/6) Silineni Kurtarma testlerinin ortak yardımcıları: bir dosya, yalnız programın kendi API'siyle işlemler ve "hiç silinmemiş gibi" ölçüsü.
// ÖLÇÜ (dokum): deftere, stoğa, çeke, karta, bankaya ve bağlara ait bütün tabloların her satırı, sırasıyla. Beklenen sayı hesaplanmaz: geri yüklemeden sonraki dosya silmeden önceki dosyadır.
// Dışarıda kalan yalnız değişiklik damgaları (updated_at / updated_by) ve işlem izleridir. Kendiliğinden yanıtlanan sorular (ders 34): force, cashForce, similarOk; geri yükleme soruları KENDİLİĞİNDEN yanıtlanmaz.
import assert from "node:assert/strict";
import { apiOf } from "../banka-210-ortak.mjs";
import { createUser, loginAdmin, startTestServer } from "../helpers.mjs";
import { saat } from "./para-254-ortak.mjs";

export const W = "/api/workspace/";
const bos = { cash: [], cheques: [], endorse: [], rest: "open" };
export const hizmet = (qty, unitPrice, ek = {}) => ({ name: "Hizmet", qty, unitPrice, discountRate: 0, vatRate: 0, ...ek });
export const mal = (itemId, qty, unitPrice, ek = {}) => ({ itemId, name: "", qty, unitPrice, discountRate: 0, vatRate: 0, ...ek });

const TABLOLAR = ["invoices", "invoice_lines", "invoice_offsets", "invoice_repeats", "einvoice_inbox", "account_entries", "stock_items", "stock_moves", "cheques", "cheque_events", "cheque_collections", "plans", "plan_items",
  "plan_entries", "cash_entries", "pos_sales", "pos_items", "bank_lines", "fin_events", "doubtful_receivables"];
const DAMGA = new Set(["updated_at", "updated_by"]);
/** Dosyanın dökümü: { "tablo kimlik": satır } ve her tablonun sırası. */
export function dokum(store) {
  const out = {};
  for (const tablo of TABLOLAR) {
    const rows = store.all(`SELECT * FROM ${tablo} ORDER BY rowid`);
    // Fişler hesaplanmış fişi ve ters kaydıyla birlikte büyür; yaşayan satırlar karşılaştırılır.
    const yasayan = rows.filter(row => (tablo === "pos_items" ? row.status !== "void" : !["fin_events", "pos_sales"].includes(tablo) || row.status === "active"));
    // Belgenin kalemleri belge içinde sıralanır (seq); belgeler arasındaki yerleri okunmaz.
    if (tablo !== "invoice_lines") out[`${tablo} sıra`] = yasayan.map(row => row.id).join(" ");
    for (const row of yasayan) out[`${tablo} ${row.id}`] = JSON.stringify(Object.fromEntries(Object.entries(row).filter(([key]) => !DAMGA.has(key))));
  }
  return out;
}
export const farklar = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(key => a[key] !== b[key]).map(key => `${key}\n  önce  ${a[key]}\n  sonra ${b[key]}`);

/** Bir dosya. bagsiz: hesapsız havale / POS kabul edilir (eski hareket); gun: sahte saatin günü. */
export async function dosya({ gun = "2026-11-20", bagsiz = true, ...server } = {}) {
  const s = saat(gun);
  const sunucu = await startTestServer({ now: s.now, bankPickLegacy: bagsiz, ...server });
  const api = apiOf(await loginAdmin(sunucu));
  const ok = async (ad, istek) => {
    const res = await istek;
    assert.equal(res.status, 200, `${ad}: ${res.status} ${JSON.stringify(res.data ?? res.error).slice(0, 600)}`);
    return res.data;
  };
  const P = {
    s, sunucu, api, ok, store: sunucu.app.store,
    cari: async (name, type = "customer") => (await ok("cari", api.post(`${W}accounts`, { name, type, registeredOn: "2026-01-01" }))).id,
    hareket: async (C, kind, amount, date, ek = {}) => (await ok(kind, api.post(`${W}accounts/${C}/entries`, { kind, amount: String(amount), date, method: "cash", similarOk: true, cashForce: true, ...ek }))).entryId,
    urun: async (name, ek = {}) => (await ok("ürün", api.post(`${W}stock`, { name, unit: "Adet", salePrice: "10", ...ek }))).id,
    stok: async (I, qty, unitPrice, date, ek = {}) => (await ok("stok", api.post(`${W}stock/${I}/moves`, { kind: "in", qty: String(qty), unitPrice: String(unitPrice), pay: "none", date, cashForce: true, force: true, ...ek }))).moveId,
    kasa: async (kind, amount, date) => (await ok("kasa", api.post(`${W}cash`, { kind, amount: String(amount), method: "cash", description: `kasa ${amount}`, date, cashForce: true }))).id,
    fatura: (C, date, lines, payment = {}, ek = {}) => ok("fatura", api.post(`${W}invoices`, { kind: "sale", accountId: C, issueDate: date, lines, payment: { ...bos, ...payment }, force: true, cashForce: true, similarOk: true, ...ek })),
    iade: async (f, date, qty, payment = {}, ek = {}) => {
      const { lines, accountId, kind } = await ok("fatura oku", api.get(`${W}invoices/${f.id}`));
      return P.fatura(accountId, date, [{ originLineId: lines[0].id, qty }], payment, { kind: `${kind}_return`, originalId: f.id, ...ek });
    },
    // Carinin Mevcut Borcu'ndan (covers) ya da Yeni Borç kartı.
    kart: async (C, date, total, count, firstDue, coversBalance = false) =>
      (await ok("kart", api.post(`${W}plans`, { name: "Kart", registeredOn: date, total: String(total), accountId: C, mode: "auto", count: String(count), firstDue, everyMonths: 1, coversBalance }))).id,
    taksit: async (kart, amount, date) => (await ok("taksit", api.post(`${W}plans/${kart}/entries`, { kind: "in", amount: String(amount), method: "cash", date, similarOk: true, cashForce: true }))).entryId,
    cek: async (C, amount, serialNo, ek = {}) => (await ok("çek", api.post(`${W}cheques`, { direction: "in", instrument: "cheque", accountId: C, amount: String(amount), issueDate: "2026-10-05", dueDate: "2026-12-05", serialNo, bank: "Ziraat", ...ek }))).id,
    kilit: day => ok("kilit", api.put("/api/admin/period-lock", { lockedUntil: day, force: true })),
    copler: () => ok("Silinenler", api.get("/api/admin/trash")),
    cop: async id => (await P.copler()).find(item => item.ref === id || item.id.endsWith(`:${id}`)),
    geri: async (id, ek = {}, kim = api) => {
      const satir = await P.cop(id);
      assert.ok(satir, `Silinenler'de ${id} bulunmalı`);
      return kim.post("/api/admin/trash/restore", { id: satir.id, ...ek });
    },
    faturaSil: (id, ek = "") => ok("fatura sil", api.del(`${W}invoices/${id}?force=1&cashForce=1&reason=Deneme${ek}`)),
    hareketSil: (C, id) => ok("hareket sil", api.del(`${W}accounts/${C}/entries/${id}?cashForce=1`)),
    bakiye: async C => Math.round((await ok("cari", api.get(`${W}accounts/${C}`))).totals.balance * 100),
    kartlar: async C => (await ok("cari", api.get(`${W}accounts/${C}`))).plans.map(p => `${Math.round(p.totals.total * 100)}/${Math.round(p.totals.paid * 100)}/${Math.round(p.totals.remaining * 100)} ${p.status}`),
    mutabakat: async ad => {
      const sonuc = await ok("Mutabakat Testi", api.get(`${W}ledger/integrity`));
      assert.equal(sonuc.ok, true, `${ad}: ${JSON.stringify(sonuc.failures ?? sonuc).slice(0, 600)}`);
    },
    dokum: () => dokum(sunucu.app.store),
    /** Mizan (hesap → borç / alacak): defter de silinmeden önceki defterdir. */
    mizan: async () => Object.fromEntries((await ok("mizan", api.get(`${W}ledger`))).trial.accounts.filter(row => row.debit || row.credit).map(row => [row.code, `${row.debit}/${row.credit}`])),
    /** Yönetici olmayan kişi: avukat rolü + eklenen / alınan yetkiler. */
    kisi: async (username, add = [], remove = []) => {
      const yonetici = await loginAdmin(sunucu);
      const istemci = await createUser(sunucu, yonetici, { username, role: "avukat" });
      const { id } = sunucu.app.store.get("SELECT id FROM users WHERE username = ?", username);
      assert.equal((await yonetici.patch(`/api/admin/users/${id}`, { grants: { add, remove } })).status, 200, "yetki");
      return apiOf(istemci);
    },
    kapat: () => sunucu.close(),
  };
  return P;
}
/** Ret: durum, kod ve cümlenin parçaları; hiçbir satır değişmemiştir. */
export async function ret(P, ad, istek, kod, parcalar = []) {
  const once = P.dokum();
  const res = await istek();
  assert.equal(res.status, 409, `${ad}: 409 beklendi, ${res.status} geldi ${JSON.stringify(res.data ?? res.error).slice(0, 300)}`);
  assert.equal(res.code, kod, `${ad}: ${res.code} ${res.error}`);
  for (const parca of parcalar) assert.match(res.error, parca, ad);
  assert.deepEqual(farklar(once, P.dokum()), [], `${ad}: reddedilen geri yükleme iz bırakmaz`);
  return res.error;
}
