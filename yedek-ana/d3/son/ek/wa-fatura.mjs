// Ana oturum — hatırlatma alıcı listesi: (1) yalnız vadesi geçmiş FATURASI olan cari, (2) s86 C1 (taksiti cari tahsilatıyla kapanmış + vadesi geçmiş fatura), (3) vadesi geçmiş TAKSİTİ olan cari. DEPO = kod.
import path from "node:path"; import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const DEPO = process.env.DEPO; const im = p => import(pathToFileURL(path.join(DEPO, p)).href);
const { boot, at, must } = await im("test/fixtures/devir-d4b2-ortak.mjs");
const s = await boot({ now: { time: "2026-03-16T10:00:00+03:00", fixed: true } });
const co = (await must("002", s.api.post("/api/companies", { name: "Hatırlatma" }))).company.id; const u = p => at(p, co);
const cari = async (ad, tel) => (await must(ad, s.api.post(u("/api/workspace/accounts"), { name: ad, type: "customer", phone: tel }))).id;
const f = await cari("Yalnız Fatura", "05321112233"), c1 = await cari("Taksit Kapalı Fatura Açık", "05321112244"), t = await cari("Taksit Gecikmiş", "05321112255");
const fatura = (id, vade, tutar) => must("fatura", s.api.post(u("/api/workspace/invoices"), { kind: "sale", accountId: id, issueDate: "2026-02-01", dueDate: vade, lines: [{ name: "Hizmet", qty: 1, unitPrice: tutar, discountRate: 0, vatRate: 0 }], payment: { cash: "", bank: "", card: "", rest: "open", dueDate: vade } })).then(async x => { const g = await must("fatura oku", s.api.get(u(`/api/workspace/invoices/${x.id}`))); console.log(`  fatura ${tutar} vade ${g.dueDate}`); return x; });
const kart = async (id, ad) => { const k = await must("kart", s.api.post(u("/api/workspace/plans"), { accountId: id, name: ad, total: "3000", registeredOn: "2026-02-01", mode: "auto", count: 3, firstDue: "2026-03-01" })); const g = await must("kart oku", s.api.get(u(`/api/workspace/plans/${k.id || k.plan?.id}`))); console.log(`  kart ${ad}: ${(g.items || []).map(x => `${x.dueDate} ${x.amount}`).join(" · ")}`); };
await fatura(f, "2026-03-15", 1500);
try { await kart(c1, "TK1"); await kart(t, "TK2"); } catch (e) { console.log("kart HATA", e.message.slice(0, 400)); }
await fatura(c1, "2026-03-15", 2000);
await must("tahsilat", s.api.post(u(`/api/workspace/accounts/${c1}/entries`), { kind: "in", amount: "1500", method: "cash", date: "2026-03-10", note: "", cashForce: true }));
const r = await must("alıcılar", s.api.post(u("/api/workspace/whatsapp/targets"), { kind: "message", all: true, status: "all" }));
for (const [ad, id] of [["yalnız fatura 1.500", f], ["C1", c1], ["taksit gecikmiş", t]]) {
  const x = (r.recipients || []).find(y => y.id === id); const k = await must("cari", s.api.get(u(`/api/workspace/accounts/${id}`)));
  console.log(`${ad.padEnd(22)} hatırlatma ${JSON.stringify(x?.overdue ?? null)} bakiye ${x?.balance} · cari kartı Gecikmiş ${JSON.stringify(k.debt?.overdue ?? k.overdue ?? k.account?.overdue ?? null)}`);
}
for (const [ad, id] of [["C1", c1], ["taksit gecikmiş", t]]) {
  const k = await must("cari", s.api.get(u(`/api/workspace/accounts/${id}`)));
  console.log(`  ${ad} kart özeti ${JSON.stringify((k.plans || []).map(p => ({ gecikmis: p.overdueAmount ?? p.overdue, next: p.next, kalan: p.remaining ?? p.totals?.remaining })))} toplam ${JSON.stringify(k.totals)}`.slice(0, 900));
  const p = (await must("kart", s.api.get(u(`/api/workspace/plans/${k.plans[0].id}`))));
  console.log(`  ${ad} kart penceresi ${JSON.stringify((p.items || []).map(x => [x.dueDate, x.amount, x.remaining, x.status]))} totals ${JSON.stringify(p.totals)}`.slice(0, 700));
}
await s.server.app.close(); process.exit(0);
