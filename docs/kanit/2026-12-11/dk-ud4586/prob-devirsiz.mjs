// dk-ud4586 — dar kontrol sondası (devirsiz yol). Kullanım: ROOT=<kod kökü> SENARYO=<ad,ad|hepsi> TZ=<tz> node prob-devirsiz.mjs
// Programın kendi API'siyle (lisans servisi yok — HUKUK_LICENSE_URL=127.0.0.1:9) kurgu kurar, kart / fatura / cari / Alacak Yaşlandırma / Mutabakat sayılarını yazar.
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const ROOT = process.env.ROOT;
const { boot } = await import(`${ROOT}/test/banka-210-ortak.mjs`);
const NOW = { time: "2027-01-15T10:00:00+03:00", fixed: true };
const kurus = v => Math.round((Number(v) || 0) * 100);
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const bekle = (ms = 15) => new Promise(r => setTimeout(r, ms));
const ok = async (label, p) => {
  const res = await p;
  if (!(res.status >= 200 && res.status < 300)) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
  return res.data;
};
const lockTo = async (api, day) => { await bekle(); await ok(`kilit ${day}`, api.put("/api/admin/period-lock", { lockedUntil: day, force: true })); await bekle(); };
let NO = 0;
const numOf = kind => (kind === "purchase" || kind === "purchase_return" ? { number: `TDR${Date.now()}${++NO}` } : {});
const sale = (api, C, date, amount, kind = "sale", name = "Eski Hizmet") =>
  ok(`fatura ${date}`, api.post("/api/workspace/invoices", { kind, ...numOf(kind), accountId: C, issueDate: date, lines: [{ name, qty: 1, unitPrice: amount, discountRate: 0, vatRate: 0 }], payment: { ...pay }, force: true, cashForce: true }));
const nakit = amount => ({ cash: [{ amount, method: "cash" }], cheques: [], endorse: [], rest: "none" });

async function kur(api, o = {}) {
  const { kind = "sale", qty = 3, count = 3, tahsil = [["2026-12-10", 300]], bagsiz = [], diger = 0, pesin = 0, firstDue = "2027-02-01" } = o;
  const ids = { kind };
  ids.C = (await ok("cari", api.post("/api/workspace/accounts", { name: "Sonda Cari", type: kind === "sale" ? "customer" : "supplier", registeredOn: "2026-10-01" }))).id;
  if (diger) ids.D = (await sale(api, ids.C, "2026-11-01", diger, kind)).id;
  const payment = pesin ? { cash: [{ amount: pesin, method: "cash" }], cheques: [], endorse: [], rest: "installments", installments: { count, firstDue } } : { ...pay, rest: "installments", installments: { count, firstDue } };
  const f = await ok("taksitli fatura", api.post("/api/workspace/invoices", { kind, ...numOf(kind), accountId: ids.C, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment, force: true, cashForce: true }));
  ids.F = f.id; ids.P = f.planId || f.plan?.id;
  if (!ids.P) throw new Error("kart yok " + JSON.stringify(f).slice(0, 300));
  ids.line = f.lines?.[0]?.id || (await ok("fatura", api.get(`/api/workspace/invoices/${ids.F}`))).lines[0].id;
  const pk = kind === "sale" ? "in" : "out";
  for (const [date, amount] of tahsil) await ok("kart tahsilatı", api.post(`/api/workspace/plans/${ids.P}/entries`, { kind: pk, amount: String(amount), method: "cash", date, cashForce: true }));
  for (const [date, amount] of bagsiz) await ok("bağsız", api.post(`/api/workspace/accounts/${ids.C}/entries`, { kind: pk, amount: String(amount), date, method: "cash", cashForce: true, similarOk: true, note: "bağsız" }));
  return ids;
}
const iade = async (api, ids, qty, date = "2027-01-10", odeme = {}) =>
  (await ok("iade", api.post("/api/workspace/invoices", { kind: ids.kind === "sale" ? "sale_return" : "purchase_return", ...numOf(ids.kind === "sale" ? "sale_return" : "purchase_return"), accountId: ids.C, originalId: ids.F, issueDate: date, lines: [{ originLineId: ids.line, qty }], payment: odeme, force: true, cashForce: true }))).id;
const kartTahsilat = (api, ids, date, amount) => ok("kart tahsilatı", api.post(`/api/workspace/plans/${ids.P}/entries`, { kind: ids.kind === "sale" ? "in" : "out", amount: String(amount), method: "cash", date, cashForce: true }));

