// ET-17: 900 taksitli satış (3×300) + 300 alış; dört yol, 5 Aralık / 5 Ocak / 5 Şubat gecikmişi. kart = Mevcut Borç kartı ya da faturanın kendi kartı
import { ac, W, TL, L } from "./ortak.mjs";
for (const kart of ["mevcut borç kartı", "taksitli fatura"]) for (const yol of ["düğmesiz alış", "Mahsup Et", "cariden tahsilat 300", "Alacak Yaz 300", "Mahsup Et + sonra 300 tahsilat", "alış karttan ÖNCE + Mahsup Et"]) {
  const P = await ac("2026-11-01"), { api, ok } = P, C = await P.cari("Hem Alan Hem Satan"); const fat = () => kart === "taksitli fatura" ? P.fat(C, "2026-11-01", [L("Mal", 1, 900)], { rest: "installments", installments: { count: 3, firstDue: "2026-12-01", everyMonths: 1 } }) : P.fat(C, "2026-11-01", [L("Mal", 1, 900)], { dueDate: "2026-12-01" });
  try {
    const f = await fat(); let a = null; const alis = async () => { a = await P.fat(C, P.server ? (yol.startsWith("alış") ? "2026-11-02" : "2026-11-05") : "", [L("Parça", 1, 300)], {}, { kind: "purchase", number: "A-1" }); }; const mah = async g => { const r = await api.post(`${W}invoices/${a.id}/offsets`, { counterType: "invoice", counterId: f.id, amount: "300", date: g }); if (r.status !== 200) throw new Error(`Mahsup Et ${r.status} ${r.error}`); };
    P.gun("2026-11-02"); if (yol.startsWith("alış")) { await alis(); await mah("2026-11-02"); }
    const k = kart === "taksitli fatura" ? (await P.oku(C)).plans[0].id : await P.kart(C, "2026-11-02", yol.startsWith("alış") ? 600 : 900, 3, "2026-12-01"); P.gun("2026-11-05");
    if (yol === "düğmesiz alış") await alis(); if (yol.startsWith("Mahsup")) { await alis(); await mah("2026-11-05"); } if (yol.startsWith("cariden")) await P.kayit(C, "in", 300, "2026-11-05"); if (yol.startsWith("Alacak")) await P.kayit(C, "credit", 300, "2026-11-05", { reason: "discount" });
    if (yol.includes("sonra")) { P.gun("2026-12-01"); await P.kayit(C, "in", 300, "2026-12-01"); }
    const out = []; for (const g of ["2026-12-05", "2027-01-05", "2027-02-05"]) { P.gun(g); out.push(`${g.slice(5)}: ${TL((await P.t(C)).overdueDebt)}`); } const y = await P.k(k); console.log(`${kart} · ${yol}: bakiye ${TL((await P.t(C)).balance)} Kalan ${TL(y.totals.remaining)} taksitler ${y.items.map(i => TL(i.remaining)).join("/")} gecikmiş ${out.join(" ")}`);
  } catch (e) { console.log(`${kart} · ${yol}: HATA ${e.message.slice(0, 260)}`); } await P.kapat();
}
process.exit(0);
