import { kur, bolum, bitir, ozet, must, W, BANK, openAccount, dbOku, fark, farkSatirlari } from "./ortak.mjs";
const k = await kur(); const { api, store } = k;
const mal = await k.urun("Mal", "10", 1000);
const L = (q = 10, p = 100, v = 0) => [{ itemId: mal.id, qty: q, unitPrice: p, vatRate: v }];
const cek = (a, n, ek = {}) => ({ instrument: "cheque", amount: a, dueDate: "2026-12-15", serialNo: n, bank: "X Bank", drawer: "Kesideci AS", ...ek });
const C = (id, b) => api.put(`${W}/cheques/${id}`, b);
await bolum("A1 çek kartında vade fatura tarihinden önceye alınır, dokunmadan kaydet", async () => {
  const d = await k.satis("2026-10-05", L(), { cheques: [cek(400, "A1")] });
  console.log("  çek kartı:", ozet(await C(k.evrak(d.id)[0].id, { dueDate: "2026-10-03" })), k.kisa(d.id));
  console.log("  düzenle:", ozet(await k.duzenle(d.id)), k.kisa(d.id));
  await k.mutabik("A1");
});
await bolum("A2 çek kartında no başka çekle aynı (yine de kaydet), dokunmadan kaydet", async () => {
  const b = await k.satis("2026-10-05", L(), { cheques: [cek(300, "ORTAK")] });
  const d = await k.satis("2026-10-05", L(), { cheques: [cek(400, "A2")] });
  const id = k.evrak(d.id)[0].id;
  console.log("  çek kartı:", ozet(await C(id, { serialNo: "ORTAK" })), "| yine de:", ozet(await C(id, { serialNo: "ORTAK", allowDuplicate: true })));
  console.log("  düzenle:", ozet(await k.duzenle(d.id)), k.kisa(d.id));
});
await bolum("A3 aynı faturada tutarı ve no'su aynı iki evrak; no'ların yer değişmesi; sıra", async () => {
  const d = await k.satis("2026-10-05", L(), { cheques: [cek(300, "", { drawer: "" }), cek(300, "", { bank: "Y Bank" }), { instrument: "note", amount: 300, dueDate: "2027-01-01", serialNo: "", bank: "", drawer: "" }] });
  const e = k.evrak(d.id); await C(e[1].id, { note: "ikinci", dueDate: "2027-02-02" });
  console.log("  önce", k.kisa(d.id)); console.log("  düzenle:", ozet(await k.duzenle(d.id)), k.kisa(d.id));
  console.log("  ters sıra + ilk sil:", ozet(await k.duzenle(d.id, b => ({ ...b, payment: { ...b.payment, cheques: b.payment.cheques.slice(1).reverse() } }))), k.kisa(d.id));
  console.log("  no takası:", ozet(await k.duzenle(d.id, b => ({ ...b, payment: { ...b.payment, cheques: b.payment.cheques.map((c, i) => ({ ...c, serialNo: `N${i}`, instrument: "cheque", bank: "Z" })) } }))), k.kisa(d.id));
  console.log("  no takası 2:", ozet(await k.duzenle(d.id, b => ({ ...b, payment: { ...b.payment, cheques: b.payment.cheques.map((c, i) => ({ ...c, serialNo: `N${1 - i}` })) } }))), k.kisa(d.id));
  await k.mutabik("A3");
});
await bolum("A4 düzelt → düzenle → düzelt → düzenle; payment_json ile çek kaydı", async () => {
  const d = await k.satis("2026-10-05", L(), { cheques: [cek(400, "A4")] });
  for (const v of ["2026-12-20", "2026-12-25", "2026-12-30"]) { await C(k.evrak(d.id)[0].id, { dueDate: v, note: `not ${v}` }); console.log("  ", ozet(await k.duzenle(d.id)), k.kisa(d.id)); }
  console.log("  boşalt (banka, keşideci, no):", ozet(await k.duzenle(d.id, b => ({ ...b, payment: { ...b.payment, cheques: b.payment.cheques.map(c => ({ ...c, bank: "", drawer: "", serialNo: "" })) } }))), k.kisa(d.id));
  console.log("  payment_json", store.get("SELECT payment_json j FROM invoices WHERE id=?", d.id).j.slice(0, 400));
});
await bolum("A5 cari değişince keşideci", async () => {
  const yeni = await must("cari", api.post(`${W}/accounts`, { name: "Yeni Müşteri", type: "customer" }));
  const d = await k.satis("2026-10-05", L(), { cheques: [cek(400, "A5", { drawer: "" }), cek(100, "A5b")] });
  console.log("  cari değiş:", ozet(await k.duzenle(d.id, b => ({ ...b, accountId: yeni.id }))), k.kisa(d.id), store.all("SELECT account_id a FROM cheques WHERE invoice_id=? AND deleted_at IS NULL", d.id).map(r => r.a === yeni.id));
  await k.mutabik("A5");
  // Cari adı değişir, çek kartına yeni ad yazılır
  await must("ad", api.put(`${W}/accounts/${yeni.id}`, { name: "Yeni Müşteri A.Ş.", type: "customer" }));
  console.log("  cari adı değişti, dokunmadan:", ozet(await k.duzenle(d.id)), k.kisa(d.id));
});
await bolum("A6 Tahsilat Ekle / Kapatılacak Fatura çeki forma girmez, kaydı değişmez; sayı eşitliği tuzağı", async () => {
  const d = await k.satis("2026-10-05", L(), { cheques: [cek(200, "A6")] });
  const bag = await must("bağlı çek", api.post(`${W}/cheques`, { direction: "in", instrument: "cheque", amount: "250", issueDate: "2026-10-06", dueDate: "2026-11-11", accountId: k.musteri.id, serialNo: "BAG", drawer: "Bağ", invoiceId: d.id }));
  const once = JSON.stringify(store.get("SELECT * FROM cheques WHERE id=?", bag.id));
  console.log("  formdaki evrak:", (await k.oku(d.id)).payment.cheques.map(c => c.serialNo));
  console.log("  düzenle:", ozet(await k.duzenle(d.id)), k.kisa(d.id), "bağlı aynı:", once === JSON.stringify(store.get("SELECT * FROM cheques WHERE id=?", bag.id)), "olay bağı:", store.get("SELECT invoice_id i FROM cheque_events WHERE cheque_id=?", bag.id).i === d.id);
  await k.mutabik("A6");
});
await bolum("A7 ret: tahsil / tahsile verilmiş / karşılıksız / Silinenler'den geri yükleme", async () => {
  const d = await k.satis("2026-10-05", L(), { cheques: [cek(200, "A7")] });
  const eski = k.evrak(d.id)[0].id;
  console.log("  düzenle:", ozet(await k.duzenle(d.id, b => ({ ...b, payment: { ...b.payment, cheques: b.payment.cheques.map(c => ({ ...c, serialNo: "A7-Y" })) } }))));
  const trash = await api.get(`${W}/trash`); console.log("  silinenlerde eski evrak:", JSON.stringify(trash.data).includes(eski), trash.status);
  const id = k.evrak(d.id)[0].id;
  console.log("  tahsil:", ozet(await api.post(`${W}/cheques/${id}/actions`, { action: "collect", date: "2026-10-08", method: "cash" })), "| düzenle:", ozet(await k.duzenle(d.id)));
});
await bitir(k.server);
