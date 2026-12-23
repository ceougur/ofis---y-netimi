// Bağımsız dar kontrol sürücüsü: kod kökü (KOK) verilen ağaçta sunucuyu açar, aynı işlemleri uygular.
import { pathToFileURL } from "node:url";
import path from "node:path";
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
export const KOKLER = { dene: "/root/destek-ortam/ana-yk/uc-dene3", son: "/root/destek-ortam/ana-yk/aday2-254", aday: "/root/destek-ortam/ana-yk/aday-254", uc: "/root/destek-ortam/ana-yk/d1t2-254", b7: "/root/destek-ortam/ana-yk/b7-eski", y253: "/root/destek-ortam/ana-yk/son3" };
export const yukle = async kod => {
  const kok = KOKLER[kod];
  const al = f => import(pathToFileURL(path.join(kok, f)).href);
  const o = await al("test/banka-210-ortak.mjs");
  const h = await al("test/helpers.mjs");
  return { kok, boot: o.boot, apiOf: o.apiOf, loginAdmin: h.loginAdmin, startTestServer: h.startTestServer };
};
export const kurus = v => Math.round((Number(v) || 0) * 100);
export const hucre = t => kurus(String(t ?? "").replace(/\./g, "").replace(",", ".").replace(/[^\d.-]/g, ""));
export function saat(ilk) { let gun = ilk, t0 = Date.now(); return { now: () => new Date(new Date(`${gun}T10:00:00`).getTime() + (Date.now() - t0)), gun: y => { gun = y; t0 = Date.now(); } }; }
export const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const bekle = ms => new Promise(r => setTimeout(r, ms));
export const at = (url, c) => (c === "sirket-001" ? url : `${url}${url.includes("?") ? "&" : "?"}hofCompany=${c}`);
export class Red extends Error {}
const bos = { cash: [], cheques: [], endorse: [] };
export function islem(api, C0, adres = u => at(u, C0)) {
  const w = u => adres(`/api/workspace/${u}`);
  const ok = async (ad, pr) => { const r = await pr; if (!(r.status >= 200 && r.status < 300)) throw new Red(`${ad}: ${r.status} ${JSON.stringify(r.data?.error ?? r.error ?? r.data).slice(0, 220)}`); return r.data; };
  const p = {
    api, w, ok, company: C0,
    cari: async (name, type = "customer", ek = {}) => (await ok("cari", api.post(w("accounts"), { name, type, ...ek }))).id,
    fatura: async (C, gun, fiyat, { kind = "sale", vade = "", taksit = null, pesin = 0 } = {}) => {
      const payment = { ...bos, ...(pesin ? { cash: [{ method: "cash", amount: String(pesin) }] } : {}), ...(taksit ? { rest: "installments", installments: taksit } : { rest: "open", ...(vade ? { dueDate: vade } : {}) }) };
      const f = await ok(`fatura ${gun}`, api.post(w("invoices"), { kind, accountId: C, issueDate: gun, ...(kind === "purchase" ? { number: `A${String(C).slice(-10)}-${gun}-${Math.round(fiyat)}` } : {}), lines: [{ name: "Hizmet", qty: 1, unitPrice: fiyat, discountRate: 0, vatRate: 0 }], payment, force: true, cashForce: true }));
      const o = await ok("fatura oku", api.get(w(`invoices/${f.id}`)));
      return { id: f.id, line: o.lines[0].id, kind, fiyat, no: o.number, planId: o.planId || "" };
    },
    iade: (C, f, gun, fiyat) => ok(`iade ${gun}`, api.post(w("invoices"), { kind: `${f.kind}_return`, accountId: C, originalId: f.arsiv || f.id, issueDate: gun, lines: [{ originLineId: f.line, name: "Hizmet", qty: 1, unitPrice: fiyat, discountRate: 0, vatRate: 0 }], payment: { ...bos, rest: "open" }, force: true, cashForce: true })),
    kayit: (C, kind, amount, date, ek = {}) => ok(`${kind} ${date}`, api.post(w(`accounts/${C}/entries`), { kind, amount: String(amount), date, note: `${kind} ${amount}`, method: "cash", similarOk: true, cashForce: true, ...ek })),
    supheli: (C, amount, date) => ok("şüpheli", api.post(w(`accounts/${C}/doubtful`), { amount: String(amount), date, reason: "other" })),
    kayitlar: async C => (await ok("şüpheli kayıtlar", api.get(w(`accounts/${C}/doubtful`)))).records,
    kart: async (C, gun, total, count, firstDue) => { const k = await ok("kart", api.post(w("plans"), { name: "Kart", registeredOn: gun, total: String(total), accountId: C, mode: "auto", count: String(count), firstDue, coversBalance: false })); return k.id ?? k.plan.id; },
    plan: id => ok("kart oku", api.get(w(`plans/${id}`))),
    secici: async C => { const r = await ok("Kapatılacak", api.get(w(`invoices?tab=all&status=issued&pay=open&side=sale&account=${C}&limit=200`))); return [...(r.invoices || []).filter(x => !x.planId), ...(r.devirKalemleri || [])].map(x => ({ id: x.id, no: x.number, kalan: kurus(x.remaining ?? x.open) })); },
    rapor: (id, q = "") => ok(id, api.get(w(`report-center/${id}${q ? `?${q}` : ""}`))),
    mutabakat: async () => { const s = await ok("Mutabakat", api.get(w("ledger/integrity"))); return s.ok ? "" : JSON.stringify(s.checks.filter(x => x.ok === false)).slice(0, 1200); },
  };
  return p;
}
export async function devret(api, company, cutoff) {
  const on = async (url, id, bit) => { for (let i = 0; i < 12000; i += 1) { const j = (await api.get(`${url}/${id}`)).data; if (bit(j)) return j; await bekle(25); } throw new Error("devir süresi doldu"); };
  const b = await api.post("/api/admin/devir/preview", { company, cutoff, option: "borc-alacak" });
  if (b.status !== 200) throw new Error(`ön izleme ${b.status} ${JSON.stringify(b.data).slice(0, 300)}`);
  const pr = await on("/api/admin/devir/preview", b.data.id, j => j.state !== "running");
  if (pr.state !== "done") throw new Error(`ön izleme ${JSON.stringify(pr).slice(0, 900)}`);
  const u = await api.post("/api/admin/devir/uygula", { company, cutoff, option: "borc-alacak", previewId: pr.id });
  if (u.status !== 200) throw new Error(`uygula ${u.status} ${JSON.stringify((u.data?.data?.nedenler || u.data?.nedenler || [u.data]).slice(0, 3)).slice(0, 2500)}`);
  const son = await on("/api/admin/devir/uygula", u.data.id, j => j.state !== "running");
  if (son.state !== "done") throw new Error(`devir ${JSON.stringify(son).slice(0, 900)}`);
  return son;
}
/** Bir carinin görünen hâli. */
export async function oku(p, o, raporlar) {
  const c = await p.ok("cari oku", p.api.get(p.w(`accounts/${o.C}`)));
  const t = c.totals;
  const kart = [];
  for (const id of o.k) {
    const r = await p.api.get(p.w(`plans/${id}`));
    kart.push(r.status === 200 ? `${kurus(r.data.totals.remaining)}[${r.data.items.map(i => `${i.dueDate}:${kurus(i.remaining)}`).join(" ")}]` : `yok${r.status}`);
  }
  const af = await p.rapor("acik-faturalar", `account=${o.C}`);
  const s = ad => af.headers.indexOf(ad);
  return {
    bakiye: kurus(t.balance), gecikmis: kurus(t.overdueDebt), gecikmisAlacak: kurus(t.overdueCredit ?? t.overduePayable), supheli: kurus(t.doubtfulQueue), kart: kart.join(" | "),
    acikFatura: af.rows.map(r => `${r[s("Fatura No")]}~${r[s("Vade")]}~${hucre(r[s("Kalan")])}`).sort().join(" ; "),
    ...Object.fromEntries(Object.entries(raporlar).map(([ad, m]) => [ad, m.get(o.ad) || ""])),
  };
}
/** Bütün carilerin raporları: ad → satır metinleri. */
export async function raporlar(p, adlar) {
  const out = {};
  const al = async (id, q) => (await p.rapor(id, q)).rows;
  for (const [id, sorgular] of [["alacak-yaslandirma", [""]], ["geciken-taksitler", [""]], ["taksit-vadeleri", ["from=2026-01-01&to=2027-01-31", "from=2027-02-01&to=2027-02-28", "from=2027-03-01&to=2027-03-31", "from=2027-04-01&to=2030-12-31"]]]) {
    const m = new Map();
    for (const q of sorgular) { const r = await p.rapor(id, q); if (r.total !== undefined && r.rows.length < r.total) out.kesik = `${id} ${r.rows.length}/${r.total}`; for (const row of r.rows) { const ad = adlar.find(x => row.includes(x)); if (ad) m.set(ad, `${m.get(ad) || ""}${row.map(String).join("·")}\n`); } }
    out[id] = m;
  }
  const kesik = out.kesik; delete out.kesik;
  return { raporlar: out, kesik };
}
