// Ana oturumun ölçümü (kabul betiği değil): karttan ÖNCE alınan para, kartın taksitlere bölünmemiş kısmını mı ilk taksiti mi kapatıyor? Karar metni: "artan avans, sonra doğan kalemlere doğdukları gün AYNI SIRAYLA (vade önce)".
import { boot, saat, dosyaAc, yurut, cariOku, mutabakat, kart, nakit } from "./ortak-kabul.mjs";
const K = "2026-12-31";
const yarila = (g, ad) => [g, async (p, o) => { const d = await p.ok("kart", p.api.get(p.w(`plans/${o.kart[ad]}`))), i = d.items[d.items.length - 1]; await p.ok("yarıla", p.api.put(p.w(`plans/${o.kart[ad]}/items/${i.id}`), { dueDate: i.dueDate, amount: String(Number(i.amount) / 2), rowVersion: i.rowVersion })); }];
const b600 = [kart("a", "2026-12-20", 600, 2, "2027-04-10"), yarila("2026-12-20", "a")];
const H = {
  ONCE: { ad: "para önce", adim: [nakit("2026-12-05", 250), ...b600] },
  AYNI: { ad: "aynı gün", adim: [...b600, nakit("2026-12-20", 250)] },
  SONRA: { ad: "para sonra", adim: [...b600, nakit("2026-12-21", 250)] },
  TAM: { ad: "tam bölünmüş, para önce", adim: [nakit("2026-12-05", 250), kart("a", "2026-12-20", 600, 2, "2027-04-10")] },
};
const s = saat("2026-11-30"), side = await boot({ now: s.now }), api = side.api;
const D = { ikiz: await dosyaAc(api, "İkiz", H, { kilit: { "2027-01-05": K } }), devirli: await dosyaAc(api, "Devirli", H, { devir: { "2027-01-05": K } }) };
const oku = g => async dosyalar => { for (const no of Object.keys(H)) for (const [ad, d] of Object.entries(dosyalar)) { const c = await cariOku(d.p, d.O[no]); console.log(`${g} ${no.padEnd(5)} ${ad.padEnd(8)} Gecikmiş ${String(c.gec).padStart(4)} · ${c.kart} · bakiye ${c.bakiye}${d.O[no].ret.length ? ` · RET ${d.O[no].ret.join(" | ").slice(0, 200)}` : ""}${d.durdu ? ` · DURDU ${d.durdu.slice(0, 200)}` : ""}`); } };
const gunde = {}; for (const g of ["2027-01-20", "2027-05-12"]) gunde[g] = oku(g.slice(5));
await yurut({ s, api, H, dosyalar: D, gunde });
for (const [ad, d] of Object.entries(D)) console.log("Mutabakat", ad, await mutabakat(d.p));
await side.server.close();
