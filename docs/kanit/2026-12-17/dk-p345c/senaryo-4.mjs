// dk-p345c senaryo-4 — devir ön denetimi (ilk devir) ve İKİNCİ devrin ön izlemesi (devirli dosya, kesim 31.12.2027, sahte saat 05.01.2028): eski = yeni?
//   ROOT=<kod kopyası> TZ=<tz> TMPDIR=/root/destek-ortam/dk-p345c/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 node senaryo-4.mjs > çıktı.json
import path from "node:path";
import { pathToFileURL } from "node:url";
const ROOT = process.env.ROOT;
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
await imp("test/fixtures/surec-saati-sabah.mjs");
const { boot, must } = await imp("test/banka-210-ortak.mjs");
const { K, NOW } = await imp("test/fixtures/devir-d4b1-ortak.mjs");
const { devirliKur, planOf } = await imp("test/fixtures/devir-d4a-yeni-yil.mjs");
const { restart } = await imp("test/fixtures/devir-d4b2-ortak.mjs");
const open = { cash: [], cheques: [], endorse: [], rest: "open" };
const cari = async (api, name) => (await must(name, api.post("/api/workspace/accounts", { name, type: "customer", registeredOn: "2026-01-01" }))).id;
const kart = async (api, label, accountId, registeredOn, total, items) => {
  const r = await must(label, api.post("/api/workspace/plans", { accountId, name: label, total: String(total), mode: "manual", registeredOn }));
  const id = r.id || r.plan?.id;
  for (const [dueDate, amount] of items) await must(`${label} taksit`, api.post(`/api/workspace/plans/${id}/items`, { dueDate, amount: String(amount) }));
  return id;
};
const devirsiz = await boot({ now: NOW });
const api = devirsiz.api;
await must("kasa", api.post("/api/workspace/cash/opening", { amount: "20000", date: "2026-01-01" }));
const ids = { W1: await cari(api, "W1 Kismi Supheli"), W2: await cari(api, "W2 Supheli Taksite Tahsilat"), W3: await cari(api, "W3 Bagsiz Kapanan Kart") };
ids.W1kart = await kart(api, "W1 kart", ids.W1, "2026-09-01", 3000, [["2026-09-20", 1000], ["2026-10-20", 1000], ["2026-11-20", 1000]]);
await must("W1 tahsilat", api.post(`/api/workspace/plans/${ids.W1kart}/entries`, { kind: "in", amount: "500", date: "2026-09-25", method: "cash", cashForce: true }));
ids.W2kart = await kart(api, "W2 kart", ids.W2, "2026-10-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]);
ids.W3kart = await kart(api, "W3 kart", ids.W3, "2026-09-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]);
await must("W3 satış", api.post("/api/workspace/invoices", { payment: { ...open, dueDate: "2026-11-20" }, force: true, cashForce: true, kind: "sale", accountId: ids.W3, issueDate: "2026-10-01", lines: [{ name: "Hizmet", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 0 }] }));
await must("W3 bağsız", api.post(`/api/workspace/accounts/${ids.W3}/entries`, { kind: "in", amount: "1000", date: "2026-12-01", method: "cash", cashForce: true }));
for (const [k, t] of [["W1", 2000], ["W2", 1000], ["W3", 1000]]) await must(`${k} şüpheli`, api.post(`/api/workspace/accounts/${ids[k]}/doubtful`, { amount: String(t), date: "2026-12-10", reason: "lawsuit", note: "Dava" }));
const ilk = await devirliKur(devirsiz, { K, now: NOW });
const pick = plan => {
  const s = JSON.stringify(plan);
  const out = { keys: Object.keys(plan || {}) };
  for (const [key, value] of Object.entries(plan || {})) {
    if (Array.isArray(value)) out[key] = value.filter(v => Object.values(ids).some(id => JSON.stringify(v).includes(id)) || /durdur|uyari|neden/i.test(key)).map(v => JSON.stringify(v).slice(0, 400));
    else if (value && typeof value === "object" && /durdur|uyari|neden|ozet|toplam/i.test(key)) out[key] = JSON.stringify(value).slice(0, 1500);
  }
  out.supheliIds = (s.match(/devir-\d{4}-supheli-[A-Za-z0-9-]+(:\d+[kf])?/g) || []).map(x => x.replace(/supheli-[^:]+/, "supheli-*")).sort();
  return out;
};
const sonuc = { ilkPlan: pick(ilk.plan) };
// K sonrası işlemler (devirli dosyada).
await must("W1 bağsız", ilk.api.post(`/api/workspace/accounts/${ids.W1}/entries`, { kind: "in", amount: "300", date: "2027-01-03", method: "cash", cashForce: true }));
await must("W2 taksit tahsilatı", ilk.api.post(`/api/workspace/plans/${ids.W2kart}/entries`, { kind: "in", amount: "400", date: "2027-01-04", method: "cash", cashForce: true }));
await must("W3 taksit tahsilatı", ilk.api.post(`/api/workspace/plans/${ids.W3kart}/entries`, { kind: "in", amount: "400", date: "2027-01-04", method: "cash", cashForce: true }));
// İkinci devir ön izlemesi: sahte saat 05.01.2028.
const later = await restart({ server: ilk.server, api: ilk.api }, { now: { time: "2028-01-05T10:00:00+03:00", fixed: true } });
try {
  const plan2 = await planOf(later.api, { cutoff: "2027-12-31" });
  sonuc.ikinciPlan = pick(plan2);
  const walk = (v, at, out) => { if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${at}[${i}]`, out)); else if (v && typeof v === "object") { const j = JSON.stringify(v); if (/supheli/.test(j) && Object.values(v).every(x => !x || typeof x !== "object")) out.push(`${at} ${j.replace(/supheli-[a-z]+-[0-9a-f-]+/g, "supheli-*").replace(/account-[0-9a-f-]+/g, m => Object.entries(ids).find(([, id]) => id === m)?.[0] || "acc")}`); else for (const [k, x] of Object.entries(v)) walk(x, `${at}.${k}`, out); } return out; };
  sonuc.ikinciSatirlar = walk(plan2, "plan", []);
  sonuc.ikinciSorunlar = JSON.stringify(plan2.sorunlar).slice(0, 3000);
} catch (error) {
  sonuc.ikinciPlanHata = String(error.message || error).slice(0, 800);
}
const store = later.server.app.store;
sonuc.ikinciDb = store.all("SELECT account_id, id, amount, due_date FROM account_entries WHERE id LIKE 'devir-%-supheli-%' ORDER BY id").map(r => [Object.entries(ids).find(([, v]) => v === r.account_id)?.[0], r.id.replace(/supheli-[^:]+/, "supheli-*"), r.amount, r.due_date]);
console.log(JSON.stringify({ root: ROOT, tz: process.env.TZ, sonuc }, null, 1));
for (const side of [later, devirsiz]) await (side.server.app?.close?.() ?? side.server.close?.())?.catch?.(() => {});
process.exit(0);
