// Silineni Kurtarma plan araştırması — ortak: sunucu, işlemler, bütün sayıların okunması, fark.
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
export const agac = process.argv[2];
const { startTestServer, loginAdmin } = await import(`${agac}/test/helpers.mjs`);
const { apiOf } = await import(`${agac}/test/banka-210-ortak.mjs`);
const { saat } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`);
export const W = "/api/workspace/";
export const kurus = v => Math.round((Number(v) || 0) * 100);
const bos = { cash: [], cheques: [], endorse: [], rest: "open" };
export async function ac(gun = "2026-11-20", legacy = process.env.SECIM !== "1") {
  const s = saat(gun);
  const server = await startTestServer({ now: s.now, bankPickLegacy: legacy });
  const api = apiOf(await loginAdmin(server));
  const ok = async (ad, p) => { const r = await p; if (r.status !== 200) throw new Error(`${ad}: ${r.status} ${JSON.stringify(r.data ?? r.error).slice(0, 700)}`); return r.data; };
  const P = {
    s, server, api, ok, store: server.app.store, db: server.app.db,
    cari: async (name, type = "customer") => (await ok("cari", api.post(`${W}accounts`, { name, type, registeredOn: "2026-01-01" }))).id,
    kayit: async (C, kind, amount, date, ek = {}) => (await ok(kind, api.post(`${W}accounts/${C}/entries`, { kind, amount: String(amount), date, method: "cash", similarOk: true, cashForce: true, note: `${kind} ${amount}`, ...ek }))).entryId,
    urun: async (name, ek = {}) => (await ok("ürün", api.post(`${W}stock`, { name, unit: "Adet", salePrice: "10", ...ek }))).id,
    giris: async (I, qty, unitPrice, date, ek = {}) => (await ok("stok", api.post(`${W}stock/${I}/moves`, { kind: "in", qty: String(qty), unitPrice: String(unitPrice), pay: "none", date, cashForce: true, ...ek }))).moveId,
    kasa: async (kind, amount, date, ek = {}) => (await ok("kasa", api.post(`${W}cash`, { kind, amount: String(amount), method: "cash", description: `kasa ${amount}`, date, cashForce: true, ...ek }))).id,
    fatura: (C, date, lines, payment = {}, ek = {}) => ok("fatura", api.post(`${W}invoices`, { kind: "sale", accountId: C, issueDate: date, lines, payment: { ...bos, ...payment }, force: true, cashForce: true, similarOk: true, ...ek })),
    kart: async (C, date, total, count, firstDue, coversBalance = false) => { const r = await ok("kart", api.post(`${W}plans`, { name: "Kart", registeredOn: date, total: String(total), accountId: C, mode: "auto", count: String(count), firstDue, coversBalance })); return r.id ?? r.plan.id; },
    taksitTahsil: async (pid, amount, date, ek = {}) => (await ok("taksit", api.post(`${W}plans/${pid}/entries`, { kind: "in", amount: String(amount), method: "cash", date, similarOk: true, cashForce: true, ...ek }))).entryId,
    kilit: gun => ok("kilit", api.put("/api/admin/period-lock", { lockedUntil: gun, force: true })),
    copler: () => ok("Silinenler", api.get("/api/admin/trash")),
    cop: async id => (await P.copler()).find(x => x.ref === id || x.id.endsWith(`:${id}`)),
    geri: async (id, ek = {}) => { const c = await P.cop(id); if (!c) return { status: "YOK", error: "Silinenler'de satır yok" }; return api.post("/api/admin/trash/restore", { id: c.id, cashForce: true, ...ek }); },
    fsil: id => ok("fatura sil", api.del(`${W}invoices/${id}?force=1&cashForce=1&reason=Deneme`)),
    oku: async ({ sira = true } = {}) => {
      const out = {};
      for (const a of (await ok("cariler", api.get(`${W}accounts?limit=500`))).accounts) {
        const d = await ok("cari", api.get(`${W}accounts/${a.id}`));
        out[`${a.name} bakiye`] = kurus(d.totals.balance); out[`${a.name} gecikmiş`] = kurus(d.totals.overdueDebt); out[`${a.name} şüpheli`] = kurus(d.totals.doubtfulQueue);
        if (sira) out[`${a.name} ekstre`] = d.ledger.map(l => `${l.date} ${l.note} ${kurus(l.debit)}/${kurus(l.credit)}`).join(" ; ");
        const bagli = P.store.all("SELECT kind, amount, invoice_id AS i, refund_of AS r FROM account_entries WHERE account_id = ? AND (invoice_id <> '' OR refund_of <> '') ORDER BY rowid", a.id).map(r => `${r.kind} ${r.amount}${r.i ? "→fatura" : ""}${r.r ? "→iade" : ""}`).join(" ; ");
        out[`${a.name} bağ`] = bagli;
        let n = 0;
        for (const p of d.plans || []) { const k = await ok("kart", api.get(`${W}plans/${p.id}`)); out[`${a.name} kart${++n}`] = `${kurus(k.totals.total)}/${kurus(k.totals.paid)}/${kurus(k.totals.remaining)} ${k.plan?.status ?? k.status ?? ""} [${k.items.map(i => `${i.dueDate}:${kurus(i.amount)}→${kurus(i.remaining)}`).join(" ")}]`; }
      }
      const cash = await ok("kasa", api.get(`${W}cash?method=all`));
      for (const e of cash.entries) out[`kasa ${e.method}`] = (out[`kasa ${e.method}`] || 0) + (e.kind === "in" ? 1 : -1) * kurus(e.amount);
      for (const s2 of (await ok("stok", api.get(`${W}stock`))).items) { out[`stok ${s2.name}`] = s2.qty; out[`fiyat ${s2.name}`] = `${s2.unitPrice}`; out[`değer ${s2.name}`] = kurus(s2.value ?? s2.stockValue); }
      const { trial } = await ok("mizan", api.get(`${W}ledger`)); out["mizan dengeli"] = trial.balanced;
      for (const a of trial.accounts) if (kurus(a.balance) || kurus(a.debit)) out[`defter ${a.code}`] = `${kurus(a.debit)}/${kurus(a.credit)}`;
      for (const f of (await ok("faturalar", api.get(`${W}invoices?tab=all&limit=200`))).invoices) out[`fatura ${f.number}`] = `${f.status} ${f.payState ?? f.payment?.state ?? ""} kalan ${kurus(f.remaining ?? f.open)}`;
      const cek = P.store.all("SELECT serial_no AS n, status, amount FROM cheques WHERE deleted_at IS NULL"); out["çekler"] = cek.map(c => `${c.n} ${c.status} ${kurus(c.amount)}`).join(";");
      const m = await api.get(`${W}ledger/integrity`); out["mutabakat"] = m.data.ok ? "temiz" : JSON.stringify(m.data.failures ?? m.data.checks?.filter(x => x.ok === false)).slice(0, 600);
      return out;
    },
    kapat: () => server.close(),
  };
  return P;
}
export const fark = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => String(a[k] ?? "") !== String(b[k] ?? "") && !((a[k] ?? 0) === 0 && b[k] === undefined) && !((b[k] ?? 0) === 0 && a[k] === undefined)).map(k => `${k}: ${a[k] ?? "—"} ⇒ ${b[k] ?? "—"}`);
export const S = (name, qty, unitPrice, ek = {}) => ({ name, qty, unitPrice, discountRate: 0, vatRate: 0, ...ek });
export const U = (itemId, qty, unitPrice, ek = {}) => ({ itemId, name: "", qty, unitPrice, discountRate: 0, vatRate: 0, ...ek });
