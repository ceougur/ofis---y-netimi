// dk-ud4586 — (g) para / defter: Cari Mizanı, Hesap Mizanı, KDV Özeti, Yevmiye: B2 / K2 kurgusunda raporlar, vadeler, fatura kartı (Kapatanlar). ROOT=<kod> DEVIRLI=1 (devirli kopyada da) node prob-okuyan.mjs
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const ROOT = process.env.ROOT;
const { boot } = await import(`${ROOT}/test/banka-210-ortak.mjs`);
const { K: KESIM } = await import(`${ROOT}/test/fixtures/devir-d4b1-ortak.mjs`);
const { devirliKur } = await import(`${ROOT}/test/fixtures/devir-d4a-yeni-yil.mjs`);
const { removeTestDir } = await import(`${ROOT}/test/helpers.mjs`);
const NOW = { time: "2027-01-15T10:00:00+03:00", fixed: true };
const CARI = "Okuyan Sonda";
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const bekle = (ms = 15) => new Promise(r => setTimeout(r, ms));
const ok = async (label, p) => { const res = await p; if (!(res.status >= 200 && res.status < 300)) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`); return res.data; };
const lockTo = async (api, day) => { await bekle(); await ok(`kilit ${day}`, api.put("/api/admin/period-lock", { lockedUntil: day, force: true })); await bekle(); };
async function kur(api) {
  const ids = {};
  ids.C = (await ok("cari", api.post("/api/workspace/accounts", { name: CARI, type: "customer", registeredOn: "2026-10-01" }))).id;
  ids.D = (await ok("D", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.C, issueDate: "2026-11-01", lines: [{ name: "Eski Hizmet", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 0 }], payment: pay, force: true, cashForce: true }))).id;
  const f = await ok("F", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.C, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true }));
  ids.F = f.id; ids.P = f.planId || f.plan?.id; ids.line = f.lines?.[0]?.id || (await ok("F", api.get(`/api/workspace/invoices/${ids.F}`))).lines[0].id;
  await ok("kart tahsilatı", api.post(`/api/workspace/plans/${ids.P}/entries`, { kind: "in", amount: "300", method: "cash", date: "2026-12-10", cashForce: true }));
  return ids;
}
async function iade(side, ids, qty, devirli) {
  let originalId = ids.F;
  if (devirli) originalId = `arsiv:${KESIM.slice(0, 4)}:${ids.F}`;
  return (await ok("iade", side.api.post("/api/workspace/invoices", { kind: "sale_return", originalId, issueDate: "2027-01-10", lines: [{ originLineId: ids.line, qty }], payment: {}, force: true, cashForce: true }))).id;
}
const rows = async (api, id, q = "") => {
  const r = await api.get(`/api/workspace/report-center/${id}?from=2020-01-01&to=2030-12-31${q}`);
  if (r.status !== 200) return `durum ${r.status}`;
  const cols = (r.data.columns || r.data.headers || []).map(c => String(c?.label ?? c?.title ?? c));
  return { cols: cols.join("|"), rows: (r.data.rows || []).filter(x => x.some(v => String(v).includes(CARI) || String(v).includes("Hizmet"))).map(x => x.join("|")) };
};
async function oku(side, ids, R) {
  const out = {};
  for (const id of ["mizan", "hesap-mizani", "kdv-ozeti", "yevmiye"]) {
    const r = await side.api.get(`/api/workspace/report-center/${id}?from=2020-01-01&to=2030-12-31`);
    if (r.status !== 200) { out[id] = `durum ${r.status}`; continue; }
    const rows = (r.data.rows || []).map(x => x.join("|"));
    out[id] = id === "yevmiye" ? { n: rows.length, toplam: JSON.stringify(r.data.total || r.data.totals || r.data.footer || null) } : { rows, toplam: JSON.stringify(r.data.total || r.data.totals || r.data.footer || null) };
  }
  const acc = await ok("cari", side.api.get(`/api/workspace/accounts/${ids.C}`));
  out.bakiye = acc.totals?.balance ?? JSON.stringify(acc.totals).slice(0, 200);
  return out;
}
for (const [name, qty] of [["B2", 3], ["K2", 1]]) {
  const side = await boot({ now: NOW });
  let dv = null;
  try {
    const ids = await kur(side.api);
    await side.api.post("/api/workspace/tax/vat-offset", { month: "2026-12" });
    if (process.env.DEVIRLI) { dv = await devirliKur(side, { K: KESIM, now: NOW }); await bekle(); }
    await lockTo(side.api, KESIM);
    const Rs = await iade(side, ids, qty, false);
    const out = { devirsiz: await oku(side, ids, Rs) };
    if (dv) { const Rd = await iade(dv, ids, qty, true); out.devirli = await oku(dv, ids, Rd); }
    console.log(`${name}\t${JSON.stringify(out)}`);
  } catch (e) { console.log(`${name}\tHATA ${String(e.message).slice(0, 300)}`); }
  finally { await side.server.close().catch(() => {}); if (dv) { await dv.server.close().catch(() => {}); removeTestDir(dv.root); } }
}