let LAST = null;
async function oku(ctx, ids, R = []) {
  LAST = { ids, R };
  const { api, store } = ctx;
  const plan = await ok("kart", api.get(`/api/workspace/plans/${ids.P}`));
  const totals = plan.totals || plan.plan?.totals || {};
  const items = plan.items || plan.plan?.items || [];
  const open = async id => { const inv = await ok("fatura", api.get(`/api/workspace/invoices/${id}`)); return kurus("ownOpen" in inv ? inv.ownOpen : inv.open); };
  const acc = await ok("cari", api.get(`/api/workspace/accounts/${ids.C}`));
  const integ = await api.get("/api/workspace/ledger/integrity");
  const idata = integ.data || {};
  const red = (idata.checks || idata.items || []).filter(c => c && (c.ok === false || c.status === "fail" || c.level === "error")).map(c => c.id || c.key || c.title);
  return {
    kart: [kurus(totals.total), kurus(totals.paid), kurus(totals.remaining)],
    pmk: kurus(totals.paid) + kurus(totals.remaining) === kurus(totals.total) ? "=" : "≠",
    taksit: items.map(i => `${i.dueDate}:${kurus(i.amount)}/${kurus(i.remaining)}`).join(" "),
    dbKart: kurus(store.get("SELECT total FROM plans WHERE id = ?", ids.P)?.total),
    f: await open(ids.F),
    d: ids.D ? await open(ids.D) : null,
    g: await Promise.all((ids.G || []).map(open)),
    r: await Promise.all(R.map(open)),
    isaret: R.map(id => store.get("SELECT json_extract(payment_json, '$.lockAwareReturn') AS v FROM invoices WHERE id = ?", id)?.v ?? null),
    bakiye: kurus(acc.totals?.balance),
    gecikmis: kurus(acc.totals?.overdueDebt),
    mutabakat: integ.status === 200 ? (idata.ok === false ? `KIRMIZI ${JSON.stringify(red).slice(0, 200)}` : "ok") : `durum ${integ.status}`,
  };
}

