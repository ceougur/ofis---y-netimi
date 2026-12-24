import { sirket } from "./b3.mjs"; import * as x from "./ortak.mjs";
const { kes } = x; const ik = await import(`file://${x.YENI}/test/fixtures/ikiz-255-ortak.mjs`);
const { fatura, parcaliFatura, taksitliFatura, kart, taksite, tahsilat, iade, borcKarti, borcYaz, supheli } = ik;
const H = { FAT: [taksitliFatura("01.12", 600, 3, "10.01"), taksite("10.12", 0, 3, 200), iade("12.01", 0, 100)],
  BORF: [parcaliFatura("01.12", 600, "20.12"), borcKarti("02.12", "02.12", 600, 3, "10.01"), taksite("10.12", 0, 3, 200), iade("12.01", 0, 100)] };
for (const [ad, devirli] of [["ikiz", false], ["devirli", true]]) await sirket(ad, H, { devirli, sonra: async ({ p, O, oz }) => {
  console.log(await oz());
  for (const [no, o] of Object.entries(O)) { const k = await p.ok("kart", p.api.get(p.w(`plans/${o.k[0]}`)));
    console.log(no, k.items.map(i => `${i.no ?? i.seq}. ${i.dueDate} kalan ${i.remaining} düğme ${i.ownRemaining}`).join(" | "), "öneri", k.ownNext?.dueDate, k.ownNext?.remaining, "collectLeft", k.collectLeft);
    for (const s of [0, 2]) { const r = await p.api.post(p.w(`plans/${o.k[0]}/entries`), { kind: "in", amount: "100", method: "cash", date: "2027-02-20", itemId: k.items[s].id, similarOk: true, cashForce: true }); console.log(`  ${s + 1}. taksite 100 →`, r.status, r.status === 200 ? "" : kes(r.data?.error, 200)); if (r.status === 200) { const y = await p.ok("kart", p.api.get(p.w(`plans/${o.k[0]}`))); console.log("    ", y.items.map(i => `${i.dueDate}:${i.remaining}`).join(" | ")); } } }
} });
process.exit(0);
