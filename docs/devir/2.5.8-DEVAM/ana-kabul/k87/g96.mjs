// node g92.mjs <ağaç>: iki kartlı müşteri; 1. işe Mahsup Et (ya da başka yol), sonra 1. işten iade. Beklenen: 1. kart = 900 − 300 − 250 = 350, 2. kart 500.
import path from "node:path"; import { pathToFileURL } from "node:url";
const [A] = process.argv.slice(2); const al = f => import(pathToFileURL(path.join(A, "test/fixtures", f)));
const X = await al("ikiz-255-ortak.mjs"); const { OCAK, alis, elle, faturaya, g, iade, kos, parcaliFatura, tahsilat } = X;
const KASIM = "2026-11-20", ARALIK = "2026-12-20", SUBAT = "2027-02-20";
const kart = (gun, toplam, taksitler) => elle(gun, async (p, o) => { const { id } = await p.ok("kart", p.api.post(p.w("plans"), { name: `Kart ${o.k.length + 1}`, registeredOn: g(gun), total: String(toplam), accountId: o.C, mode: "manual", coversBalance: true })); o.k.push(id); for (const [vade, tutar] of taksitler) await p.ok("taksit", p.api.post(p.w(`plans/${id}/items`), { dueDate: g(vade), amount: String(tutar) })); });
const alacakYaz = (gun, tutar) => elle(gun, (p, o) => p.kayit(o.C, "credit", tutar, g(gun)));
const mahsup = (gun, tutar, satis = 0) => elle(gun, async (p, o) => { const { id } = await p.fatura(o.C, g(gun), 1, { rest: "open" }, { kind: "purchase", fiyat: tutar }); await p.mahsup(id, "invoice", o.f[satis].id, tutar, g(gun)); });
const TAM = [["10.11", 300], ["10.12", 300], ["10.01", 300]], KIS = [["10.11", 300], ["10.12", 300]];
const IS1 = t => [parcaliFatura("01.10", 900, "10.01"), kart("01.10", 900, t)];
const IS2 = [parcaliFatura("05.10", 500, "10.02"), kart("05.10", 500, [["25.11", 250], ["10.02", 250]])];
const yol = { "Mahsup Et 250": gun => [mahsup(gun, 250)], "düğmesiz alış 250": gun => [alis(gun, 250)], "tahsilat 250": gun => [tahsilat(gun, 250)], "faturaya bağlı 250": gun => [faturaya(gun, 0, 250)], "Alacak Yaz 250": gun => [alacakYaz(gun, 250)] };
const H = {};
const borcYaz = (gun, tutar, vade) => elle(gun, (p, o) => p.kayit(o.C, "debt", tutar, g(gun), { dueDate: g(vade) }));
const B1 = tam => [borcYaz("01.10", 300, "10.01"), kart("01.10", 300, tam ? [["20.11", 100], ["10.01", 200]] : [["20.11", 100]])];
const F2 = tam => [parcaliFatura("05.10", 400, "20.12"), kart("05.10", 400, tam ? [["25.11", 250], ["20.12", 150]] : [["25.11", 250]])];
for (const tam of [true, false]) { const e = tam ? "tam" : "kısmen"; H[`tahsilat 110, 2. iş, mahsup 300 · ${e}`] = { adim: [...B1(tam), tahsilat("03.10", 110), ...F2(tam), mahsup("15.10", 300)] }; H[`2. iş, mahsup 300 · ${e}`] = { adim: [...B1(tam), ...F2(tam), mahsup("15.10", 300)] }; H[`2. iş, tahsilat 110, mahsup 300 · ${e}`] = { adim: [...B1(tam), ...F2(tam), tahsilat("10.10", 110), mahsup("15.10", 300)] }; H[`2. iş, mahsup 300, tahsilat 110 · ${e}`] = { adim: [...B1(tam), ...F2(tam), mahsup("15.10", 300), tahsilat("20.10", 110)] }; }
const sonra = async ({ p, O }) => Object.fromEntries(await Promise.all(Object.entries(O).map(async ([ad, o]) => [ad, { k: await Promise.all(o.k.map(async id => { const r = await p.api.get(p.w(`plans/${id}`)); return r.status === 200 ? r.data.data ?? r.data : null; })) }])));
const oku = await kos({ devirli: false, hucreler: H, okumalar: [KASIM, ARALIK, OCAK, SUBAT], raporlu: false, sonra });
for (const ad of Object.keys(H)) {
  const e = oku.ek[ad]; const t = e.k.map(k => { if (!k) return "kart yok"; const x = k.totals; return `T ${x.total} Tah ${x.paid} Alış ${x.nettedBuy ?? 0} Alc ${x.nettedNote ?? 0} Kalan ${x.remaining} [${k.items.map(i => `${i.remaining}`).join("/")}]`; }).join(" ‖ ");
  console.log(ad.padEnd(44), "borç", String(oku[SUBAT][ad].bakiye / 100).padStart(4), (() => { const top = e.k.reduce((s, k) => s + k.totals.paid, 0); return `Tah top ${top}`.padEnd(13); })(), "Gec", [KASIM, ARALIK, OCAK, SUBAT].map(d => oku[d][ad].gecikmis / 100).join("/").padEnd(18), "|", t);
}
process.exit(0);