const S = {};
// Temel — B2 (sağlama)
S.B2 = async ctx => { const ids = await kur(ctx.api, { diger: 1000 }); await lockTo(ctx.api, "2026-12-31"); const R = await iade(ctx.api, ids, 3); return { son: await oku(ctx, ids, [R]) }; };
// (a) kilit zinciri: 31.12 sonra 05.01.2027, iade 10.01
S.ZINCIR = async ctx => { const ids = await kur(ctx.api, { diger: 1000 }); await lockTo(ctx.api, "2026-12-31"); await lockTo(ctx.api, "2027-01-05"); const R = await iade(ctx.api, ids, 3); return { son: await oku(ctx, ids, [R]) }; };
// (a) kilit iadeden SONRA iadenin gününü de kapsayacak şekilde ileri alınır (12.01.2027)
S.ILERI = async ctx => { const ids = await kur(ctx.api, { diger: 1000 }); await lockTo(ctx.api, "2026-12-31"); const R = await iade(ctx.api, ids, 3); const once = await oku(ctx, ids, [R]); await lockTo(ctx.api, "2027-01-12"); return { once, son: await oku(ctx, ids, [R]) }; };
// (a) KS39-1: kilit kaldırılır, sonra yeniden konur
S.KS39 = async ctx => { const ids = await kur(ctx.api, { diger: 1000 }); await lockTo(ctx.api, "2026-12-31"); const R = await iade(ctx.api, ids, 3); const once = await oku(ctx, ids, [R]); await lockTo(ctx.api, ""); const kalkik = await oku(ctx, ids, [R]); await lockTo(ctx.api, "2026-12-31"); return { once, kalkik, son: await oku(ctx, ids, [R]) }; };
// (a) kilit faturanın gününden önceye geri alınır (30.11.2026)
S.GERI = async ctx => { const ids = await kur(ctx.api, { diger: 1000 }); await lockTo(ctx.api, "2026-12-31"); const R = await iade(ctx.api, ids, 3); await lockTo(ctx.api, "2026-11-30"); return { son: await oku(ctx, ids, [R]) }; };
// K2 varyantları
S.K2 = async ctx => { const ids = await kur(ctx.api, { diger: 1000 }); await lockTo(ctx.api, "2026-12-31"); const R = await iade(ctx.api, ids, 1); return { son: await oku(ctx, ids, [R]) }; };
// (b) kartın kendi tahsilatı iadeden SONRA (12.01)
S.K2_SONRA_TAHSIL = async ctx => { const ids = await kur(ctx.api, { diger: 1000 }); await lockTo(ctx.api, "2026-12-31"); const R = await iade(ctx.api, ids, 1); await kartTahsilat(ctx.api, ids, "2027-01-12", 100); return { son: await oku(ctx, ids, [R]) }; };
S.B2_SONRA_TAHSIL = async ctx => { const ids = await kur(ctx.api, { diger: 1000 }); await lockTo(ctx.api, "2026-12-31"); const R = await iade(ctx.api, ids, 3); await kartTahsilat(ctx.api, ids, "2027-01-12", 100); return { son: await oku(ctx, ids, [R]) }; };
// (b) aynı faturaya İKİ iade: 1 adet (10.01) sonra 2 adet (11.01); ve tersi
S.IKI_IADE_12 = async ctx => { const ids = await kur(ctx.api, { diger: 1000 }); await lockTo(ctx.api, "2026-12-31"); const R1 = await iade(ctx.api, ids, 1); const R2 = await iade(ctx.api, ids, 2, "2027-01-11"); return { son: await oku(ctx, ids, [R1, R2]) }; };
S.IKI_IADE_21 = async ctx => { const ids = await kur(ctx.api, { diger: 1000 }); await lockTo(ctx.api, "2026-12-31"); const R1 = await iade(ctx.api, ids, 2); const R2 = await iade(ctx.api, ids, 1, "2027-01-11"); return { son: await oku(ctx, ids, [R1, R2]) }; };
// (b) ikinci iade kilitsiz yazılmış ilk iadeden sonra: R1 kilitsiz (lockFirst false), kilit, R2 kilitli
S.KARMA_IADE = async ctx => { const ids = await kur(ctx.api, { diger: 1000 }); const R1 = await iade(ctx.api, ids, 1, "2026-12-20"); await lockTo(ctx.api, "2026-12-31"); const R2 = await iade(ctx.api, ids, 2); return { son: await oku(ctx, ids, [R1, R2]) }; };
// (b) taksit sayısı 1 ve 12
S.T1 = async ctx => { const ids = await kur(ctx.api, { diger: 1000, count: 1, tahsil: [] }); await lockTo(ctx.api, "2026-12-31"); const R = await iade(ctx.api, ids, 2); return { son: await oku(ctx, ids, [R]) }; };
S.T12 = async ctx => { const ids = await kur(ctx.api, { diger: 1000, count: 12 }); await lockTo(ctx.api, "2026-12-31"); const R = await iade(ctx.api, ids, 3); return { son: await oku(ctx, ids, [R]) }; };
S.T12_K = async ctx => { const ids = await kur(ctx.api, { diger: 1000, count: 12 }); await lockTo(ctx.api, "2026-12-31"); const R = await iade(ctx.api, ids, 1); return { son: await oku(ctx, ids, [R]) }; };
// (b) peşin + kart karışık (peşin 300 nakit, kart 2 × 300), iade 900, eski borç 1.000
S.PESIN = async ctx => { const ids = await kur(ctx.api, { diger: 1000, pesin: 300, count: 2, tahsil: [] }); await lockTo(ctx.api, "2026-12-31"); const R = await iade(ctx.api, ids, 3); return { son: await oku(ctx, ids, [R]) }; };
S.PESIN_K = async ctx => { const ids = await kur(ctx.api, { diger: 1000, pesin: 300, count: 2, tahsil: [] }); await lockTo(ctx.api, "2026-12-31"); const R = await iade(ctx.api, ids, 1); return { son: await oku(ctx, ids, [R]) }; };
// (b)(i) kilitli dönemde kısmen bağsız ödenmiş taksit: K (D yok) + 15.12 bağsız 150
S.KISMI = async ctx => { const ids = await kur(ctx.api, { bagsiz: [["2026-12-15", 150]] }); await lockTo(ctx.api, "2026-12-31"); const R = await iade(ctx.api, ids, 1); return { son: await oku(ctx, ids, [R]) }; };
S.KISMI_B = async ctx => { const ids = await kur(ctx.api, { bagsiz: [["2026-12-15", 150]] }); await lockTo(ctx.api, "2026-12-31"); const R = await iade(ctx.api, ids, 3); return { son: await oku(ctx, ids, [R]) }; };
// (i) kilitten SONRA kart tahsilatı (K+1) + iade; kilitten önce kart tahsilatı yok
S.SONRA_KART_ONCE = async ctx => { const ids = await kur(ctx.api, { diger: 1000, tahsil: [] }); await lockTo(ctx.api, "2026-12-31"); await kartTahsilat(ctx.api, ids, "2027-01-02", 300); const R = await iade(ctx.api, ids, 1); return { son: await oku(ctx, ids, [R]) }; };
S.SONRA_KART_ONCE_B = async ctx => { const ids = await kur(ctx.api, { diger: 1000, tahsil: [] }); await lockTo(ctx.api, "2026-12-31"); await kartTahsilat(ctx.api, ids, "2027-01-02", 300); const R = await iade(ctx.api, ids, 3); return { son: await oku(ctx, ids, [R]) }; };
// (b) geri ödemeli iade (nakit 100) + D 1.000, iade 1 adet (açığın içinde; faturaya 200)
S.K2_GERIODE = async ctx => { const ids = await kur(ctx.api, { diger: 1000 }); await lockTo(ctx.api, "2026-12-31"); const R = await iade(ctx.api, ids, 1, "2027-01-10", nakit(100)); return { son: await oku(ctx, ids, [R]) }; };
// alış iadesi (alış faturası + kendi kartı 3 × 300, ödeme 300, eski alış borcu 1.000)
S.ALIS_B2 = async ctx => { const ids = await kur(ctx.api, { kind: "purchase", diger: 1000 }); await lockTo(ctx.api, "2026-12-31"); const R = await iade(ctx.api, ids, 3); return { son: await oku(ctx, ids, [R]) }; };
S.ALIS_K2 = async ctx => { const ids = await kur(ctx.api, { kind: "purchase", diger: 1000 }); await lockTo(ctx.api, "2026-12-31"); const R = await iade(ctx.api, ids, 1); return { son: await oku(ctx, ids, [R]) }; };
// (b) iade silme (DELETE) — iptalden ayrı yol varsa
S.SIL = async ctx => { const ids = await kur(ctx.api, { diger: 1000 }); await lockTo(ctx.api, "2026-12-31"); const R = await iade(ctx.api, ids, 3); const d = await ctx.api.del(`/api/workspace/invoices/${R}`); return { silYanit: `${d.status} ${JSON.stringify(d.data).slice(0, 160)}`, son: await oku(ctx, ids, []) }; };

