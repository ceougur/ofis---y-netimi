import { kur, bolum, bitir, ozet, must, W, BANK } from "./ortak.mjs";
const k = await kur(); const { api, store } = k; const mal = await k.urun("Mal", "10", 1000); const L = [{ itemId: mal.id, qty: 10, unitPrice: 100, vatRate: 0 }];
const c = n => ({ cheques: [{ instrument: "cheque", amount: 300, dueDate: "2026-12-15", serialNo: n, bank: "X", drawer: "K" }] });
await bolum("X1 çift no doğal sırada: faturanın çekine hiç dokunulmadı, başka evrak aynı no ile (yine de) girildi", async () => {
  const b = await k.satis("2026-10-05", L, c("ORTAK"));
  console.log("  ikinci evrak:", ozet(await api.post(`${W}/cheques`, { direction: "in", instrument: "cheque", amount: "50", issueDate: "2026-10-06", dueDate: "2026-12-01", accountId: k.musteri.id, serialNo: "ORTAK", bank: "X", allowDuplicate: true })));
  console.log("  b düzenle:", ozet(await k.duzenle(b.id)));
});
await bolum("X2 banka adı çek kartında düzeltilip aynı no'lu başka çekle çakışınca", async () => {
  await k.satis("2026-10-06", L, c("N9")); const d = await k.satis("2026-10-06", L, { cheques: [{ instrument: "cheque", amount: 300, dueDate: "2026-12-15", serialNo: "N9", bank: "Y", drawer: "K" }] });
  console.log("  kart:", ozet(await api.put(`${W}/cheques/${k.evrak(d.id)[0].id}`, { bank: "X", allowDuplicate: true })), "| düzenle:", ozet(await k.duzenle(d.id)));
});
await bolum("X3 kart: vade düzeltmesi alınan / verilen ve düz çekte vade < alış tarihi", async () => {
  console.log("  düz çek:", ozet(await api.post(`${W}/cheques`, { direction: "in", instrument: "cheque", amount: "50", issueDate: "2026-10-06", dueDate: "2026-10-01", accountId: k.musteri.id, serialNo: "ESKİ" })));
  const a = await k.alis("2026-10-06", L, c("V7")); console.log("  verilen kart:", ozet(await api.put(`${W}/cheques/${k.evrak(a.id)[0].id}`, { dueDate: "2026-10-02" })), "| düzenle:", ozet(await k.duzenle(a.id)), k.kisa(a.id));
});
await bolum("X4 bütçe: form açıkken çek kartı değişir", async () => {
  const d = await k.satis("2026-10-06", L, c("F1")); const g = k.govde(await k.oku(d.id)); await must("kart", api.put(`${W}/cheques/${k.evrak(d.id)[0].id}`, { dueDate: "2027-03-03", note: "sonra" })); console.log("  ", ozet(await api.post(`${W}/invoices/${d.id}/edit`, g)), k.kisa(d.id));
});
await k.mutabik("X"); await bitir(k.server);
