// 2.5.2 D4c TUR 2 — Devri Yenile test yardımcıları (docs/devir/2.5.2-DEVAM/d4c2-tasarim.md §D).
// Senaryo (ders 59 — her beklenen sayı yanlış yolların her birinde FARKLI): 002 şirketi; Aralık'ta cari borcu 700,00 (oturumda 900,00'e düzeltilir), KDV'li açık fatura 1.000,00 + 200,00 KDV
// (Ocak'ta 400,00 tahsilatı ona bağlı — bağ korunmalı), oturumda yeni Aralık faturası 500,00 + 100,00 KDV (aynı cari), Aralık stok çıkışı 1 Adet (K stoku 7 → 6). Karşılaştırma (kâhin):
// AYNI düzeltmeler devirden ÖNCE girilmiş şirketin programın KENDİ devriyle ürettiği açılışlar (devirsiz → devir; kod kopyalanmaz).
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { K, at, basicScenario, must } from "./devir-d4b2-ortak.mjs";

export const YIL = K.slice(0, 4);
export const read = (file, sql, ...args) => {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    return db.prepare(sql).all(...args).map(row => ({ ...row }));
  } finally {
    db.close();
  }
};
/** Oturum adresi (düzeltme ekranları): şirket + arşiv yılı + oturum. */
export const oturum = (url, company, job) => `${at(url, company)}&hofArchive=${YIL}&yenile=${job.id}`;

