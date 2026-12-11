// dk-ud4586d — dar kontrol sondası 3 (kapsam: kapsayan Mevcut Borç kartı, aynı caride ikinci taksitli fatura; 2.5.1 verisi) (yalnız okuma / API; program DEĞİŞMEZ). Yardımcılar test/ud4586d-kilit-degisimi-252.test.mjs'ten AYNEN kopyalandı (kur, lockTo, oku).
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
    const a = await bootVersion(acik.surum || SURUM, { ...dirs, now: NOW, integrityScan: false });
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

const cariTahsilat = (api, C, date, amount) =>
  okOf(`bağsız tahsilat ${date}`, api.post(`/api/workspace/accounts/${C}/entries`, { kind: "in", amount: String(amount), date, method: "cash", cashForce: true, similarOk: true, note: "bağsız" }));
const taksitli = (api, C, date, count, firstDue, ad = "Hizmet") => okOf(`taksitli ${date}`, api.post("/api/workspace/invoices", { kind: "sale", accountId: C, issueDate: date, lines: [{ name: ad, qty: count, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { ...pay, rest: "installments", installments: { count, firstDue } }, force: true, cashForce: true }));
async function planOku(api, store, P) {
  const plan = await okOf("kart", api.get(`/api/workspace/plans/${P}`));
  const totals = plan.totals || plan.plan?.totals || {};
  const items = plan.items || plan.plan?.items || [];
  return { db: store.all("SELECT due_date AS d, amount FROM plan_items WHERE plan_id = ? ORDER BY due_date, seq", P).map(r => `${r.d}:${kurus(r.amount)}`).join(" "), kart: [kurus(totals.total), kurus(totals.paid), kurus(totals.remaining)], acik: items.filter(i => kurus(i.remaining) > 0).map(i => `${i.dueDate}:${kurus(i.remaining)}`).join(" ") };
}
async function genel(api, store, ids) {
  const open = async id => {
    const inv = await okOf("fatura", api.get(`/api/workspace/invoices/${id}`));
    return kurus("ownOpen" in inv ? inv.ownOpen : inv.open);
  };
  const acc = (await okOf("cari", api.get(`/api/workspace/accounts/${ids.C}`))).totals;
  const out = { bakiye: kurus(acc.balance), gecikmis: kurus(acc.overdueDebt) };
  for (const [k, id] of Object.entries(ids.faturalar || {})) out[k] = await open(id);
  for (const [k, P] of Object.entries(ids.kartlar || {})) out["kart_" + k] = await planOku(api, store, P);
  return out;
}
const KURGU = {
  // (c) S-KLDK-2 örneği: SKF 01.12 900 (açık hesap), 02.12 Mevcut Borç kartı 600 (3 taksit, 01.02), 10.12 bağsız tahsilat 300, kilit 31.12, 05.01 SKF2 300, 10.01 SKF'ye 1 adet iade.
  c1kapsayan: {
    now: "2027-03-15T10:00:00+03:00",
    kur: async api => {
      const ids = { faturalar: {}, kartlar: {} };
      ids.C = (await okOf("cari", api.post("/api/workspace/accounts", { name: "Kapsayan Kart Cari", type: "customer", registeredOn: "2026-10-01" }))).id;
      const skf = await okOf("SKF", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.C, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { ...pay, rest: "open" }, force: true, cashForce: true }));
      ids.faturalar.SKF = skf.id;
      ids.line = skf.lines?.[0]?.id || (await okOf("fatura", api.get(`/api/workspace/invoices/${skf.id}`))).lines[0].id;
      ids.kartlar.MB = (await okOf("Mevcut Borç kartı", api.post("/api/workspace/plans", { name: "Kapsayan Kart Cari", registeredOn: "2026-12-02", total: "600", accountId: ids.C, mode: "auto", count: "3", firstDue: "2027-02-01", coversBalance: true }))).id;
      await cariTahsilat(api, ids.C, "2026-12-10", 300);
      await okOf("kilit", lockTo(api, "2026-12-31"));
      ids.faturalar.SKF2 = (await sale(api, ids.C, "2027-01-05", 300, 1, "Sonraki")).id;
      ids.R = (await okOf("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: ids.C, originalId: ids.faturalar.SKF, issueDate: "2027-01-10", lines: [{ originLineId: ids.line, qty: 1 }], payment: {}, force: true, cashForce: true }))).id;
      return ids;
    },
    adimlar: ["", "2026-12-31"],
  },
  // (c) aynı caride ikinci taksitli fatura F2 (05.01.2027, 2 × 300, 01.03 / 01.04) — kilidin DIŞINDA; F'nin işaretli iadesi; kilit değişince F2'nin kartı değişmemeli.
  c2ikinci: {
    now: "2027-03-15T10:00:00+03:00",
    kur: async api => {
      const ids = { faturalar: {}, kartlar: {} };
      ids.C = (await okOf("cari", api.post("/api/workspace/accounts", { name: "İki Kartlı Cari", type: "customer", registeredOn: "2026-10-01" }))).id;
      const f = await taksitli(api, ids.C, "2026-12-01", 3, "2027-02-01");
      ids.faturalar.F = f.id; ids.kartlar.F = f.planId || f.plan?.id;
      ids.line = f.lines?.[0]?.id || (await okOf("fatura", api.get(`/api/workspace/invoices/${f.id}`))).lines[0].id;
      await okOf("kilit", lockTo(api, "2026-12-31"));
      const f2 = await taksitli(api, ids.C, "2027-01-05", 2, "2027-03-01", "İkinci");
      ids.faturalar.F2 = f2.id; ids.kartlar.F2 = f2.planId || f2.plan?.id;
      ids.R = (await okOf("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: ids.C, originalId: f.id, issueDate: "2027-01-10", lines: [{ originLineId: ids.line, qty: 1 }], payment: {}, force: true, cashForce: true }))).id;
      return ids;
    },
    adimlar: ["", "2026-12-31", "2026-11-30"],
  },
};
// (d) 2.5.1 verisi: v2.5.1'in gerçek koduyla yazılır (kilitliyken iade — işaretsiz), bu ağaçta açılıp kilit değiştirilir; HİÇBİR sayı değişmemeli.
const KURGU_V251 = {
  d1v251: {
    now: "2027-03-15T10:00:00+03:00",
    kur: async api => {
      const ids = { faturalar: {}, kartlar: {} };
      ids.C = (await okOf("cari", api.post("/api/workspace/accounts", { name: "Eski Sürüm Cari", type: "customer", registeredOn: "2026-10-01" }))).id;
      ids.faturalar.D = (await sale(api, ids.C, "2026-11-01", 1000)).id;
      const f = await taksitli(api, ids.C, "2026-12-01", 3, "2027-02-01");
      ids.faturalar.F = f.id; ids.kartlar.F = f.planId || f.plan?.id;
      ids.line = f.lines?.[0]?.id || (await okOf("fatura", api.get(`/api/workspace/invoices/${f.id}`))).lines[0].id;
      await okOf("kilit", lockTo(api, "2026-12-31"));
      ids.R = (await okOf("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: ids.C, originalId: f.id, issueDate: "2027-01-10", lines: [{ originLineId: ids.line, qty: 1 }], payment: {}, force: true, cashForce: true }))).id;
      return ids;
    },
    adimlar: ["", "2026-12-31", "2026-11-30", "2026-12-31"],
  },
};
const secim = (process.argv[2] || Object.keys(KURGU).join(",")).split(",");
for (const ad of secim) {
  const v251 = ad in KURGU_V251;
  const k = KURGU[ad] || KURGU_V251[ad];
  NOW.time = k.now;
  await hucre(async acik => {
    const yazici = v251 ? Object.assign(run => acik(run), { surum: "v2.5.1" }) : acik;
    if (v251) acik.surum = "v2.5.1";
    const ids = await acik(async (api, store) => {
      const ids = await k.kur(api);
      const isaret = store.get("SELECT json_extract(payment_json, '$.lockAwareReturn') AS v FROM invoices WHERE id = ?", ids.R)?.v ?? null;
      yaz(ad, `başlangıç (${acik.surum || SURUM})`, { isaret, ...(await genel(api, store, ids)) });
      if (v251) return ids;
      for (const gun of k.adimlar) {
        const r = await lockTo(api, gun);
        yaz(ad, `kilit ${gun || "kaldır"}`, { http: r.status, ...(await genel(api, store, ids)) });
      }
      return ids;
    });
    acik.surum = "";
    await acik(async (api, store) => {
      yaz(ad, "bu ağaçta açılış", { isaret: store.get("SELECT json_extract(payment_json, '$.lockAwareReturn') AS v FROM invoices WHERE id = ?", ids.R)?.v ?? null, ...(await genel(api, store, ids)) });
      if (!v251) return;
      for (const gun of k.adimlar) {
        const r = await lockTo(api, gun);
        yaz(ad, `kilit ${gun || "kaldır"}`, { http: r.status, ...(await genel(api, store, ids)) });
      }
    });
  });
}
