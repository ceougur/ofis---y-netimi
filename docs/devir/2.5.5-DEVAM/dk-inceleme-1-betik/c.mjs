import "../fixtures/surec-saati-sabah.mjs";
import { dosyaAc, kurus } from "../fixtures/fatura-255-ortak.mjs";
const V = "2026-12-02";
const log = (...a) => console.log(...a.map(x => typeof x === "string" ? x : JSON.stringify(x)));
const cek = (serialNo, amount, ek = {}) => ({ instrument: "cheque", amount, dueDate: "2026-12-30", serialNo, bank: "Ziraat", ...ek });
const adim = async (ad, f) => { const kendi = !/^(L|iptal|iade|sil|mahsup)$/.test(ad); try { if (kendi) D = await dosyaAc("2026-11-02"); await f(); if (kendi) { await D.mutabakat(ad); const m = await D.mizan(); log("  mutabakat tamam, Mizan net", Object.values(m).reduce((s, n) => s + kurus(n), 0)); await D.close(); } } catch (e) { log(`  HATA ${ad}: ${String(e.message).slice(0, 400)}`); } };
let D;
const form = async (f, ek = {}) => (await D.oku(`invoices/${f}`)).payment.cheques.map(r => cek(r.serialNo, r.amount, { id: r.id, dueDate: r.dueDate, bank: r.bank, ...ek }));
const durum = async C => { const a = await D.oku(`accounts/${C}`); const out = [`bakiye ${kurus(a.totals.balance) / 100}`]; for (const p of a.plans || []) { const q = await D.oku(`plans/${p.id}`); out.push(`kart tahsil ${kurus(q.totals.paid) / 100} kalan ${kurus(q.totals.remaining) / 100}`); } return out.join(" · "); };
const liste = async () => { const { invoices } = await D.oku("invoices?tab=all&limit=200"); return Object.fromEntries(invoices.map(r => [r.id, kurus(r.open) / 100])); };
const af = async () => { const r = await D.rapor("acik-faturalar").catch(e => ({ rows: [["HATA", String(e.message).slice(0, 80)]] })); return r; };
const yeniKur = async (ad, { kind = "sale", net = 900, pay = {}, tip } = {}) => { D.gun("2026-11-02"); const C = await D.cari(ad, tip || (kind === "purchase" ? "supplier" : "customer")); const f = await D.fatura(C, "2026-11-02", { kind, net, vade: V, payment: pay }); return [C, f]; };

