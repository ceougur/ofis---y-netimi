// Ana oturumun ölçümü (kabul betiği değil): para-1 iş emrine girecek P30 ve P41–P46 hücrelerinin ikiz (31.12 kilitli, devredilmemiş) ve bugünkü devirli sayıları.
import { boot, saat, dosyaAc, yurut, cariOku, mutabakat, kart, nakit, borc, supheli, cekAl, cekKarsiliksiz } from "./ortak-kabul.mjs";
const K = "2026-12-31";
/** Kartın son taksitini yarıya indirir: kalanı 'Taksitlendirilmemiş Kalan'. */
const yarila = (g, ad) => [g, async (p, o) => { const d = await p.ok("kart", p.api.get(p.w(`plans/${o.kart[ad]}`))), i = d.items[d.items.length - 1]; await p.ok("yarıla", p.api.put(p.w(`plans/${o.kart[ad]}/items/${i.id}`), { dueDate: i.dueDate, amount: String(Number(i.amount) / 2), rowVersion: i.rowVersion })); }];
const b600 = [kart("a", "2026-12-20", 600, 2, "2027-04-10"), yarila("2026-12-20", "a")];
const H = {
  P30: { ad: "çek", adim: [kart("a", "2026-12-01", 600, 2, "2027-01-10"), cekAl("2026-12-28", 300, "2027-01-12"), cekKarsiliksiz("2027-01-12")] },
  P41: { ad: "m1", adim: [nakit("2026-12-05", 250), ...b600, supheli("2026-12-21", 280), nakit("2027-02-01", 100)] },
  P42: { ad: "m2", adim: [nakit("2026-12-05", 250), ...b600] },
  P43: { ad: "m5", adim: [nakit("2026-12-05", 250), ...b600, supheli("2026-12-21", 280), borc("2027-01-08", 320, "2027-02-10"), nakit("2027-02-01", 100)] },
  P44: { ad: "m6", adim: [nakit("2026-12-05", 250), ...b600, borc("2027-01-08", 320, "2027-02-10"), nakit("2027-02-01", 100)] },
  P45: { ad: "m7", adim: [nakit("2026-12-05", 350), kart("k", "2026-12-08", 100, 1, "2027-02-10"), ...b600, supheli("2026-12-21", 280), borc("2027-01-08", 320, "2027-02-10"), nakit("2027-02-01", 100)] },
  P46: { ad: "m9", adim: [kart("a", "2026-12-01", 300, 2, "2027-02-10"), yarila("2026-12-01", "a"), nakit("2026-12-03", 340), kart("b", "2026-12-08", 100, 2, "2027-03-10"), yarila("2026-12-08", "b"), supheli("2026-12-21", 60)] },
};
const s = saat("2026-11-30"), side = await boot({ now: s.now }), api = side.api;
const D = { ikiz: await dosyaAc(api, "İkiz", H, { kilit: { "2027-01-05": K } }), kilitsiz: await dosyaAc(api, "Kilitsiz", H), devirli: await dosyaAc(api, "Devirli", H, { devir: { "2027-01-05": K } }) };
const oku = g => async dosyalar => { for (const no of Object.keys(H)) for (const [ad, d] of Object.entries(dosyalar)) { const c = await cariOku(d.p, d.O[no]); console.log(`${g} ${no} ${ad.padEnd(8)} Gecikmiş ${String(c.gec).padStart(4)} · ${c.kart} · bakiye ${c.bakiye}${d.O[no].ret.length ? ` · RET ${d.O[no].ret.join(" | ").slice(0, 200)}` : ""}${d.durdu ? ` · DURDU ${d.durdu.slice(0, 200)}` : ""}`); } };
const gunde = {}; for (const g of ["2027-01-20", "2027-02-20", "2027-03-12", "2027-05-12"]) gunde[g] = oku(g.slice(5));
await yurut({ s, api, H, dosyalar: D, gunde });
for (const [ad, d] of Object.entries(D)) console.log("Mutabakat", ad, await mutabakat(d.p));
await side.server.close();
