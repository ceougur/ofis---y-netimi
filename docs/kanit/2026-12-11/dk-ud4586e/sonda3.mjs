// dk-ud4586e sonda 3 — kayıt dururken kartın yeniden taksitlendirilmesi / Kartı Kapat / tahsilat silme (b); K8 kısmi kart tahsilatı ve tahsilat düzeltmesi (d).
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
    const root = mkdtempSync(path.join(tmpRoot, "s3-"));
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

const items = (store, ids) => store.all("SELECT id, due_date AS d, amount FROM plan_items WHERE plan_id = ? ORDER BY due_date, seq", ids.P);
// (b) kilit kalkıkken kart yeniden taksitlendirilir (Otomatik Dağıt, toplam aynı: 2 × 300, ilk vade 01.05.2027), sonra 31.12
cell("dagit", async (acik, log) => {
  await acik(async (api, store) => {
    const ids = await kur(api);
    await lockTo(api, "");
    const r = await res("dağıt", api.post(`/api/workspace/plans/${ids.P}/distribute`, { count: 2, firstDue: "2027-05-01", everyMonths: 1 }));
    log("dagit", { status: r.status, code: r.code, msg: r.status >= 300 ? JSON.stringify(r.data).slice(0, 200) : null, ...(await oku(api, store, ids)) });
    await lockTo(api, "2026-12-31");
    log("31.12", { seqs: store.all("SELECT seq FROM plan_items WHERE plan_id = ? ORDER BY due_date, seq", ids.P).map(x => x.seq).join(","), ...(await oku(api, store, ids)) });
    await lockTo(api, "");
    log("kaldir2", await oku(api, store, ids));
  });
});
cell("dagit-s", async (acik, log) => {
  await acik(async (api, store) => {
    const ids = await kur(api);
    const r = await res("dağıt", api.post(`/api/workspace/plans/${ids.P}/distribute`, { count: 2, firstDue: "2027-05-01", everyMonths: 1 }));
    log("dagit", { status: r.status, code: r.code, msg: r.status >= 300 ? JSON.stringify(r.data).slice(0, 200) : null, ...(await oku(api, store, ids)) });
  });
});
// (b) kilit kalkıkken Kartı Kapat (gövdedeki kalan = gösterilen kalan), sonra 31.12, sonra kaldır
cell("kapat", async (acik, log) => {
  await acik(async (api, store) => {
    const ids = await kur(api);
    await lockTo(api, "");
    const before = await oku(api, store, ids);
    const plan = await okOf("kart", api.get(`/api/workspace/plans/${ids.P}`));
    const r = await res("kapat", api.put(`/api/workspace/plans/${ids.P}`, { status: "closed", closeRemaining: before.kart[2] / 100, updatedAt: plan.updatedAt || plan.plan?.updatedAt }));
    log("kapat", { status: r.status, code: r.code, msg: r.status >= 300 ? JSON.stringify(r.data).slice(0, 300) : null, durum: store.get("SELECT status, close_rule AS r FROM plans WHERE id = ?", ids.P), ...(await oku(api, store, ids)) });
    await lockTo(api, "2026-12-31");
    log("31.12", await oku(api, store, ids));
    await lockTo(api, "");
    log("kaldir2", await oku(api, store, ids));
  });
});
// (b) kilit kalkıkken kart tahsilatı 300 yazılır ve silinir, sonra 31.12 (E1 kilitli satırıyla aynı olmalı)
cell("tahsil-sil", async (acik, log) => {
  await acik(async (api, store) => {
    const ids = await kur(api);
    await lockTo(api, "");
    const r = await kartTahsil(api, ids, 300);
    const entryId = r.data?.entry?.id || store.get("SELECT id FROM plan_entries WHERE plan_id = ? ORDER BY rowid DESC LIMIT 1", ids.P)?.id;
    const d = await res("sil", api.del(`/api/workspace/plans/${ids.P}/entries/${entryId}?reason=deneme`, { reason: "deneme" }));
    log("sil", { status: d.status, code: d.code, ...(await oku(api, store, ids)) });
    await lockTo(api, "2026-12-31");
    log("31.12", await oku(api, store, ids));
  });
});
// (d) K8 kısmi kart tahsilatı: 10.12 kart tahsilatı 150 (kilitli dönemde), iade 300 — ayrıntı; kaldır; 31.12; kapat-aç
cell("k8-kismi", async (acik, log) => {
  let ids;
  await acik(async (api, store) => {
    ids = await kur(api, { tahsil: [150] });
    log("kilitli", await oku(api, store, ids));
    const r = await kartTahsil(api, ids, 800);
    log("+800", { status: r.status, code: r.code, kalan: r.data?.remaining ?? r.data?.error?.remaining ?? null });
    await lockTo(api, "");
    log("kaldir", await oku(api, store, ids));
    await lockTo(api, "2026-12-31");
    log("31.12", await oku(api, store, ids));
  });
  await acik(async (api, store) => log("kapat-ac", await oku(api, store, ids)));
});
// (d) K8 tahsilat düzeltmesi: kilitli hâlde 600 yazılır, 700'e düzeltilir (409 plan-overpay beklenir), 650'ye (409), sonra silinip 600 yeniden
cell("k8-duzelt", async (acik, log) => {
  await acik(async (api, store) => {
    const ids = await kur(api);
    const r = await kartTahsil(api, ids, 600);
    const entryId = store.get("SELECT id FROM plan_entries WHERE plan_id = ? ORDER BY rowid DESC LIMIT 1", ids.P)?.id;
    log("+600", { status: r.status, code: r.code });
    for (const amount of [700, 650, 550]) {
      const e = await res("düzelt", api.put(`/api/workspace/plans/${ids.P}/entries/${entryId}`, { kind: "in", amount: String(amount), method: "cash", date: "2027-01-12", cashForce: true }));
      log(`duzelt${amount}`, { status: e.status, code: e.code, ...(await oku(api, store, ids)) });
    }
  });
});
// (e) işaretsiz iade (kilit YOKKEN yazılmış — S-K4B3-2 = B / S-K4B4-1 = A): kilit 31.12 → kaldır → 31.12 → 30.11; kart, kayıt ve sayılar eski kodla AYNI olmalı; K8 ayrıntısı da
cell("isaretsiz", async (acik, log) => {
  await acik(async (api, store) => {
    const ids = await kur(api, { iade: false });
    await lockTo(api, "");
    ids.R.push(await iadeYaz(api, ids, 1));
    log("iade", { isaret: store.get("SELECT json_extract(payment_json, '$.lockAwareReturn') AS v FROM invoices WHERE id = ?", ids.R[0])?.v ?? null, ...(await oku(api, store, ids)) });
    for (const gun of ["2026-12-31", "", "2026-12-31", "2026-11-30"]) {
      await lockTo(api, gun);
      log(gun || "kaldir", await oku(api, store, ids));
    }
    const r = await kartTahsil(api, ids, 700);
    log("+700", { status: r.status, code: r.code });
  });
});
const which = process.argv.slice(2);
for (const [name, run] of Object.entries(CELLS)) if (!which.length || which.includes(name)) await run();
process.exit(0);
