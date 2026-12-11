// dk-ud4586e sonda 4 — (d) TASARIM B4: değişmeyen giriş noktalarının (cari kartının kart listesi, Taksitler listesi) kartın kendi hesabı alanları K8 kartında ne gösteriyor / öneriyor.
// Kullanım: ROOT=<kod ağacı> TZ=<dilim> TMPDIR=/root/destek-ortam/dk-ud4586e/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 node sonda1.mjs [hücre...]
// Kurgu yardımcıları test/ud4586b-iade-kart-252.test.mjs / test/ud4586e-kilit-kaydi-252.test.mjs'ten (kur / lockTo / oku) uyarlandı: test çerçevesi yok, çıktı JSON satırı.
import { mkdtempSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const ROOT = process.env.ROOT;
const { CURRENT, bootVersion } = await import(pathToFileURL(path.join(ROOT, "test", "guvenilirlik", "surumler.mjs")).href);
const MART = { time: "2027-03-15T10:00:00+03:00", fixed: true };
const kurus = value => Math.round((Number(value) || 0) * 100);
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const bekle = () => new Promise(resolve => setTimeout(resolve, 15));
const out = [];
const yaz = (cell, step, data) => {
  const row = { cell, step, ...data };
  out.push(row);
  console.log(JSON.stringify(row));
};
const res = async (label, promise) => {
  const r = await promise;
  return { status: r.status, code: r.data?.code || r.data?.error?.code || null, data: r.data };
};
const okOf = async (label, promise) => {
  const r = await promise;
  if (!(r.status >= 200 && r.status < 300)) throw new Error(`${label}: ${r.status} ${JSON.stringify(r.data).slice(0, 400)}`);
  return r.data;
};
const lockTo = async (api, day) => {
  await bekle();
  await okOf(`kilit ${day || "kaldır"}`, api.put("/api/admin/period-lock", { lockedUntil: day, force: true }));
  await bekle();
};
const sale = (api, C, date, amount, qty = 1, name = "Eski Hizmet") =>
  okOf(`fatura ${date}`, api.post("/api/workspace/invoices", { kind: "sale", accountId: C, issueDate: date, lines: [{ name, qty, unitPrice: amount, discountRate: 0, vatRate: 0 }], payment: { ...pay, rest: "open" }, force: true, cashForce: true }));
async function kur(api, { tahsil = [], diger = 1000, adet = 1, taksit = 3, iadeGun = "2027-01-10", iade = true, faturaGunu = "2026-12-01", ilkVade = "2027-02-01", ad = "Kart İade Kilit" } = {}) {
  const ids = {};
  ids.C = (await okOf("cari", api.post("/api/workspace/accounts", { name: ad, type: "customer", registeredOn: "2026-10-01" }))).id;
  if (diger) ids.D = (await sale(api, ids.C, "2026-11-01", diger)).id;
  const f = await okOf("taksitli fatura", api.post("/api/workspace/invoices", {
    kind: "sale", accountId: ids.C, issueDate: faturaGunu, lines: [{ name: "Hizmet", qty: taksit, unitPrice: 300, discountRate: 0, vatRate: 0 }],
    payment: { ...pay, rest: "installments", installments: { count: taksit, firstDue: ilkVade } }, force: true, cashForce: true,
  }));
  ids.F = f.id;
  ids.P = f.planId || f.plan?.id;
  ids.line = f.lines?.[0]?.id || (await okOf("fatura", api.get(`/api/workspace/invoices/${ids.F}`))).lines[0].id;
  for (const amount of tahsil) await okOf("kart tahsilatı", api.post(`/api/workspace/plans/${ids.P}/entries`, { kind: "in", amount: String(amount), method: "cash", date: "2026-12-10", cashForce: true }));
  await lockTo(api, "2026-12-31");
  ids.R = [];
  if (iade) ids.R.push(await iadeYaz(api, ids, adet, iadeGun));
  return ids;
}
const iadeYaz = async (api, ids, adet, gun = "2027-01-10") =>
  (await okOf("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: ids.C, originalId: ids.F, issueDate: gun, lines: [{ originLineId: ids.line, qty: adet }], payment: {}, force: true, cashForce: true }))).id;
const iadeDuzenle = async (api, ids, R, qty, gun = "2027-01-10") => {
  const ret = await okOf("iade", api.get(`/api/workspace/invoices/${R}`));
  return res("iade düzenle", api.post(`/api/workspace/invoices/${R}/edit`, { kind: "sale_return", accountId: ids.C, originalId: ids.F, number: ret.number, issueDate: gun, lines: [{ originLineId: ids.line, qty }], payment: {}, force: true, cashForce: true }));
};
const kartTahsil = (api, ids, amount, extra = {}) => res(`kart ${amount}`, api.post(`/api/workspace/plans/${ids.P}/entries`, { kind: "in", amount: String(amount), method: "cash", date: "2027-01-12", cashForce: true, ...extra }));
async function oku(api, store, ids) {
  const plan = await okOf("kart", api.get(`/api/workspace/plans/${ids.P}`));
  const totals = plan.totals || plan.plan?.totals || {};
  const items = plan.items || plan.plan?.items || [];
  const open = async id => {
    const inv = await okOf("fatura", api.get(`/api/workspace/invoices/${id}`));
    return kurus("ownOpen" in inv ? inv.ownOpen : inv.open);
  };
  const acc = (await okOf("cari", api.get(`/api/workspace/accounts/${ids.C}`))).totals;
  const integ = await api.get("/api/workspace/ledger/integrity");
  const check = (integ.data?.checks || []).find(item => item.code === "plans:totals");
  const kayit = Object.fromEntries((ids.R || []).map((R, i) => {
    const raw = store.get("SELECT json_extract(payment_json, '$.ownCutItems') AS v, status FROM invoices WHERE id = ?", R);
    const list = raw?.v ? JSON.parse(raw.v)[ids.P] : null;
    return [`R${i + 1}`, `${raw?.status}:${Array.isArray(list) && list.length ? list.map(row => `${row.dueDate}:${kurus(row.take)}`).join(" ") : "-"}`];
  }));
  return {
    taksit: store.all("SELECT due_date AS d, amount FROM plan_items WHERE plan_id = ? ORDER BY due_date, seq", ids.P).map(row => `${row.d}:${kurus(row.amount)}`).join(" "),
    toplam: kurus(store.get("SELECT total FROM plans WHERE id = ?", ids.P)?.total),
    kart: [kurus(totals.total), kurus(totals.paid), kurus(totals.remaining)],
    acik: items.filter(item => kurus(item.remaining) > 0).map(item => `${item.dueDate}:${kurus(item.remaining)}`).join(" "),
    ownRem: items.map(item => kurus(item.ownRemaining)).join("/"),
    ownTot: kurus(totals.ownRemaining), extra: kurus(totals.extra), ownPaid: kurus(totals.ownPaid),
    ownNext: plan.ownNext ? `${plan.ownNext.dueDate}:${kurus(plan.ownNext.remaining ?? plan.ownNext.amount)}` : null,
    f: await open(ids.F), d: ids.D ? await open(ids.D) : null,
    bakiye: kurus(acc.balance), gecikmis: kurus(acc.overdueDebt),
    kayit, mutabakat: check ? check.ok : null,
  };
}
const CELLS = {};
const tmpRoot = process.env.TMPDIR;
mkdirSync(tmpRoot, { recursive: true });
function cell(name, fn) {
  CELLS[name] = async () => {
    const root = mkdtempSync(path.join(tmpRoot, "s4-"));
    const dirs = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups") };
    const acik = async run => {
      const a = await bootVersion(CURRENT, { ...dirs, now: MART, integrityScan: false });
      try {
        return await run(await a.login(), a.app.store, a.app);
      } finally {
        await a.close();
      }
    };
    try {
      await fn(acik, (step, data) => yaz(name, step, data));
    } catch (error) {
      yaz(name, "HATA", { message: String(error?.stack || error).slice(0, 600) });
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  };
}

for (const [name, opts] of [["B3", {}], ["B2", { tahsil: [300], adet: 3 }]]) {
  cell(name, async (acik, log) => {
    await acik(async (api, store) => {
      const ids = await kur(api, opts);
      const d = await oku(api, store, ids);
      const acc = await okOf("cari", api.get(`/api/workspace/accounts/${ids.C}`));
      const ap = (acc.plans || []).find(p => p.id === ids.P) || {};
      const lst = await okOf("liste", api.get(`/api/workspace/plans?account=${ids.C}`));
      const lp = (lst.plans || lst.rows || lst.items || []).find(p => p.id === ids.P) || {};
      const t = x => x ? { total: kurus(x.total), paid: kurus(x.paid), remaining: kurus(x.remaining), ownRemaining: x.ownRemaining === undefined ? "yok" : kurus(x.ownRemaining) } : null;
      const n = x => x ? `${x.dueDate}:${kurus(x.remaining)}` : null;
      log("ayrinti", { ownNext: d.ownNext, ownTot: d.ownTot, kart: d.kart });
      log("cari-karti", { totals: t(ap.totals), next: n(ap.next), view: ap.view ? { totals: t(ap.view.totals), next: n(ap.view.next) } : null, durum: ap.status });
      log("liste", { totals: t(lp.totals), next: n(lp.next), keys: Object.keys(lp).slice(0, 30).join(",") });
    });
  });
}
const which = process.argv.slice(2);
for (const [name, run] of Object.entries(CELLS)) if (!which.length || which.includes(name)) await run();
process.exit(0);
