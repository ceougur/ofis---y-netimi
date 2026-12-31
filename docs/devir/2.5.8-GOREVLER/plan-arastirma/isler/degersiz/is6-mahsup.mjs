// İş 6: Eylül mahsup edilmiş (kilit yok) → Değersiz satırı silinebiliyor mu, Eylül KDV'si ne oluyor; başka borçsuz caride bugünkü yol.
import { ac, iade, bakiye, kapat } from "./ortak.mjs";
const D = await ac("2026-04-01");
const C = await D.cari("M"); const f = await D.fatura(C, "2026-04-01", { net: 1000, kdv: 20, qty: 10 });
D.gun("2026-04-02"); await D.fatura(C, "2026-04-02", { net: 5000, kdv: 20, vade: "2026-12-01" });
D.gun("2026-09-01"); const did = await D.supheliAl(C, 1200, "2026-09-01"); await D.degersiz(C, did, 1200, "2026-09-01", { vatShare: true });
D.gun("2026-10-05"); for (const m of ["2026-04", "2026-09"]) await D.mahsup(m);
const fis = async () => JSON.stringify((await D.fisler()).map(x => [x.month, x.status, x.payableMinor, x.carryOutMinor, x.inMinor]));
console.log("mahsup", await fis());
const r = await D.dene(`accounts/${C}/doubtful/${did}/write-offs/${D.satir(did)}`, undefined, "del"); console.log("satır silme (Eylül mahsuplu, kilitsiz):", r.status, r.code || "", (r.error || "").slice(0, 500));
const i = await iade(D, C, f, 600, "2026-10-05"); console.log("iade 600:", i.status, i.code || "", (i.error || "").slice(0, 200), "bakiye", await bakiye(D, C));
if (r.status === 200) { const w = await D.dene(`accounts/${C}/doubtful/${did}/write-off`, { amount: "600", date: "2026-10-05", vatShare: true }); console.log("600 yeniden (Ekim):", w.status, w.error || ""); }
console.log((await D.kdv("2026-04-01", "2026-12-31")).satirlar.join(" ; ")); console.log("fiş", await fis(), "191/391", JSON.stringify(await D.mizan()));
const m = await D.oku("ledger/integrity"); console.log("mutabakat", m.ok, JSON.stringify(m.checks.filter(c => !c.ok)).slice(0, 400));
await kapat(D);
