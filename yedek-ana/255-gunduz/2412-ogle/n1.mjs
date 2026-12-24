// S-255-19 sınıfları: [bakiye, 128, 120], kabul / ret; faturaların Kalan'ı
import path from "node:path"; import { pathToFileURL } from "node:url";
const A = process.env.AGAC; const al = f => import(pathToFileURL(path.join(A, f)).href);
const { boot, must } = await al("test/banka-210-ortak.mjs");
const side = await boot({ now: () => new Date("2026-11-05T09:00:00Z") }); const api = side.api; const W = "/api/workspace"; const kr = v => Math.round(Number(v) * 100) / 100;
const S = {
  "K1 iki fatura şüpheli 1.100; ilkine 800": [["f", 600, "10-01"], ["f", 500, "10-02"], ["ş", 1100, "10-06"], ["t", 800, 0]],
  "K2 aynı; ikinciye 800": [["f", 600, "10-01"], ["f", 500, "10-02"], ["ş", 1100, "10-06"], ["t", 800, 1]],
  "K3 şüpheli 500 (ilki), ikinciye 800": [["f", 500, "10-01"], ["f", 600, "10-02"], ["ş", 500, "10-06"], ["t", 800, 1]],
  "K4 K3 + normal 400 borç; ikinciye 800 (bugün de kabul)": [["f", 500, "10-01"], ["f", 600, "10-02"], ["ş", 500, "10-06"], ["f", 400, "10-08"], ["t", 800, 1]],
  "K5 iki şüpheli kayıt 300 + 200": [["f", 300, "10-01"], ["ş", 300, "10-02"], ["f", 200, "10-03"], ["ş", 200, "10-04"], ["f", 600, "10-05"], ["t", 850, 2]],
  "K6 bütün borcu aşan (S193: dokunulmaz)": [["f", 600, "10-01"], ["f", 500, "10-02"], ["ş", 1100, "10-06"], ["t", 1300, 0]],
  "K7 çek 800 ikinciye (S181 = B)": [["f", 500, "10-01"], ["f", 600, "10-02"], ["ş", 500, "10-06"], ["ç", 800, 1]],
  "K8 Normal Cari Hesaba İşle 800": [["f", 500, "10-01"], ["f", 600, "10-02"], ["ş", 500, "10-06"], ["n", 800, 1]],
  "K9 fatura tam 600": [["f", 500, "10-01"], ["f", 600, "10-02"], ["ş", 500, "10-06"], ["t", 600, 1]],
  "K10 önce bağsız 100, sonra ikinciye 700": [["f", 500, "10-01"], ["f", 600, "10-02"], ["ş", 500, "10-06"], ["b", 100], ["t", 700, 1]],
  "K11 iadeli (A 1.000, iade 400) 800": [["f", 1000, "10-01"], ["f", 500, "10-02"], ["i", 400, 0], ["ş", 1100, "10-06"], ["t", 800, 0]],
  "K12 iki kez: 700 + 200 ilkine": [["f", 600, "10-01"], ["f", 500, "10-02"], ["ş", 1100, "10-06"], ["t", 700, 0], ["t", 200, 1]],
};
const D = Object.entries(S).map(([ad, adim], no) => ({ ad, no, F: [], yanit: [], adim: adim.map((a, sira) => ({ a, sira, gun: ["f", "ş"].includes(a[0]) ? `2026-${a[2]}` : a[0] === "i" ? "2026-10-05" : "2026-11-05" })) }));
for (const x of D) x.c = (await must("cari", api.post(`${W}/accounts`, { name: `M${x.no}`, type: "customer" }))).id;
const hepsi = D.flatMap(x => x.adim.map(y => ({ x, ...y }))).sort((p, q) => (p.gun < q.gun ? -1 : p.gun > q.gun ? 1 : p.x.no - q.x.no || p.sira - q.sira));
for (const { x: { c, F, yanit, no }, a: [t, m, x], gun } of hepsi) {
    if (t === "f") { const f = await must("fatura", api.post(`${W}/invoices`, { kind: "sale", accountId: c, issueDate: gun, lines: [{ name: "a", qty: m / 100, unitPrice: 100, vatRate: 0 }], payment: { rest: "open" } })); F.push({ id: f.id, line: (await must("oku", api.get(`${W}/invoices/${f.id}`))).lines[0].id }); }
    if (t === "ş") await must("şüpheli", api.post(`${W}/accounts/${c}/doubtful`, { amount: String(m), date: gun, reason: "other" }));
    if (t === "i") await must("iade", api.post(`${W}/invoices`, { kind: "sale_return", accountId: c, issueDate: gun, originalId: F[x].id, lines: [{ name: "a", qty: m / 100, unitPrice: 100, vatRate: 0, originLineId: F[x].line }], payment: { rest: "open" } }));
    if (["t", "n", "b"].includes(t)) { const r = await api.post(`${W}/accounts/${c}/entries`, { kind: "in", amount: String(m), method: "cash", date: gun, ...(t === "b" ? {} : { invoiceId: F[x].id }), ...(t === "n" ? { doubtfulSkip: true } : {}), similarOk: true }); yanit.push(r.status === 200 ? "kabul" : `${r.status} ${r.code || r.data?.code}`); }
    if (t === "ç") { const r = await api.post(`${W}/cheques`, { direction: "in", instrument: "cheque", amount: String(m), issueDate: gun, dueDate: "2026-12-20", accountId: c, serialNo: `N${no}`, invoiceId: F[x].id }); yanit.push(r.status === 200 ? "çek kabul" : `çek ${r.status} ${r.code || r.data?.code}`); }
}
for (const { ad, c, F, yanit } of D) {
  const k = await must("kart", api.get(`${W}/accounts/${c}`)); const d = (await must("ş", api.get(`${W}/accounts/${c}/doubtful`))).records.reduce((s, r) => s + (r.status === "open" ? r.remainingMinor : 0), 0) / 100; const kalan = []; for (const f of F) kalan.push((await must("f", api.get(`${W}/invoices/${f.id}`))).open);
  console.log(ad.padEnd(56), yanit.join(", ").padEnd(34), `bakiye ${kr(k.totals.balance)} · 128 ${d} · 120 ${kr(k.totals.balance - d)} · faturalar ${kalan.join(" / ")}`);
}
const m = await must("mutabakat", api.get(`${W}/ledger/integrity`)); console.log("Mutabakat", m.ok, JSON.stringify(m.checks.filter(x => x.ok === false)).slice(0, 300)); process.exit(0);
