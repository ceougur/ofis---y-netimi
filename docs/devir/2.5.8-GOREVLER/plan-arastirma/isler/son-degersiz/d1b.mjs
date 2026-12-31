// D1: iki fatura (A 1.200 KDV 200 · B 1.100 KDV 100), ayrı şüpheli kayıtlarda; B'nin kaydı değersiz. Ne görünüyor; sonra A'nın 1.200'ü tahsil edilince?
import { ac, kapat } from "./ortak.mjs";
const D = await ac("2026-11-10"); const x = {};
const kur = async ad => { const C = (x[ad] = { C: await D.cari(ad) }).C; x[ad].a = await D.fatura(C, "2026-11-10", { net: 1000, kdv: 20, vade: "2026-11-15" }); x[ad].b = await D.fatura(C, "2026-11-10", { net: 1000, kdv: 10, vade: ad[0] === "V" ? "2027-02-15" : "2026-11-20" }); return x[ad]; };
const adlar = ["1 yalnız görünüm", "2 tahsilat A'ya bağlı", "3 tahsilat faturasız", "4 kutusuz", "5 ikiz: ilk A değersiz", "6 iki fatura tek kayıt", "7 B kayıtlı, A normal", "8 yeni fatura + bağsız", "9 A'ya 600 kısmî", "V A çıkarılır, B vadesi Şubat"];
for (const ad of adlar) await kur(ad);
const oku = async (ad, ne) => {
  const { C, a, b } = x[ad]; const c = await D.oku(`accounts/${C}`); const t = c.totals;
  const af = await D.rapor("acik-faturalar", `account=${C}`); const i = h => af.headers.indexOf(h);
  const wa = (await D.ok("wa", D.api.post(D.w("whatsapp/targets"), { ids: [C], kind: "statement" }))).recipients[0];
  const rec = (await D.oku(`accounts/${C}/doubtful`)).records.map(r => `${r.amountMinor / 100}:kalan ${r.remainingMinor / 100} değersiz ${r.writtenOffMinor / 100} ${r.status}`);
  const fa = [await D.oku(`invoices/${a}`), await D.oku(`invoices/${b}`)].map(f => `Kalan ${f.open} ${f.payState || f.paymentState || ""}`);
  const sec = await D.oku(`invoices?tab=all&status=issued&pay=open&side=sale&account=${C}&limit=200`);
  console.log(`[${ne}] ${ad}\n   fatura A: ${fa[0]} · B: ${fa[1]}\n   Açık Faturalar: ${af.rows.map(r => `${r[i("Fatura No")]} ${r[i("Fatura Tutarı")]} kalan ${r[i("Kalan")]}`).join(" | ")}\n   Kapatılacak: ${sec.invoices.map(r => `${r.number} ${r.remaining ?? r.open}`).join(" | ")}\n   bakiye ${t.balance} gecikmiş ${t.overdueDebt} şüpheli ${t.doubtfulQueue} hatırlatma ${t.reminderDebt} · WA gecikmiş ${wa.overdue.amount} bakiye ${wa.balance}\n   kayıtlar ${rec.join(" | ")}`);
};
D.gun("2026-12-01");
for (const ad of adlar) { const k = x[ad]; if (ad[0] === "6") k.d2 = await D.supheliAl(k.C, 2300, "2026-12-01"); else { if (ad[0] !== "7") k.d1 = await D.supheliAl(k.C, 1200, "2026-12-01"); k.d2 = await D.supheliAl(k.C, 1100, "2026-12-01"); } }
await oku(adlar[0], "ilk");
D.gun("2026-12-10");
for (const ad of adlar) { const k = x[ad]; if (ad[0] === "5") await D.degersiz(k.C, k.d1, 1200, "2026-12-10", { vatShare: true }); else await D.degersiz(k.C, k.d2, 1100, "2026-12-10", ad[0] === "4" ? {} : { vatShare: true }); console.log(ad, "satırın payı", JSON.stringify(D.pay(ad[0] === "5" ? k.d1 : k.d2)), "A", k.a.slice(-6), "B", k.b.slice(-6)); }
await D.fatura(x[adlar[7]].C, "2026-12-10", { net: 500, kdv: 0, vade: "2026-12-11" });
for (const ad of adlar) await oku(ad, "değersizden sonra");
const eks = await D.oku(`accounts/${x[adlar[0]].C}`); console.log("EKSTRE", eks.ledger.map(l => `${l.date} ${l.note} B${l.debit} A${l.credit} bak ${l.balance}`).join("\n   "));
console.log("satırın kapattığı", JSON.stringify(eks.ledger.at(-1)).slice(0, 700));
for (const f of ["a", "b"]) { const g = await D.oku(`invoices/${x[adlar[0]][f]}`); console.log("fatura", f, JSON.stringify(g.closers || g.coverage || g.closings || Object.keys(g)).slice(0, 700)); }
D.gun("2026-12-20"); const k9 = x[adlar[8]], kV = x[adlar[9]];
const k2 = x[adlar[1]], k3 = x[adlar[2]], k4 = x[adlar[3]], k8 = x[adlar[7]];
const dene = async (ad, k, ek, n = 1200) => { const r = await D.dene(`accounts/${k.C}/entries`, { kind: "in", amount: String(n), date: "2026-12-20", method: "cash", note: "t", similarOk: true, cashForce: true, ...ek }); console.log("TAHSİLAT", ad, n, r.status, r.code || "", (r.error || "").slice(0, 700)); };
await dene("A'ya bağlı", k2, { invoiceId: k2.a }); await dene("faturasız", k3, {}); await dene("kutusuz, A'ya", k4, { invoiceId: k4.a }); await dene("yeni fatura, A'ya", k8, { invoiceId: k8.a }); await dene("A'ya 600", k9, { invoiceId: k9.a }, 600); await D.yaz("çıkar", `accounts/${kV.C}/doubtful/${kV.d1}/release`, { date: "2026-12-20" }); { const y = await D.rapor("alacak-yaslandirma"); console.log("YAŞLANDIRMA", y.headers.join(" | ")); for (const r of y.rows) if (r.some(z => /^V A/.test(String(z)))) console.log("   ", r.join(" | ")); }
for (const ad of [adlar[1], adlar[2], adlar[3], adlar[7], adlar[8], adlar[9]]) await oku(ad, "tahsilattan sonra");
try { await D.mutabakat("son"); console.log("mutabakat ok"); } catch (e) { console.log("MUTABAKAT", e.message.slice(0, 900)); }
await kapat(D);