log("\n## Ç1");
await adim("Ç1", async () => {
  const [C, f] = await yeniKur("Ç1"); D.gun("2026-11-03"); await D.kart(C, "2026-11-03", 900, 3, "2026-12-05"); D.gun("2026-11-26");
  await D.duzenle(f, { payment: { cheques: [cek("901", 120)] } }); log("eklendi:", await durum(C));
  for (const n of [1, 2]) { await D.duzenle(f, { note: "n" + n, payment: { cheques: await form(f) } }); log(n + ". kayıt:", await durum(C)); }
  // kimliksiz (başka istemci) aynı satır
  await D.duzenle(f, { note: "k", payment: { cheques: [cek("901", 120)] } }); log("kimliksiz satır:", await durum(C));
  await D.duzenle(f, { payment: { cheques: await form(f, { dueDate: "2027-01-15" }) } }); log("çek vadesi değişti:", await durum(C));
  await D.duzenle(f, { payment: { cheques: (await form(f)).map(r => ({ ...r, amount: 200 })) } }); log("çek tutarı 120→200:", await durum(C));
  await D.duzenle(f, { payment: { cheques: (await form(f)).map(r => ({ ...r, amount: 120 })) } }); log("çek tutarı 200→120:", await durum(C));
  const id = (await form(f))[0].id; D.gun("2026-12-31"); await D.yaz("karşılıksız", `cheques/${id}/actions`, { action: "bounce", date: "2026-12-31", method: "cash", cashForce: true }); log("karşılıksız:", await durum(C));
  await D.mutabakat("Ç1");
});
log("\n## Ç2 + tutar artırma (karttan önceki çek)");
await adim("Ç2", async () => {
  const [C, f] = await yeniKur("Ç2", { pay: { cheques: [cek("902", 120)] } }); D.gun("2026-11-03"); await D.kart(C, "2026-11-03", 780, 3, "2026-12-05"); log("kart:", await durum(C)); D.gun("2026-11-27");
  await D.duzenle(f, { note: "x", payment: { cheques: await form(f) } }); log("yalnız not:", await durum(C));
  await D.duzenle(f, { note: "x2", payment: { cheques: [cek("902", 120)] } }); log("kimliksiz aynı satır:", await durum(C));
  await D.duzenle(f, { payment: { cheques: [...await form(f), cek("903", 80)] } }); log("ikinci çek 80 eklendi:", await durum(C));
  await D.duzenle(f, { payment: { cheques: (await form(f)).filter(r => r.serialNo !== "902") } }); log("ilk çek (120) çıkarıldı:", await durum(C));
  await D.mutabakat("Ç2");
});
log("\n## Ç2b karttan önceki çekin tutarı 120 → 300");
await adim("Ç2b", async () => {
  const [C, f] = await yeniKur("Ç2b", { pay: { cheques: [cek("912", 120)] } }); D.gun("2026-11-03"); await D.kart(C, "2026-11-03", 780, 3, "2026-12-05"); D.gun("2026-11-27");
  await D.duzenle(f, { payment: { cheques: (await form(f)).map(r => ({ ...r, amount: 300 })) } }); log("300 oldu:", await durum(C));
});
log("\n## Ç2c iki çek aynı no'suz/tutar, biri kart öncesi; kimliksiz ikinci eklenir");
await adim("Ç2c", async () => {
  const [C, f] = await yeniKur("Ç2c", { pay: { cheques: [cek("", 100)] } }); D.gun("2026-11-03"); await D.kart(C, "2026-11-03", 800, 2, "2026-12-05"); D.gun("2026-11-27");
  await D.duzenle(f, { payment: { cheques: [...await form(f), cek("", 100, { dueDate: "2027-01-30" })] } }); log("aynı tutarlı ikinci çek:", await durum(C));
  const [C2, f2] = await yeniKur("Ç2d", { pay: { cheques: [cek("", 100)] } }); D.gun("2026-11-03"); await D.kart(C2, "2026-11-03", 800, 2, "2026-12-05"); D.gun("2026-11-27");
  await D.duzenle(f2, { payment: { cheques: [cek("", 100, { dueDate: "2027-01-30" })] } }); log("çek silinip aynı tutarlı YENİ çek (formda × ve +):", await durum(C2));
});
log("\n## Ç3");
await adim("Ç3", async () => {
  const [C, f1] = await yeniKur("Ç3", { net: 1000 }); const f2 = await D.fatura(C, "2026-11-02", { net: 1000, vade: V }); D.gun("2026-11-10"); await D.kayit(C, "in", 1000, "2026-11-10");
  await D.duzenle(f1, { note: "z" }); log("açık:", await D.acik(f1, f2)); log("ekstre", await D.ekstre(C));
  await D.duzenle(f1, { payment: { cheques: [cek("931", 250)] } }); log("çek 250 eklendi:", await D.acik(f1, f2), await durum(C)); log("ekstre", await D.ekstre(C));
});
log("\n## Alış: verilen çek ve ciro");
await adim("alış", async () => {
  const [C, f1] = await yeniKur("Alış", { kind: "purchase", net: 1000 }); const f2 = await D.fatura(C, "2026-11-02", { kind: "purchase", net: 1000, vade: V }); D.gun("2026-11-10"); await D.kayit(C, "out", 1000, "2026-11-10");
  await D.duzenle(f1, { payment: { cheques: [cek("941", 250)] } }); log("verilen çek 250:", await D.acik(f1, f2), await durum(C)); log("ekstre", await D.ekstre(C));
  await D.duzenle(f1, { note: "n", payment: { cheques: await form(f1) } }); log("yalnız not:", await D.acik(f1, f2), await D.ekstre(C));
  const M = await D.cari("Ciro veren"); const c = await D.yaz("alınan çek", "cheques", { direction: "in", instrument: "cheque", amount: "150", issueDate: "2026-11-10", dueDate: "2026-12-30", accountId: M, serialNo: "951", bank: "Ziraat" });
  const cid = c.id || c.cheque?.id; await D.duzenle(f1, { payment: { cheques: await form(f1), endorse: [{ id: cid }] } }); log("ciro 150:", await D.acik(f1, f2), await durum(C)); log("ekstre", await D.ekstre(C));
});
log("\n## Taksitli fatura (kendi kartı) + sonradan çek");
await adim("taksitli", async () => {
  D.gun("2026-11-02"); const C = await D.cari("Taksitli"); const f = await D.fatura(C, "2026-11-02", { net: 900, payment: { rest: "plan", plan: { count: 3, firstDue: "2026-12-05", everyMonths: 1 } } }); log("ilk:", await durum(C)); D.gun("2026-11-26");
  await D.duzenle(f, { payment: { cheques: [cek("961", 120)] } }); log("çek:", await durum(C)); await D.duzenle(f, { note: "q", payment: { cheques: await form(f) } }); log("not:", await durum(C));
});
log("\n## Cari değişen fatura çekle");
await adim("cari", async () => {
  const [C, f] = await yeniKur("Cari1", { pay: { cheques: [cek("971", 120)] } }); const C2 = await D.cari("Cari2"); D.gun("2026-11-26");
  await D.duzenle(f, { accountId: C2, payment: { cheques: await form(f) } }); log(await durum(C), "|", await durum(C2)); await D.duzenle(f, { accountId: C, payment: { cheques: await form(f) } }); log(await durum(C), "|", await durum(C2));
});
log("\n## Kilitli dönem");
await adim("kilit", async () => {
  const [C, f] = await yeniKur("Kilit"); D.gun("2026-12-10"); await D.kilit("2026-11-30"); const r = await D.dene(`invoices/${f}/edit`, { ...D.bodies.get(f), payment: { ...D.bodies.get(f).payment, cheques: [cek("981", 120)] } }); log(r.status, r.code || "", await durum(C)); await D.kilit("");
});

