const [agac] = process.argv.slice(2);
const { boot } = await import(`${agac}/test/banka-210-ortak.mjs`);
const { islemler, saat } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`);
const { createLogger } = await import(`${agac}/server/lib/logger.mjs`);
const s = saat("2026-11-01"); const side = await boot({ log: createLogger("silent"), now: s.now });
const company = (await side.api.post("/api/companies", { name: "Deneme" })).data.company.id;
const p = islemler(side.api, company);
const kart = async (C, d, toplam, tak) => { const id = (await p.ok("kart", p.api.post(p.w("plans"), { name: "Elle", registeredOn: d, total: String(toplam), accountId: C, mode: "manual", coversBalance: true }))).id; for (const [v, t] of tak) await p.ok("t", p.api.post(p.w(`plans/${id}/items`), { dueDate: v, amount: String(t) })); return id; };
const D = { // [vadeA, vadeB, taksitA, taksitB, ödemeler]
 "asıl 700": ["2027-05-01","2027-06-01",[["2026-12-01",300]],[["2027-01-01",300]],[700]],
 "650": ["2027-05-01","2027-06-01",[["2026-12-01",300]],[["2027-01-01",300]],[650]],
 "300+400": ["2027-05-01","2027-06-01",[["2026-12-01",300]],[["2027-01-01",300]],[300,400]],
 "1000": ["2027-05-01","2027-06-01",[["2026-12-01",300]],[["2027-01-01",300]],[1000]],
 "1200 tamamı": ["2027-05-01","2027-06-01",[["2026-12-01",300]],[["2027-01-01",300]],[1200]],
 "vadesiz borçlar 700": ["","",[["2026-12-01",300]],[["2027-01-01",300]],[700]],
 "ikisi tam bölünmüş 700": ["2027-05-01","2027-06-01",[["2026-12-01",300],["2027-02-01",300]],[["2027-01-01",300],["2027-03-01",300]],[700]],
 "yalnız B kısmen 700": ["2027-05-01","2027-06-01",[["2026-12-01",300],["2027-02-01",300]],[["2027-01-01",300]],[700]],
 "yalnız A kısmen 700": ["2027-05-01","2027-06-01",[["2026-12-01",300]],[["2027-01-01",300],["2027-03-01",300]],[700]],
 "hiç bölünmemiş 700": ["2027-05-01","2027-06-01",[],[],[700]],
};
const O = Object.entries(D).map(([ad, [va, vb, ta, tb, od]]) => ({ ad, va, vb, ta, tb, od }));
let say = 0; for (const o of O) o.C = await p.cari(`Cari ${++say}`);
for (const o of O) await p.kayit(o.C, "debt", 600, "2026-11-01", o.va ? { dueDate: o.va } : {});
s.gun("2026-11-02"); for (const o of O) o.a = await kart(o.C, "2026-11-02", 600, o.ta);
s.gun("2026-11-03"); for (const o of O) await p.kayit(o.C, "debt", 600, "2026-11-03", o.vb ? { dueDate: o.vb } : {});
s.gun("2026-11-04"); for (const o of O) o.b = await kart(o.C, "2026-11-04", 600, o.tb);
for (const g of [0, 1]) { s.gun(`2026-11-1${g}`); for (const o of O) if (o.od[g]) await p.kayit(o.C, "in", o.od[g], `2026-11-1${g}`); }
for (const o of O) {
  const oku = async id => { const { totals: t } = await p.ok("k", p.api.get(p.w(`plans/${id}`))); return [Number(t.paid), Number(t.remaining)]; };
  const c = await p.ok("c", p.api.get(p.w(`accounts/${o.C}`))); const x = await oku(o.a), y = await oku(o.b); const fark = x[1] + y[1] - Number(c.totals.balance);
  console.log(o.ad.padEnd(26), "bakiye", Number(c.totals.balance), "| tahsil/kalan A", x.join("/"), "B", y.join("/"), fark ? `<<< FARK ${fark}` : "");
}
side.server.close(); process.exit(0);
