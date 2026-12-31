// İş 8 ve 7-1.11 BİLİNEN SINIRLAR 1, 5, 6: tek dosya, devirsiz. A: 6.000 (%20, KDV 1.000), B: 5.500 (%10, KDV 500). Elle beklenen: "el" sütunu.
import { ac, kapat } from "./ortak.mjs";
const D = await ac("2026-11-10");
const kutu = { vatShare: true };
const x = {};
const kur = async (ad, kayitlar) => { const C = await D.cari(ad); await D.fatura(C, "2026-11-10", { net: 5000, kdv: 20, vade: "2026-11-15" }); await D.fatura(C, "2026-11-10", { net: 5000, kdv: 10, vade: "2026-11-20" }); x[ad] = { C, t: kayitlar, d: [] }; };
await kur("1a çıkarılıp yeniden alınan", [6000, 5500]);
await kur("1b silinip yeniden alınan", [6000, 5500]);
await kur("1c geriye tarihli kayıt", [6000]);
await kur("1d geriye tarihli borç", [11500]);
await kur("1e çıkarma, kalan kısmî", [6000, 5500]);
await kur("1f bekçi: iki kayıt, ilkine değersiz", [6000, 5500]);
await kur("5 kutulu, kutusuz, ilki silinir", [11500]);
await kur("5b ikisi de kutulu, ilki silinir", [11500]);
await kur("6 kayıttan sonra vadesi erken borç, değersiz yok", [11500]);
D.gun("2026-12-01"); for (const k of Object.values(x)) for (const t of k.t) k.d.push(await D.supheliAl(k.C, t, "2026-12-01"));
D.gun("2026-12-10");
const w = async (ad, i, n, ek) => { await D.degersiz(x[ad].C, x[ad].d[i], n, "2026-12-10", ek); return D.satir(x[ad].d[i]); };
await w("1a çıkarılıp yeniden alınan", 1, 5500); await w("1b silinip yeniden alınan", 1, 5500); await w("1c geriye tarihli kayıt", 0, 6000); await w("1d geriye tarihli borç", 0, 6000); await w("1e çıkarma, kalan kısmî", 1, 2000); await w("1f bekçi: iki kayıt, ilkine değersiz", 0, 6000);
const s5 = await w("5 kutulu, kutusuz, ilki silinir", 0, 6000, kutu); await w("5 kutulu, kutusuz, ilki silinir", 0, 3000);
const s5b = await w("5b ikisi de kutulu, ilki silinir", 0, 6000, kutu); await w("5b ikisi de kutulu, ilki silinir", 0, 3000, kutu);
D.gun("2026-12-12");
const cikar = k => D.yaz("çıkar", `accounts/${k.C}/doubtful/${k.d[0]}/release`, { date: "2026-12-12" });
let k = x["1a çıkarılıp yeniden alınan"]; await cikar(k); k.d[0] = await D.supheliAl(k.C, 6000, "2026-12-12");
k = x["1b silinip yeniden alınan"]; await D.yaz("sil", `accounts/${k.C}/doubtful/${k.d[0]}`, undefined, "del"); k.d[0] = await D.supheliAl(k.C, 6000, "2026-12-12");
k = x["1c geriye tarihli kayıt"]; k.d.push(await D.supheliAl(k.C, 5500, "2026-11-25"));
k = x["1d geriye tarihli borç"]; await D.kayit(k.C, "debt", 5000, "2026-11-10", { dueDate: "2026-11-11" });
await cikar(x["1e çıkarma, kalan kısmî"]);
k = x["5 kutulu, kutusuz, ilki silinir"]; await D.sil2(k.C, k.d[0], s5);
k = x["5b ikisi de kutulu, ilki silinir"]; await D.sil2(k.C, k.d[0], s5b);
k = x["6 kayıttan sonra vadesi erken borç, değersiz yok"]; await D.kayit(k.C, "debt", 5000, "2026-11-10", { dueDate: "2026-11-11" });
D.gun("2026-12-20");
for (const [ad, i, n, el] of [["1a çıkarılıp yeniden alınan", 0, 6000, "1.000"], ["1b silinip yeniden alınan", 0, 6000, "1.000"], ["1c geriye tarihli kayıt", 1, 5500, "500"], ["1d geriye tarihli borç", 0, 5500, "kaydın kendi borcu 500 · bugünkü sıra 45,45"], ["1e çıkarma, kalan kısmî", 1, 3500, "kaydın kendi borcu 318,18 · bugünkü sıra 583,33"], ["1f bekçi: iki kayıt, ilkine değersiz", 1, 5500, "500"], ["5 kutulu, kutusuz, ilki silinir", 0, 8500, "1.227,27"], ["5b ikisi de kutulu, ilki silinir", 0, 8500, "1.227,27"], ["6 kayıttan sonra vadesi erken borç, değersiz yok", 0, 11500, "kaydın kendi borcu 1.500 · bugünkü sıra 1.045,45"]]) {
  const r = await D.form(x[ad].C, x[ad].d[i], "2026-12-20", String(n));
  console.log(`${ad}: ${n} için pay ${r.vatShareMinor / 100} (en çok ${r.limitMinor / 100}) ${r.vatShareWhy} | elle: ${el}`);
}
await D.mutabakat("son"); console.log("mutabakat ok"); await kapat(D);
