// dk-ud4586d — dar kontrol sondası 2 (adım dili: kilit / iptal / düzenle / tahsilat / kapsayan kart) (yalnız okuma / API; program DEĞİŞMEZ). Yardımcılar test/ud4586d-kilit-degisimi-252.test.mjs'ten AYNEN kopyalandı (kur, lockTo, oku).
// Kullanım: ROOT=<kod kökü> [SURUM=guncel|v2.5.1] [NOW=2027-03-15T10:00:00+03:00] TMPDIR=... node sonda.mjs <kurgu>[,<kurgu>...]
// Lisans servisi yok (ders 30). Sayılar API yanıtı + veri tabanı (ders 3, 12). Sahte sabit saat (ders 13 / 22).
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const ROOT = process.env.ROOT;
const SURUM = process.env.SURUM || "guncel";
const { bootVersion } = await import(pathToFileURL(path.join(ROOT, "test", "guvenilirlik", "surumler.mjs")).href);
const NOW = { time: process.env.NOW || "2027-01-15T10:00:00+03:00", fixed: true };
const kurus = value => Math.round((Number(value) || 0) * 100);
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const bekle = () => new Promise(resolve => setTimeout(resolve, 15));
const call = async (label, promise) => {
  const res = await promise;
  return { status: res.status, data: res.data };
};
const okOf = async (label, promise) => {
  const res = await promise;
  assert.ok(res.status >= 200 && res.status < 300, `${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
  return res.data;
};
const lockTo = async (api, day) => {
  await bekle();
  const r = await call(`kilit ${day || "kaldır"}`, api.put("/api/admin/period-lock", { lockedUntil: day, force: true }));
  await bekle();
  return r;
};
const sale = (api, C, date, amount, qty = 1, name = "Eski Hizmet") =>
  okOf(`fatura ${date}`, api.post("/api/workspace/invoices", { kind: "sale", accountId: C, issueDate: date, lines: [{ name, qty, unitPrice: amount, discountRate: 0, vatRate: 0 }], payment: { ...pay, rest: "open" }, force: true, cashForce: true }));
async function kur(api, { tahsil = [300], diger = 0, adet = 3, taksit = 3, lockFirst = true, iade = true, ad = "Kart İade Kilit Aşan", faturaGun = "2026-12-01", firstDue = "2027-02-01", iadeGun = "2027-01-10", kilit = "2026-12-31" } = {}) {
  const ids = {};
  ids.C = (await okOf("cari", api.post("/api/workspace/accounts", { name: ad, type: "customer", registeredOn: "2026-10-01" }))).id;
  if (diger) ids.D = (await sale(api, ids.C, "2026-11-01", diger)).id;
  const f = await okOf("taksitli fatura", api.post("/api/workspace/invoices", {
    kind: "sale", accountId: ids.C, issueDate: faturaGun, lines: [{ name: "Hizmet", qty: taksit, unitPrice: 300, discountRate: 0, vatRate: 0 }],
    payment: { ...pay, rest: "installments", installments: { count: taksit, firstDue } }, force: true, cashForce: true,
  }));
  ids.F = f.id;
  ids.P = f.planId || f.plan?.id;
  ids.line = f.lines?.[0]?.id || (await okOf("fatura", api.get(`/api/workspace/invoices/${ids.F}`))).lines[0].id;
  for (const amount of tahsil) await okOf("kart tahsilatı", api.post(`/api/workspace/plans/${ids.P}/entries`, { kind: "in", amount: String(amount), method: "cash", date: "2026-12-10", cashForce: true }));
  if (lockFirst) await okOf("kilit", lockTo(api, kilit).then(r => ({ status: r.status, data: r.data })));
  if (!iade) return ids;
  ids.R = (await okOf("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: ids.C, originalId: ids.F, issueDate: iadeGun, lines: [{ originLineId: ids.line, qty: adet }], payment: {}, force: true, cashForce: true }))).id;
  if (!lockFirst) await lockTo(api, kilit);
  return ids;
}
async function oku(api, store, ids) {
  const plan = await okOf("kart", api.get(`/api/workspace/plans/${ids.P}`));
  const totals = plan.totals || plan.plan?.totals || {};
  const items = plan.items || plan.plan?.items || [];
  const open = async id => {
    const inv = await okOf("fatura", api.get(`/api/workspace/invoices/${id}`));
    return kurus("ownOpen" in inv ? inv.ownOpen : inv.open);
  };
  const acc = (await okOf("cari", api.get(`/api/workspace/accounts/${ids.C}`))).totals;
  return {
    taksitDb: store.all("SELECT due_date AS d, amount FROM plan_items WHERE plan_id = ? ORDER BY due_date, seq", ids.P).map(row => `${row.d}:${kurus(row.amount)}`).join(" "),
    kart: [kurus(totals.total), kurus(totals.paid), kurus(totals.remaining)],
    acikTaksit: items.filter(item => kurus(item.remaining) > 0).map(item => `${item.dueDate}:${kurus(item.remaining)}`).join(" "),
    f: await open(ids.F),
    d: ids.D ? await open(ids.D) : null,
    bakiye: kurus(acc.balance),
    gecikmis: kurus(acc.overdueDebt),
  };
}
async function yaslandirma(api, ad) {
  const r = await call("Alacak Yaşlandırma", api.get("/api/workspace/report-center/alacak-yaslandirma"));
  const rep = r.data || {};
  const row = (rep.rows || []).find(x => String(x[0]).includes(ad));
  return { status: r.status, columns: rep.columns || null, row };
}
const cikti = [];
const yaz = (kurgu, adim, data) => {
  const line = { surum: SURUM, root: ROOT, tz: process.env.TZ || "", now: NOW.time, kurgu, adim, ...data };
  cikti.push(line);
  console.log(JSON.stringify(line));
};
async function hucre(fn) {
  const tmpRoot = process.env.TMPDIR || tmpdir();
  mkdirSync(tmpRoot, { recursive: true });
  const root = mkdtempSync(path.join(tmpRoot, "dkud4586d-"));
  const dirs = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups") };
  const acik = async run => {
    const a = await bootVersion(SURUM, { ...dirs, now: NOW, integrityScan: false });
    try {
      return await run(await a.login(), a.app.store, a.app);
    } finally {
      await a.close();
    }
  };
  try {
    return await fn(acik);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

const RET = ids => ids.R;
async function adim(api, store, ids, op) {
  if ("lock" in op) return lockTo(api, op.lock);
  if (op.iptal) return call("iade iptal", api.post(`/api/workspace/invoices/${ids.R}/cancel`, { reason: "deneme" }));
  if (op.duzenle) {
    const ret = await okOf("iade", api.get(`/api/workspace/invoices/${ids.R}`));
    return call("iade düzenle", api.post(`/api/workspace/invoices/${ids.R}/edit`, { kind: "sale_return", accountId: ids.C, originalId: ids.F, number: ret.number, issueDate: "2027-01-10", lines: [{ originLineId: ids.line, qty: op.duzenle }], payment: {}, force: true, cashForce: true }));
  }
  if (op.tahsilat) return call("kart tahsilatı", api.post(`/api/workspace/plans/${ids.P}/entries`, { kind: "in", amount: String(op.tahsilat[1]), method: "cash", date: op.tahsilat[0], cashForce: true }));
  if (op.iade) {
    const r = await call("ikinci iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: ids.C, originalId: ids.F, issueDate: op.iade[0], lines: [{ originLineId: ids.line, qty: op.iade[1] }], payment: {}, force: true, cashForce: true }));
    return r;
  }
  throw new Error("bilinmeyen adım " + JSON.stringify(op));
}
const ad0 = "Kart İade Kilit Aşan";
const KURGU = {
  // (b) kilit kalkmışken işaretli iadenin İPTALİ — taban: iadesiz fatura (3 × 300; 01.02 + 01.03 gecikmiş).
  b1iptal: { now: "2027-03-15T10:00:00+03:00", veri: { diger: 1000, adet: 1, tahsil: [] }, adimlar: [{ lock: "" }, { iptal: 1 }] },
  b1taban: { now: "2027-03-15T10:00:00+03:00", veri: { diger: 1000, adet: 1, tahsil: [], iade: false }, adimlar: [] },
  // (b) iptalden sonra yeniden kilit.
  b3iptalKilit: { now: "2027-03-15T10:00:00+03:00", veri: { diger: 1000, adet: 1, tahsil: [] }, adimlar: [{ lock: "" }, { iptal: 1 }, { lock: "2026-12-31" }] },
  // (b) kilit kalkmışken Düzenle 1 → 2 adet, sonra yeniden kilit — taban: kilitliyken 2 adet (B2n taban: açık 01.04 300, gecikmiş 1.000).
  b2duzenle: { now: "2027-03-15T10:00:00+03:00", veri: { diger: 1000, adet: 1, tahsil: [] }, adimlar: [{ lock: "" }, { duzenle: 2 }, { lock: "2026-12-31" }] },
  b2taban: { now: "2027-03-15T10:00:00+03:00", veri: { diger: 1000, adet: 2, tahsil: [] }, adimlar: [] },
  // (b) kilitliyken Düzenle 1 → 2 (kural içinde), kaldır, yeniden koy.
  b2kilitliDuzenle: { now: "2027-03-15T10:00:00+03:00", veri: { diger: 1000, adet: 1, tahsil: [] }, adimlar: [{ duzenle: 2 }, { lock: "" }, { lock: "2026-12-31" }] },
  // (b) kilit kalkmışken ikinci iade (11.01, 1 adet — kilitsiz → işaretsiz?), sonra yeniden kilit.
  b5ikinci: { now: "2027-03-15T10:00:00+03:00", veri: { diger: 1000, adet: 1, tahsil: [] }, adimlar: [{ lock: "" }, { iade: ["2027-01-11", 1] }, { lock: "2026-12-31" }] },
  // (a) kilidin içinde vadeleri olan kart: fatura 01.10.2026, 2 taksit 01.11 / 01.12.2026; iade 10.01.2027; kaldır → yeniden 31.12 (büyüme kilitli taksite).
  a1kilitliVade: { now: "2027-01-15T10:00:00+03:00", veri: { diger: 0, adet: 1, tahsil: [], faturaGun: "2026-10-01", firstDue: "2026-11-01", taksit: 2 }, adimlar: [{ lock: "" }, { lock: "2026-12-31" }] },
  // (a) ileri alma: 31.12 → 14.01.2027 (iadenin gününü kapsar); kaldır → doğrudan 14.01.
  a2ileri: { now: "2027-01-15T10:00:00+03:00", veri: { diger: 1000, adet: 1, tahsil: [] }, adimlar: [{ lock: "2027-01-14" }, { lock: "" }, { lock: "2027-01-14" }, { lock: "2026-12-31" }] },
};
const secim = (process.argv[2] || Object.keys(KURGU).join(",")).split(",");
for (const ad of secim) {
  const k = KURGU[ad];
  NOW.time = k.now || NOW.time;
  await hucre(async acik => {
    const ids = await acik(async (api, store) => {
      const ids = await kur(api, k.veri);
      const isaret = ids.R ? store.get("SELECT json_extract(payment_json, '$.lockAwareReturn') AS v FROM invoices WHERE id = ?", ids.R)?.v ?? null : null;
      yaz(ad, "başlangıç", { isaret, ...(await oku(api, store, ids)), yas: (await yaslandirma(api, ad0)).row });
      for (const op of k.adimlar) {
        const r = await adim(api, store, ids, op);
        yaz(ad, JSON.stringify(op), { http: r.status, kod: r.data?.code || r.data?.error?.code || null, mesaj: r.status >= 300 ? JSON.stringify(r.data).slice(0, 300) : undefined, ...(await oku(api, store, ids)), yas: (await yaslandirma(api, ad0)).row });
      }
      return ids;
    });
    await acik(async (api, store) => {
      yaz(ad, "yeniden açılış", { ...(await oku(api, store, ids)), yas: (await yaslandirma(api, ad0)).row });
    });
  });
}