const iadeDuzenle = async (api, ids, R, qty) => {
  const ret = await ok("iade", api.get(`/api/workspace/invoices/${R}`));
  await ok(`iade düzenle (${qty})`, api.post(`/api/workspace/invoices/${R}/edit`, { kind: "sale_return", accountId: ids.C, originalId: ids.F, number: ret.number, issueDate: "2027-01-10", lines: [{ originLineId: ids.line, qty }], payment: {}, force: true, cashForce: true }));
};
S.K2_KALKIK = async ctx => { const ids = await kur(ctx.api, { diger: 1000 }); await lockTo(ctx.api, "2026-12-31"); const R = await iade(ctx.api, ids, 1); await lockTo(ctx.api, ""); return { kalkik: await oku(ctx, ids, [R]) }; };
S.KS39_DUZENLE = async ctx => { const ids = await kur(ctx.api, { diger: 1000 }); await lockTo(ctx.api, "2026-12-31"); const R = await iade(ctx.api, ids, 3); await lockTo(ctx.api, ""); await iadeDuzenle(ctx.api, ids, R, 3); const kalkik = await oku(ctx, ids, [R]); await lockTo(ctx.api, "2026-12-31"); const son = await oku(ctx, ids, [R]); ctx = await ctx.restart(); return { kalkik, son, acilis: await oku(ctx, ids, [R]) }; };
S.KS39_ACILIS = async ctx => { const ids = await kur(ctx.api, { diger: 1000 }); await lockTo(ctx.api, "2026-12-31"); const R = await iade(ctx.api, ids, 3); await lockTo(ctx.api, ""); ctx = await ctx.restart(); const kalkikAcilis = await oku(ctx, ids, [R]); await lockTo(ctx.api, "2026-12-31"); const son = await oku(ctx, ids, [R]); ctx = await ctx.restart(); return { kalkikAcilis, son, acilis: await oku(ctx, ids, [R]) }; };
// (b) carinin kapsayan Mevcut Borç kartı (D'yi taşır, 2 × 500, ilk vade 05.01.2027) + F'nin kendi kartı; iade 900 → artan bağsız (MB kartının en eski taksiti), uzantı MB kartına uzanmaz
S.MB_KART = async ctx => {
  const ids = await kur(ctx.api, { diger: 1000 });
  const mb = await ok("MB", ctx.api.post("/api/workspace/plans", { name: "Sonda Cari", registeredOn: "2026-11-02", total: "1000", accountId: ids.C, mode: "auto", count: "2", firstDue: "2027-01-05", coversBalance: true }));
  const MB = mb.id ?? mb.plan?.id;
  await lockTo(ctx.api, "2026-12-31");
  const R = await iade(ctx.api, ids, 3);
  const out = await oku(ctx, ids, [R]);
  const p = await ok("MB", ctx.api.get(`/api/workspace/plans/${MB}`));
  const t = p.totals || p.plan?.totals || {};
  out.mb = [kurus(t.total), kurus(t.paid), kurus(t.remaining)];
  out.mbTaksit = (p.items || p.plan?.items || []).map(i => `${i.dueDate}:${kurus(i.amount)}/${kurus(i.remaining)}`).join(" ");
  return { son: out };
};
S.MB_KART_K = async ctx => {
  const ids = await kur(ctx.api, { diger: 1000 });
  const mb = await ok("MB", ctx.api.post("/api/workspace/plans", { name: "Sonda Cari", registeredOn: "2026-11-02", total: "1000", accountId: ids.C, mode: "auto", count: "2", firstDue: "2027-01-05", coversBalance: true }));
  const MB = mb.id ?? mb.plan?.id;
  await lockTo(ctx.api, "2026-12-31");
  const R = await iade(ctx.api, ids, 1);
  const out = await oku(ctx, ids, [R]);
  const p = await ok("MB", ctx.api.get(`/api/workspace/plans/${MB}`));
  const t = p.totals || p.plan?.totals || {};
  out.mb = [kurus(t.total), kurus(t.paid), kurus(t.remaining)];
  out.mbTaksit = (p.items || p.plan?.items || []).map(i => `${i.dueDate}:${kurus(i.amount)}/${kurus(i.remaining)}`).join(" ");
  return { son: out };
};
// (b) taksit vadesi sonradan değişir (kilitten ÖNCE: 3. taksit 01.04 → 20.01.2027 — en eski vade artık 3. taksit); K2 iadesi 300 en eski VADEYİ kapatmalı
S.VADE = async ctx => {
  const ids = await kur(ctx.api, { diger: 1000 });
  const p = await ok("kart", ctx.api.get(`/api/workspace/plans/${ids.P}`));
  const items = p.items || p.plan?.items || [];
  const third = items.find(i => i.dueDate === "2027-04-01");
  await ok("vade değiştir", ctx.api.put(`/api/workspace/plans/${ids.P}/items/${third.id}`, { dueDate: "2027-01-20", amount: third.amount, note: "" }));
  await lockTo(ctx.api, "2026-12-31");
  const R = await iade(ctx.api, ids, 1);
  return { son: await oku(ctx, ids, [R]) };
};

