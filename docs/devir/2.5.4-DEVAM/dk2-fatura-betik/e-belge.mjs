import { bolum, bitir, ozet, must, W, AGAC } from "./ortak.mjs";
import { kurSec } from "./ortak-sec.mjs";
const k = await kurSec({ edocEnabled: true, edocLive: true, esmmEnabled: true }); const { api, store } = k;
await must("ayar", api.put(`${W}/invoices/settings`, { seller: { name: "Dokunmadan Ticaret Limited Şirketi", taxNo: "1234567890", taxOffice: "Kadıköy", address: "Bağdat Cad. 12", district: "Kadıköy", city: "İstanbul", postalCode: "34710", phone: "0216 111 22 33", email: "firma@ornek.com" }, efatura: true, earsiv: true, esmm: true, series: { efatura: "DEF", earsiv: "DEA", esmm: "DES" }, integrator: { env: "live", username: "edmkullanici", password: "Gizli-Parola-1", senderAlias: "urn:mail:defaultgb@x.com" } }));
const alici = await must("alıcı", api.post(`${W}/accounts`, { name: "Ayşe Yılmaz", type: "customer", taxNo: "10000000146", partyKind: "person", address: "Moda Cad. 3", district: "Kadıköy", city: "İstanbul", email: "a@ornek.com" }));
const notlar = id => ({ cek: store.all("SELECT serial_no n, note x, drawer d FROM cheques WHERE invoice_id=? AND deleted_at IS NULL ORDER BY rowid", id).map(r => `${r.n}:${r.x}:${r.d}`), cari: store.all("SELECT note x FROM account_entries WHERE source='cheque' AND source_id IN (SELECT id FROM cheques WHERE invoice_id=? AND deleted_at IS NULL)", id).map(r => r.x), no: store.get("SELECT number n, e_status e FROM invoices WHERE id=?", id) });
await bolum("E1 Kes, Sonra Gönder + çek; düzenle; kart notu; Müşteri Fişi olarak bırak; düzenle", async () => {
  const d = await must("sonra", api.post(`${W}/invoices`, { scenario: "service_sale", accountId: alici.id, issueDate: "2026-10-05", lines: [{ name: "Hizmet", unit: "Adet", qty: 1, unitPrice: 1000, vatRate: 0, exemptionCode: "351" }], payment: { rest: "open", cheques: [{ instrument: "cheque", amount: 100, dueDate: "2026-12-15", serialNo: "E1", bank: "X", drawer: "" }, { instrument: "cheque", amount: 100, dueDate: "2026-12-15", serialNo: "E2", bank: "X", drawer: "Başka" }] }, eSend: "later" }));
  const yaz = n => console.log(`  ${n}`, JSON.stringify(notlar(d.id))); yaz("ilk");
  console.log("  düzenle", ozet(await k.duzenle(d.id, b => b, { eSend: "later" }))); yaz("düzenle");
  const ids = k.evrak(d.id); await must("kart", api.put(`${W}/cheques/${ids[1].id}`, { note: "Kendi notum (gönderilecek)" })); console.log("  düzenle", ozet(await k.duzenle(d.id, b => b, { eSend: "later" }))); yaz("notlu");
  console.log("  bırak", ozet(await api.post(`${W}/invoices/${d.id}/withdraw`, {}))); yaz("fiş"); console.log("  düzenle", ozet(await k.duzenle(d.id))); yaz("fiş düzenle");
  await k.mutabik("E1");
});
await bolum("E2 taslak, iptal, geri", async () => {
  const t = await must("taslak", api.post(`${W}/invoices/drafts`, {})).catch(() => null); console.log("  taslak ucu", Boolean(t));
  const d = await k.satis("2026-10-06", [{ name: "H", unit: "Adet", qty: 1, unitPrice: 500, vatRate: 0, exemptionCode: "351" }], { cheques: [{ instrument: "cheque", amount: 100, dueDate: "2026-12-15", serialNo: "E3", bank: "X", drawer: "K" }] }, { scenario: "service_sale" });
  console.log("  düzenle", ozet(await k.duzenle(d.id)), "iptal", ozet(await api.post(`${W}/invoices/${d.id}/cancel`, { reason: "x" })), "kalan evrak", k.evrak(d.id).length); console.log("  iptalli kartın ödeme bilgisi", JSON.stringify((await k.oku(d.id)).payment).slice(0, 300)); await k.mutabik("E2");
});
await bitir(k.server);
