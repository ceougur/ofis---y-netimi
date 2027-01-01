// 2.5.8 Kapora ve yıl sonu devri (S-258-44 = A): avansı önce düşülmüş taksitli fatura devredilince kart devredilmemiş dosyadakiyle aynı yürür — iade ve iptali, ödenip bitmesi, yeniden dağıtımı.
// Beklenen sayılar elle yazıldı: 05.12'de 5.000 kapora, 10.12'de 30.000 fatura, 5 taksit (ilki 10.01) → kart 30.000, taksitler 5 × 5.000, kalan 25.000.
// Kaporaya ayrılan 5.000 bölünmeyi beklemez: Ocak'ta karta yazılan 1.000 indirim beş taksite 200'er dağılır (S-258-5 = A, S-258-91 = A).
// "NASIL BOZULUR?": indirim devreden kartta "Kartın 5.000,00 TL tutarı daha taksitlere bölünmemiş" diye durur; devirli dosyada asıl fatura arşivdedir; iade geri alınınca kapora payı son taksite yazılırsa taksitler 5.000 yerine 10.000 olur, Ocak taksiti hiç gecikmez.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { dagit, elle, g, iade, karttan, kos, once, tahsilat, taksitliFatura } from "./fixtures/ikiz-255-ortak.mjs";