// (b) iadeden önce fazla ödenmiş fatura: F'ye bağlı tahsilat 200 (kart tutarken faturanın gösterilen açığı 0 → fazla) — iadeden GELMEYEN fazla bugünkü gibi düşülür
const bagli = (api, ids, date, amount) => ok("faturaya bağlı tahsilat", api.post(`/api/workspace/accounts/${ids.C}/entries`, { kind: "in", amount: String(amount), date, method: "cash", cashForce: true, similarOk: true, invoiceId: ids.F, note: "bağlı" }));
S.FAZLA_K2 = async ctx => { const ids = await kur(ctx.api, { diger: 1000 }); await bagli(ctx.api, ids, "2026-12-12", 200); const once = await oku(ctx, ids, []); await lockTo(ctx.api, "2026-12-31"); const R = await iade(ctx.api, ids, 1); return { once, son: await oku(ctx, ids, [R]) }; };
S.FAZLA_B2 = async ctx => { const ids = await kur(ctx.api, { diger: 1000 }); await bagli(ctx.api, ids, "2026-12-12", 200); const once = await oku(ctx, ids, []); await lockTo(ctx.api, "2026-12-31"); const R = await iade(ctx.api, ids, 3); return { once, son: await oku(ctx, ids, [R]) }; };
// (a) iadenin bağlı faturası Düzenle'yle değişir: F (3 adet) → F2 (aynı carinin ikinci taksitli faturası, 3 × 300, 10.12 tahsilat 300)
S.DUZENLE_FATURA = async ctx => {
  const ids = await kur(ctx.api, { diger: 1000 });
  const f2 = await ok("F2", ctx.api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.C, issueDate: "2026-12-02", lines: [{ name: "İkinci", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true }));
  const P2 = f2.planId || f2.plan?.id; const line2 = f2.lines?.[0]?.id || (await ok("F2", ctx.api.get(`/api/workspace/invoices/${f2.id}`))).lines[0].id;
  await ok("F2 kart tahsilatı", ctx.api.post(`/api/workspace/plans/${P2}/entries`, { kind: "in", amount: "300", method: "cash", date: "2026-12-10", cashForce: true }));
  await lockTo(ctx.api, "2026-12-31");
  const R = await iade(ctx.api, ids, 3);
  const once = await oku(ctx, ids, [R]);
  const ret = await ok("iade", ctx.api.get(`/api/workspace/invoices/${R}`));
  const ed = await ctx.api.post(`/api/workspace/invoices/${R}/edit`, { kind: "sale_return", accountId: ids.C, originalId: f2.id, number: ret.number, issueDate: "2027-01-10", lines: [{ originLineId: line2, qty: 3 }], payment: {}, force: true, cashForce: true });
  const son = await oku(ctx, ids, [ed.data?.id || R]);
  const p2 = await ok("kart2", ctx.api.get(`/api/workspace/plans/${P2}`)); const t2 = p2.totals || p2.plan?.totals || {};
  son.kart2 = [kurus(t2.total), kurus(t2.paid), kurus(t2.remaining)];
  son.taksit2 = (p2.items || p2.plan?.items || []).map(i => `${i.dueDate}:${kurus(i.amount)}/${kurus(i.remaining)}`).join(" ");
  son.f2 = kurus((await ok("F2", ctx.api.get(`/api/workspace/invoices/${f2.id}`))).open);
  son.duzenle = `${ed.status} ${JSON.stringify(ed.data).slice(0, 120)}`;
  return { once, son };
};
// (a) iadenin tarihi Düzenle'yle değişir (10.01 → 05.01, kilitten sonra)
S.DUZENLE_TARIH = async ctx => { const ids = await kur(ctx.api, { diger: 1000 }); await lockTo(ctx.api, "2026-12-31"); const R = await iade(ctx.api, ids, 3); const ret = await ok("iade", ctx.api.get(`/api/workspace/invoices/${R}`)); const ed = await ctx.api.post(`/api/workspace/invoices/${R}/edit`, { kind: "sale_return", accountId: ids.C, originalId: ids.F, number: ret.number, issueDate: "2027-01-05", lines: [{ originLineId: ids.line, qty: 3 }], payment: {}, force: true, cashForce: true }); const son = await oku(ctx, ids, [R]); son.duzenle = ed.status; return { son }; };

