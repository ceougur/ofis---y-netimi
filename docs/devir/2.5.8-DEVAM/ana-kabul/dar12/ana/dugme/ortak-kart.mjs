// Ortak: ağaç yolu argv[2]. Senaryo = {ad, tip, adim:[[gün, iş, ...]], yeni, dogru, form:{pesin}}
const agac = process.argv[2];
const { W, bekle, kur } = await import(`${agac}/test/fixtures/teklif-258.mjs`);
export { W, bekle };
const G = g => (g.length > 5 ? g : `2026-${g.slice(3)}-${g.slice(0, 2)}`); // "10.11"
export let k;
let sira = 0;
const P = async (u, b) => bekle(await k.admin.post(`${W}/${u}`, b));
const Ge = async u => bekle(await k.admin.get(`${W}/${u}`));
export const govde = (id, toplam, { kind = "sale", gun, pesin = 0, due = "", cash, cek = 0, taksit = 0 } = {}) => ({
  kind, ...(kind === "smm" ? { scenario: "smm" } : { profile: "KAGIT" }), accountId: id, issueDate: gun, status: "issued", ...(kind === "purchase" ? { number: `A-${(sira += 1)}` } : {}),
  lines: [{ name: "Mutfak", qty: 1, unit: "Adet", unitPrice: toplam, vatRate: 0 }], payment: { cash: cash || (pesin ? [{ amount: pesin, method: "cash", lineKey: "p" }] : []), cheques: cek ? [{ instrument: "cheque", amount: String(cek), dueDate: "2026-12-30", serialNo: "OZ1" }] : [], endorse: [], rest: taksit ? "installments" : "open", ...(taksit ? { installments: { count: taksit, firstDue: "2026-12-01", everyMonths: 1 } } : {}), ...(due ? { dueDate: G(due) } : {}) },
});
export async function kos(s) { k = await kur({ time: "2026-09-01T09:00:00" }); try { return await kosIc(s); } finally { await k.server.close(); } }
async function kosIc({ tip = "customer", adim, yeni, form, gun = "20.11", ana = "A", kaydet = true, yeniFatura = false }) {
  const id = (await k.cari(`Dugme ${(sira += 1)} Ltd`, { type: tip })).id;
  const ad = {}; let dk = 0;
  for (const [g, is, ...a] of adim) {
    const date = G(g); dk += 1;
    k.server.clock.set(`${date}T09:${String(dk).padStart(2, "0")}:00`);
    if (["in", "out", "debt", "credit"].includes(is)) { const [amount, ek = {}] = a; const { bag, due, ...o } = ek;
      ad[`${is}${dk}`] = await P(`accounts/${id}/entries`, { kind: is, amount, date, ...(["in", "out"].includes(is) ? { method: "cash" } : { dueDate: due ? G(due) : date }), ...(bag ? { invoiceId: ad[bag].id } : {}), cashForce: true, similarOk: true, ...o }); }
    else if (is === "inv") { const [n, amount, ek = {}] = a; ad[n] = { ...(await P("invoices", { ...govde(id, amount, { ...ek, gun: date }), cashForce: true })), ek, amount, date }; }
    else if (is === "kart") { const [n, total, { count = 3, first = "08.11", ...o } = {}] = a; ad[n] = await P("plans", { name: n, registeredOn: date, total: String(total), accountId: id, coversBalance: true, mode: "auto", count: String(count), firstDue: G(first), ...o }); }
    else if (is === "kgir" || is === "kver") { const [n, amount] = a; await P(`plans/${ad[n].id}/entries`, { kind: is === "kgir" ? "in" : "out", amount: String(amount), date, method: "cash", cashForce: true, similarOk: true }); }
    else if (is === "ind") await P(`plans/${ad[a[0]].id}/discount`, { amount: a[1] });
    else if (is === "iade") { const { lines } = await Ge(`invoices/${ad[a[0]].id}`); await P("invoices", { kind: "sale_return", profile: "KAGIT", accountId: id, originalId: ad[a[0]].id, issueDate: date, status: "issued", lines: [{ originLineId: lines[0].id, qty: a[1] }], payment: {} }); }
    else if (is === "cek") { const [n, amount] = a; const c = await P("cheques", { direction: "in", instrument: "cheque", amount: String(amount), dueDate: "2026-12-30", date, issueDate: date, accountId: id, serialNo: `C${sira}${dk}`, similarOk: true }); ad[n] = { id: c.id || c.cheque?.id }; }
    else if (is === "donuk") { const c = a[0] === "kendi" ? (await k.store.get("SELECT id FROM cheques WHERE invoice_id = ?", ad.A.id)).id : ad[a[0]].id; await P(`cheques/${c}/actions`, { action: "bounce", date }); }
    else if (is === "mahsup") await P(`invoices/${ad[a[0]].id}/offsets`, { counterType: "invoice", counterId: ad[a[1]].id, amount: a[2], date });
    else if (is === "mahsupA") { const u = `invoices/${ad[a[0]].id}/offsets`; await P(u, { counterType: "entry", counterId: (await Ge(u)).entries[0].id, amount: a[1], date }); }
    else throw new Error(is);
  }
  k.server.clock.set(`${G(gun)}T10:00:00`);
  const A = ad[ana]; const d = await Ge(`invoices/${A.id}`);
  const eski = A.ek.pesin || 0; const pesin = form?.pesin ?? eski; const top = yeni ?? A.amount;
  const ek = { ...A.ek, gun: A.date, pesin };
  const c = await P("invoices/calc", { ...govde(id, top, ek), askCredit: true, existingId: A.id });
  const dus = [c.credit || 0, c.owed?.amount || 0, c.offset || 0];
  const dugme = Math.max(0, Math.round((top - pesin - dus[0] - dus[1] - dus[2]) * 100) / 100);
  const once = (await Ge(`accounts/${id}`)).totals.balance;
  const r = { dugme, dus, bakiyeOnce: once, acikOnce: d.open };
  if (ad.K) { const p = await Ge(`plans/${ad.K.id}`); const q = p.plan || p; r.kart = q; const liste = await Ge('plans?limit=50'); r.listede = (liste.rows || liste.plans || liste.items || []).find(x => x.id === ad.K.id); }
  if (yeniFatura) { r.yeniler = []; for (const kind of ["sale", "purchase", "smm"]) { const y = await P("invoices/calc", { ...govde(id, 1000, { kind, gun: "2026-11-20" }), askCredit: true }); r.yeniler.push([y.credit || 0, y.owed?.amount || 0, y.offset || 0].join("/")); } }
  if (!kaydet) return r;
  const s = await k.admin.post(`${W}/invoices/${A.id}/edit`, { ...govde(id, top, { ...ek, pesin: Math.round((dugme + pesin) * 100) / 100 }), number: d.number, updatedAt: d.updatedAt, cashForce: true, force: true });
  if (s.status !== 200) return { ...r, red: JSON.stringify(s.data ?? s.body).slice(0, 160) };
  const son = await Ge(`invoices/${A.id}`);
  return { ...r, bakiye: (await Ge(`accounts/${id}`)).totals.balance, acik: son.open, durum: son.payState };
}
export async function bitir() {}
export async function tablo(S) { for (const [ad, s] of Object.entries(S)) { let r; try { r = await kos(s); } catch (e) { r = { HATA: String(e.message).slice(0, 200) }; }
  const d = s.dogru; console.log(`${d === undefined ? "  ?  " : r.dugme === d ? "TAMAM" : "FARK "} ${ad} => ${r.HATA ? r.HATA : `düğme ${r.dugme} (doğru ${d}) düşen ${r.dus} | KART ${r.kart?.totals.remaining}/${r.listede?.totals.remaining} | önce bakiye ${r.bakiyeOnce} | sonra bakiye ${r.bakiye} fatura açığı ${r.acik} ${r.durum || ""} ${r.red || ""}`}`); } }
