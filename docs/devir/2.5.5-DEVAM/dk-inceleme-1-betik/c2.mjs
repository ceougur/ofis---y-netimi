import "../fixtures/surec-saati-sabah.mjs";
import { dosyaAc, kurus } from "../fixtures/fatura-255-ortak.mjs";
const S = process.argv[2] === "254" ? { surum: "v2.5.4" } : {}; const V = "2026-12-02";
const log = (...a) => console.log(...a.map(x => typeof x === "string" ? x : JSON.stringify(x)));
const cek = (serialNo, amount, ek = {}) => ({ instrument: "cheque", amount, dueDate: "2026-12-30", serialNo, bank: "Ziraat", ...ek });
let D; const adim = async (ad, f) => { log("\n## " + ad); try { D = await dosyaAc("2026-11-02", S); await f(); await D.mutabakat(ad); await D.close(); } catch (e) { log(`  HATA: ${String(e.message).slice(0, 500)}`); } };
const form = async (f, ek = {}) => (await D.oku(`invoices/${f}`)).payment.cheques.map(r => cek(r.serialNo, r.amount, { id: r.id, instrument: r.instrument, dueDate: r.dueDate, bank: r.bank, ...ek }));
const durum = async (C, pid) => { const a = await D.oku(`accounts/${C}`); const out = [`bakiye ${kurus(a.totals.balance) / 100}`]; for (const id of pid ? [pid] : (a.plans || []).map(p => p.id)) { const q = await D.oku(`plans/${id}`); out.push(`kart tahsil ${kurus(q.totals.paid) / 100} kalan ${kurus(q.totals.remaining) / 100}`); } return out.join(" · "); };
await adim("Senet: iki aynı tutarlı, no'suz; ikincisi karttan sonra", async () => {
  const C = await D.cari("A"); const f = await D.fatura(C, "2026-11-02", { net: 900, vade: V, payment: { cheques: [cek("", 100, { instrument: "note" })] } }); D.gun("2026-11-03"); await D.kart(C, "2026-11-03", 800, 2, "2026-12-05"); log(await durum(C)); D.gun("2026-11-27");
  await D.duzenle(f, { payment: { cheques: [...await form(f), cek("", 100, { instrument: "note", dueDate: "2027-01-30" })] } }); log("aynı tutarlı 2. senet:", await durum(C));
  await D.duzenle(f, { payment: { cheques: [...await form(f), cek("", 110, { instrument: "note", dueDate: "2027-02-28" })] } }); log("farklı tutarlı 3. senet (110):", await durum(C));
});
await adim("Karttan önceki çekin tutarı 120→300", async () => {
  const C = await D.cari("A"); const f = await D.fatura(C, "2026-11-02", { net: 900, vade: V, payment: { cheques: [cek("7", 120)] } }); D.gun("2026-11-03"); await D.kart(C, "2026-11-03", 780, 2, "2026-12-05"); D.gun("2026-11-27");
  await D.duzenle(f, { payment: { cheques: (await form(f)).map(r => ({ ...r, amount: 300 })) } }); log(await durum(C));
});
await adim("Ciro: Düzenle ile eklenen", async () => {
  const M = await D.cari("Veren"); const c = await D.yaz("alınan çek", "cheques", { direction: "in", instrument: "cheque", amount: "150", issueDate: "2026-11-02", dueDate: "2026-12-30", accountId: M, serialNo: "951", bank: "Ziraat" }); const cid = c.id || c.cheque?.id || c.created?.[0]?.id; if (!cid) log(Object.keys(c));
  const C = await D.cari("Satıcı", "supplier"); const f1 = await D.fatura(C, "2026-11-02", { kind: "purchase", net: 1000, vade: V }); const f2 = await D.fatura(C, "2026-11-02", { kind: "purchase", net: 1000, vade: V }); D.gun("2026-11-10"); await D.kayit(C, "out", 1000, "2026-11-10");
  await D.duzenle(f1, { payment: { endorse: [cid] } }); log(await D.acik(f1, f2), await durum(C)); log(await D.ekstre(C)); await D.duzenle(f1, { note: "n" }).catch(e => log(String(e.message).slice(0, 200))); log(await D.acik(f1, f2), await D.ekstre(C));
});
await adim("Taksitli fatura kendi kartı, sonradan çek", async () => {
  const C = await D.cari("T"); const f = await D.fatura(C, "2026-11-02", { net: 900, payment: { rest: "installments", installments: { count: 3, firstDue: "2026-12-05", everyMonths: 1 } } }); const p = (await D.oku(`invoices/${f}`)).planId; log(await durum(C, p)); D.gun("2026-11-26");
  await D.duzenle(f, { payment: { cheques: [cek("961", 120)] } }); const p2 = (await D.oku(`invoices/${f}`)).planId; log("çek:", await durum(C, p2)); await D.duzenle(f, { note: "q", payment: { cheques: await form(f) } }); log("not:", await durum(C, (await D.oku(`invoices/${f}`)).planId));
});
await adim("Mahsup Et sonrası liste (L)", async () => {
  const C = await D.cari("AAA"); for (let i = 0; i < 12; i += 1) await D.fatura(await D.cari("D" + i), "2026-11-02", { net: 100, vade: V }); const Z = await D.cari("ZZZ");
  const s = await D.fatura(Z, "2026-11-02", { net: 600, vade: V }), a = await D.fatura(Z, "2026-11-02", { kind: "purchase", net: 400, vade: V }); const say = async ad => { const { invoices } = await D.oku("invoices?tab=all&limit=200"); let k = 0; for (const r of invoices) if (kurus(r.open) !== kurus((await D.oku(`invoices/${r.id}`)).open)) k += 1; log(ad, invoices.filter(r => [s, a].includes(r.id)).map(r => r.open), "liste≠kart", k); };
  await say("önce"); const r = await D.dene(`invoices/${s}/offsets`, { counterId: a, amount: "400", date: "2026-11-02" }); log(r.status, r.error || ""); await say("mahsup"); const e = await D.dene(`invoices/${a}/edit`, { ...D.bodies.get(a), accountId: C }); log("cari değiştir", e.status, e.error || ""); await say("sonra");
});
process.exit(0);
