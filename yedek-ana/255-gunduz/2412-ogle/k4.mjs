// Alınan avans (yalnız tahsilat) Vade Takip'te görünür mü; kilitli mahsup örneğinin açık kalemleri kuyrukta ne?
import path from "node:path"; import { pathToFileURL } from "node:url";
import { ac, kr, I, TREE } from "./ort.mjs";
const al = f => import(pathToFileURL(path.join(TREE, f)).href); const { createObligationInput } = await al("server/lib/obligation-input.mjs"); const Q = await al("server/lib/obligation-queue.mjs");
const g = await ac();
const A1 = await g.cari("Yalnız Tahsilat"); await g.yaz(A1, "in", 300, "2026-06-20");
const A2 = await g.cari("Yalnız Ödeme"); await g.yaz(A2, "out", 300, "2026-06-20");
const M1 = await g.cari("Müşteri Tahsilat", "customer"); await g.yaz(M1, "in", 300, "2026-06-20");
const c = await g.cari("Mahsuplu"); const D = (await g.yaz(c, "debt", 1000, "2026-06-12")).entryId; await g.yaz(c, "credit", 300, "2026-06-30"); const F = (await g.fatura("purchase", c, 1000, "2026-07-05")).id;
const r = await g.api.post(`${I}/${F}/offsets`, { counterType: "entry", counterId: D, amount: "1000", date: "2026-11-01" }); if (r.status !== 200) console.log("mahsup", r.status, r.error);
await g.kilit("2026-06-30"); const v = await g.vade("");
for (const [ad, id] of [["yalnız tahsilat", A1], ["yalnız ödeme", A2], ["müşteri tahsilat", M1], ["mahsuplu", c]]) { const q = Q.buildObligations(createObligationInput({ store: g.store }).accountInput(id, "2026-11-05")); console.log(ad, "bakiye", (await g.kart(id)).totals.balance, "· Vade Takip", JSON.stringify(v.filter(x => x.ref?.id === id).map(x => [x.direction, x.amount, x.label])), "\n    kuyruk kalemleri", JSON.stringify(q.items.map(x => [x.kind, x.side, x.due, x.remaining, x.origin, String(x.lineId).slice(0, 14)]))); }
process.exit(0);
