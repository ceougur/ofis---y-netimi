// EDM yanıtı beklenirken çekin vadesi kendi kartından değişir. node s3.mjs <ağaç>
import { kur, W, D } from "./ortak.mjs";
let tut = null, bekleyen = null;
const o = await kur(); const { api, ok } = o;
await ok("taslak ayarı", api.put(`${W}/invoices/settings`, { eOptions: { draftUpload: true } }));
const bugun = new Date(); const gun = n => { const d = new Date(bugun); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const LINES = [{ name: "Hizmet", qty: 1, unitPrice: 1000, vatRate: 20 }];
const c = (await ok("cari", api.post(`${W}/accounts`, { name: "Ali Deneme", type: "customer", partyKind: "person", taxNo: "10000000146", city: "Ankara", district: "Çankaya", address: "Sokak 1" }))).id;
for (const surumlu of [true, false]) {
  const pay = v => ({ rest: "open", cheques: [{ kind: "cheque", serialNo: surumlu ? "111" : "222", bank: "Örnek Bank", amount: 1200, dueDate: v }] });
  const f = await ok("fatura", api.post(`${W}/invoices`, { scenario: "service_sale", accountId: c, lines: LINES, payment: pay(gun(30)), force: true }));
  const t = await ok("taslak", api.post(`${W}/invoices/${f.id}/e-draft`, {}));
  const cek = o.server.app.store.get("SELECT id, due_date AS vade, updated_at AS u FROM cheques WHERE serial_no = ?", surumlu ? "111" : "222");
  const kart = await ok("kart", api.get(`${W}/invoices/${f.id}`));
  let ac; const kapi = new Promise(r => (ac = r)); let geldi; const vardi = new Promise(r => (geldi = r));
  globalThis.__edm = { kapi, geldi };
  const ist = api.post(`${W}/invoices/${f.id}/edit`, { scenario: "service_sale", accountId: c, issueDate: kart.issueDate, lines: LINES, payment: pay(gun(30)), note: "düzeltildi", force: true, ...(surumlu ? { updatedAt: kart.updatedAt } : {}) });
  await vardi;
  const ck = await ok("çek", api.get(`${W}/cheques/${cek.id}`));
  const cd = await api.put(`${W}/cheques/${cek.id}`, { ...(ck.cheque || ck), dueDate: gun(60), force: true });
  ac(); const e = await ist;
  console.log(surumlu ? "sürüm bilgisi gönderilince (ekrandaki gibi)" : "sürüm bilgisi gönderilmezse", "| e-durum", t.eStatus, "| çek düzelt", cd.status, cd.status !== 200 ? JSON.stringify(cd.data).slice(0, 300) : "", "| fatura Düzenle", e.status, JSON.stringify(e.data).slice(0, 160), "| ilk vade", cek.vade, "istenen", gun(60), "son:", JSON.stringify(o.server.app.store.all("SELECT due_date AS vade, status, deleted_at AS silindi FROM cheques WHERE serial_no = ?", surumlu ? "111" : "222")));
}
await o.son(); process.exit(0);
