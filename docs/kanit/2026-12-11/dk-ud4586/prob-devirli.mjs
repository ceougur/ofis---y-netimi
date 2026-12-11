// dk-ud4586 — dar kontrol sondası (devirli yol: devirli = devirsiz). Kullanım: ROOT=<kod kökü> SENARYO=<ad,..|hepsi> TZ=<tz> node prob-devirli.mjs
// Devirsiz dosya kurulur (≤ K), Aralık KDV mahsubu, programın devriyle devirli kopya (devirliKur), devirsizde kilit K; sonra iki dosyada aynı adımlar.
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const ROOT = process.env.ROOT;
const { boot } = await import(`${ROOT}/test/banka-210-ortak.mjs`);
const { K: KESIM } = await import(`${ROOT}/test/fixtures/devir-d4b1-ortak.mjs`);
const { devirliKur } = await import(`${ROOT}/test/fixtures/devir-d4a-yeni-yil.mjs`);
const { restart } = await import(`${ROOT}/test/fixtures/devir-d4b2-ortak.mjs`);
const { removeTestDir } = await import(`${ROOT}/test/helpers.mjs`);
let geriAlF = null;
try { geriAlF = (await import(`${ROOT}/test/fixtures/devir-d4c1-ortak.mjs`)).geriAl; } catch { geriAlF = null; }
const NOW = { time: "2027-01-15T10:00:00+03:00", fixed: true };
const CARI = "Sonda Devirli Cari";
const kurus = v => Math.round((Number(v) || 0) * 100);
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const bekle = (ms = 15) => new Promise(r => setTimeout(r, ms));
const ok = async (label, p) => {
  const res = await p;
  if (!(res.status >= 200 && res.status < 300)) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
  return res.data;
};
const lockTo = async (api, day) => { await bekle(); await ok(`kilit ${day}`, api.put("/api/admin/period-lock", { lockedUntil: day, force: true })); await bekle(); };
const nakit = amount => ({ cash: [{ amount, method: "cash" }], cheques: [], endorse: [], rest: "none" });

