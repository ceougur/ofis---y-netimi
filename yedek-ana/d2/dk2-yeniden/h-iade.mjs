// dk-d2 (h): iade + devir varyasyonları (taksitli fatura 01.12.2026, 3 × 300, Aralık tahsilatı 300). Devirli ↔ devirsiz (devirsizde Dönem Kilidi 31.12).
//   iki : aynı faturaya İKİ iade (02.01 ve 03.01.2027, birer adet)
//   k1  : iade 01.01.2027 (devir açılış günü)
//   asan: Aralık tahsilatı 600 + 03.01 iadesi 2 adet (600) — kalanı aşan iade
//   sonra: iade devirden SONRA (04.01.2027) — devirsizde kilitten sonra
// Sonra her kartta 04.01 tahsilatı 100 → 150 düzenlenir. Okunan: kart, cari bakiye, tek borç sırası, Açık Faturalar, Yaşlandırma, Mutabakat.
import path from "node:path";
import { pathToFileURL } from "node:url";
const ROOT = process.env.ROOT;
const imp = p => import(pathToFileURL(path.join(ROOT, p)).href);
const { boot, must } = await imp("test/banka-210-ortak.mjs");
const { NOW, restart, takas } = await imp("test/fixtures/devir-d4b2-ortak.mjs");
const out = { ROOT, TZ: process.env.TZ || "" };
const servers = [];
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const KEYS = ["iki", "k1", "asan", "sonra"];
const res = r => ({ status: r.status, hata: r.error || r.code || "" });
async function kur(api) {
  const ids = {};
  for (const key of KEYS) {
    const C = (await must(key, api.post("/api/workspace/accounts", { name: `İade ${key} Carisi`, type: "customer", registeredOn: "2026-10-01" }))).id;
    const f = await must(`fatura ${key}`, api.post("/api/workspace/invoices", { kind: "sale", accountId: C, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true }));
    const P = f.planId || f.plan?.id;
    const line = f.lines?.[0]?.id || (await must("fatura", api.get(`/api/workspace/invoices/${f.id}`))).lines[0].id;
    await must(`tahsilat ${key}`, api.post(`/api/workspace/plans/${P}/entries`, { kind: "in", amount: key === "asan" ? "600" : "300", method: "cash", date: "2026-12-10", cashForce: true }));
    ids[key] = { C, F: f.id, P, line, iade: [] };
  }
  const iade = async (key, day, qty, client = api) => {
    const r = await client.post("/api/workspace/invoices", { kind: "sale_return", accountId: ids[key].C, originalId: ids[key].F, issueDate: day, lines: [{ originLineId: ids[key].line, qty }], payment: {}, force: true });
    ids[key].iade.push(`${day}x${qty}:${r.status}${r.status === 200 ? "" : ` ${r.error || r.code}`}`);
  };
  await iade("k1", "2027-01-01", 1);
  await iade("iki", "2027-01-02", 1);
  await iade("iki", "2027-01-03", 1);
  await iade("asan", "2027-01-03", 2);
  return { ids, iade };
}
async function duzenle(api, ids) {
  const r = {};
  for (const key of KEYS) {
    const a = await api.post(`/api/workspace/plans/${ids[key].P}/entries`, { kind: "in", amount: "100", method: "cash", date: "2027-01-04", cashForce: true });
    const id = a.data?.entryId;
    const b = id ? await api.put(`/api/workspace/plans/${ids[key].P}/entries/${id}`, { kind: "in", amount: "150", method: "cash", date: "2027-01-04", note: "düzenlendi", cashForce: true }) : { status: "-" };
    r[key] = `${a.status}/${b.status}${a.status !== 200 ? ` ${a.error || a.code}` : ""}${b.status !== 200 && b.status !== "-" ? ` ${b.error || b.code}` : ""}`;
  }
  return r;
}
async function oku(side, ids) {
  const store = side.app.store;
  const o = {};
  for (const key of KEYS) {
    const acc = await must(`cari ${key}`, side.api.get(`/api/workspace/accounts/${ids[key].C}`));
    const t = (acc.data ?? acc).totals || {};
    o[key] = {
      toplam: store.get("SELECT total FROM plans WHERE id = ?", ids[key].P)?.total,
      kalemler: store.all("SELECT due_date AS d, amount AS a FROM plan_items WHERE plan_id = ? ORDER BY due_date, seq", ids[key].P).map(row => `${row.d}:${row.a}`),
      bakiye: t.balance, planRemaining: t.planRemaining, overdue: t.overdue, overdueDebt: t.overdueDebt,
    };
  }
  const af = await must("Açık Faturalar", side.api.get("/api/workspace/report-center/acik-faturalar"));
  const yas = await must("Alacak Yaşlandırma", side.api.get("/api/workspace/report-center/alacak-yaslandirma"));
  o.acikFaturalar = { satir: (af.rows || []).length, ozet: af.summary };
  o.yaslandirma = yas.summary;
  return o;
}
const kirmizi = async api => ((await must("Mutabakat", api.get("/api/workspace/ledger/integrity"))).checks || []).filter(c => !c.ok).map(c => `${c.code}:${c.count ?? ""}`);
try {
  // devirsiz
  const a = await boot({ now: NOW });
  servers.push(a.server);
  const A = await kur(a.api);
  out.lock = res(await a.api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
  await A.iade("sonra", "2027-01-04", 1);
  out.devirsizIade = Object.fromEntries(KEYS.map(k => [k, A.ids[k].iade]));
  out.devirsizDuzenle = await duzenle(a.api, A.ids);
  out.devirsiz = await oku({ app: a.server.app, api: a.api }, A.ids);
  out.devirsizKirmizi = await kirmizi(a.api);
  // devirli
  let b = await boot({ now: NOW });
  servers.push(b.server);
  const B = await kur(b.api);
  const { job } = await takas(b.api);
  out.devir = job.state;
  out.devirNeden = (job.nedenler || []).map(n => `${n.kod}: ${n.neOldu || ""}`.slice(0, 400));
  if (job.state === "done") {
    b = await restart(b, { now: NOW });
    servers.push(b.server);
    out.devirSonrasiKirmizi = await kirmizi(b.api);
    await B.iade("sonra", "2027-01-04", 1, b.api);
    out.devirliIade = Object.fromEntries(KEYS.map(k => [k, B.ids[k].iade]));
    out.devirliDuzenle = await duzenle(b.api, B.ids);
    out.devirli = await oku({ app: b.server.app, api: b.api }, B.ids);
    out.devirliKirmizi = await kirmizi(b.api);
    out.esit = Object.fromEntries([...KEYS, "acikFaturalar", "yaslandirma"].map(k => [k, JSON.stringify(out.devirli[k]) === JSON.stringify(out.devirsiz[k])]));
  }
} catch (error) {
  out.hata = String(error?.stack || error).slice(0, 1500);
} finally {
  for (const s of servers.reverse()) await s.app.close().catch(() => {});
}
console.log(JSON.stringify(out, null, 1));
process.exit(0);
