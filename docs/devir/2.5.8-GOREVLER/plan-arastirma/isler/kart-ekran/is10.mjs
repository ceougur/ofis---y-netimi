// 10. iş: AÇIK kendi taksit kartında elle verilen vade + not; faturada ne değişince gidiyor. node is10.mjs <ağaç>
const [agac] = process.argv.slice(2);
const { boot } = await import(`${agac}/test/banka-210-ortak.mjs`);
const { islemler, saat } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`);
const { createLogger } = await import(`${agac}/server/lib/logger.mjs`);
const s = saat("2026-12-05"); const side = await boot({ log: createLogger("silent"), now: s.now });
const company = (await side.api.post("/api/companies", { name: "Deneme" })).data.company.id; const p = islemler(side.api, company); const api = side.api;
const pay = (o = {}) => ({ cash: o.cash || [], cheques: [], endorse: [], rest: o.rest || "installments", ...(o.dueDate ? { dueDate: o.dueDate } : {}), ...(o.rest === "open" ? {} : { installments: { count: o.count || 3, firstDue: o.firstDue || "2027-01-12", everyMonths: o.every || 1 } }) });
const belge = (C, o = {}) => ({ kind: "sale", accountId: C, issueDate: o.date || "2026-12-05", note: o.note || "", lines: [{ name: "Hizmet", qty: 1, unitPrice: o.tutar || 900, discountRate: 0, vatRate: 0 }], payment: pay(o), force: true, cashForce: true, similarOk: true });
const oku = async id => { const f = await p.ok("f", api.get(p.w(`invoices/${id}`))); if (!f.plan) return "kart yok"; const k = await p.ok("k", api.get(p.w(`plans/${f.plan.id}`))); return `${k.refNo || f.plan.refNo} ${k.status} [${k.items.map(i => `${i.dueDate.slice(8)}.${i.dueDate.slice(5, 7)}: ${i.amount}${i.note ? ` «${i.note}»` : ""}`).join(" | ")}] planAlani=${Object.keys(f.plan)}`; };
const diger = await p.cari("Öbür Müşteri");
for (const [ad, o] of Object.entries({ "hiçbir şey": {}, "yalnız not": { note: "yeni" }, "tutar 900→960": { tutar: 960 }, "fatura tarihi 05→07": { date: "2026-12-07" }, "taksit sayısı 3→4": { count: 4 }, "ilk vade 12.01→20.01": { firstDue: "2027-01-20" }, "ay aralığı 1→2": { every: 2 }, "peşin 100 alındı (kalan 800)": { cash: [{ method: "cash", amount: 100 }] }, "Açık Hesap'a dönüldü": { rest: "open" }, "müşteri değişti": { cari: true } })) {
  const C = await p.cari(`Müşteri ${ad}`);
  const f = await p.ok("fatura", api.post(p.w("invoices"), belge(C)));
  const d = await p.ok("oku", api.get(p.w(`invoices/${f.id}`))); const kart = await p.ok("kart", api.get(p.w(`plans/${d.plan.id}`)));
  const it = kart.items[1]; await p.ok("taksit", api.put(p.w(`plans/${d.plan.id}/items/${it.id}`), { dueDate: "2027-02-25", amount: String(it.amount), note: "söz verdi" }));
  const once = await oku(f.id);
  const r = await api.post(p.w(`invoices/${f.id}/edit`), belge(o.cari ? diger : C, o));
  console.log(`# ${ad}\n   önce : ${once}\n   Düzenle ${r.status} ${r.error || ""}\n   sonra: ${await oku(f.id)}`);
}
// kartın kendi penceresinden Otomatik Dağıt (tahsilatsız)
await p.mutabakat("son"); console.log("mutabakat ok"); side.server.close?.(); process.exit(0);
