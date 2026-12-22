// dk-ks413 — üç kodda (aday / v2.5.2 / taban) aynı işlem dizisini koşan ortak araç. Kullanım: node <senaryo>.mjs <kod klasörü>  (çıktı: JSON satırları)
import path from "node:path";
import { pathToFileURL } from "node:url";
export const KOD = path.resolve(process.argv[2]);
const yukle = f => import(pathToFileURL(path.join(KOD, f)).href);
export const { startTestServer, removeTestDir, ADMIN_PASSWORD } = await yukle("test/helpers.mjs");
export const { apiOf, pdfText } = await yukle("test/banka-210-ortak.mjs");
const helpers = await yukle("test/helpers.mjs");
export const W = p => `/api/workspace/${p}`;
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
export class Dunya {
  constructor(co = "") { this.co = co; this.n = {}; this.adlar = new Map(); this.gun0 = "2026-12-01"; this.t0 = Date.now(); this.kayit = []; }
  at(url) { return this.co ? `${url}${url.includes("?") ? "&" : "?"}hofCompany=${this.co}` : url; }
  gun(g) { this.gun0 = g; this.t0 = Date.now(); return this; }
  now() { return new Date(new Date(`${this.gun0}T10:00:00+03:00`).getTime() + (Date.now() - this.t0)); }
  async ac(dirs = {}) { this.server = await startTestServer({ now: () => this.now(), ...dirs }); this.api = apiOf(await helpers.loginAdmin(this.server)); return this; }
  async kapat() { await this.server.close(); }
  // İşlem: hata atmaz; yanıt kodu ve iletisi kayda geçer (ders 3).
  async is(ad, m, url, body) {
    const r = await this.api[m](this.at(url), body);
    this.kayit.push([ad, r.status, ...(r.status === 200 ? [] : [r.code || "", String(r.error || "").slice(0, 260)])]);
    return r;
  }
  async must(ad, m, url, body) { const r = await this.is(ad, m, url, body); if (r.status !== 200) throw new Error(`${ad}: ${r.status} ${JSON.stringify(r.data).slice(0, 500)} ${r.error || ""}`); return r.data; }
  async cari(ad, type = "customer") { this.C = (await this.must("cari", "post", W("accounts"), { name: ad, type })).id; return this.C; }
  async fatura(ad, date, { qty = 3, unit = 300, vat = 0, kind = "sale", taksit = null, number = "" } = {}) {
    const d = await this.must(`fatura ${ad}`, "post", W("invoices"), { kind, ...(number ? { number } : {}), accountId: this.C, issueDate: date, lines: [{ name: "Mal", qty, unitPrice: unit, discountRate: 0, vatRate: vat }], payment: taksit ? { ...pay, rest: "installments", installments: taksit } : pay, force: true, cashForce: true });
    this.n[ad] = d.id; this.adlar.set(d.id, ad);
    const f = await this.must("oku", "get", W(`invoices/${d.id}`)); this.kayit.pop();
    this.n[`${ad}.line`] = f.lines[0].id; this.n[`${ad}.plan`] = f.planId || f.plan?.id || "";
    if (this.n[`${ad}.plan`]) this.adlar.set(this.n[`${ad}.plan`], `K-${ad}`);
    return d;
  }
  iadeGovde(ad, asil, date, qty, extra = {}) { return { kind: extra.kind || "sale_return", ...(extra.number ? { number: extra.number } : {}), accountId: this.C, originalId: this.n[asil], issueDate: date, lines: [{ originLineId: this.n[`${asil}.line`], name: "Mal", qty, ...(extra.line || {}) }], payment: extra.payment || pay, force: true, cashForce: true }; }
  async iade(ad, asil, date, qty, extra = {}) {
    const r = await this.is(`iade ${ad} ${qty}`, "post", W("invoices"), this.iadeGovde(ad, asil, date, qty, extra));
    if (r.status === 200) { this.n[ad] = r.data.id; this.adlar.set(r.data.id, ad); }
    return r;
  }
  iadeDuzenle(ad, asil, date, qty, extra = {}) { return this.is(`iade düzenle ${ad} → ${qty}`, "put", W(`invoices/${this.n[ad]}`), this.iadeGovde(ad, asil, date, qty, extra)); }
  async tahsil(ad, amount, date, kind = "in", extra = {}) {
    const r = await this.is(`${kind} ${ad} ${amount}`, "post", W(`accounts/${this.C}/entries`), { kind, amount: String(amount), method: "cash", date, note: ad, cashForce: true, similarOk: true, ...extra });
    if (r.status === 200) { const e = r.data.entry?.id || r.data.entryId || r.data.id; this.n[ad] = e; } return r;
  }
  async sil(ad) { const s = (await this.api.get(this.at(W(`accounts/${this.C}`)))).data.ledger.find(l => (l.note || "").includes(ad)); return this.is(`sil ${ad}`, "del", W(`accounts/${this.C}/entries/${s?.entryId || s?.id || this.n[ad]}?cashForce=1`)); }
  async cek(ad, amount, date) { const r = await this.is(`çek ${ad}`, "post", W("cheques"), { direction: "in", instrument: "cheque", amount: String(amount), accountId: this.C, issueDate: date, dueDate: "2027-01-20", serialNo: `S-${ad}-${String(this.C).slice(-6)}`, bank: "Akbank", drawer: "X" }); this.n[ad] = r.data?.id; return r; }
  async kartTahsil(ad, kart, amount, date, extra = {}) { const r = await this.is(`kart ${kart} ${ad} ${amount}`, "post", W(`plans/${this.n[`${kart}.plan`] || this.n[kart]}/entries`), { kind: "in", amount: String(amount), method: "cash", date, note: ad, cashForce: true, similarOk: true, ...extra }); if (r.status === 200) this.n[ad] = r.data.entryId || r.data.entry?.id || (r.data.entries || []).find(e => e.note === ad)?.id; return r; }
  kartSil(ad, kart) { return this.is(`kart sil ${ad}`, "del", W(`plans/${this.n[`${kart}.plan`] || this.n[kart]}/entries/${this.n[ad]}?cashForce=1`)); }
  kilit(day) { return this.is(`kilit ${day || "-"}`, "put", "/api/admin/period-lock", { lockedUntil: day, force: true }); }
  async durumKart(kart, status) { const id = this.n[`${kart}.plan`] || this.n[kart]; const p = (await this.api.get(this.at(W(`plans/${id}`)))).data; return this.is(`${kart} ${status}`, "put", W(`plans/${id}`), { status, rowVersion: p.rowVersion, updatedAt: p.updatedAt }); }
  iptal(ad) { return this.is(`iptal ${ad}`, "post", W(`invoices/${this.n[ad]}/cancel`), { reason: "deneme", force: true, cashForce: true }); }
  ad(x) { let s = String(x ?? ""); for (const [id, a] of this.adlar) s = s.split(id).join(a); return s; }
  async oku({ genis = true } = {}) {
    const g = async u => { const r = await this.api.get(this.at(u)); return r.status === 200 ? r.data : { _hata: `${r.status} ${r.code || ""} ${r.error || ""}` }; };
    const out = {};
    const c = await g(W(`accounts/${this.C}`));
    out.bakiye = c.totals?.balance; out.gecikmis = c.totals?.overdueDebt; out.cariKart = (c.plans || []).map(p => [this.ad(p.id).slice(0, 8), p.status, p.totals?.total, p.totals?.paid, p.totals?.remaining, p.totals?.overdue ?? null]);
    out.kart = {};
    const liste = (await g(W("plans?status=all"))).plans || [];
    for (const p of liste) {
      const d = await g(W(`plans/${p.id}`)), t = d.totals || {};
      const ad = this.adlar.get(p.id) || p.name;
      out.kart[ad] = { durum: d.state || p.state, st: p.status, toplam: t.total, odenen: t.paid, kalan: t.remaining, iadeIle: t.returned ?? 0, geciken: t.overdue, liste: [p.totals.total, p.totals.paid, p.totals.remaining], taksit: (d.items || []).map(i => `${i.dueDate}:${i.amount}/${i.paid}/${i.remaining}/${i.state}`) };
    }
    const inv = (await g(W("invoices?tab=all&limit=500"))).invoices || [];
    out.fatura = Object.fromEntries(inv.map(i => [this.adlar.get(i.id) || i.number, [i.tryPayable ?? i.payable, i.open, i.state || i.payState || i.paymentState?.state]]));
    if (!genis) return out;
    const v = await g(W("overview/vade-takip"));
    out.vade = v.totals ? { ...{ inT: v.totals.in.total.amount, inG: v.totals.in.overdue.amount, outT: v.totals.out.total.amount, outG: v.totals.out.overdue.amount }, satir: v.rows.map(r => `${r.date}:${r.amount}:${r.direction}:${r.source}`) } : v;
    const nk = await g(W("overview/nakit-akisi")); out.nakit = nk.totals || nk.summary || nk._hata;
    const dues = await g(W("dues")); out.dues = (dues.items || []).map(i => `${i.dueDate}:${i.amount}:${i.source}`).sort();
    const wa = (await this.api.post(this.at(W("whatsapp/targets")), { kind: "message", all: true, status: "all" })); out.wa = (wa.data?.recipients || []).filter(x => x.id === this.C).map(x => [x.overdue?.count ?? 0, x.overdue?.amount ?? 0, x.balance ?? null]);
    const rc = (await g(W("report-center"))).reports || [];
    out.rapor = {};
    for (const r of rc) {
      const d = await g(W(`report-center/${r.id}?from=2026-01-01&to=2027-12-31&date=2027-12-31&account=${this.C}`));
      if (d._hata) { out.rapor[r.id] = d._hata.slice(0, 40); continue; }
      out.rapor[r.id] = { n: (d.rows || []).length, t: d.total ?? null };
    }
    const mob = async u => { const r = await this.api.get(`/api/mobil${u}?company=${this.co || "sirket-001"}`); return r.status === 200 ? r.data : { _hata: `${r.status} ${r.code || ""}` }; };
    const sade = o => JSON.parse(this.ad(JSON.stringify(o)).replace(/(plan|account|entry|invoice|item|planitem)-[0-9a-f-]{8,}/g, "$1").replace(/"(?:version|at|time|updatedAt|createdAt|rowVersion|generatedAt|uretim)":"[^"]*",?/g, "").replace(/,}/g, "}"));
    out.mobil = {}; for (const u of ["/plans", "/overview", `/accounts/${this.C}`]) out.mobil[u.split("/")[1]] = sade(await mob(u));
    const it = await g(W("ledger/integrity")); out.mutabakat = it.ok === true ? "temiz" : JSON.stringify(it.failures || it).slice(0, 400);
    const pdf = [];
    for (const p of liste) { const r = await this.api.raw("GET", this.at(W(`plans/${p.id}/ekstre.pdf`))); pdf.push(`${this.adlar.get(p.id) || p.name}:${r.status}`); }
    out.pdf = pdf.join(" ");
    const db = this.dbOku?.(); if (db) out.db = db;
    return out;
  }
  yaz(ad, durum) { console.log(JSON.stringify({ adim: ad, islem: this.kayit.splice(0), durum })); }
  async foto(ad, o) { this.yaz(ad, await this.oku(o)); }
}
export async function senaryo(ad, fn, { co = "" } = {}) {
  const d = new Dunya(co);
  try { await d.ac(); console.log(JSON.stringify({ senaryo: ad })); await fn(d); } catch (e) { console.log(JSON.stringify({ adim: "HATA", islem: d.kayit.splice(0), hata: String(e.stack || e).slice(0, 700) })); }
  finally { await d.kapat().catch(() => {}); }
}
export const T3 = { count: 3, firstDue: "2027-02-01", everyMonths: 1 };
