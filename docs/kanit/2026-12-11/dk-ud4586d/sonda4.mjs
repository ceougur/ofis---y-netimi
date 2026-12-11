// dk-ud4586d — dar kontrol sondası (yalnız okuma / API; program DEĞİŞMEZ). Yardımcılar test/ud4586d-kilit-degisimi-252.test.mjs'ten AYNEN kopyalandı (kur, lockTo, oku).
// sonda4 (G34): B2 verisi (kur varsayılanı: tahsilat 300, 3 adet iade, D 1.000), kilit "" ya da 30.11, sonra 12.01 kart tahsilatı 100 — yanıt kodu + gövde + sayılar. Kullanım: ROOT=<kod> SURUM=guncel|v2.5.1 NOW=... node sonda4.mjs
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
// G34 kurgusu: kilit değişimi, ardından ödenmiş (ya da hayaletli) karta 12.01 tahsilatı.
for (const gun of ["", "2026-11-30"]) {
  await hucre(async acik => {
    await acik(async (api, store) => {
      const ids = await kur(api, { diger: 1000 });
      const isaret = store.get("SELECT json_extract(payment_json, '$.lockAwareReturn') AS v FROM invoices WHERE id = ?", ids.R)?.v ?? null;
      yaz("G34", "kilitli", { isaret, ...(await oku(api, store, ids)) });
      const r = await lockTo(api, gun);
      yaz("G34", `kilit ${gun || "kaldır"}`, { http: r.status, ...(await oku(api, store, ids)) });
      const t = await api.post(`/api/workspace/plans/${ids.P}/entries`, { kind: "in", amount: "100", method: "cash", date: "2027-01-12", cashForce: true });
      yaz("G34", `12.01 tahsilat (kilit ${gun || "kaldır"})`, { http: t.status, kod: t.data?.code ?? t.data?.error?.code ?? null, ileti: String(t.data?.error?.message ?? t.data?.message ?? "").slice(0, 160), ...(await oku(api, store, ids)) });
    });
  });
}
