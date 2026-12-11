// dk-son (f): KTA-IADE (c) 'ayırt edilemeyen' iade — aynı cari / gün / tutarda iki açık satıştan iade (M1) ↔ tek iade (M2, denetim) ↔ kısmen tükenmiş iade (M3: iade 120, K'de açık satış 50 → 70 açık).
// devirsiz + Dönem Kilidi 31.12 ↔ devirli (iki seçenek): Açık Faturalar satırları + özet, kart bakiye / gecikmiş, Genel Bakış, Mutabakat. Koşu: ROOT_KOD=<kök> node <bu dosya>
import path from "node:path";
import { pathToFileURL } from "node:url";
const R = process.env.ROOT_KOD || process.cwd();
const imp = rel => import(pathToFileURL(path.join(R, rel)).href);
await imp("test/fixtures/surec-saati-sabah.mjs");
const { NOW, boot, must, restart, takas } = await imp("test/fixtures/devir-d4b2-ortak.mjs");
const { removeTestDir } = await imp("test/helpers.mjs");
const tracked = [];
const open = { cash: [], cheques: [], endorse: [], rest: "open" };
const pesin = { cash: [{ amount: 240, method: "cash" }], cheques: [], endorse: [], rest: "none" };
async function veri(api) {
  const ids = {};
  await must("kasa", api.post("/api/workspace/cash/opening", { amount: "5000", date: "2026-01-01" }));
  for (const k of ["M1", "M2", "M3"]) ids[k] = (await must(k, api.post("/api/workspace/accounts", { name: `İade Ayırt ${k}`, type: "customer" }))).id;
  const sat = (acc, payment = pesin) => must("satış", api.post("/api/workspace/invoices", { kind: "sale", accountId: acc, issueDate: "2026-12-06", lines: [{ name: "Parça", qty: 2, unitPrice: 100, discountRate: 0, vatRate: 20 }], payment, force: true, cashForce: true }));
  const iade = async (orig, day = "2026-12-16") => {
    const det = await must("det", api.get(`/api/workspace/invoices/${orig.id}`));
    return must("iade", api.post("/api/workspace/invoices", { kind: "sale_return", originalId: orig.id, issueDate: day, lines: [{ originLineId: det.lines[0].id, qty: 1 }], payment: open, force: true, cashForce: true }));
  };
  const a = await sat(ids.M1); const b = await sat(ids.M1);
  await iade(a); await iade(b);
  const c = await sat(ids.M2); await iade(c);
  const d = await sat(ids.M3); await iade(d);
  await must("M3 açık satış 50", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.M3, issueDate: "2026-12-18", lines: [{ name: "Ek", qty: 1, unitPrice: 50, discountRate: 0, vatRate: 0 }], payment: { ...open, dueDate: "2026-12-20" }, force: true }));
  await must("KDV Aralık", api.post("/api/workspace/tax/vat-offset", { month: "2026-12" }));
  return ids;
}
async function oku(side, ids) {
  const api = side.api;
  const af = await must("AF", api.get("/api/workspace/report-center/acik-faturalar"));
  const kart = {};
  for (const k of Object.keys(ids)) {
    const c = await must("kart", api.get(`/api/workspace/accounts/${ids[k]}`));
    kart[k] = [Math.round(Number(c.totals?.balance) * 100), Math.round(Number(c.totals?.overdueDebt) * 100)];
  }
  const ov = await must("ov", api.get("/api/workspace/overview"));
  const integ = await must("integ", api.get("/api/workspace/ledger/integrity"));
  return { af: af.rows.map(r => [r[0], r[2], r[3], r[5], r[6]].join(" | ")).sort(), ozet: af.summary, kart, genel: [ov.invoices?.openSale, ov.invoices?.openPurchase], mut: (integ.checks || []).filter(c => c.ok === false).map(c => c.code) };
}
const out = { tz: process.env.TZ || "" };
try {
  const s = await boot({ now: NOW }); tracked.push(s);
  const ids = await veri(s.api);
  await must("kilit", s.api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
  out.devirsiz = await oku(s, ids);
  for (const option of ["borc-alacak", "sadece-bakiye"]) {
    const f = await boot({ now: NOW }); tracked.push(f);
    const ids2 = await veri(f.api);
    const { job } = await takas(f.api, { option });
    if (job.state !== "done") { out[option] = { job: JSON.stringify(job).slice(0, 600) }; continue; }
    const d = await restart(f, { now: NOW }); tracked.push(d);
    out[option] = await oku(d, ids2);
    out[`${option}:kalem`] = d.server.app.store.all("SELECT account_id AS a, kind, amount, note, due_date AS due FROM account_entries WHERE devir_run <> '' AND account_id IN (?, ?, ?) ORDER BY account_id, id", ids2.M1, ids2.M2, ids2.M3).map(r => [Object.keys(ids2).find(k => ids2[k] === r.a), r.kind, r.amount, r.note, r.due].join(" | "));
    out[`${option}:FARK`] = Object.keys(out.devirsiz).filter(k => JSON.stringify(out.devirsiz[k]) !== JSON.stringify(out[option][k]));
  }
} catch (e) {
  out.hata = String(e?.stack || e).slice(0, 1500);
} finally {
  for (const s of tracked) await s.server.app.close().catch(() => {});
  for (const s of tracked) if (s.server.root) removeTestDir(s.server.root);
}
console.log(JSON.stringify(out, null, 1));