async function kur(api, o = {}) {
  const { qty = 3, count = 3, tahsil = [["2026-12-10", 300]], bagsiz = [], diger = 0, pesin = 0, ikinci = false } = o;
  const ids = {};
  ids.C = (await ok("cari", api.post("/api/workspace/accounts", { name: CARI, type: "customer", registeredOn: "2026-10-01" }))).id;
  if (diger) ids.D = (await ok("D", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.C, issueDate: "2026-11-01", lines: [{ name: "Eski Hizmet", qty: 1, unitPrice: diger, discountRate: 0, vatRate: 0 }], payment: pay, force: true, cashForce: true }))).id;
  const payment = pesin ? { cash: [{ amount: pesin, method: "cash" }], cheques: [], endorse: [], rest: "installments", installments: { count, firstDue: "2027-02-01" } } : { ...pay, rest: "installments", installments: { count, firstDue: "2027-02-01" } };
  const f = await ok("taksitli fatura", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.C, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment, force: true, cashForce: true }));
  ids.F = f.id; ids.P = f.planId || f.plan?.id;
  ids.line = f.lines?.[0]?.id || (await ok("fatura", api.get(`/api/workspace/invoices/${ids.F}`))).lines[0].id;
  for (const [date, amount] of tahsil) await ok("kart tahsilatı", api.post(`/api/workspace/plans/${ids.P}/entries`, { kind: "in", amount: String(amount), method: "cash", date, cashForce: true }));
  for (const [date, amount] of bagsiz) await ok("bağsız", api.post(`/api/workspace/accounts/${ids.C}/entries`, { kind: "in", amount: String(amount), date, method: "cash", cashForce: true, similarOk: true, note: "bağsız" }));
  if (ikinci) {
    const f2 = await ok("F2", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.C, issueDate: "2026-12-02", lines: [{ name: "İkinci Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-01-05" } }, force: true, cashForce: true }));
    ids.F2 = f2.id; ids.P2 = f2.planId || f2.plan?.id; ids.line2 = f2.lines?.[0]?.id || (await ok("F2", api.get(`/api/workspace/invoices/${ids.F2}`))).lines[0].id;
  }
  return ids;
}
async function iade(side, ids, qty, { devirli, date = "2027-01-10", odeme = {}, F = "F", line = "line" } = {}) {
  let originalId = ids[F];
  if (devirli) {
    const list = await ok("iade arama", side.api.get(`/api/workspace/invoices/returnable?side=sale&account=${ids.C}`));
    const hit = (list.invoices || []).find(row => row.id === `arsiv:${KESIM.slice(0, 4)}:${ids[F]}`);
    if (!hit) throw new Error(`arşivde yok: ${JSON.stringify(list).slice(0, 300)}`);
    originalId = hit.id;
  }
  return (await ok("iade", side.api.post("/api/workspace/invoices", { kind: "sale_return", originalId, issueDate: date, lines: [{ originLineId: ids[line], qty }], payment: odeme, force: true, cashForce: true }))).id;
}
const kartTahsilat = (side, ids, date, amount) => ok("kart tahsilatı", side.api.post(`/api/workspace/plans/${ids.P}/entries`, { kind: "in", amount: String(amount), method: "cash", date, cashForce: true }));
async function oku(side, ids, R = []) {
  const plan = await ok("kart", side.api.get(`/api/workspace/plans/${ids.P}`));
  const totals = plan.totals || plan.plan?.totals || {};
  const items = plan.items || plan.plan?.items || [];
  const acc = await ok("cari", side.api.get(`/api/workspace/accounts/${ids.C}`));
  const out = {
    kart: [kurus(totals.total), kurus(totals.paid), kurus(totals.remaining)],
    pmk: kurus(totals.paid) + kurus(totals.remaining) === kurus(totals.total) ? "=" : "≠",
    taksit: items.map(i => `${i.dueDate}:${kurus(i.amount)}/${kurus(i.remaining)}`).join(" "),
    bakiye: kurus(acc.totals?.balance),
    gecikmis: kurus(acc.totals?.overdueDebt),
    isaret: R.map(id => side.store.get("SELECT json_extract(payment_json, '$.lockAwareReturn') AS v FROM invoices WHERE id = ?", id)?.v ?? null),
  };
  if (ids.P2) {
    const p2 = await ok("kart2", side.api.get(`/api/workspace/plans/${ids.P2}`));
    const t2 = p2.totals || p2.plan?.totals || {};
    out.kart2 = [kurus(t2.total), kurus(t2.paid), kurus(t2.remaining)];
    out.taksit2 = (p2.items || p2.plan?.items || []).map(i => `${i.dueDate}:${kurus(i.amount)}/${kurus(i.remaining)}`).join(" ");
  }
  const yas = await ok("Alacak Yaşlandırma", side.api.get("/api/workspace/report-center/alacak-yaslandirma"));
  const row = (yas.rows || []).find(r => String(r[0]).includes(CARI));
  out.yas = row ? row.slice(1).map(v => String(v)).join("|") : null;
  const integ = await side.api.get("/api/workspace/ledger/integrity");
  out.mutabakat = integ.status === 200 ? (integ.data?.ok === false ? "KIRMIZI" : "ok") : `durum ${integ.status}`;
  return out;
}

