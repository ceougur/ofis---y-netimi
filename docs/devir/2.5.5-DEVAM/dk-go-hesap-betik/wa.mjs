// ekstre iletisi + kart: karışık sınıflar (elle beklenen)
import { ac, son, bak, kr, not, A, bulgu } from "./ort.mjs";
const g = await ac(); const c = {}; const y = async (k, t, f) => { c[k] = await g.cari("W" + k, t, { phone: "0532 111 22 " + String(10 + Object.keys(c).length) }); await f(c[k]); };
await y("a", "other", async i => { await g.yaz(i, "debt", 2000, "2026-10-01"); await g.yaz(i, "out", 500, "2026-10-02"); await g.yaz(i, "credit", 600, "2026-10-03"); }); // en eski borç önce kapanır: 1.400 borç + 500 avans
await y("b", "other", async i => { await g.yaz(i, "out", 500, "2026-09-01"); await g.yaz(i, "debt", 2000, "2026-10-01"); await g.yaz(i, "credit", 600, "2026-10-03"); }); // avans önce: 1.900 borç
await y("c", "other", async i => { await g.gider(i, 900, "2026-10-01"); await g.yaz(i, "debt", 70, "2026-10-02"); }); // 70
await y("d", "other", async i => { await g.yaz(i, "credit", 300, "2026-09-01"); const o = await g.gider(i, 900, "2026-10-01"); const al = g.satir(i).find(x => x.kind === "credit" && x.source === ""); await g.sil(i, al.id); }); // 300 avans
await y("e", "customer", async i => { await g.yaz(i, "debt", 100, "2026-10-01"); await g.yaz(i, "out", 50, "2026-10-02"); }); // müşteri 150
await y("f", "supplier", async i => { await g.yaz(i, "debt", 100, "2026-10-01"); });
const B = { a: [1900, 1400, 1], b: [1900, 1900, 1], c: [70, 70, 1], d: [300, 0, 0], e: [150, 150, 2], f: [100, 100, 1] };
for (const k in c) { const t = (await g.kart(c[k])).totals; bak("kart " + k, [t.overdueDebt, t.reminderDebt, t.reminderDebtCount], B[k]); }
const r = await g.ok("wa", g.api.post("/api/workspace/whatsapp/targets", { kind: "statement", ids: Object.values(c), preset: "thisMonth" })); for (const k in c) { const x = r.recipients.find(z => z.id === c[k]); bak("ileti " + k, [x.overdue.amount, /Vadesi geçen/.test(x.statement)], k === "f" ? [0, false] : [B[k][1], B[k][1] > 0]); }
for (const kind of ["reminder", "overdue", "debt"]) { const q = await g.api.post("/api/workspace/whatsapp/targets", { kind, ids: Object.values(c), preset: "thisMonth" }); not("  ", kind, q.status, JSON.stringify(q.data).slice(0, 200)); }
await g.mutabakat("wa"); await son(g);
