// ET-28: iki kart (A 3×100 yakın vade, B 3×100 uzak vade), 100'lük çek yanlışlıkla B'ye sayıldı. Düzenle'de "Hayır".
import { ac, W, TL, suz } from "./ortak.mjs";
for (const nasil of ["ekran (planId gönderilmez)", "çözüm (planId boş)", "başka cari, planId gönderilmez", "başka cari, planId boş", "fatura seçildi, planId gönderilmez", "fatura seçildi, planId boş"]) {
  const P = await ac("2026-11-02"), { api, ok } = P; const C = await P.cari("Çekli"), C2 = await P.cari("Öbür"); await P.kayit(C, "debt", 300, "2026-11-02"); const A = await P.kart(C, "2026-11-02", 300, 3, "2026-12-01"); await P.kayit(C, "debt", 300, "2026-11-02"); const B = await P.kart(C, "2026-11-02", 300, 3, "2027-03-01");
  const fat = nasil.startsWith("fatura") ? await P.fat(C, "2026-11-02", [{ name: "Mal", unit: "Adet", qty: 1, unitPrice: 100, discountRate: 0, vatRate: 0 }]) : null;
  const g = { direction: "in", instrument: "cheque", serialNo: "C-1", amount: "100", dueDate: "2027-01-10", issueDate: "2026-11-02", accountId: C, bank: "Deneme", force: true };
  const r = await ok("çek", api.post(`${W}cheques`, { ...g, planId: B })); const id = r.id || r.cheque.id;
  const say = async () => `A Kalan ${TL((await P.k(A)).totals.remaining)} B Kalan ${TL((await P.k(B)).totals.remaining)} bakiye ${TL((await P.t(C)).balance)}/${TL((await P.t(C2)).balance)} çekin kartı ${(await ok("çek", api.get(`${W}cheques/${id}`))).planId ? "var" : "yok"}`;
  const once = await say(); const body = { ...g }; if (nasil.includes("boş")) body.planId = ""; if (nasil.startsWith("başka")) body.accountId = C2; if (fat) body.invoiceId = fat.id;
  const r2 = await api.put(`${W}cheques/${id}`, body); const sonra = await say(); P.gun("2026-12-15"); console.log(`${nasil}: ${r2.status} ${String(r2.error || "").slice(0, 120)}\n   önce ${once}\n   sonra ${sonra}; 15 Aralık gecikmiş ${TL((await P.t(C)).overdueDebt)}`); await P.kapat();
}
process.exit(0);
