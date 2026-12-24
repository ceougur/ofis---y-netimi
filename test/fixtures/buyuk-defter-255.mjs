// 2.5.5 tablo-b — Büyük Defter ve Yevmiye hesap süzgeci testlerinin ortak şirketi: "Örnek Ticaret" (docs/devir/2.5.5-DEVAM/tablo-b-girdi.md §5). Veri programın KENDİ API'sinden (ders 17); saat
// sahte (ders 13). Yalnız API'yle konuşur: aynı dosya eski sürümün kopyasında da koşar (B11'in "önce"si). (Bu dosya test değildir.)
import { boot, must } from "../banka-210-ortak.mjs";

export const BUGUN = "2026-12-31";
export const NOW = { time: `${BUGUN}T12:00:00+03:00`, fixed: true };
export const YIL = { from: "2026-01-01", to: "2026-12-31" };
const INV = "/api/workspace/invoices";
const ACC = "/api/workspace/accounts";

export const kes = (api, label, body) => must(label, api.post(INV, { payment: { rest: "open" }, force: true, ...body }));

/** Şirketi kurar. Dönüş: boot() + ids. Tahsilat / ödeme yok. */
export async function ornekTicaret(options = {}) {
  const side = await boot({ now: NOW, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" }, ...options });
  const { api } = side;
  const ids = {};
  const kdv = month => must(`KDV mahsubu ${month}`, api.post("/api/workspace/tax/vat-offset", { month }));
  await must("banka kurulumu yok", api.post("/api/workspace/bank/setup/dismiss", {}));
  ids.deniz = (await must("Deniz Yapı", api.post(ACC, { name: "Deniz Yapı", type: "customer", registeredOn: "2025-11-01" }))).id;
  ids.cinar = (await must("Çınar Ticaret", api.post(ACC, { name: "Çınar Ticaret", type: "customer", registeredOn: "2026-07-01" }))).id;
  ids.toptan = (await must("tedarikçi", api.post(ACC, { name: "Toptan Tedarik", type: "supplier", registeredOn: "2026-01-02" }))).id;
  ids.mal = (await must("mal", api.post("/api/workspace/stock", { name: "Mal A", unit: "Adet", unitPrice: "200" }))).id;
  ids.banka = (await must("banka hesabı", api.post("/api/workspace/bank/accounts", { bankName: "Örnek Bank", name: "Ana Hesap", kind: "demand", currency: "TRY", opening: { date: "2026-01-01", amount: "0", confirmed: true } }))).id;
  const hizmet = (label, accountId, issueDate, unitPrice) => kes(api, label, { scenario: "service_sale", accountId, issueDate, lines: [{ name: "Hizmet", qty: 1, unitPrice, vatRate: 20 }] });
  const gider = (label, issueDate, unitPrice, expenseCode, number) => kes(api, label, { kind: "purchase", scenario: "expense_purchase", accountId: ids.toptan, issueDate, number, lines: [{ name: label, qty: 1, unitPrice, vatRate: 20, expenseCode }] });
  ids.f2025 = (await hizmet("2025 hizmet", ids.deniz, "2025-11-10", 4000)).id;
  await must("Kasa açılışı", api.post("/api/workspace/cash/opening", { amount: "20.000", date: "2026-01-01" }));
  await kes(api, "mal alışı", { kind: "purchase", accountId: ids.toptan, number: "AL-1", issueDate: "2026-02-10", lines: [{ itemId: ids.mal, name: "", qty: 100, unitPrice: 100, vatRate: 20 }] });
  ids.satis = (await kes(api, "mal satışı", { kind: "sale", accountId: ids.deniz, issueDate: "2026-03-05", lines: [{ itemId: ids.mal, name: "", qty: 60, unitPrice: 200, vatRate: 20 }] })).id;
  const satisKarti = await must("satış kartı", api.get(`${INV}/${ids.satis}`));
  ids.iade = (await kes(api, "satıştan iade", { kind: "sale_return", accountId: ids.deniz, originalId: ids.satis, issueDate: "2026-03-20", lines: [{ originLineId: (satisKarti.invoice || satisKarti).lines[0].id, qty: 5 }], payment: { cash: [] } })).id;
  await gider("Kira", "2026-04-10", 2000, "rent", "KR-1");
  await must("maaş", api.post("/api/workspace/cash", { kind: "out", amount: "3.000", date: "2026-04-30", description: "Maaş" }));
  await must("Kasa → Banka", api.post("/api/workspace/cash/transfer", { direction: "to-bank", amount: "5.000", date: "2026-05-02", bankAccountId: ids.banka }));
  await must("kredi faizi", api.post("/api/workspace/bank/vouchers", { type: "interest_out", accountId: ids.banka, date: "2026-05-15", amount: "500" }));
  await gider("Demirbaş", "2026-06-01", 6000, "asset", "DB-1");
  await hizmet("Çınar hizmet", ids.cinar, "2026-07-10", 1000);
  ids.supheli = (await must("şüpheliye al", api.post(`${ACC}/${ids.cinar}/doubtful`, { amount: "1200", date: "2026-10-01", reason: "lawsuit" }))).record.id;
  await must("karşılık", api.post(`${ACC}/${ids.cinar}/doubtful/${ids.supheli}/provision`, { amount: "1200", date: "2026-10-01" }));
  await must("değersiz", api.post(`${ACC}/${ids.cinar}/doubtful/${ids.supheli}/write-off`, { amount: "1200", date: "2026-12-01" }));
  for (const month of ["2025-11", "2026-02", "2026-03", "2026-04", "2026-06", "2026-07"]) await kdv(month);
  return { ...side, ids };
}

const RC = "/api/workspace/report-center";
export const raporUrl = (id, query = {}) => `${RC}/${id}?${new URLSearchParams(Object.entries(query).filter(([, value]) => value))}`;
/** "4.800,00 TL" → 4800; "" → null. */
export const sayi = text => (text === "" ? null : Number(String(text).replace(/ TL.*$/, "").replaceAll(".", "").replace(",", ".")));
