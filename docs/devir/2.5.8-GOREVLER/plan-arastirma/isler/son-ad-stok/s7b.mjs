// Alış iadesi (EDM'ye giden e-Fatura) ve satış iadesi: EDM yavaş, iki kişi aynı kalemi aynı anda iade eder
import { kur, W, agac, BUYER_VKN } from "./ortak.mjs";
const { createUser } = await import(`${agac}/test/helpers.mjs`); const { resetEdmCaches } = await import(`${agac}/server/lib/einvoice/edm.mjs`);
const o = await kur(); const api2 = o.sar(await createUser(o.server, o.c, { username: "ayse", role: "admin" })); const store = o.server.app.store;
const ted = (await o.ok("tedarikçi", o.api.post(`${W}/accounts`, { name: "Tedarik A.Ş.", type: "both", taxNo: BUYER_VKN, taxOffice: "Kavaklıdere", city: "Ankara", district: "Çankaya", address: "Cadde 1", eInvoice: true, eAlias: "urn:mail:defaultpk@alici.com.tr" }))).id;
const kisi = (await o.ok("kişi", o.api.post(`${W}/accounts`, { name: "Ali Deneme", type: "both", partyKind: "person", taxNo: "10000000146", city: "Ankara", district: "Çankaya", address: "Cadde 1" }))).id;
let no = 0; const urun = await o.ok("ürün", o.api.post(`${W}/stock`, { kind: "goods", code: "HL", name: "Halı", unit: "Adet", openingQty: "100", unitPrice: "100" }));
const yaz = async (ad, tur, c, ek, taslak) => {
  const alis = tur === "purchase_return";
  const a = await o.ok("asıl", o.api.post(`${W}/invoices`, { kind: alis ? "purchase" : "sale", scenario: alis ? "goods_purchase" : "goods_sale", accountId: c, number: alis ? `ABC202600000000${++no}` : undefined, lines: [{ itemId: urun.id, name: "Halı", qty: 10, unitPrice: 100, vatRate: 20 }], payment: { rest: "open" }, force: true, eSend: alis ? undefined : "later" }));
  const L = (await o.ok("k", o.api.get(`${W}/invoices/${a.id}`))).lines[0].id; const cb = async () => Number((await o.ok("cari", o.api.get(`${W}/accounts/${c}`))).totals.balance); const stok = async () => (await o.ok("stok", o.api.get(`${W}/stock/${urun.id}`))).qty;
  const b0 = await cb(), s0 = await stok();
  const g = { kind: tur, scenario: tur, originalId: a.id, accountId: c, lines: [{ originLineId: L, qty: 10 }], payment: { rest: "open" }, force: true, ...ek };
  let u1 = `${W}/invoices`, u2 = u1; if (taslak) { const d1 = await o.ok("t1", o.api.post(u1, { ...g, status: "draft" })), d2 = await o.ok("t2", api2.post(u1, { ...g, status: "draft" })); u1 = `${W}/invoices/${d1.id}/issue`; u2 = `${W}/invoices/${d2.id}/issue`; }
  resetEdmCaches(); globalThis.__yavas = 250; const [x, y] = await Promise.all([o.api.post(u1, g), api2.post(u2, g)]); globalThis.__yavas = 0;
  const t = store.get("SELECT COUNT(DISTINCT i.id) AS n, SUM(l.qty) AS q FROM invoice_lines l JOIN invoices i ON i.id = l.invoice_id AND i.status = 'issued' WHERE l.origin_line_id = ?", L);
  console.log(`${ad}${taslak ? " (iki taslak kesilir)" : ""}:`, x.status, y.status, x.data.number || "", y.data.number || "", x.data.eStatus || "", y.data.eStatus || "", JSON.stringify([x, y].find(r => r.status !== 200)?.data || "").slice(0, 170), `| asıl 10 adet, kesilmiş iade ${t.n} belge ${t.q} adet | cari bakiye ${b0} → ${await cb()} | stok ${s0} → ${await stok()}`);
};
for (const taslak of [false, true]) for (const [ad, ek] of [["Kes ve Gönder", { eSend: "now" }], ["Kes, Sonra Gönder", { eSend: "later" }], ["Kaydet", {}]]) { await yaz(`alış iadesi, ${ad}`, "purchase_return", ted, ek, taslak); }
await yaz("satış iadesi, mükellef müşteri, Kes ve Gönder", "sale_return", ted, { eSend: "now" }); await yaz("alış iadesi, mükellef olmayan, Kes ve Gönder", "purchase_return", kisi, { eSend: "now" });
await o.son(); process.exit(0);
