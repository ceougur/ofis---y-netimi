// v2.5.7'nin gerçek koduyla: bekleyen avans, aynı gün doğan iki borca hangi sırayla gider; ayrıca taksit bölme, peşinli iptal, ilk vade sınırı.
import path from "node:path";
import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const ROOT = path.resolve(process.env.DEPO);
const { startTestServer, loginAdmin } = await import(pathToFileURL(path.join(ROOT, "test", "helpers.mjs")).href);
const server = await startTestServer({ now: { time: "2026-10-15T10:00:00+03:00", fixed: process.env.SABIT !== "0" } });
const api = await loginAdmin(server);
const W = "/api/workspace";
const al = async soz => { const y = await soz; return y.status === 200 ? { ok: true, d: y.data.data ?? y.data } : { ok: false, s: y.status, m: y.data?.error?.message || y.data?.message || JSON.stringify(y.data).slice(0, 600) }; };
const must = async (ad, soz) => { const y = await al(soz); if (!y.ok) throw new Error(`${ad}: ${y.s} ${y.m}`); return y.d; };
const cari = async ad => (await must("cari", api.post(`${W}/accounts`, { name: ad, type: "customer", registeredOn: "2026-09-01" }))).id;
const kayit = (id, body) => must(body.kind || "kayıt", api.post(`${W}/accounts/${id}/entries`, body));
const oku = async id => { const d = await must("oku", api.get(`${W}/accounts/${id}`)); return (d.entries || d.items || []).map(e => ({ t: e.date, tur: e.kind || e.type, tutar: e.amount, kalan: e.remaining ?? e.open ?? null, vade: e.dueDate || "" })); };
const yazdir = async (ad, id) => console.log(ad, JSON.stringify((await oku(id)).filter(e => !["receipt", "payment"].includes(e.tur))));
export { server, api, W, al, must, cari, kayit, oku, yazdir };
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const a = await cari("Avans Önce");
  const ornek = await al(api.post(`${W}/accounts/${a}/entries`, { kind: "receipt", amount: "450", date: "2026-09-30", method: "cash" }));
  console.log("tahsilat", ornek.ok ? "tamam" : `${ornek.s} ${ornek.m}`);
  for (const [t, v] of [["300", "2026-12-01"], ["400", "2026-11-01"]]) { const y = await al(api.post(`${W}/accounts/${a}/entries`, { kind: "debt", amount: t, date: "2026-10-01", dueDate: v })); console.log("borç", t, y.ok ? "tamam" : `${y.s} ${y.m}`); }
  const d = await must("oku", api.get(`${W}/accounts/${a}`));
  console.log(Object.keys(d), JSON.stringify(d).slice(0, 1500));
  process.exit(0);
}
