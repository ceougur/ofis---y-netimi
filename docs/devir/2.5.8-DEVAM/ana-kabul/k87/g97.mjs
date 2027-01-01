// node g92.mjs <ağaç>: iki kartlı müşteri; 1. işe Mahsup Et (ya da başka yol), sonra 1. işten iade. Beklenen: 1. kart = 900 − 300 − 250 = 350, 2. kart 500.
import path from "node:path"; import { pathToFileURL } from "node:url";
const [A] = process.argv.slice(2); const al = f => import(pathToFileURL(path.join(A, "test/fixtures", f)));
const X = await al("ikiz-255-ortak.mjs"); const { OCAK, alis, elle, faturaya, g, iade, kos, parcaliFatura, tahsilat } = X;
const KASIM = "2026-12-20", ARALIK = "2027-01-15", SUBAT = "2027-02-20"; const KILIT = process.argv[3] === "kilit", DEVIRLI = process.argv[3] === "devirli";
const kart = (gun, toplam, taksitler) => elle(gun, async (p, o) => { const { id } = await p.ok("kart", p.api.post(p.w("plans"), { name: `Kart ${o.k.length + 1}`, registeredOn: g(gun), total: String(toplam), accountId: o.C, mode: "manual", coversBalance: true })); o.k.push(id); for (const [vade, tutar] of taksitler) await p.ok("taksit", p.api.post(p.w(`plans/${id}/items`), { dueDate: g(vade), amount: String(tutar) })); });
const alacakYaz = (gun, tutar) => elle(gun, (p, o) => p.kayit(o.C, "credit", tutar, g(gun)));
const mahsup = (gun, tutar, satis = 0) => elle(gun, async (p, o) => { const { id } = await p.fatura(o.C, g(gun), 1, { rest: "open" }, { kind: "purchase", fiyat: tutar }); await p.mahsup(id, "invoice", o.f[satis].id, tutar, g(gun)); });
const IKI_IS = (adet = 3) => [parcaliFatura("01.11", 900, "01.02"), kart("02.11", 900, [["10.12", 300], ["10.01", 300], ["01.02", 300]].slice(0, adet)), parcaliFatura("03.11", 500, "02.02"), kart("04.11", 500, [["01.12", 250], ["02.02", 250]])];
const ARALIK_ALIS = tutar => elle("05.12", async (p, o) => { const { id } = await p.fatura(o.C, g("05.12"), 1, { rest: "open" }, { kind: "purchase", fiyat: tutar }); o.al = id; });
const mahsupAralik = (gun, tutar) => elle(gun, (p, o) => p.mahsup(o.al, "invoice", o.f[0].id, tutar, g(gun)));
const H = {};
for (const adet of [3, 2]) { const e = adet === 3 ? "tam" : "kısmen";
  H[`iade Aralık, alış + mahsup Ocak · ${e}`] = { adim: [...IKI_IS(adet), iade("10.12", 0, 300), mahsup("08.01", 250)] };
  H[`alış + mahsup Ocak, iadesiz · ${e}`] = { adim: [...IKI_IS(adet), mahsup("08.01", 250)] };
  H[`alış Aralık, iade Aralık, mahsup Ocak · ${e}`] = { adim: [...IKI_IS(adet), ARALIK_ALIS(250), iade("10.12", 0, 300), mahsupAralik("08.01", 250)] };
  H[`alış Aralık, mahsup Ocak, iadesiz · ${e}`] = { adim: [...IKI_IS(adet), ARALIK_ALIS(250), mahsupAralik("08.01", 250)] };
  H[`mahsup Aralık, iade Ocak · ${e}`] = { adim: [...IKI_IS(adet), mahsup("10.12", 250), iade("08.01", 0, 300)] };
  H[`mahsupsuz, iade Ocak · ${e}`] = { adim: [...IKI_IS(adet), iade("08.01", 0, 300)] };
}
const sonra = async ({ p, O }) => Object.fromEntries(await Promise.all(Object.entries(O).map(async ([ad, o]) => [ad, { k: await Promise.all(o.k.map(async id => { const r = await p.api.get(p.w(`plans/${id}`)); return r.status === 200 ? r.data.data ?? r.data : null; })) }])));
const oku = await kos({  devirli: DEVIRLI, kilit: KILIT, hucreler: H, okumalar: [KASIM, ARALIK, OCAK, SUBAT], raporlu: false, sonra });
for (const ad of Object.keys(H)) {
  const e = oku.ek[ad]; const t = e.k.map(k => { if (!k) return "kart yok"; const x = k.totals; return `T ${x.total} Tah ${x.paid} Alış ${x.nettedBuy ?? 0} Alc ${x.nettedNote ?? 0} Kalan ${x.remaining} [${k.items.map(i => `${i.remaining}`).join("/")}]`; }).join(" ‖ ");
  console.log(ad.padEnd(52), "borç", String(oku[SUBAT][ad].bakiye / 100).padStart(4), e.k[1].totals.remaining === 500 ? "  " : "2.", "Gec", [KASIM, ARALIK, OCAK, SUBAT].map(d => oku[d][ad].gecikmis / 100).join("/").padEnd(18), "|", t);
}
process.exit(0);