/** Ortak veri (devir öncesi). corrected: düzeltmeler devirden ÖNCE (kâhin). Dönüş: kimlikler. */
export async function yenileVerisi(api, company, { corrected = false } = {}) {
  const ids = await basicScenario(api, company);
  const post = (label, url, body) => must(label, api.post(at(url, company), body));
  ids.c2 = (await post("cari 2", "/api/workspace/accounts", { name: "Düzeltilecek Cari", type: "customer" })).id;
  ids.c3 = (await post("cari 3", "/api/workspace/accounts", { name: "Faturalı Cari", type: "customer" })).id;
  const debt = await post("Aralık borcu", `/api/workspace/accounts/${ids.c2}/entries`, { kind: "debt", amount: corrected ? "900" : "700", date: "2026-12-10", note: "Aralık hizmeti" });
  ids.debt = debt.entry?.id || debt.entryId || debt.id;
  ids.inv = (await post("Aralık faturası", "/api/workspace/invoices", { kind: "sale", accountId: ids.c3, issueDate: "2026-12-12", lines: [{ name: "Hizmet", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2027-01-31" }, force: true })).id;
  if (corrected) await duzeltmeler(api, company, ids, null);
  // Aralık KDV mahsubu (devir ön denetimi ister; oturumda düzeltmeden önce geri alınıp sonra yeniden kurulur).
  ids.mahsup = (await post("Aralık mahsubu", "/api/workspace/tax/vat-offset", { month: "2026-12" })).offset.id;
  const pay = await post("Ocak tahsilatı (faturaya bağlı)", `/api/workspace/accounts/${ids.c3}/entries`, { kind: "in", amount: "400", date: "2027-01-03", note: "Ocak tahsilatı", method: "cash", cashForce: true, invoiceId: ids.inv });
  ids.pay = pay.entry?.id || pay.entryId || pay.id;
  return ids;
}
/** Aralık düzeltmeleri (oturumda ya da kâhinde devirden önce). job verilirse oturum adresiyle. */
export async function duzeltmeler(api, company, ids, job) {
  const url = u => (job ? oturum(u, company, job) : at(u, company));
  if (job) await must("Aralık mahsubunu geri al", api.post(url(`/api/workspace/tax/vat-offset/${ids.mahsup}/reverse`), {}));
  if (job) await must("borç düzelt", api.put(url(`/api/workspace/accounts/${ids.c2}/entries/${ids.debt}`), { kind: "debt", amount: "900", date: "2026-12-10", note: "Aralık hizmeti" }));
  await must("yeni Aralık faturası", api.post(url("/api/workspace/invoices"), { kind: "sale", accountId: ids.c3, issueDate: "2026-12-20", lines: [{ name: "Ek Hizmet", qty: 1, unitPrice: 500, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2027-02-20" }, force: true }));
  await must("Aralık stok çıkışı", api.post(url(`/api/workspace/stock/${ids.u}/moves`), { pay: "none", note: "Aralık çıkışı", kind: "out", qty: "1", date: "2026-12-15" }));
  if (job) await must("Aralık mahsubu yeniden", api.post(url("/api/workspace/tax/vat-offset"), { month: "2026-12" }));
}

/** Yeni yıl dosyasının devir açılışları (karşılaştırılabilir; kimliksiz — cari / ürün adıyla). */
export function acilislar(file) {
  const cari = read(file, `SELECT a.name AS cari, e.kind, ROUND(e.amount, 2) AS tutar, e.date, e.is_opening AS acilis, e.devir_role AS rol, CASE WHEN e.id LIKE 'devir-____-kalem-%' THEN 'kalem' ELSE 'net' END AS tur
    FROM account_entries e JOIN accounts a ON a.id = e.account_id WHERE e.devir_run <> '' ORDER BY a.name, e.kind, e.amount, e.date`);
  const kasa = read(file, "SELECT kind, ROUND(amount, 2) AS tutar, date FROM cash_entries WHERE devir_run <> '' ORDER BY amount");
  const stok = read(file, "SELECT i.name AS urun, m.kind, m.qty, ROUND(m.amount, 2) AS tutar, m.date FROM stock_moves m JOIN stock_items i ON i.id = m.item_id WHERE m.devir_run <> '' ORDER BY i.name");
  const kdv = read(file, "SELECT account AS hesap, period AS donem, minor FROM vat_openings WHERE devir_run <> '' ORDER BY account, period, minor");
  const fis = read(file, `SELECT l.account AS hesap, l.sub AS alt, SUM(l.debit_minor) AS borc, SUM(l.credit_minor) AS alacak FROM ledger_voucher_lines l JOIN ledger_vouchers v ON v.id = l.voucher_id
    WHERE v.source LIKE 'devir:%' GROUP BY l.account, l.sub ORDER BY l.account, l.sub`);
  const kdvDetay = read(file, "SELECT COUNT(*) AS n, COALESCE(SUM(1), 0) AS s FROM vat_invoice_openings WHERE devir_run <> ''");
  return { cari, kasa, stok, kdv, fis, kdvDetay };
}
/** Ocak tahsilatının bağı ve bağlı kalemin tutarı. */
export function bag(file, payId) {
  const [row] = read(file, "SELECT invoice_id AS bag, amount FROM account_entries WHERE id = ?", payId);
  const kalem = row?.bag ? read(file, "SELECT amount, devir_run AS run FROM account_entries WHERE id = ?", row.bag)[0] || null : null;
  return { bagli: Boolean(row?.bag) && /^devir-\d{4}-kalem-inv:/.test(row.bag), tutar: row?.amount, kalem: kalem ? Math.round(kalem.amount * 100) : null };
}

export async function yenileBekle(api, id, until = job => job.state !== "running", { limitMs = 300_000 } = {}) {
  const deadline = Date.now() + limitMs;
  let last = null;
  while (Date.now() < deadline) {
    last = (await api.get(`/api/admin/devir/yenile/${id}`)).data;
    if (until(last)) return last;
    await new Promise(resolve => setTimeout(resolve, 25));
  }
  throw new Error(`yenileme işi süresi doldu: ${JSON.stringify(last || {}).slice(0, 300)}`);
}
export async function yenileBaslat(api, company, body = {}) {
  const started = await api.post("/api/admin/devir/yenile", { company, gerekce: "Aralık düzeltmesi", uyari: true, ...body });
  assert.equal(started.status, 200, `yenile: ${started.status} ${JSON.stringify(started.data).slice(0, 600)}`);
  const job = started.data.state === "oturum" ? started.data : await yenileBekle(api, started.data.id, item => item.state !== "running");
  assert.equal(job.state, "oturum", `oturum: ${JSON.stringify(job.nedenler || job).slice(0, 600)}`);
  return job;
}
export async function bitir(api, job) {
  const done = await api.post(`/api/admin/devir/yenile/${job.id}/bitir`, {});
  assert.equal(done.status, 200, `bitir: ${done.status} ${JSON.stringify(done.data).slice(0, 400)}`);
  return yenileBekle(api, job.id);
}
