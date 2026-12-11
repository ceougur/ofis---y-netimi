// dk-ud4586 — okuyan yollar (c): B2 / K2 kurgusunda raporlar, vadeler, fatura kartı (Kapatanlar). ROOT=<kod> DEVIRLI=1 (devirli kopyada da) node prob-okuyan.mjs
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
  for (const id of ["cari-listesi", "acik-faturalar", "taksit-kartlari", "taksit-vadeleri", "geciken-taksitler", "grup-tahsilat-gecikme"]) out[id] = await rows(side.api, id);
  out["cari-ekstre"] = await rows(side.api, "cari-ekstre", `&account=${ids.C}`);
  const inv = await side.api.get(`/api/workspace/invoices/${R}`);
  out.iadeKarti = inv.status === 200 ? JSON.stringify({ open: inv.data.open, closers: inv.data.closers || inv.data.closedBy || inv.data.settlement || null }).slice(0, 900) : `durum ${inv.status}`;
  const f = await side.api.get(`/api/workspace/invoices/${ids.F}`);
  out.faturaKarti = f.status === 200 ? JSON.stringify({ open: f.data.open, ownOpen: f.data.ownOpen, closers: f.data.closers || null }).slice(0, 1500) : `durum ${f.status}`;
  const dues = await side.api.get(`/api/workspace/dues?from=2026-01-01&to=2028-12-31`);
  out.dues = dues.status === 200 ? JSON.stringify(dues.data).slice(0, 1200) : `durum ${dues.status}`;
  const acc = await ok("cari", side.api.get(`/api/workspace/accounts/${ids.C}`));
  out.cari = JSON.stringify({ totals: acc.totals }).slice(0, 900);
  const list = await side.api.get(`/api/workspace/accounts?search=${encodeURIComponent(CARI)}`);
  out.cariListe = list.status === 200 ? JSON.stringify((list.data.accounts || list.data.rows || list.data.items || []).filter(a => a.name === CARI)).slice(0, 900) : `durum ${list.status}`;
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