const S = {
  B2: { diger: 1000, adet: 3 },
  K2: { diger: 1000, adet: 1 },
  A: { diger: 1000, adet: 1, tahsil: [["2026-12-10", 900]] },
  E_BAGSIZ: { adet: 3, bagsiz: [["2026-12-15", 600]] },
  KISMI: { adet: 1, bagsiz: [["2026-12-15", 150]] },
  KISMI_B: { adet: 3, bagsiz: [["2026-12-15", 150]] },
  T12: { diger: 1000, adet: 3, count: 12 },
  T12_K: { diger: 1000, adet: 1, count: 12 },
  PESIN: { diger: 1000, adet: 3, pesin: 300, count: 2, tahsil: [] },
  IKI_IADE: { diger: 1000, adet: 1, ikinciIade: 2 },
  SONRA_TAHSIL: { diger: 1000, adet: 1, sonra: async (side, ids) => { await kartTahsilat(side, ids, "2027-01-12", 100); } },
  SONRA_KART_ONCE_B: { diger: 1000, adet: 3, tahsil: [], onceIade: async (side, ids) => { await kartTahsilat(side, ids, "2027-01-02", 300); } },
  SONRA_KART_ONCE_K: { diger: 1000, adet: 1, tahsil: [], onceIade: async (side, ids) => { await kartTahsilat(side, ids, "2027-01-02", 300); } },
  GERIODE: { diger: 1000, adet: 1, odeme: nakit(100) },
  // F2: vadesi 05.01.2027'den başlayan ikinci kart (geçmiş vade) — iade F'ye; uzantı F2'ye uzanmamalı
  IKINCI_KART: { diger: 1000, adet: 3, ikinci: true },
  ACILIS_B2: { diger: 1000, adet: 3, acilis: true },
  ACILIS_K2: { diger: 1000, adet: 1, acilis: true },
  GERIAL_B2: { diger: 1000, adet: 3, gerial: true },
};

const want = (process.env.SENARYO || "hepsi") === "hepsi" ? Object.keys(S) : process.env.SENARYO.split(",");
for (const name of want) {
  const o = S[name];
  const side = await boot({ now: NOW });
  let dv = null;
  try {
    const ids = await kur(side.api, o);
    const m = await side.api.post("/api/workspace/tax/vat-offset", { month: "2026-12" });
    if (!(m.status === 200 || (m.status === 409 && m.data?.code === "vat-offset-blocked"))) throw new Error(`mahsup ${m.status}`);
    dv = await devirliKur(side, { K: KESIM, now: NOW });
    await bekle();
    await lockTo(side.api, KESIM);
    const dvLock = dv.store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value || "";
    if (o.onceIade) { await o.onceIade(side, ids); await o.onceIade(dv, ids); }
    const Rs = [await iade(side, ids, o.adet, { devirli: false, odeme: o.odeme })];
    const Rd = [await iade(dv, ids, o.adet, { devirli: true, odeme: o.odeme })];
    if (o.ikinciIade) { Rs.push(await iade(side, ids, o.ikinciIade, { devirli: false, date: "2027-01-11" })); Rd.push(await iade(dv, ids, o.ikinciIade, { devirli: true, date: "2027-01-11" })); }
    if (o.sonra) { await o.sonra(side, ids); await o.sonra(dv, ids); }
    const out = { dvKilit: dvLock, devirsiz: await oku(side, ids, Rs), devirli: await oku(dv, ids, Rd) };
    if (o.acilis) {
      const next = await restart(dv, { now: NOW });
      dv = { server: next.server, api: next.api, store: next.server.app.store, root: dv.root };
      out.devirliAcilis = await oku(dv, ids, Rd);
    }
    if (o.gerial) {
      if (!geriAlF) out.gerial = "yardımcı yok";
      else {
        try {
          const g = await geriAlF(dv.api);
          out.gerialDurum = JSON.stringify(g?.job?.state ?? g?.state ?? g).slice(0, 200);
          const next = await restart(dv, { now: NOW });
          dv = { server: next.server, api: next.api, store: next.server.app.store, root: dv.root };
          out.devirliGeriAl = await oku(dv, ids, Rd);
        } catch (e) { out.gerial = `HATA ${String(e.message).slice(0, 300)}`; }
      }
    }
    console.log(`${name}\t${JSON.stringify(out)}`);
  } catch (e) {
    console.log(`${name}\tHATA ${String(e.message).slice(0, 400)}`);
  } finally {
    await side.server.close().catch(() => {});
    if (dv) { await dv.server.close().catch(() => {}); removeTestDir(dv.root); }
  }
}
