import "./fixtures/surec-saati-sabah.mjs";
import { readFileSync } from "node:fs";
import { loginAdmin, startTestServer } from "./helpers.mjs";
import * as mt from "./mutabakat/motor.mjs";
const { addDays, motorNow, rng } = mt;
const src = readFileSync("/home/user/ofis---y-netimi/.claude/worktrees/agent-a6b5aeb260e0c1ef5/test/mutabakat/motor.mjs", "utf8");
const g = src.slice(src.indexOf("  async function trimCovers("), src.indexOf("  // ---------- Fatura (v2.0.15)"));
const s = await startTestServer({ bankPickLegacy: true, now: motorNow() });
const api = await loginAdmin(s), W = "/api/workspace", c100 = x => Math.round(Number(x) * 100);
const ok = async (ad, p) => { const r = await p; if (r.status !== 200) throw new Error(ad + " " + r.status + JSON.stringify(r.data).slice(0, 200)); return r.data.data ?? r.data; };
const gun = k => addDays(new Date(motorNow()).toISOString().slice(0, 10), -k);
const item = (await ok("ürün", api.post(W + "/stock", { name: "Ürün", unit: "Adet", salePrice: "10" }))).id;
await ok("stok", api.post(`${W}/stock/${item}/moves`, { kind: "in", qty: "9000000", unitPrice: "1", pay: "none", date: gun(100) }));
const R = rng(Number(process.argv[2] || 1)), son = Date.now() + Number(process.argv[3] || 100) * 1000;
const say = { iade: { n: 0, cok: 0, kesen: 0, kirmizi: 0, eskiKirmizi: 0 }, iptal: { n: 0, cok: 0, kesen: 0, benim: 0, kirmizi: 0, eskiKirmizi: 0 } }, ornek = { iade: [], iptal: [] };
const oku = async c => { const d = await ok("kart", api.get(`${W}/accounts/${c}`)); return { b: c100(d.totals.balance), k: new Map(d.plans.map(p => [p.id, { total: c100(p.totals.total), paid: c100(p.totals.paid), left: c100(p.totals.remaining), s: p.status }])) }; };
const calis = async (plans, b, shownBefore, shownAfter, is) => {
  const M = { cari: new Map([["c", b]]), plans: new Map(plans.map(p => [p.id, { ...p, accountId: "c", paid: 0, covers: true, invoiceId: "" }])) };
  const f = new Function("M", "shownPlans", "coverCuts", "coverSettled", "planLeft", g + "\nreturn { trimCovers, settleCovers };")(M, async () => shownAfter, mt.coverCuts, mt.coverSettled, p => Math.max(0, p.total - Math.max(0, p.paid)));
  await is(f, M); return [...M.plans.values()].map(p => `${p.total}${p.status === "closed" ? "K" : ""}`).join(" ");
};
let no = 0;
while (Date.now() < son) {
  const c = (await ok("cari", api.post(W + "/accounts", { name: `M ${++no}`, type: "customer", registeredOn: gun(100) }))).id;
  const plans = [], fat = [], iz = []; let k = 80, order = 0, satilan = 0;
  for (let i = R.int(4, 9); i > 0; i--) {
    k -= R.int(0, 6); const z = R.int(1, 100), tl = R.int(5, 150) * 10;
    if (z <= 40 || !plans.length) { const t = { count: R.int(1, 4), firstDue: gun(k - R.int(0, 30)) }; await ok("satış", api.post(`${W}/stock/${item}/moves`, { kind: "out", qty: String(tl / 10), unitPrice: "10", pay: "account", accountId: c, date: gun(k), force: true, installments: t })); const o = await oku(c); plans.push({ id: [...o.k.keys()].find(x => !plans.some(p => p.id === x)), total: tl * 100, order: ++order, status: "active" }); satilan += tl; iz.push(`kart ${tl} (${t.count} tk, ilk ${t.firstDue}) ${gun(k)}`); }
    else if (z <= 50) { await ok("satış", api.post(`${W}/stock/${item}/moves`, { kind: "out", qty: String(tl / 10), unitPrice: "10", pay: "account", accountId: c, date: gun(k), force: true })); satilan += tl; iz.push(`satış ${tl} ${gun(k)}`); }
    else if (z <= 68) { const f = await ok("fatura", api.post(W + "/invoices", { kind: "sale", accountId: c, issueDate: gun(20 - Math.min(19, fat.length ? 0 : 0)), lines: [{ itemId: item, name: "", qty: tl / 10, unitPrice: 10, discountRate: 0, vatRate: 0, withholdingCode: "" }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true })); fat.push({ id: f.id || f.invoice?.id, order, tl }); iz.push(`fatura ${tl} (o anda ${order} kart) ${gun(20)}`); }
    else { const kind = R.chance(process.env.DK_IPTAL ? 0.4 : 0.55) ? "in" : "credit"; await ok(kind, api.post(`${W}/accounts/${c}/entries`, { kind, amount: String(tl), method: "cash", date: gun(k) })); iz.push(`${kind === "in" ? "tahsilat" : "alacak"} ${tl} ${gun(k)}`); }
  }
  const once = await oku(c), tur = fat.length && R.chance(process.env.DK_IPTAL ? 1 : 0.6) ? "iptal" : "iade", S = say[tur];
  let f = null;
  if (tur === "iptal") { f = R.pick(fat); await ok("iptal", api.post(`${W}/invoices/${f.id}/cancel`, { reason: "x", force: true, cashForce: true })); iz.push(`İPTAL fatura ${f.tl} (${f.order} karttan sonra)`); }
  else { const tl = R.int(1, Math.max(1, Math.floor(satilan / 10))) * 10; await ok("iade", api.post(`${W}/stock/${item}/moves`, { kind: "in", reason: "return", qty: String(tl / 10), unitPrice: "10", pay: "account", accountId: c, date: gun(5) })); iz.push(`İADE ${tl}`); }
  const sonra = await oku(c), prog = plans.map(p => { const x = sonra.k.get(p.id); return `${x.total}${x.s === "closed" ? "K" : ""}`; }).join(" ");
  const kur = () => plans.map(p => { const x = sonra.k.get(p.id); return f && p.order > f.order && x.s === "closed" && x.total === 0 ? { ...p, total: 0, status: "closed" } : { ...p }; });
  const many = plans.length > 1;
  const kapat = async (M, cuts) => { for (const [p] of cuts) if (p.total === 0) p.status = "closed"; };
  const yeni = await calis(kur(), sonra.b, once.k, sonra.k, async fn => tur === "iptal" ? fn.settleCovers("c", many) : fn.trimCovers("c", { before: once.k }));
  const eski = await calis(kur(), sonra.b, once.k, sonra.k, async (fn, M) => { const cuts = await fn.trimCovers("c", { closed: tur !== "iptal" }); if (tur === "iptal") await kapat(M, cuts); });
  if (tur === "iptal") {
    const act = kur().filter(p => p.status === "active"), cards = act.map(p => [p.id, { ...p, paid: 0 }]);
    const cuts = mt.coverCuts(cards, new Map([...sonra.k].map(([id, r]) => [id, r.paid])), sonra.b);
    const rows = cards.map(([id, p]) => ({ cut: cuts.get(p) || 0, back: sonra.k.get(id).total - (p.total - (cuts.get(p) || 0)) }));
    const U = iz.filter(x => x.startsWith("tahsilat")).reduce((t, x) => t + Number(x.split(" ")[1]) * 100, 0), sb = rows.reduce((t, r) => t + r.back, 0), sc = rows.reduce((t, r) => t + r.cut, 0);
    const kabul = many && sc > 0 ? (sb >= 0 && sb <= Math.min(sc / 2, U) && rows.every(r => Math.abs(r.back) <= U)) : rows.every(r => r.back === 0);
    S.oneriKirmizi = (S.oneriKirmizi || 0) + (kabul ? 0 : 1);
    const birebirDogru = globalThis.DKDOGRU; if (yeni === prog && !kabul) S.oneriYakaladi = (S.oneriYakaladi || 0) + 1;
    if (yeni === prog && eski !== prog && U === 0) S.tahsilatsizBenim = (S.tahsilatsizBenim || 0) + 1;
  }
  S.n++; if (many) S.cok++; if (prog !== plans.map(p => p.total).join(" ")) S.kesen++;
  if (yeni !== prog) { S.kirmizi++; if (iz.length <= (ornek[tur][0]?.iz.length ?? 99)) ornek[tur].unshift({ iz, bakiye: sonra.b, once: [...once.k.values()].map(x => `${x.total}/${x.paid}`), prog, yeni }); }
  if (eski !== prog) S.eskiKirmizi++;
  if (tur === "iptal" && eski !== prog && yeni === prog) S.benim++;
}
console.log(JSON.stringify(say)); for (const t of ["iade", "iptal"]) for (const o of ornek[t].slice(0, 2)) console.log(t, JSON.stringify(o));
await s.close(); process.exit(0);
