// Devirden sonra evrak işlemleri: devirli dosya ↔ devirsiz ikizi. Kullanım: node evrak-matris.mjs <program kökü> [hücre öneki,…]
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
import { mkdtempSync, rmSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const KOK = process.argv[2], SEC = process.argv[3]?.split(",");
const { startTestServer, ADMIN_PASSWORD } = await import(pathToFileURL(path.join(KOK, "test/helpers.mjs")).href);
async function kos(devirli, hucreler) {
  const kok = mkdtempSync(path.join(process.env.TMPDIR || "/tmp", "em-"));
  const dirs = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups") };
  let srv = await startTestServer({ ...dirs, now: { time: "2026-11-02", fixed: true } });
  let cl = srv.client(); await cl.login("admin", ADMIN_PASSWORD);
  const is = async (m, url, body) => { const r = m === "get" ? await cl.get(url) : await cl[m](url, body); return { s: r.status, d: r.data?.data ?? r.data }; };
  const ok = async (m, url, body) => { const r = await is(m, url, body); if (r.s >= 300) throw new Error(`${m} ${url} ${r.s} ${JSON.stringify(r.d).slice(0, 300)}`); return r.d; };
  const A = "/api/workspace/accounts", C = "/api/workspace/cheques", ek = { similarOk: true, force: true, cashForce: true };
  const cari = async (name, type = "customer") => (await ok("post", A, { name, type, ...ek })).id;
  const banka = (await ok("post", "/api/workspace/bank/accounts", { bankName: "Ziraat Bankası", name: "B1", kind: "demand", currency: "TRY", opening: { date: "2026-11-01", amount: "0", confirmed: true } }));
  const bid = banka.id || banka.account?.id;
  await ok("put", `/api/workspace/bank/accounts/${bid}`, { usePos: true, useCheque: true, useNote: true, negativePolicy: "off" });
  const x = {};
  const cek = async (b) => { const r = await ok("post", C, { direction: "in", instrument: "cheque", issueDate: "2026-11-05", dueDate: "2027-01-10", bank: "Akbank", drawer: "K", serialNo: `S${Math.random().toString(36).slice(2, 8)}`, ...ek, ...b }); return r.id || r.cheque?.id; };
  const kart = (accountId, name) => ok("post", "/api/workspace/plans", { accountId, name, total: "3000", registeredOn: "2026-11-05", mode: "auto", count: 3, firstDue: "2026-12-01", coversBalance: true });
  const act = (id, b) => is("post", `${C}/${id}/actions`, { ...ek, ...b });
  const H = {
    portfoy: { kur: async h => { h.c = await cari("P1"); await ok("post", `${A}/${h.c}/entries`, { kind: "debt", amount: "5000", date: "2026-11-02", dueDate: "2026-12-01" }); h.k = await cek({ accountId: h.c, amount: "1000" }); }, son: h => act(h.k, { action: "bounce", date: "2028-01-12" }) },
    ciro: { kur: async h => { h.c = await cari("P2"); h.t = await cari("T2", "supplier"); await ok("post", `${A}/${h.c}/entries`, { kind: "debt", amount: "5000", date: "2026-11-02", dueDate: "2026-12-01" }); await ok("post", `${A}/${h.t}/entries`, { kind: "credit", amount: "5000", date: "2026-11-02", dueDate: "2026-12-01" }); h.k = await cek({ accountId: h.c, amount: "1000" }); const r = await act(h.k, { action: "endorse", date: "2026-11-20", accountId: h.t }); if (r.s !== 200) throw new Error(JSON.stringify(r.d)); }, son: h => act(h.k, { action: "bounce", date: "2028-01-12" }) },
    taksit: { kur: async h => { h.c = await cari("P3"); await ok("post", `${A}/${h.c}/entries`, { kind: "debt", amount: "3000", date: "2026-11-02" }); const p = await kart(h.c, "P3"); h.p = p.id || p.plan?.id; h.k = await cek({ accountId: h.c, planId: h.p, amount: "1000" }); }, son: h => act(h.k, { action: "bounce", date: "2028-01-12" }) },
    taksitciro: { kur: async h => { h.c = await cari("P4"); h.t = await cari("T4", "supplier"); await ok("post", `${A}/${h.t}/entries`, { kind: "credit", amount: "5000", date: "2026-11-02", dueDate: "2026-12-01" }); await ok("post", `${A}/${h.c}/entries`, { kind: "debt", amount: "3000", date: "2026-11-02" }); const p = await kart(h.c, "P4"); h.p = p.id || p.plan?.id; h.k = await cek({ accountId: h.c, planId: h.p, amount: "1000" }); srv.clock.set("2026-11-20"); const r = await act(h.k, { action: "endorse", date: "2026-11-20", accountId: h.t }); if (r.s !== 200) throw new Error(JSON.stringify(r.d)); }, son: h => act(h.k, { action: "bounce", date: "2028-01-12" }) },
    fatura: { kur: async h => { h.c = await cari("P5"); const f = await ok("post", "/api/workspace/invoices", { kind: "sale", accountId: h.c, issueDate: "2026-11-02", lines: [{ name: "Hizmet", qty: 1, unitPrice: "2000", vatRate: 0, exemptionCode: "351" }], force: true }); h.k = await cek({ accountId: h.c, invoiceId: f.id, amount: "1000" }); }, son: h => act(h.k, { action: "bounce", date: "2028-01-12" }) },
    bankada: { kur: async h => { h.c = await cari("P6"); await ok("post", `${A}/${h.c}/entries`, { kind: "debt", amount: "5000", date: "2026-11-02", dueDate: "2026-12-01" }); h.k = await cek({ accountId: h.c, amount: "1000" }); const r = await act(h.k, { action: "bank-deposit", date: "2026-12-20", bankAccountId: bid }); if (r.s !== 200) throw new Error(JSON.stringify(r.d)); }, son: h => act(h.k, { action: "bounce", date: "2028-01-12" }) },
    carisiz: { kur: async h => { h.k = await cek({ amount: "1000" }); }, son: h => act(h.k, { action: "bounce", date: "2028-01-12" }) },
    carisizciro: { kur: async h => { h.t = await cari("T8", "supplier"); await ok("post", `${A}/${h.t}/entries`, { kind: "credit", amount: "5000", date: "2026-11-02", dueDate: "2026-12-01" }); h.k = await cek({ amount: "1000" }); const r = await act(h.k, { action: "endorse", date: "2026-11-20", accountId: h.t }); if (r.s !== 200) throw new Error(JSON.stringify(r.d)); }, son: h => act(h.k, { action: "bounce", date: "2028-01-12" }) },
    ciroyeni: { kur: async h => { h.c = await cari("P9"); h.t = await cari("T9", "supplier"); await ok("post", `${A}/${h.c}/entries`, { kind: "debt", amount: "5000", date: "2026-11-02", dueDate: "2026-12-01" }); await ok("post", `${A}/${h.t}/entries`, { kind: "credit", amount: "5000", date: "2026-11-02", dueDate: "2026-12-01" }); h.k = await cek({ accountId: h.c, amount: "1000" }); }, son: async h => { const r = await act(h.k, { action: "endorse", date: "2028-01-06", accountId: h.t }); return r.s === 200 ? act(h.k, { action: "bounce", date: "2028-01-12" }) : r; } },
    verilen: { kur: async h => { h.t = await cari("T10", "supplier"); await ok("post", `${A}/${h.t}/entries`, { kind: "credit", amount: "5000", date: "2026-11-02", dueDate: "2026-12-01" }); const r = await ok("post", C, { direction: "out", instrument: "cheque", issueDate: "2026-11-05", dueDate: "2027-01-10", serialNo: "V1", accountId: h.t, amount: "1000", bankAccountId: bid, ...ek }); h.k = r.id || r.cheque?.id; }, son: h => act(h.k, { action: "pay", date: "2028-01-12", method: "bank", bankAccountId: bid }) },
    excel: { kur: async h => { h.c = await cari("Excel Müşterisi"); await ok("post", `${C}/import`, { matrix: [["Yön", "Tür", "Seri No", "Banka", "Keşideci", "Tutar", "Vade", "Tarih"], ["Alınan", "Çek", "X-1", "Akbank", "Excel Müşterisi", "3.000,00", "10.01.2027", "05.11.2026"]], headerAt: 0, roles: { 0: "direction", 1: "instrument", 2: "serial", 3: "bank", 4: "drawer", 5: "amount", 6: "due", 7: "issue" }, fileName: "a.xlsx", post: false, direction: "in" }); h.k = ((await ok("get", `${C}?status=all&limit=500`)).cheques || []).find(z => z.serialNo === "X-1").id; }, son: h => act(h.k, { action: "bounce", date: "2028-01-12" }) },
    excelverilen: { kur: async h => { h.t = await cari("Excel Tedarikçisi", "supplier"); await ok("post", `${C}/import`, { matrix: [["Yön", "Tür", "Seri No", "Banka", "Keşideci", "Tutar", "Vade", "Tarih"], ["Verilen", "Çek", "X-2", "Akbank", "Excel Tedarikçisi", "2.000,00", "10.01.2027", "05.11.2026"]], headerAt: 0, roles: { 0: "direction", 1: "instrument", 2: "serial", 3: "bank", 4: "drawer", 5: "amount", 6: "due", 7: "issue" }, fileName: "b.xlsx", post: false, direction: "out" }); h.k = ((await ok("get", `${C}?status=all&limit=500`)).cheques || []).find(z => z.serialNo === "X-2").id; }, son: h => act(h.k, { action: "pay", date: "2028-01-12", method: "bank", bankAccountId: bid }) },
  };
  const out = {};
  try {
    for (const ad of hucreler) { srv.clock.set("2026-11-05"); x[ad] = {}; try { srv.clock.set(/^taksit/.test(ad) ? "2026-11-05" : "2026-12-28"); await H[ad].kur(x[ad]); } catch (e) { out[ad] = "KURULAMADI " + e.message.slice(0, 300); } }
    if (devirli) {
      srv.clock.set("2027-01-04");
      const p = await ok("post", "/api/admin/devir/preview", { company: "sirket-001", cutoff: "2026-12-31", option: "borc-alacak" });
      let j; for (let i = 0; i < 1500; i += 1) { j = await ok("get", `/api/admin/devir/preview/${p.id}`); if (j.state !== "running") break; await new Promise(r => setTimeout(r, 25)); }
      const u = await is("post", "/api/admin/devir/uygula", { company: "sirket-001", cutoff: "2026-12-31", option: "borc-alacak", previewId: p.id });
      if (u.s !== 200) return { HEPSI: "DEVİR BAŞLAMADI " + JSON.stringify(u.d).slice(0, 300) };
      for (let i = 0; i < 2400; i += 1) { j = await ok("get", `/api/admin/devir/uygula/${u.d.id}`); if (j.state !== "running") break; await new Promise(r => setTimeout(r, 25)); }
      if (j.state !== "done") return { HEPSI: `DEVİR ${j.state}: ` + (j.nedenler || []).map(n => String(n.metin).slice(150, 520)).join(" | ") };
      await srv.app.close(); srv = await startTestServer({ ...dirs, now: { time: "2028-01-04", fixed: true } }); cl = srv.client(); await cl.login("admin", ADMIN_PASSWORD);
      const p2 = await ok("post", "/api/admin/devir/preview", { company: "sirket-001", cutoff: "2027-12-31", option: "borc-alacak" });
      for (let i = 0; i < 1500; i += 1) { j = await ok("get", `/api/admin/devir/preview/${p2.id}`); if (j.state !== "running") break; await new Promise(r => setTimeout(r, 25)); }
      const u2 = await is("post", "/api/admin/devir/uygula", { company: "sirket-001", cutoff: "2027-12-31", option: "borc-alacak", previewId: p2.id });
      if (u2.s !== 200) return { HEPSI: "2. DEVİR BAŞLAMADI " + JSON.stringify(u2.d).slice(0, 400) };
      for (let i = 0; i < 2400; i += 1) { j = await ok("get", `/api/admin/devir/uygula/${u2.d.id}`); if (j.state !== "running") break; await new Promise(r => setTimeout(r, 25)); }
      if (j.state !== "done") return { HEPSI: `2. DEVİR ${j.state}: ` + (j.nedenler || []).map(n => String(n.metin).slice(0, 420)).join(" | ") };
      await srv.app.close(); srv = await startTestServer({ ...dirs, now: { time: "2028-01-12", fixed: true } }); cl = srv.client(); await cl.login("admin", ADMIN_PASSWORD);
    }
    if (!devirli) { srv.clock.set("2028-01-04"); await ok("put", "/api/admin/period-lock", { lockedUntil: "2027-12-31", force: true }); for (let i = 0; i < 300; i += 1) { const f = (await ok("get", "/api/workspace/ledger/lock")).freeze || {}; if (!f.pending && !f.active && !f.running) break; await new Promise(r => setTimeout(r, 25)); } }
    srv.clock.set("2028-01-12");
    const mt0 = (await ok("get", "/api/workspace/ledger/integrity")).ok;
    for (const ad of hucreler) {
      const h = x[ad]; if (out[ad]) continue;
      const ana = async () => Object.fromEntries(((await ok("get", "/api/workspace/ledger?to=2028-01-31")).trial?.accounts || []).filter(a => /^(100|101|102|103|120|320)$/.test(a.code)).map(a => [a.code, a.balance]));
      const once = await ana();
      if (process.env.AYRINTI && h.p) { const k = await ok("get", `/api/workspace/plans/${h.p}`); const a = await ok("get", `${A}/${h.c}`); console.log(devirli ? "DEVİRLİ" : "devirsiz", ad, "ÖNCE kart", JSON.stringify(k.totals), JSON.stringify((k.items || []).map(i => [i.dueDate, i.amount, i.remaining])), "cari", a.totals.balance, a.totals.overdueDebt); }
      const r = await H[ad].son(h);
      const son = await ana();
      if (process.env.AYRINTI && h.p) { const k = await ok("get", `/api/workspace/plans/${h.p}`); const a = await ok("get", `${A}/${h.c}`); console.log(devirli ? "DEVİRLİ" : "devirsiz", ad, "SONRA kart", JSON.stringify(k.totals), JSON.stringify((k.items || []).map(i => [i.dueDate, i.amount, i.remaining])), "cari", a.totals.balance, a.totals.overdueDebt, JSON.stringify((a.ledger || []).map(l => [l.date, l.label, l.debit, l.credit, l.remaining]))); }
      const hes = async id => { if (!id) return null; const a = await ok("get", `${A}/${id}`); return [a.totals.balance, a.totals.overdueDebt ?? null, (a.plans || []).map(p => `${p.status} kalan ${p.totals?.remaining} geciken ${p.totals?.overdueCount}`).join(";")]; };
      out[ad] = JSON.stringify({ yanit: r.s, ...(r.s >= 300 ? { ileti: String(r.d?.error || r.d?.message).slice(0, 170) } : {}), cari: await hes(h.c), tedarikci: await hes(h.t), defter: Object.fromEntries(["100", "101", "102", "103", "120", "320"].map(k => [k, Math.round(((son[k] || 0) - (once[k] || 0)) * 100) / 100]).filter(([, v]) => v)) });
    }
    out["Mutabakat önce / sonra"] = `${mt0} / ${(await ok("get", "/api/workspace/ledger/integrity")).ok}`;
    return out;
  } finally { await srv.app.close(); rmSync(kok, { recursive: true, force: true }); }
}
const HEPSI = ["portfoy", "ciro", "taksit", "taksitciro", "fatura", "bankada", "carisiz", "carisizciro", "ciroyeni", "verilen", "excel", "excelverilen"].filter(a => !SEC || SEC.includes(a));
const [a, b] = [await kos(false, HEPSI), await kos(true, HEPSI)];
if (b.HEPSI) console.log("!!", b.HEPSI);
for (const k of Object.keys(a)) console.log(a[k] === b[k] ? "AYNI  " : "FARKLI", k, "\n   devirsiz", a[k], a[k] === b[k] ? "" : `\n   DEVİRLİ  ${b[k]}`);
