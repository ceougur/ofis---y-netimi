// 2.5.8 Teklif ve Sipariş testlerinin ortak kurulumu (test/teklif-*-258.test.mjs). Beklenen sayılar testlerde elle yazılıdır; burada yalnız sunucu, istek ve okuma yardımcıları var.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { loginAdmin, startTestServer } from "../helpers.mjs";

export const W = "/api/workspace";
export const T = `${W}/offers`;
export const sessiz = { info() {}, warn() {}, error() {}, debug() {} };
/** Yanıt gövdesi; beklenen durum kodu tutmazsa gövdeyle birlikte düşer (ders 3). */
export const bekle = (response, status = 200) => {
  const body = response.data ?? response.body;
  assert.equal(response.status, status, JSON.stringify(body)?.slice(0, 500));
  return status === 200 ? body?.data ?? body : body;
};
export const hata = (response, status, code, metin) => {
  const body = bekle(response, status);
  const error = body.error && typeof body.error === "object" ? { ...body, ...body.error } : body;
  const message = typeof body.error === "string" ? body.error : error.message;
  assert.equal(error.code, code, JSON.stringify(body).slice(0, 500));
  if (metin) assert.match(message, metin);
  return { ...error, message };
};
export async function kur({ time = "2027-01-10T09:00:00", ...options } = {}) {
  const server = await startTestServer({ now: { time, fixed: true }, log: sessiz, ...options });
  const admin = await loginAdmin(server);
  const store = server.app.store;
  const cari = async (name, extra = {}) => bekle(await admin.post(`${W}/accounts`, { name, type: "customer", ...extra }));
  const urun = async (name, extra = {}) => bekle(await admin.post(`${W}/stock`, { name, unit: "Adet", kind: "product", ...extra }));
  const teklif = async (extra = {}) => bekle(await admin.post(T, { kind: "offer", party: { name: "Yıldız İnşaat" }, lines: [{ name: "Kapı", qty: 10, unit: "Adet", unitPrice: 1500, vatRate: 20 }], ...extra }));
  const siparis = async (accountId, extra = {}) => bekle(await admin.post(T, { kind: "order", accountId, lines: [{ name: "Kapı", qty: 10, unit: "Adet", unitPrice: 1500, vatRate: 20 }], ...extra }));
  /** Faturanın kalemini sipariş satırına bağlar (fatura tarafı ayrı pakettedir: bağ veri tabanına elle konur). */
  const fatura = async (accountId, orderLineId, qty, extra = {}) => {
    const { issue = true, ...body } = extra;
    const made = bekle(await admin.post(`${W}/invoices`, { kind: "sale", profile: "KAGIT", accountId, issueDate: time.slice(0, 10), lines: [{ name: "Kapı", qty, unit: "Adet", unitPrice: 1500, vatRate: 20 }], status: issue ? "issued" : "draft", ...body }));
    store.run("UPDATE invoice_lines SET order_line_id = ? WHERE invoice_id = ?", orderLineId, made.id);
    return made;
  };
  return { server, admin, store, cari, urun, teklif, siparis, fatura };
}
/** Para, stok, defter ve bankaya yazılmadığının kanıtı: tabloların bütün satırlarının özeti. */
export const PARA_TABLOLARI = store =>
  store.all("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").map(row => row.name).filter(name => /^(account_entries|stock_moves|stock_items|payments|plans|plan_|cash_|cheque|invoice|bank_|ledger|journal|ozet|money_|expense)/.test(name));
export const ozet = store =>
  Object.fromEntries(PARA_TABLOLARI(store).map(name => {
    const rows = store.all(`SELECT * FROM "${name}"`);
    return [name, `${rows.length}:${createHash("sha256").update(JSON.stringify(rows)).digest("hex").slice(0, 16)}`];
  }));