log("\n## L");
await adim("L", async () => {
  const E = await dosyaAc("2026-11-02"); const A = await E.cari("AAA"); const f0 = []; for (let i = 0; i < 12; i += 1) f0.push(await E.fatura(await E.cari("D" + i), "2026-11-02", { net: 100, vade: V })); const Z = await E.cari("ZZZ");
  const f = await E.fatura(A, "2026-11-02", { net: 1000, vade: V, payment: { cash: [{ method: "cash", amount: "500" }] } }); const fz = await E.fatura(Z, "2026-11-02", { net: 700, vade: V }); const fa = await E.fatura(A, "2026-11-02", { net: 300, vade: V });
  const L = async G => { const { invoices } = await G.oku("invoices?tab=all&limit=200"); return Object.fromEntries(invoices.map(r => [r.id, `${kurus(r.open) / 100}/${r.payStatus ?? r.payState ?? r.paid ?? ""}`])); };
  const say = async ad => {
    const l = await L(E); const kart = {}; for (const id of Object.keys(l)) kart[id] = kurus((await E.oku(`invoices/${id}`)).open) / 100;
    const kotu = Object.keys(l).filter(id => Number(l[id].split("/")[0]) !== kart[id]);
    const r = await E.dene; const ys = await dosyaAc(E.saat().toISOString().slice(0, 10), { yer: kopya(E) }); const l2 = await L(ys); const kotu2 = Object.keys({ ...l, ...l2 }).filter(id => l[id] !== l2[id]);
    const rap = async G => JSON.stringify((await G.rapor("acik-faturalar")).rows); let ra = "yok"; try { ra = (await rap(E)) === (await rap(ys)) ? "aynı" : "FARKLI"; } catch (e) { ra = String(e.message).slice(0, 60); }
    await ys.close(); log(`${ad}: f=${l[f] || "-"} fz=${l[fz] || "-"} fa=${l[fa] || "-"} · liste≠kart ${kotu.length} · liste≠yeniden açılan ${kotu2.length} · Açık Faturalar ${ra}`);
  };
  await say("ilk"); E.gun("2026-11-05");
  await E.duzenle(f, { accountId: Z }); await say("A→Z"); await E.duzenle(f, { accountId: A }); await say("Z→A");
  await E.duzenle(fz, { accountId: A }); await say("fz→A"); await E.kayit(A, "in", 250, "2026-11-05"); await say("A tahsilat 250"); await E.duzenle(fz, { accountId: Z }); await say("fz→Z");
  await E.duzenle(f, { accountId: Z }); await E.duzenle(fz, { accountId: A }); await say("çapraz (tek okumada iki değişiklik)");
  await adim("iptal", async () => { await E.iptal(fz); await say("fz iptal"); });
  await adim("iade", async () => { const { lines } = await E.oku(`invoices/${f}`); await E.yaz("iade", "invoices", { kind: "sale_return", originalId: f, issueDate: "2026-11-05", lines: [{ originLineId: lines[0].id, qty: 1 }].map(x => ({ ...x })), payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }); await say("f iade"); });
  await adim("sil", async () => { const r = await E.sil(f0[0]); await say(`f0 sil ${r.status}`); });
  await adim("mahsup", async () => { const s = await E.fatura(Z, "2026-11-05", { kind: "purchase", net: 400, vade: V }); const s2 = await E.fatura(Z, "2026-11-05", { net: 600, vade: V }); await say("Z alış+satış"); const r = await E.dene("invoice-offsets", { invoiceId: s2, withId: s, amount: "400", date: "2026-11-05" }); await say(`Mahsup ${r.status} ${r.error || ""}`.slice(0, 120)); await E.duzenle(s, { accountId: A }).catch(e => log("  cari değişmedi", String(e.message).slice(0, 160))); await say("alış A'ya"); });
  await E.mutabakat("L"); await E.close();
});
import fs from "node:fs"; import path from "node:path"; import { klasor } from "../fixtures/fatura-255-ortak.mjs";
function kopya(E) { E.app.db.exec("PRAGMA wal_checkpoint(TRUNCATE)"); const y = klasor(); fs.cpSync(E.yer.dataDir, y.dataDir, { recursive: true }); return y; }
process.exit(0);
