import { kur, bolum, bitir, ozet, must, W, BANK, openAccount } from "./ortak.mjs";
const k = await kur(); const { api, store } = k;
const ac = n => openAccount(api, { bankName: "Ziraat Bankası", name: n, kind: "commercial", useCheque: true, useNote: true, opening: { date: "2026-09-01", amount: "1.000", confirmed: true } });
const a = await ac("A"), b = await ac("B");
const c = await must("çek", api.post(`${W}/cheques`, { direction: "out", instrument: "cheque", amount: "75", issueDate: "2026-10-06", dueDate: "2026-12-01", accountId: k.tedarikci.id, serialNo: "G", bankAccountId: a.id }));
const s = () => { const r = store.get("SELECT bank b, bank_account_id h FROM cheques WHERE id=?", c.id); return `${r.b}|${r.h === a.id ? "A" : r.h === b.id ? "B" : r.h || "-"}`; };
await bolum("G çek kartı", async () => {
  console.log("  ilk", s());
  console.log("  bank boş + aynı hesap:", ozet(await api.put(`${W}/cheques/${c.id}`, { bank: "", bankAccountId: a.id })), s());
  await api.put(`${W}/cheques/${c.id}`, { bankAccountId: b.id }); console.log("  B'ye", s());
  console.log("  başka metin + aynı hesap:", ozet(await api.put(`${W}/cheques/${c.id}`, { bank: "Elle", bankAccountId: b.id })), s());
  await must("ad", api.put(`${BANK}/accounts/${b.id}`, { ...(await must("h", api.get(`${BANK}/accounts/${b.id}`))), name: "B2" })); console.log("  ad değişti, dokunmadan:", ozet(await api.put(`${W}/cheques/${c.id}`, { bankAccountId: b.id })), s());
});
await bitir(k.server);
