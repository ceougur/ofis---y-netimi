process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
export const agac = process.argv[2]; export const suz = process.argv[3] || "";
const { startTestServer, loginAdmin } = await import(`${agac}/test/helpers.mjs`);
const { apiOf } = await import(`${agac}/test/banka-210-ortak.mjs`);
export const W = "/api/workspace/"; export const TL = v => Number(v || 0).toLocaleString("tr-TR", { maximumFractionDigits: 2 });
export async function ac(gun) {
  let g = gun, t0 = Date.now(); const now = () => new Date(new Date(`${g}T10:00:00`).getTime() + (Date.now() - t0));
  const server = await startTestServer({ now, bankPickLegacy: true }); const api = apiOf(await loginAdmin(server));
  const ok = async (ad, pr) => { const r = await pr; if (!(r.status >= 200 && r.status < 300)) throw new Error(`${ad}: ${r.status} ${JSON.stringify(r.data ?? r.error).slice(0, 400)} ${r.error || ""}`); return r.data; };
  return { server, api, ok, now, gun: x => { g = x; t0 = Date.now(); }, kapat: () => server.close(),
    cari: async (name, type = "customer", ek = {}) => (await ok("cari", api.post(`${W}accounts`, { name, type, registeredOn: "2026-01-01", ...ek }))).id,
    oku: C => ok("cari oku", api.get(`${W}accounts/${C}`)), t: async C => (await ok("cari oku", api.get(`${W}accounts/${C}`))).totals, k: id => ok("kart oku", api.get(`${W}plans/${id}`)),
    kart: async (C, date, total, count, firstDue, covers = true, ek = {}) => { const k = await ok("kart", api.post(`${W}plans`, { name: "Kart", registeredOn: date, total: String(total), accountId: C, mode: "auto", count: String(count), firstDue, coversBalance: covers, ...ek })); return k.id ?? k.plan.id; },
    kayit: async (C, kind, amount, date, ek = {}) => (await ok(kind, api.post(`${W}accounts/${C}/entries`, { kind, amount: String(amount), date, method: "cash", similarOk: true, cashForce: true, note: ek.note || kind, ...ek }))).entryId,
    fat: (C, date, lines, payment = {}, ek = {}) => ok("fatura", api.post(`${W}invoices`, { kind: "sale", accountId: C, issueDate: date, lines, payment: { cash: [], cheques: [], endorse: [], rest: "open", ...payment }, force: true, cashForce: true, stockForce: true, similarOk: true, ...ek })) };
}
export const L = (name, qty, unitPrice, vatRate = 0, ek = {}) => ({ name, unit: "Adet", qty, unitPrice, discountRate: 0, vatRate, ...ek });
