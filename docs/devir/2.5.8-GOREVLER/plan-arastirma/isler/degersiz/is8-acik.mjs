// İş 8: iki şüpheli kayıttan İKİNCİSİ değersiz yazılınca Açık Faturalar hangi faturayı açık gösteriyor; sonra o faturaya iade.
import { ac, iade, kapat, bakiye } from "./ortak.mjs";
const D = await ac("2026-11-10"); const C = await D.cari("Açık");
const a = await D.fatura(C, "2026-11-10", { net: 1000, kdv: 20, vade: "2026-11-15", qty: 10 }), b = await D.fatura(C, "2026-11-10", { net: 1000, kdv: 10, vade: "2026-11-20", qty: 10 });
D.gun("2026-12-01"); const d1 = await D.supheliAl(C, 1200, "2026-12-01"), d2 = await D.supheliAl(C, 1100, "2026-12-01");
console.log("önce açık A,B", await D.acik(a, b));
D.gun("2026-12-10"); await D.degersiz(C, d2, 1100, "2026-12-10", { vatShare: true });
console.log("B'nin kaydı (1.100) değersiz; pay", D.paylar(d2), "döküm B mi", D.pay(d2)[0][2].includes(b), "| açık A,B", await D.acik(a, b), "bakiye", await bakiye(D, C));
console.log("Ocak'ta kalan kayıt için pay", (await D.form(C, d1, "2026-12-10", "1200")).vatShareMinor);
await kapat(D);
