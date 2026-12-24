// Programın kullanıcıya açık API'sini kara kutu olarak kullanan küçük istemci.
export class K {
  constructor(url) { this.url = url; this.c = "sirket-001"; this.cookie = ""; this.hata = []; }
  async giris() { const r = await fetch(this.url + "/api/auth/login", { method: "POST", headers: { "content-type": "application/json", origin: this.url }, body: JSON.stringify({ username: "admin", password: this.parola || "Ms-Ux-2026!" }) }); this.cookie = r.headers.getSetCookie().map(x => x.split(";")[0]).join("; "); this.g = await r.json().catch(() => ({})); if (!r.ok) throw new Error("giriş " + r.status); return this; }
  async i(m, yol, govde, ham) { const u = new URL(this.url + yol); if (!u.searchParams.has("hofCompany")) u.searchParams.set("hofCompany", this.c);
    const r = await fetch(u, { method: m, headers: { cookie: this.cookie, origin: this.url, "content-type": "application/json", "x-requested-with": "fetch" }, body: govde === undefined ? undefined : JSON.stringify(govde) });
    const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; }
    if (ham) return { s: r.status, j };
    if (!r.ok) { const e = new Error(`${m} ${yol} → ${r.status} ${typeof j === "string" ? j.slice(0, 300) : JSON.stringify(j).slice(0, 900)}`); e.s = r.status; e.j = j; throw e; }
    return j && j.ok === true && "data" in j ? j.data : j; }
  g_(y) { return this.i("GET", y); }
  p(y, b) { return this.i("POST", y, b); }
  async cari(ad, o = {}) { const r = await this.p("/api/workspace/accounts", { name: ad, type: o.type || "customer", registeredOn: o.kayit || "2026-01-05", phone: o.tel || "", openingBalance: "", openingSide: "auto", ...o.ek }); return (r.account || r).id; }
  satir(l) { return { itemId: "", name: "Hizmet", code: "", unit: "Adet", qty: "1", unitPrice: "0", discountRate: "0", vatRate: "0", originLineId: "", expenseCode: "", ...l }; }
  async fatura(cari, tarih, vade, brut, o = {}) { // KDV %0 varsayılan: brüt = net
    const b = { kind: "sale", scenario: "service_sale", accountId: cari, originalId: "", issueDate: tarih, issueTime: "10:00", profile: "KAGIT", currency: "TRY", rate: "", pricesIncludeVat: false, discountRate: "0", number: "", note: "", lines: o.lines ? o.lines.map(x => this.satir(x)) : [this.satir({ unitPrice: String(brut), vatRate: String(o.kdv ?? 0) })], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: vade, installments: { count: "3", firstDue: "", everyMonths: "1" }, ...o.pay }, ...o.ek };
    const r = await this.p("/api/workspace/invoices", b); const f = r.invoice || r; return f; }
  async iade(f, tarih, qty, o = {}) { const g = await this.g_("/api/workspace/invoices/" + f.id); const a = g.invoice || g; if (process.env.GOR) console.log(JSON.stringify(a).slice(0,800)); const l = a.lines[o.i || 0];
    const alis = a.kind === "purchase";
    return this.p("/api/workspace/invoices", { kind: alis ? "purchase_return" : "sale_return", scenario: alis ? "purchase_return" : "sale_return", accountId: a.accountId, originalId: f.id, issueDate: tarih, issueTime: "11:00", profile: "KAGIT", currency: "TRY", rate: "", pricesIncludeVat: false, discountRate: "0", number: o.no || "", note: "", lines: [this.satir({ itemId: l.itemId || "", name: l.name, unit: l.unit, qty: String(qty), unitPrice: String(l.unitPrice), vatRate: String(l.vatRate), originLineId: l.id })], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "", installments: { count: "3", firstDue: "", everyMonths: "1" } } }); }
  tahsil(cari, tarih, tutar, o = {}) { return this.p(`/api/workspace/accounts/${cari}/entries`, { kind: "in", amount: String(tutar), method: "cash", date: tarih, invoiceId: "", note: "", refundOf: "", ...o }); }
  borc(cari, tarih, tutar, vade, o = {}) { return this.p(`/api/workspace/accounts/${cari}/entries`, { kind: "debt", amount: String(tutar), date: tarih, dueDate: vade || "", expectedDate: "", note: "", ...o }); }
  supheli(cari, tarih, tutar) { return this.p(`/api/workspace/accounts/${cari}/doubtful`, { amount: String(tutar), date: tarih, reason: "lawsuit", note: "" }); }
  cek(cari, tarih, vade, tutar, o = {}) { return this.p("/api/workspace/cheques", { instrument: "cheque", amount: String(tutar), dueDate: vade, issueDate: tarih, serialNo: "", bank: "", accountId: cari, drawer: "", invoiceId: "", note: "", direction: "in", ...o }); }
  async kart(cari, ad, tarih, toplam, n, ilk, o = {}) { const r = await this.p("/api/workspace/plans", { name: ad, refNo: "", registeredOn: tarih, phone: "", total: String(toplam), note: "", accountId: cari, mode: "auto", count: String(n), firstDue: ilk, source: "new", ...o }); return r.plan || r; }
}
export const TL = k => (k / 100).toLocaleString("tr-TR", { minimumFractionDigits: 2 });
