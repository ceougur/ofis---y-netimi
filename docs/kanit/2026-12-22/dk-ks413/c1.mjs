// (c) Yorum (2) ve (3): kilidi sonradan kalkmış / yeniden konmuş iade; karttan + kart seçilmeden para birlikte; kısmi / ikinci iade; tahsilat silinir / başka borca kayar.
import { senaryo, T3 } from "./ortak.mjs";
const kur = async (d, { D = 1000, bagsiz = 300, kart = 0 } = {}) => {
  await d.cari("C1"); await d.fatura("F", "2026-12-01", { taksit: T3 }); d.gun("2026-12-10");
  if (bagsiz) await d.tahsil("bagsiz", bagsiz, "2026-12-10");
  if (kart) await d.kartTahsil("kartpara", "F", kart, "2026-12-10");
  d.gun("2026-12-11"); if (D) await d.tahsil("D", D, "2026-12-11", "debt"); d.gun("2027-01-10");
};
await senaryo("2a kilit var, tam iade, kalk, yeniden koy, kalk, sil", async d => {
  await kur(d); await d.kilit("2026-12-31"); await d.iade("R", "F", "2027-01-10", 3); await d.foto("kilitli");
  d.gun("2027-01-12"); await d.kilit(""); await d.foto("kalktı"); d.gun("2027-01-13"); await d.kilit("2026-12-31"); await d.foto("yeniden kondu");
  d.gun("2027-01-14"); await d.kilit(""); await d.foto("yine kalktı"); await d.sil("bagsiz"); await d.foto("silindi"); d.gun("2027-04-05"); await d.foto("5 nisan");
  await d.iptal("R"); await d.foto("iade iptal");
});
await senaryo("2b C.4 örneği D 200 kilit kalkınca", async d => { await kur(d, { D: 200 }); await d.kilit("2026-12-31"); await d.iade("R", "F", "2027-01-10", 3); await d.foto("kilitli"); await d.kilit(""); await d.foto("kalktı"); await d.kilit("2026-12-31"); await d.foto("yeniden"); });
await senaryo("2c kilit var kısmi iade 2 adet, kalk, koy, kalk", async d => { await kur(d); await d.kilit("2026-12-31"); await d.iade("R", "F", "2027-01-10", 2); await d.foto("kilitli"); await d.kilit(""); await d.foto("kalktı"); await d.kilit("2026-12-31"); await d.foto("yeniden"); await d.kilit(""); await d.foto("kalktı2"); await d.iade("R2", "F", "2027-01-10", 1); await d.foto("ikinci iade"); await d.sil("bagsiz"); await d.foto("silindi"); });
for (const [ad, o] of [["3a kart 150 + bağsız 150", { kart: 150, bagsiz: 150 }], ["3b kart 300 + bağsız 300", { kart: 300, bagsiz: 300 }], ["3c kart 500 + bağsız 200", { kart: 500, bagsiz: 200 }], ["3d yalnız kart 300", { kart: 300, bagsiz: 0 }]])
  for (const kilit of [false, true])
    await senaryo(`${ad}${kilit ? " kilitli" : ""}`, async d => {
      await kur(d, o); if (kilit) await d.kilit("2026-12-31");
      await d.iade("R1", "F", "2027-01-10", 1); await d.foto("1. iade 300"); await d.iade("R2", "F", "2027-01-10", 2); await d.foto("2. iade 600");
      if (kilit) { await d.kilit(""); await d.foto("kilit kalktı"); }
      if (o.bagsiz) { await d.sil("bagsiz"); await d.foto("bağsız silindi"); }
      if (o.kart) { await d.kartSil("kartpara", "F"); await d.foto("kart tahsilatı silindi"); }
      d.gun("2027-04-05"); await d.foto("5 nisan"); await d.iptal("R1"); await d.foto("R1 iptal"); await d.iptal("R2"); await d.foto("R2 iptal");
    });
