// D2b: "iki kayıt, Değersiz yok" (pay 583,33) çareleri ve toplam.
import { ac, kapat } from "./ortak.mjs";
const D = await ac("2026-11-10"); const kutu = { vatShare: true };
const kur = async ad => { const C = await D.cari(ad); await D.fatura(C, "2026-11-10", { net: 5000, kdv: 20, vade: "2026-11-15" }); await D.fatura(C, "2026-11-10", { net: 5000, kdv: 10, vade: "2026-11-20" }); return { C }; };
const p = [await kur("çaresiz"), await kur("ikisi de yeniden"), await kur("eski günle geri al")];
D.gun("2026-12-01"); for (const k of p) k.d = [await D.supheliAl(k.C, 6000, "2026-12-01"), await D.supheliAl(k.C, 5500, "2026-12-01")];
D.gun("2026-12-12"); const sil = (k, i) => D.yaz("sil", `accounts/${k.C}/doubtful/${k.d[i]}`, undefined, "del");
for (const k of p) await sil(k, 0);
p[0].d[0] = await D.supheliAl(p[0].C, 6000, "2026-12-12"); await sil(p[1], 1); p[1].d = [await D.supheliAl(p[1].C, 6000, "2026-12-12"), await D.supheliAl(p[1].C, 5500, "2026-12-12")]; p[2].d[0] = await D.supheliAl(p[2].C, 6000, "2026-12-01");
D.gun("2026-12-20"); for (const [i, k] of p.entries()) { console.log(["çaresiz", "ikisi silinip sırayla", "aynı eski günle yeniden"][i], "A", (await D.form(k.C, k.d[0], "2026-12-20", "6000")).vatShareMinor / 100, "B", (await D.form(k.C, k.d[1], "2026-12-20", "5500")).vatShareMinor / 100); for (const [j, n] of [[0, 6000], [1, 5500]]) await D.degersiz(k.C, k.d[j], n, "2026-12-20", kutu); console.log("   yazılan", D.paylar(k.d[0]), D.paylar(k.d[1])); }
await D.mutabakat("x"); await kapat(D);
