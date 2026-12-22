import path from "node:path";
import { pathToFileURL } from "node:url";
export const ROOT = process.env.ROOT;
export const imp = p => import(pathToFileURL(path.join(ROOT, p)).href);
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
export const { boot } = await imp("test/banka-210-ortak.mjs");
export const d4b2 = await imp("test/fixtures/devir-d4b2-ortak.mjs");
export const d4b1 = await imp("test/fixtures/devir-d4b1-ortak.mjs");
export const d4c1 = await imp("test/fixtures/devir-d4c1-ortak.mjs");
export const d4c2 = await imp("test/fixtures/d4c2-yenile-ortak.mjs");
export const surum = await imp("test/guvenilirlik/surumler.mjs");
export const kr = v => Math.round((Number(v) || 0) * 100);
export function saat(ilk) {
  let gun = ilk, t0 = Date.now();
  return { now: () => new Date(new Date(`${gun}T10:00:00`).getTime() + (Date.now() - t0)), gun: y => { gun = y; t0 = Date.now(); }, bugun: () => gun };
}
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const bos = { cash: [], cheques: [], endorse: [] };
export function odeme(o) { // o: {tip, vade, n, ilk, pesin}
  const cash = o.pesin ? [{ amount: o.pesin, method: "cash" }] : [];
  return o.tip === "taksit" ? { ...bos, cash, rest: "installments", installments: { count: o.n, firstDue: o.ilk, everyMonths: 1 } } : { ...bos, cash, rest: "open", ...(o.vade ? { dueDate: o.vade } : {}) };
}
/** Bir adımı uygular. c: { C, f: {ad: {id,line,kind,kalem}}, r: {}, plan } ; dönüş: durum metni. */
export function surucu(api, company) {
  const w = u => d4b2.at(`/api/workspace/${u}`, company);
  const satir = (qty, fiyat, kdv) => ({ name: "Hizmet", qty, unitPrice: fiyat, discountRate: 0, vatRate: kdv || 0 });
  const hedef = (c, ad) => c.f[ad]?.kalem ?? c.f[ad]?.id ?? "";
  const durum = r => (r.status < 300 ? "ok" : `${r.status} ${r.code || ""} ${String(r.error || r.data?.error || "").slice(0, 160)}`);
  const F = {
    cari: async (c, a) => { const r = await api.post(w("accounts"), { name: c.ad, type: a.type || "customer" }); c.C = r.data.id; return r; },
    fatura: async (c, a, g) => {
      const kind = a.kind || "sale";
      const r = await api.post(w("invoices"), { kind, accountId: c.C, issueDate: g, ...(kind === "purchase" ? { number: `AL-${c.ad}-${a.ad}` } : {}), lines: [satir(a.qty, a.fiyat, a.kdv)], payment: odeme(a.ode), force: true, cashForce: true });
      if (r.status < 300) { const o = (await api.get(w(`invoices/${r.data.id}`))).data; c.f[a.ad] = { id: r.data.id, line: o.lines[0].id, kind, fiyat: a.fiyat, kdv: a.kdv }; }
      return r;
    },
    iade: async (c, a, g) => {
      const f = c.f[a.f]; if (!f) return { status: 499, error: "fatura yok" };
      const r = await api.post(w("invoices"), { kind: `${f.kind}_return`, accountId: c.C, originalId: f.id, issueDate: g, ...(f.kind === "purchase" ? { number: "" } : {}), lines: [{ originLineId: f.line, ...satir(a.qty, f.fiyat, f.kdv) }], payment: { ...bos, rest: "open" }, force: true, cashForce: true });
      if (r.status < 300) c.r[a.ad] = { id: r.data.id, f: a.f, g };
      return r;
    },
    iadeDuzenle: async (c, a) => {
      const x = c.r[a.ad]; if (!x) return { status: 499, error: "iade yok" }; const f = c.f[x.f];
      const r = await api.post(w(`invoices/${x.id}/edit`), { kind: `${f.kind}_return`, accountId: c.C, originalId: f.id, issueDate: x.g, lines: [{ originLineId: f.line, ...satir(a.qty, f.fiyat, f.kdv) }], payment: { ...bos, rest: "open" }, force: true, cashForce: true });
      if (r.status < 300 && r.data.id) x.id = r.data.id;
      return r;
    },
    iptal: async (c, a) => { const x = c.r[a.ad]; if (!x) return { status: 499, error: "iade yok" }; return api.post(w(`invoices/${x.id}/cancel`), { reason: "deneme", cashForce: true, negativeOk: true, force: true }); },
    kayit: async (c, a, g) => api.post(w(`accounts/${c.C}/entries`), { kind: a.kind, amount: String(a.tutar), date: g, note: a.note || a.kind, method: "cash", similarOk: true, cashForce: true, ...(a.f ? { invoiceId: hedef(c, a.f) } : {}) }).then(r => { if (r.status < 300 && a.ad) c.e = { ...(c.e || {}), [a.ad]: r.data.entry?.id || r.data.entryId || r.data.id }; return r; }),
    karttan: async (c, a, g) => {
      const planlar = (await api.get(w(`accounts/${c.C}`))).data.plans || []; const p = planlar[a.i || 0]; if (!p) return { status: 499, error: "kart yok" };
      return api.post(w(`plans/${p.id}/entries`), { kind: "in", amount: String(a.tutar), method: "cash", date: g, similarOk: true, cashForce: true });
    },
    supheli: async (c, a, g) => api.post(w(`accounts/${c.C}/doubtful`), { amount: String(a.tutar), date: g, reason: "other" }),
    kart: async (c, a, g) => api.post(w("plans"), { name: `Mevcut ${c.ad}`, registeredOn: g, total: String(a.tutar), accountId: c.C, mode: "auto", count: "3", firstDue: a.ilk, coversBalance: true }),
    mahsup: async (c, a, g) => { const f = c.f[a.f], k = c.f[a.k]; if (!f || !k) return { status: 499, error: "fatura yok" }; return api.post(w(`invoices/${f.id}/offsets`), { counterType: "invoice", counterId: k.id, amount: String(a.tutar), date: g }); },
    cek: async (c, a, g) => { const r = await api.post(w("cheques"), { direction: a.yon || "in", instrument: "cheque", serialNo: `C-${c.ad}-${g}`, bank: "Akbank", accountId: c.C, amount: String(a.tutar), issueDate: g, dueDate: a.vade, ...(a.f ? { invoiceId: hedef(c, a.f) } : {}) }); return r; },
  };
  F.stokSat = async (c, a, g) => { const u = await api.post(w("stock"), { name: `Urun ${c.ad}`, unit: "Adet", minQty: "", unitPrice: "300", openingQty: "10", openingCash: false, openingDate: "2026-11-01" }); c.u = u.data.id; return api.post(w(`stock/${c.u}/moves`), { kind: "out", qty: "3", unitPrice: "300", pay: "account", accountId: c.C, date: g, force: true, installments: { count: 3, firstDue: a.ilk, everyMonths: 1 } }); };
  F.stokIade = async (c, a, g) => api.post(w(`stock/${c.u}/moves`), { kind: "in", reason: "return", qty: String(a.qty), unitPrice: "300", pay: "account", accountId: c.C, date: g, force: true });
  const uygula = async (c, a, g) => { try { return `${g} ${a.t}: ${durum(await F[a.t](c, a, g))}`; } catch (e) { return `${g} ${a.t}: HATA ${e.message.slice(0, 120)}`; } };
  const oku = async c => {
    const cari = (await api.get(w(`accounts/${c.C}`))).data; const kart = [];
    for (const k of cari.plans || []) { const d = (await api.get(w(`plans/${k.id}`))).data; const t = d.totals; kart.push([kr(t.total), kr(t.paid), kr(t.returned), kr(t.remaining), kr(t.overdue)].join("/")); }
    const t = cari.totals;
    const rap = await api.get(d4b2.at(`/api/workspace/report-center/acik-faturalar?account=${c.C}`, company));
    return { bakiye: kr(t.balance), gb: kr(t.overdueDebt), ga: kr(t.overdueCredit ?? t.overduePayable), sup: kr(t.doubtfulQueue), kart: kart.sort().join(" "), ozet: rap.data.summary || rap.data.totals || null, acik: rap.status === 200 ? (rap.data.rows || []) : [`RAPOR ${rap.status}`], toplamlar: t };
  };
  const mutabakat = async () => { const r = (await api.get(w("ledger/integrity"))).data; return r.ok ? "TAMAM" : JSON.stringify(r.checks?.filter(x => x.ok === false) || r).slice(0, 1500); };
  return { uygula, oku, mutabakat, w };
}
export async function devirYap(api, company, cutoff = "2026-12-31") {
  for (let m = 1; m <= 12; m += 1) await api.post(d4b2.at("/api/workspace/tax/vat-offset", company), { month: `${cutoff.slice(0, 4)}-${String(m).padStart(2, "0")}` }); // KDV yoksa ret — önemsiz
  const preview = await d4b1.previewOf(api, { company, cutoff });
  if (preview.state !== "done") return { dur: `ön izleme ${JSON.stringify(preview).slice(0, 1500)}`, preview };
  const st = await api.post("/api/admin/devir/uygula", { company, cutoff, option: "borc-alacak", previewId: preview.id });
  if (st.status !== 200) return { dur: `uygula ${st.status} ${JSON.stringify(st.data).slice(0, 3000)}`, preview };
  const job = await d4b2.waitJob(api, st.data.id);
  return job.state === "done" ? { preview, job } : { dur: `iş ${JSON.stringify(job.nedenler || job.error || job).slice(0, 3000)}`, preview, job };
}