for (const name of ["SONRA_KART_ONCE_B", "KARMA_IADE", "IKI_IADE_12", "K2_GERIODE", "KISMI_B", "PESIN", "T12", "K2_SONRA_TAHSIL"]) {
  const base = S[name];
  S[`${name}_ACILIS`] = async ctx => { const out = await base(ctx); const { ids, R } = LAST; ctx = await ctx.restart(); out.acilis = await oku(ctx, ids, R); return out; };
}

const want = (process.env.SENARYO || "hepsi") === "hepsi" ? Object.keys(S) : process.env.SENARYO.split(",");
import { mkdtempSync, rmSync } from "node:fs";
import path from "node:path";
const bootAt = async dirs => {
  const ctx = await boot({ now: NOW, ...dirs });
  ctx.restart = async () => { await ctx.server.close(); CUR = await bootAt(dirs); return CUR; };
  return ctx;
};
let CUR = null;
for (const name of want) {
  const root = mkdtempSync(path.join(process.env.TMPDIR || "/tmp", "dkud-"));
  const dirs = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups") };
  CUR = await bootAt(dirs);
  try {
    const out = await S[name](CUR);
    console.log(`${name}\t${JSON.stringify(out)}`);
  } catch (e) {
    console.log(`${name}\tHATA ${String(e.message).slice(0, 300)}`);
  } finally {
    await CUR.server.close().catch(() => {});
    rmSync(root, { recursive: true, force: true });
  }
}
