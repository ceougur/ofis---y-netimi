// (A)+(B) çek / senet: devirli dosya ↔ kilitli devirsiz ikiz. KOK = kod ağacı; ESKI=v2.5.4: 2026 ve ilk devir o sürümün gerçek koduyla (Excel evrakı yok); SECENEK; IKINCI=1 ikinci devir.
import path from "node:path"; import { DatabaseSync } from "node:sqlite";
const R = process.env.KOK, ESKI = process.env.ESKI || "", SECENEK = process.env.SECENEK || "borc-alacak", EXCEL = !ESKI && !process.env.EXCELSIZ;
const { dosyaAc, islemler, klasor } = await import(`${R}/test/fixtures/fatura-255-ortak.mjs`);
const { previewOf } = await import(`${R}/test/fixtures/devir-d4b1-ortak.mjs`);
const { at, waitJob } = await import(`${R}/test/fixtures/devir-d4b2-ortak.mjs`);
const { geriAl } = await import(`${R}/test/fixtures/devir-d4c1-ortak.mjs`);
const { yenileBaslat, bitir } = await import(`${R}/test/fixtures/d4c2-yenile-ortak.mjs`);
const EK = { similarOk: true, force: true, cashForce: true }, yer = klasor();
let D = await dosyaAc("2026-11-02", { yer, ...(ESKI ? { surum: ESKI } : {}) });
const S = {}; const HATA = [];
function bagla(ad, company) {
  const o = (S[ad] ||= { ad, company, cek: {} }); const adres = u => (company ? at(u, company) : u);
  o.p = company ? islemler(D.srv.app, D.api, { adres }) : D; o.adres = adres;
  o.act = async (no, action, date, ek = {}) => { D.tik(); const r = await D.api.post(adres(`/api/workspace/cheques/${o.cek[no]}/actions`), { action, date, ...EK, ...ek }); const m = `${no} ${action} ${r.status}${r.status >= 400 ? " " + (r.error || r.data?.error) : ""}`; (o.ops ||= []).push(m); return r; };
  o.geri = async no => { D.tik(); const r = await D.api.post(adres(`/api/workspace/cheques/${o.cek[no]}/undo`), {}); o.ops.push(`${no} geri al ${r.status} ${r.status >= 400 ? r.error || r.data?.error : ""}`); };
  return o;
}
const sirket = (await D.ok("şirket", D.api.post("/api/companies", { name: "Devirli", select: false }))).company.id;
async function kur(o) {
  const p = o.p; D.gun("2026-11-02"); D.tik();
  o.m = await p.cari("Müşteri"); o.x = await p.cari("Excel Müşterisi"); o.k = await p.cari("Kart Müşterisi"); o.t = await p.cari("Tedarikçi", "supplier"); o.t2 = await p.cari("Tedarikçi İki", "supplier");
  await p.kayit(o.m, "debt", 9000, "2026-11-02"); await p.kayit(o.x, "debt", 5000, "2026-11-02"); await p.kayit(o.t, "credit", 810, "2026-11-02"); await p.kayit(o.t2, "credit", 5000, "2026-11-02");
  o.banka = (await D.ok("banka", D.api.post(o.adres("/api/workspace/bank/accounts"), { bankName: "Ziraat Bankası", name: "Ana TL", kind: "demand", currency: "TRY", useCheque: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } }))).id;
  o.kart = await p.kart(o.k, "2026-11-02", 3000, 3, "2026-12-15", false);
  const it = (await p.oku(`plans/${o.kart}`)).items;
  D.gun("2026-12-10"); D.tik();
  if (EXCEL) {
    const s = (yon, tur, no, kim, t) => [yon, tur, no, "Akbank", kim, String(t), "10.02.2027", "05.11.2026"]; const M = "Excel Müşterisi", Y = "Eşleşmeyen Kişi";
    const ROL = { 0: "direction", 1: "instrument", 2: "serial", 3: "bank", 4: "drawer", 5: "amount", 6: "due", 7: "issue" };
    const yukle = (direction, post, rows) => D.ok("Excel", D.api.post(o.adres("/api/workspace/cheques/import"), { matrix: [["Yön", "Tür", "Seri No", "Banka", "Keşideci", "Tutar", "Vade", "Tarih"], ...rows], headerAt: 0, roles: ROL, fileName: `${direction}${post}.xlsx`, post, direction }));
    await yukle("in", false, [s("Alınan", "Çek", "P1", M, 1000), s("Alınan", "Senet", "P2", Y, 400), s("Alınan", "Çek", "P3", Y, 300), s("Alınan", "Çek", "P4", M, 110), s("Alınan", "Çek", "P5", M, 120), s("Alınan", "Çek", "P6", Y, 130), s("Alınan", "Çek", "P6b", Y, 135), s("Alınan", "Çek", "P7", M, 140), s("Alınan", "Çek", "P8", Y, 150), s("Alınan", "Senet", "P9", M, 160), s("Alınan", "Çek", "P10", Y, 170), s("Alınan", "Çek", "P11", Y, 175)]);
    await yukle("out", false, [s("Verilen", "Çek", "V1", "Tedarikçi İki", 700), s("Verilen", "Senet", "V2", Y, 210), s("Verilen", "Çek", "V3", "Tedarikçi İki", 220), s("Verilen", "Çek", "V4", Y, 230)]);
    await yukle("in", true, [s("Alınan", "Çek", "E1", M, 500), s("Alınan", "Çek", "E2", M, 510)]);
  }
  const yeni = async (no, body) => { D.tik(); o.cek[no] = (await D.ok(no, D.api.post(o.adres("/api/workspace/cheques"), { direction: "in", instrument: "cheque", issueDate: "2026-12-10", dueDate: "2027-02-10", bank: "Akbank", drawer: "K", serialNo: no, ...EK, ...body }))).id; };
  await yeni("B1", { accountId: o.m, amount: "900" }); await yeni("B2", { planId: o.kart, itemId: it[0].id, amount: "1000" }); await yeni("B3", { amount: "250" }); await yeni("B4", { accountId: o.m, amount: "600" }); await yeni("B5", { accountId: o.m, amount: "330", instrument: "note" }); await yeni("B6", { accountId: o.m, amount: "340" }); await yeni("B7", { accountId: o.m, amount: "350" }); await yeni("B8", { planId: o.kart, itemId: it[1].id, amount: "360" });
  for (const r of (await D.ok("liste", D.api.get(o.adres("/api/workspace/cheques?status=all&limit=500")))).cheques) o.cek[r.serialNo] = r.id;
  D.gun("2026-12-20");
  if (EXCEL) { await o.act("P3", "bank-deposit", "2026-12-20", { bankAccountId: o.banka }); await o.act("P4", "bank-deposit", "2026-12-20", { bankAccountId: o.banka }); await o.act("P4", "collect", "2026-12-20"); for (const n of ["P5", "P6", "P6b", "P11"]) await o.act(n, "endorse", "2026-12-20", { accountId: o.t2 }); await o.act("P7", "bounce", "2026-12-20"); await o.act("P8", "bounce", "2026-12-20"); await o.act("P9", "collect", "2026-12-20", { method: "cash" }); await o.act("V3", "pay", "2026-12-20", { method: "cash" }); await o.act("E2", "endorse", "2026-12-20", { accountId: o.t2 }); }
  await o.act("B1", "endorse", "2026-12-20", { accountId: o.t }); for (const n of ["B2", "B3", "B5", "B8"]) await o.act(n, "endorse", "2026-12-20", { accountId: o.t2 });
  await p.fatura(o.t2, "2026-12-20", { kind: "purchase", net: 600, kdv: 0, payment: { endorse: [o.cek.B4] } });
  await o.act("B6", "endorse", "2026-12-20", { accountId: o.t2 }); await o.act("B6", "bounce", "2026-12-21");
  o.ops = [];
}
async function oku(o, gun) {
  const out = { bakiye: {} }; for (const k of ["m", "x", "k", "t", "t2"]) out.bakiye[k] = (await o.p.oku(`accounts/${o[k]}`)).totals.balance;
  out.kasa = (await o.p.oku("cash")).totals?.balance ?? "?"; const mz = await o.p.mizan(gun); out.mizan = Object.fromEntries(Object.entries(mz).filter(([k, v]) => /^[1-5]/.test(k) && v));
  const pl = await o.p.oku(`plans/${o.kart}`); out.kart = [pl.totals.total, pl.totals.paid, pl.totals.remaining, pl.totals.ownPaid, pl.totals.ownRemaining, ...pl.items.map(i => `${i.paid}/${i.remaining}`)];
  const lst = (await D.ok("l", D.api.get(o.adres("/api/workspace/cheques?status=all&limit=500")))).cheques; out.evrak = Object.fromEntries(lst.map(c => [c.serialNo, `${c.status}`]));
  const mt = await o.p.oku("ledger/integrity"); out.mutabakat = mt.ok ? "yeşil" : JSON.stringify(mt.checks.filter(c => !c.ok).map(c => [c.code, c.sample, c.difference])).slice(0, 500); return out;
}
async function karsi(ad, gun) {
  const a = await oku(S.devirli, gun), b = await oku(S.devirsiz, gun); const f = [];
  const gez = (x, y, yol) => { for (const k of new Set([...Object.keys(x || {}), ...Object.keys(y || {})])) { const u = x?.[k], v = y?.[k]; if (u && typeof u === "object") gez(u, v, `${yol}${k}.`); else if (u !== v && !(u === undefined && /^evrak/.test(yol))) f.push(`${yol}${k}: devirli ${u} · devirsiz ${v}`); } }; gez(a, b, "");
  const oa = S.devirli.ops.join(" | "), ob = S.devirsiz.ops.join(" | ");
  console.log(`\n== ${ad}\n   mutabakat ${a.mutabakat} / ${b.mutabakat}\n   fark: ${f.length ? f.join("\n         ") : "YOK"}\n   işlemler ${oa === ob ? "aynı: " + oa : `\n     devirli  ${oa}\n     devirsiz ${ob}`}\n   bakiye ${JSON.stringify(a.bakiye)} kart ${JSON.stringify(a.kart)}`); S.devirli.ops = []; S.devirsiz.ops = [];
}
async function devret(cutoff) { const b = { company: sirket, cutoff, option: SECENEK }; const o = await previewOf(D.api, b); if (o.state !== "done") throw Error(`ön izleme ${JSON.stringify(o.error)}`); const r = await D.api.post("/api/admin/devir/uygula", { ...b, previewId: o.id }); if (r.status !== 200) throw Error(`devir başlamadı ${r.status} ${JSON.stringify(r.data).slice(0, 900)}`); const j = await waitJob(D.api, r.data.id); console.log(`\ndevir ${cutoff} ${SECENEK}: ${j.state} ${j.state === "done" ? "" : JSON.stringify(j.nedenler || j.error).slice(0, 900)}`); if (j.state !== "done") throw Error("devir durdu"); }
const kilit = g => D.ok("kilit", D.api.put("/api/admin/period-lock", { lockedUntil: g, force: true }));
const dene = async (ad, f) => { try { await f(); } catch (e) { console.log(`\nHATA ${ad}: ${String(e.message).slice(0, 1200)}`); HATA.push(ad); } };
bagla("devirli", sirket); bagla("devirsiz", "");
try {
  await kur(S.devirli); await kur(S.devirsiz); D.gun("2026-12-31"); await karsi("31.12.2026 (devirden önce)", "2026-12-31");
  D.gun("2027-01-04"); await devret("2026-12-31");
  if (ESKI) { await D.close(); D = await dosyaAc("2027-01-04", { yer }); bagla("devirli", sirket); bagla("devirsiz", ""); }
  await kilit("2026-12-31"); await karsi("devirden sonra", "2027-01-04");
  if (!ESKI && !process.env.KISA) await dene("geri al + yeniden devir", async () => { const { job } = await geriAl(D.api, { company: sirket, code: D.srv.app.companies.get(sirket).code }); console.log(`\ngeri al: ${job.state} ${JSON.stringify(job.nedenler || "").slice(0, 400)}`); await devret("2026-12-31"); await karsi("geri al + yeniden devir", "2027-01-04"); });
  D.gun("2027-01-10");
  for (const o of [S.devirli, S.devirsiz]) {
    if (EXCEL) { await o.act("P1", "collect", "2027-01-10", { method: "cash" }); await o.act("P2", "endorse", "2027-01-10", { accountId: o.t2 }); await o.act("P2", "bounce", "2027-01-10"); await o.act("P3", "bounce", "2027-01-10"); await o.act("P5", "bounce", "2027-01-10"); await o.act("P6", "bounce", "2027-01-10"); await o.act("P6b", "bounce", "2027-01-10", { accountId: o.x }); await o.act("V1", "pay", "2027-01-10", { method: "cash" }); await o.act("V2", "pay", "2027-01-10", { method: "bank", bankAccountId: o.banka }); await o.act("E1", "bounce", "2027-01-10"); await o.act("E2", "bounce", "2027-01-10"); }
    await o.act("B1", "bounce", "2027-01-10");
  }
  await karsi("Ocak: B1 (müşteri 900 borçlanır, tedarikçi 810 alacaklı) + açılış evrakı", "2027-01-10");
  for (const o of [S.devirli, S.devirsiz]) { for (const n of ["B2", "B3", "B4"]) await o.act(n, "bounce", "2027-01-10"); await o.act("B5", "bounce", "2027-01-10"); await o.geri("B5"); await o.act("B5", "bounce", "2027-01-10"); await o.act("B7", "endorse", "2027-01-10", { accountId: o.t2 }); await o.act("B7", "bounce", "2027-01-10"); await o.act("B1", "bounce", "2027-01-10"); }
  await karsi("Ocak: taksite sayılmış, carisiz, faturaya ödeme, geri al + yeniden, yeni yılda ciro + karşılıksız", "2027-01-10");
  await dene("Devri Yenile", async () => { const is = await yenileBaslat(D.api, sirket); const son = await bitir(D.api, is); console.log(`\nyenile: ${son.state} ${son.state === "done" ? "" : JSON.stringify(son.nedenler || son).slice(0, 900)}`); await karsi("Devri Yenile sonrası", "2027-01-10"); });
  if (process.env.IKINCI) await dene("ikinci devir", async () => { D.gun("2028-01-04"); await devret("2027-12-31"); await kilit("2027-12-31"); await karsi("ikinci devirden sonra", "2028-01-04"); for (const o of [S.devirli, S.devirsiz]) { if (EXCEL) { await o.act("P10", "bounce", "2028-01-04"); await o.act("P11", "bounce", "2028-01-04"); await o.act("V4", "pay", "2028-01-04", { method: "cash" }); } await o.act("B8", "bounce", "2028-01-04"); } await karsi("2028: açılış evrakı ve iki yıl önce ciro edilen", "2028-01-04"); });
} catch (e) { console.log(`\nDURDU: ${String(e.stack).slice(0, 1500)}`); }
await D.close(); process.exit(0);
