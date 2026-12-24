import path from "node:path";
import { pathToFileURL } from "node:url";
const KOK = process.env.KOK;
const imp = p => import(pathToFileURL(path.join(KOK, p)).href);
const { startTestServer, loginAdmin } = await imp("test/helpers.mjs");
const s = await startTestServer({ now: { time: "2026-12-09T10:00:00+03:00", fixed: true } });
const api = await loginAdmin(s);
const c = (await api.post("/api/workspace/accounts", { name: "Deneme Bir", type: "customer" })).data;
const ac = v => (v && v.ok !== undefined && v.data !== undefined ? v.data : v);
c.id ||= ac(c).id;
for (const [tutar, not] of [[777, "CIFTSATIR"], [300, "asıl borç"]]) {
  const r = await api.post(`/api/workspace/accounts/${c.id}/entries`, { kind: "debt", amount: String(tutar), date: "2026-11-01", dueDate: "2026-11-15", note: not, similarOk: true });
  if (r.status >= 300) console.log("yazılamadı", r.status, JSON.stringify(r.data).slice(0, 200));
}
const n0 = globalThis.__cift || 0;
const kart = ac((await api.get(`/api/workspace/accounts/${c.id}`)).data);
const n1 = globalThis.__cift || 0;
const liste = ac((await api.get("/api/workspace/accounts")).data);
const n2 = globalThis.__cift || 0;
const bul = v => Array.isArray(v) ? v.find(a => a && a.id === c.id) : null;
const satir = bul(liste) || Object.values(liste).map(bul).find(Boolean) || (console.log("liste anahtarları", Object.keys(liste), JSON.stringify(liste).slice(0, 200)), null);
console.log("çağrı: kart", n1 - n0, "liste", n2 - n1);
console.log("kart ", JSON.stringify(kart.totals || kart).slice(0, 420));
console.log("liste", JSON.stringify(satir || null).slice(0, 420));
await s.close?.();
process.exit(0);
