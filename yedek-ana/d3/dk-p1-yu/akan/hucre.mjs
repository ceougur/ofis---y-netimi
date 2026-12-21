// DAR KONTROL P1 — hücre matrisi (yorum 2, 3, 6): verilen kod ağacını (argv[2]) kendi test/guvenilirlik/surumler.mjs'iyle açar, programın API'sinden veri girer, sayıları okur.
// Kullanım: TZ=UTC node hucre.mjs <ağaç> > çıktı.json   (HUKUK_LICENSE_URL=http://127.0.0.1:9)
// Kilit zaman çizgileri ayrı uygulamalarda (kilit dosya geneli): A0 kilitsiz, A1 kilitli (kalır), A2 kilitli → kaldır, A3 kilitli → kaldır → 31.12 yeniden.
import { mkdtempSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const tree = path.resolve(process.argv[2]);
const { CURRENT, bootVersion } = await import(pathToFileURL(path.join(tree, "test/guvenilirlik/surumler.mjs")).href);
const NOW = { time: "2027-02-02T10:00:00+03:00", fixed: false };
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const bekle = () => new Promise(resolve => setTimeout(resolve, 15));
const out = { tree, cells: {} };
const must = async (label, p) => {
  const r = await p;
  if (!(r.status >= 200 && r.status < 300)) throw new Error(`${label}: ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`);
  return r.data;
};
const sale = (api, C, date, amount, inst) => must(`fatura ${date}`, api.post("/api/workspace/invoices", { kind: "sale", accountId: C, issueDate: date, lines: [{ name: "Hizmet", qty: inst ? 3 : 1, unitPrice: inst ? amount / 3 : amount, discountRate: 0, vatRate: 0 }], payment: inst ? { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } } : { ...pay }, force: true, cashForce: true }));
const lockTo = async (api, day) => { await bekle(); await must(`kilit ${day}`, api.put("/api/admin/period-lock", { lockedUntil: day, force: true })); await bekle(); };

async function setupAll(api, cells) {
  const all = [];
  for (const cell of cells) all.push({ cell, C: (await must("cari", api.post("/api/workspace/accounts", { name: `H ${cell.name}`, type: "customer", registeredOn: "2026-09-01" }))).id });
  for (const ids of all) if (ids.cell.D === "eski200") ids.D = (await sale(api, ids.C, "2026-11-01", 200)).id;
  for (const ids of all) {
    const f = await sale(api, ids.C, "2026-12-01", 900, true);
    ids.F = f.id; ids.P = f.planId || f.plan?.id;
    ids.line = f.lines?.[0]?.id || (await must("fatura", api.get(`/api/workspace/invoices/${ids.F}`))).lines[0].id;
  }
  for (const ids of all) {
    if (ids.cell.pay === "kart300") ids.E = (await must("kart tahsilatı", api.post(`/api/workspace/plans/${ids.P}/entries`, { kind: "in", amount: "300", method: "cash", date: "2026-12-10", cashForce: true }))).id;
    if (ids.cell.pay === "bagsiz300") await must("cari tahsilatı", api.post(`/api/workspace/accounts/${ids.C}/entries`, { kind: "in", amount: "300", date: "2026-12-10", method: "cash", cashForce: true, similarOk: true }));
  }
  for (const ids of all) if (ids.cell.D === "yeni1000") ids.D = (await sale(api, ids.C, "2026-12-11", 1000)).id;
  return all;
}
const iade = async (api, ids, date, qty) => (await must(`iade ${date}`, api.post("/api/workspace/invoices", { kind: "sale_return", accountId: ids.C, originalId: ids.F, issueDate: date, lines: [{ originLineId: ids.line, qty }], payment: {}, force: true, cashForce: true }))).id;
async function read(api, store, ids) {
  const plan = (await api.get(`/api/workspace/plans/${ids.P}`)).data || {};
  const t = plan.totals || plan.plan?.totals || {};
  const inv = id => api.get(`/api/workspace/invoices/${id}`).then(r => r.data || {});
  const acc = ((await api.get(`/api/workspace/accounts/${ids.C}`)).data || {}).totals || {};
  const r = {
    kartToplamDB: Number(store.get("SELECT total FROM plans WHERE id = ?", ids.P)?.total),
    kartStatus: store.get("SELECT status FROM plans WHERE id = ?", ids.P)?.status,
    kartOdenen: t.paid, kartKalan: t.remaining,
    taksit: (plan.items || []).map(i => `${i.dueDate}:${i.amount}/${i.paid ?? "-"}${i.accountPaid ? `/ap${i.accountPaid}` : ""}`).join(" "),
    F: (await inv(ids.F)).open,
    D: ids.D ? (await inv(ids.D)).open : undefined,
    iade: [],
    bakiye: acc.balance, gecikmis: acc.overdue,
  };
  for (const id of ids.R || []) { const x = await inv(id); r.iade.push(`${x.status}:${x.open}`); }
  return r;
}
async function app(name, fn) {
  const root = mkdtempSync(path.join(process.env.TMPDIR || "/tmp", "dkp1-"));
  mkdirSync(root, { recursive: true });
  const a = await bootVersion(CURRENT, { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), now: NOW, integrityScan: false });
  try { await fn(await a.login(), a.app.store); } catch (e) { out.cells[`${name}:HATA`] = String(e.stack || e).slice(0, 800); } finally { await a.close(); rmSync(root, { recursive: true, force: true }); }
}
const base = [];
for (const D of ["yok", "eski200", "yeni1000"]) for (const p of ["kart300", "bagsiz300"]) for (const q of [3, 1]) base.push({ D, pay: p, qty: q });
const nm = (c, post) => `${c.D}|${c.pay}|${c.qty === 3 ? "tam" : "kismi"}|${post}`;

