process.env.HUKUK_LICENSE_URL ??= "http://127.0.0.1:9";
// 7. soru: taksitlendirilmiş Borç Yaz 900 → 600 (bugün) ve aynı karta alınmış FATURA 900 → 600 (Düzenle; S241 = A yolu) — taksitler hangi sırayla iniyor?
import path from "node:path";
const { bootGO, must } = await import(path.join(process.env.KOK, "test/gider-odemesi-255-ortak.mjs"));
const go = await bootGO(); const W = "/api/workspace";
const satirlar = p => p.items.map(i => `${i.dueDate} ${i.amount}${i.note ? " (" + i.note + ")" : ""}`).join(" · ");
const kart = async (c, t) => must("kart", go.api.post(`${W}/plans`, { name: "K", registeredOn: "2026-08-01", total: String(t), accountId: c, mode: "auto", count: "3", firstDue: "2026-09-01", coversBalance: true, everyMonths: 1 }));
const oku = async id => must("oku", go.api.get(`${W}/plans/${id}`));
const elle = async (id) => { const p = await oku(id); const i = p.items[1]; const x = await go.api.put(`${W}/plans/${id}/items/${i.id}`, { dueDate: "2026-10-20", amount: String(i.amount), note: "söz verdi" }); return x.status; };
for (const dokun of [false, true]) {
  { const c = await go.cari("Borç " + dokun, "customer"); const e = await go.borc(c, 900, "2026-08-01"); const p = await kart(c, 900); const st = dokun ? await elle(p.id) : "-";
    const x = await go.duzelt(c, e.entryId, { amount: 600, kind: "debt", date: "2026-08-01" }).then(() => "ok", h => "RET " + h.message.slice(0, 200)); const q = await oku(p.id);
    console.log(`BORÇ YAZ elle=${dokun}(${st}) 900→600 ${x}: bakiye ${await go.bakiye(c)} · kart ${q.totals.total} Kalan ${q.totals.remaining} · ${satirlar(q)}`); }
  { const c = await go.cari("Fatura " + dokun, "customer"); const f = await must("f", go.api.post(`${W}/invoices`, { kind: "sale", accountId: c, issueDate: "2026-08-01", lines: [{ name: "Mal", qty: 9, unitPrice: 100, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2026-12-01" } }));
    const p = await kart(c, 900); const st = dokun ? await elle(p.id) : "-";
    const x = await go.api.post(`${W}/invoices/${f.id}/edit`, { kind: "sale", accountId: c, issueDate: "2026-08-01", lines: [{ name: "Mal", qty: 6, unitPrice: 100, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2026-12-01" }, force: true, cashForce: true });
    const q = await oku(p.id); console.log(`FATURA elle=${dokun}(${st}) 900→600 ${x.status} ${x.error || ""}: bakiye ${await go.bakiye(c)} · kart ${q.totals.total} Kalan ${q.totals.remaining} · ${satirlar(q)}`); }
}
{ const c = await go.cari("Silinen Borç", "customer"); const e = await go.borc(c, 900, "2026-08-01"); await go.borc(c, 100, "2026-08-02"); const p = await kart(c, 900); const x = await go.api.del(`${W}/accounts/${c}/entries/${e.entryId}`); const q = await oku(p.id); console.log(`BORÇ YAZ SİLİNDİ ${x.status} ${x.error || ""}: bakiye ${await go.bakiye(c)} · kart ${q.totals.total} Kalan ${q.totals.remaining} · ${satirlar(q)}`); }
process.exit(0);