const kaporali = [
  tahsilat("05.12", 5000),
  elle("10.12", async (p, o) => {
    const f = await p.fatura(o.C, g("10.12"), 100, { rest: "installments", installments: { count: 5, firstDue: g("10.01"), everyMonths: 1 }, deductAdvance: true });
    o.f.push(f);
    o.k.push((await p.ok("fatura", p.api.get(p.w(`invoices/${f.id}`)))).planId);
  }),
];
const kutusuz = [
  taksitliFatura("10.12", 30000, 5, "10.01"),
  elle("11.12", async (p, o) => {
    const { items } = await p.ok("kart", p.api.get(p.w(`plans/${o.k[0]}`)));
    await p.ok("taksit sil", p.api.del(p.w(`plans/${o.k[0]}/items/${items.at(-1).id}`)));
  }),
];
const iptal = (gun, sira = 0) => elle(gun, (p, o) => p.iptal(o.i[sira]));
const indirim = (gun, tutar) => elle(gun, (p, o) => p.ok("indirim", p.api.post(p.w(`plans/${o.k[0]}/discount`), { amount: String(tutar), spread: "equal" })));
const oku = (gun, ad) => elle(gun, async (p, o) => {
  const { state, totals, items } = await p.ok("kart", p.api.get(p.w(`plans/${o.k[0]}`)));
  (o.okunan ||= {})[ad] = [state, totals.total, totals.remaining, items.map(item => `${item.dueDate.slice(5)} ${item.amount}/${item.remaining}`).join(" ")];
});
// S-258-102 = A: kapora 11.12'de silinir.
const kaporaSil = elle("11.12", async (p, o) => {
  const { entries } = await p.ok("cari", p.api.get(p.w(`accounts/${o.C}`)));
  await p.ok("kapora sil", p.api.del(p.w(`accounts/${o.C}/entries/${entries.find(entry => entry.kind === "in" && entry.amount === 5000).id}?cashForce=1`)));
});
const KAPORASIZ = { dağıtıldı: ["active", 30000, 24000, "02-10 6000/0 03-10 6000/6000 04-10 6000/6000 05-10 6000/6000 06-10 6000/6000"] };
const BES = ay => ["01-10", "02-10", "03-10", "04-10", "05-10"].map((gun, sira) => `${gun} 5000/${sira < ay ? 0 : 5000}`).join(" ");
const HUCRELER = {
  "devirden önceki 30.000 iade Ocak'ta iptal": { adim: [...kaporali, once(iade("03.01", 0, 30000)), oku("08.01", "iadeli"), iptal("10.01"), oku("10.01", "iptal")], beklenen: { iadeli: ["done", 0, 0, ""], iptal: ["active", 30000, 25000, BES(0)] } },
  "devirden önceki 27.000 iade Ocak'ta iptal": { adim: [...kaporali, once(iade("03.01", 0, 27000)), oku("08.01", "iadeli"), iptal("10.01"), oku("10.01", "iptal")], beklenen: { iadeli: ["done", 3000, 0, ""], iptal: ["active", 30000, 25000, BES(0)] } },
  "Ocak'ta 27.000 iade ve iptali": { adim: [...kaporali, iade("15.01", 0, 27000), oku("15.01", "iadeli"), iptal("16.01"), oku("16.01", "iptal")], beklenen: { iadeli: ["done", 30000, 0, BES(5)], iptal: ["overdue", 30000, 25000, BES(0)] } },
  "taksitler karttan ödenince Tamamlandı": { adim: [...kaporali, karttan("15.01", 0, 20000), oku("15.01", "dört taksit"), karttan("16.01", 0, 5000), oku("16.01", "beş taksit")], beklenen: { "dört taksit": ["active", 30000, 5000, BES(4)], "beş taksit": ["done", 30000, 0, BES(5)] } },
  // Kutusuz fatura, son taksiti silinmiş (5 × 6.000'in dördü kalmış): Ocak'ta alınan 6.000 avans değildir, Otomatik Dağıt 30.000'i böler ve ilk taksit kapanır.
  "kutusuz fatura, Ocak'ta 6.000 ödenir, Otomatik Dağıt 30.000'i böler": { adim: [...kutusuz, tahsilat("10.01", 6000), dagit("15.01", 0, 5, "10.02"), oku("15.01", "dağıtıldı")], beklenen: { dağıtıldı: ["active", 30000, 24000, "02-10 6000/0 03-10 6000/6000 04-10 6000/6000 05-10 6000/6000 06-10 6000/6000"] } },
  "kapora silinir, 20.12'de 6.000 ödenir, Ocak'ta Otomatik Dağıt 30.000'i böler": { adim: [...kaporali, kaporaSil, tahsilat("20.12", 6000), dagit("15.01", 0, 5, "10.02"), oku("15.01", "dağıtıldı")], beklenen: KAPORASIZ },
  "kapora silinir, 08.01'de 6.000 ödenir, Otomatik Dağıt 30.000'i böler": { adim: [...kaporali, kaporaSil, tahsilat("08.01", 6000), dagit("15.01", 0, 5, "10.02"), oku("15.01", "dağıtıldı")], beklenen: KAPORASIZ },
  "Ocak'ta 1.000 indirim, sonra Otomatik Dağıt": { adim: [...kaporali, indirim("08.01", 1000), oku("08.01", "indirimli"), dagit("15.01", 0, 2, "10.02"), oku("15.01", "dağıtıldı")], beklenen: { indirimli: ["active", 30000, 24000, BES(0).replaceAll("/5000", "/4800")], dağıtıldı: ["active", 30000, 24000, "02-10 12500/12000 03-10 12500/12000"] } },
  "Otomatik Dağıt 25.000'i böler": { adim: [...kaporali, dagit("15.01", 0, 2, "10.02"), oku("15.01", "dağıtıldı")], beklenen: { dağıtıldı: ["active", 30000, 25000, "02-10 12500/12500 03-10 12500/12500"] } },
};

describe("kaporalı kart: devredilmemiş ve devredilmiş dosya", () => {
  for (const devirli of [false, true])
    it(devirli ? "devredilmiş" : "devredilmemiş", async () => {
      const okunan = {};
      const hucreler = Object.fromEntries(Object.entries(HUCRELER).map(([ad, { adim }]) => [ad, { adim: [...adim, elle("20.01", (p, o) => (okunan[ad] = o.okunan))] }]));
      await kos({ devirli, hucreler, okumalar: ["2027-01-20"], raporlu: false });
      for (const [ad, { beklenen }] of Object.entries(HUCRELER)) assert.deepEqual(okunan[ad], beklenen, ad);
    });
});
