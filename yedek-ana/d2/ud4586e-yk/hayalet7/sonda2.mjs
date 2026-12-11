// dk-ud4586e sonda 2 — (d) K8 devirli dosyada: arşivdeki taksitli faturaya devirden sonra yazılan (işaretli) iade; kartın KENDİ hesabı devirli = devirsiz mi.
// Kurgu test/ud4586c-devirli-iade-252.test.mjs'ten (kur / iadeYaz / devirliKur / mahsup) uyarlandı; veri B3: D 01.11 1.000, F 01.12 900 = 3 × 300 (01.02 / 01.03 / 01.04.2027), kart tahsilatı YOK,
// devir K 31.12.2026 (devirsizde Dönem Kilidi K), 10.01.2027 F'ye 1 adet iade. Bugün 15.03.2027 (sahte, sabit). Sonra 12.01 kart tahsilatı sırayla 700 / 600 / 100.
// Kullanım: ROOT=<kod ağacı> TZ=... TMPDIR=... node sonda2.mjs
import path from "node:path";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const ROOT = process.env.ROOT;
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
const { boot } = await imp("test/banka-210-ortak.mjs");
const { K: KESIM } = await imp("test/fixtures/devir-d4b1-ortak.mjs");
const { devirliKur } = await imp("test/fixtures/devir-d4a-yeni-yil.mjs");
const { removeTestDir } = await imp("test/helpers.mjs");
const NOW = { time: process.env.SONDA_NOW || "2027-03-15T10:00:00+03:00", fixed: true };
const kurus = value => Math.round((Number(value) || 0) * 100);
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const bekle = () => new Promise(resolve => setTimeout(resolve, 15));
const okOf = async (label, promise) => {
  const r = await promise;
  if (!(r.status >= 200 && r.status < 300)) throw new Error(`${label}: ${r.status} ${JSON.stringify(r.data).slice(0, 400)}`);
  return r.data;
};
const log = (side, step, data) => console.log(JSON.stringify({ side, step, ...data }));
async function kur(api) {
  const ids = {};
  ids.C = (await okOf("cari", api.post("/api/workspace/accounts", { name: "Devirli K8", type: "customer", registeredOn: "2026-10-01" }))).id;
  ids.D = (await okOf("D", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.C, issueDate: "2026-11-01", lines: [{ name: "Eski Hizmet", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 0 }], payment: pay, force: true, cashForce: true }))).id;
  const f = await okOf("F", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.C, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true }));
  ids.F = f.id;
  ids.P = f.planId || f.plan?.id;
  ids.line = f.lines?.[0]?.id || (await okOf("fatura", api.get(`/api/workspace/invoices/${ids.F}`))).lines[0].id;
  return ids;
}
async function iadeYaz(side, ids, devirli) {
  let originalId = ids.F;
  if (devirli) {
    const list = await okOf("iade arama", side.api.get(`/api/workspace/invoices/returnable?side=sale&account=${ids.C}`));
    const hit = (list.invoices || []).find(row => row.id === `arsiv:${KESIM.slice(0, 4)}:${ids.F}`);
    if (!hit) throw new Error("arşiv faturası iade aramasında yok");
    originalId = hit.id;
  }
  return (await okOf("iade", side.api.post("/api/workspace/invoices", { kind: "sale_return", originalId, issueDate: "2027-01-10", lines: [{ originLineId: ids.line, qty: 1 }], payment: {}, force: true, cashForce: true }))).id;
}
async function oku(side, ids, R) {
  const plan = await okOf("kart", side.api.get(`/api/workspace/plans/${ids.P}`));
  const totals = plan.totals || plan.plan?.totals || {};
  const items = plan.items || plan.plan?.items || [];
  const acc = (await okOf("cari", side.api.get(`/api/workspace/accounts/${ids.C}`))).totals;
  const row = side.store.get("SELECT original_id AS o, json_extract(payment_json, '$.lockAwareReturn') AS m FROM invoices WHERE id = ?", R);
  return {
    taksit: side.store.all("SELECT due_date AS d, amount FROM plan_items WHERE plan_id = ? ORDER BY due_date, seq", ids.P).map(r => `${r.d}:${kurus(r.amount)}`).join(" "),
    kart: [kurus(totals.total), kurus(totals.paid), kurus(totals.remaining)],
    acik: items.filter(item => kurus(item.remaining) > 0).map(item => `${item.dueDate}:${kurus(item.remaining)}`).join(" "),
    ownRem: items.map(item => kurus(item.ownRemaining)).join("/"), ownTot: kurus(totals.ownRemaining), extra: kurus(totals.extra),
    ownNext: plan.ownNext ? `${plan.ownNext.dueDate}:${kurus(plan.ownNext.remaining ?? plan.ownNext.amount)}` : null,
    bakiye: kurus(acc.balance), gecikmis: kurus(acc.overdueDebt), bag: row?.o ?? null, isaret: row?.m ?? null,
  };
}
const side = await boot({ now: NOW });
let dv = null;
try {
  const ids = await kur(side.api);
  const mahsup = await side.api.post("/api/workspace/tax/vat-offset", { month: "2026-12" });
  log("-", "mahsup", { status: mahsup.status, code: mahsup.data?.code || null });
  dv = await devirliKur(side, { K: KESIM, now: NOW });
  await bekle();
  await okOf("kilit K", side.api.put("/api/admin/period-lock", { lockedUntil: KESIM, force: true }));
  await bekle();
  const R = { devirsiz: await iadeYaz(side, ids, false), devirli: await iadeYaz(dv, ids, true) };
  for (const [name, s] of [["devirsiz", side], ["devirli", dv]]) {
    log(name, "iade", await oku(s, ids, R[name]));
    for (const amount of [700, 600, 100]) {
      const r = await s.api.post(`/api/workspace/plans/${ids.P}/entries`, { kind: "in", amount: String(amount), method: "cash", date: "2027-01-12", cashForce: true });
      log(name, `+${amount}`, { status: r.status, code: r.data?.code || r.data?.error?.code || null, ...(await oku(s, ids, R[name])) });
    }
  }
} catch (error) {
  log("-", "HATA", { message: String(error?.stack || error).slice(0, 800) });
} finally {
  await side.server.close().catch(() => {});
  if (dv) {
    await dv.server.close().catch(() => {});
    removeTestDir(dv.root);
  }
}
process.exit(0);
