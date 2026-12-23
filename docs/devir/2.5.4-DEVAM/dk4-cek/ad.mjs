// DK4: Çek Hesabı'nın adı değiştikten sonra aynı no (onaylı çift YOK)
import { pathToFileURL } from "node:url";
const [, , ROOT, TAG] = process.argv;
const { bootBank, openAccount, BANK } = await import(pathToFileURL(`${ROOT}/test/banka-210-hesap-ortak.mjs`));
const { must } = await import(pathToFileURL(`${ROOT}/test/banka-210-ortak.mjs`));
const W = "/api/workspace"; const { api, store, server } = await bootBank();
const s = r => `${r.status} ${r.code || ""}`;
try {
  const T = await must("t", api.post(`${W}/accounts`, { name: "Tedarikçi", type: "supplier" }));
  const H = await openAccount(api, { bankName: "Ziraat", name: "Bir", kind: "commercial", useCheque: true, useNote: true, opening: { date: "2026-10-01", amount: "100.000", confirmed: true } });
  const G = (number, cheques) => ({ scenario: "goods_purchase", accountId: T.id, number, issueDate: "2026-10-02", lines: [{ name: "Mal", unit: "Adet", qty: 1, unitPrice: 1000, vatRate: 0 }], payment: { rest: "open", dueDate: "2026-11-01", cheques } });
  const cek = (amount, serialNo) => ({ instrument: "cheque", amount, dueDate: "2026-12-15", serialNo, bankAccountId: H.id });
  const f = await must("f", api.post(`${W}/invoices`, G("A1", [cek(10, "K1")])));
  const k = await must("h", api.get(`${BANK}/accounts/${H.id}`));
  await must("ad", api.put(`${BANK}/accounts/${H.id}`, { ...(k.account || k), name: "Yeni Ad" }));
  const oku = async () => (await must("o", api.get(`${W}/invoices/${f.id}`))).payment.cheques;
  const canli = () => store.all("SELECT serial_no || '/' || bank AS x FROM cheques WHERE deleted_at IS NULL ORDER BY rowid").map(r => r.x).join(" ");
  console.log(TAG, "başka yeni fatura, aynı hesap + no:", s(await api.post(`${W}/invoices`, G("A2", [cek(10, "K1")]))), "|", canli());
  console.log(TAG, "çek kartından yeni K1:", s(await api.post(`${W}/cheques`, { direction: "out", instrument: "cheque", amount: 5, issueDate: "2026-10-02", dueDate: "2026-12-01", accountId: T.id, serialNo: "K1", bankAccountId: H.id })));
  const g = await must("g", api.post(`${W}/invoices`, G("A3", [cek(10, "K7")])));
  const k2 = await must("h", api.get(`${BANK}/accounts/${H.id}`));
  await must("ad", api.put(`${BANK}/accounts/${H.id}`, { ...(k2.account || k2), name: "Üçüncü Ad" }));
  const l = (await must("o", api.get(`${W}/invoices/${g.id}`))).payment.cheques;
  console.log(TAG, "Düzenle: ikinci satır, aynı hesap + no K7:", s(await api.post(`${W}/invoices/${g.id}/edit`, G("A3", [...l, cek(5, "K7")]))), "|", canli()); void oku;
} finally { await server.close(); }