// Zaman çizgisi: setup (hepsi) → [kilit 31.12] → iadeler 10.01 → post işlemleri → (kilit değişimi) → oku.
async function timeline(tag, { lock, after }) {
  await app(tag, async (api, store) => {
    const posts = ["yok", "iptal", "ikinci", "kapat"];
    const cells = [];
    for (const c of base) for (const post of posts) { if (post === "ikinci" && c.qty === 3) continue; cells.push({ ...c, post, name: `${tag}|${nm(c, post)}` }); }
    const all = await setupAll(api, cells);
    if (lock) await lockTo(api, "2026-12-31");
    for (const ids of all) ids.R = [await iade(api, ids, "2027-01-10", ids.cell.qty)];
    for (const ids of all) {
      const post = ids.cell.post;
      if (post === "ikinci") ids.R.push(await iade(api, ids, "2027-01-15", 1));
      if (post === "iptal") await must("iptal", api.post(`/api/workspace/invoices/${ids.R[0]}/cancel`, { reason: "deneme" }));
    }
    for (const step of after) await lockTo(api, step);
    for (const ids of all) {
      if (ids.cell.post === "kapat") {
        const plan = (await api.get(`/api/workspace/plans/${ids.P}`)).data;
        const k = await api.put(`/api/workspace/plans/${ids.P}`, { ...(plan.plan || plan), status: "closed" });
        const n0 = store.get("SELECT COUNT(*) AS n FROM plan_entries WHERE plan_id = ?", ids.P).n;
        const y = await api.post(`/api/workspace/plans/${ids.P}/entries`, { kind: "in", amount: "50", method: "cash", date: "2027-01-20", cashForce: true });
        const n1 = store.get("SELECT COUNT(*) AS n FROM plan_entries WHERE plan_id = ?", ids.P).n;
        let edit = null, del = null;
        if (ids.E) {
          const e1 = await api.put(`/api/workspace/plans/${ids.P}/entries/${ids.E}`, { kind: "in", amount: "250", method: "cash", date: "2026-12-10", cashForce: true });
          edit = `${e1.status} ${JSON.stringify(e1.data).slice(0, 160)} amountDB=${store.get("SELECT amount FROM plan_entries WHERE id = ?", ids.E)?.amount}`;
          const d1 = await api.del(`/api/workspace/plans/${ids.P}/entries/${ids.E}`);
          del = `${d1.status} ${JSON.stringify(d1.data).slice(0, 160)} rowDB=${store.get("SELECT COUNT(*) AS n FROM plan_entries WHERE id = ?", ids.E)?.n}`;
        }
        ids.kapat = { kapat: k.status, yeni: `${y.status} ${y.data?.code || ""} ${String(y.data?.error || "").slice(0, 200)}`, kayit: `${n0}->${n1}`, edit, del };
      }
    }
    for (const ids of all) out.cells[ids.cell.name] = { ...(await read(api, store, ids)), ...(ids.kapat ? { kapat: ids.kapat } : {}) };
  });
}
await timeline("A0-kilitsiz", { lock: false, after: [] });
await timeline("A1-kilitli", { lock: true, after: [] });
await timeline("A2-kilit-kalk", { lock: true, after: [""] });
await timeline("A3-kilit-kalk-kon", { lock: true, after: ["", "2026-12-31"] });
process.stdout.write(JSON.stringify(out, null, 1));
