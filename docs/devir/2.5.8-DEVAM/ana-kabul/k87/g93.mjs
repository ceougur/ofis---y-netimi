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
const ERKEN = [parcaliFatura("05.10", 500, "10.02"), kart("05.10", 500, [["01.11", 250], ["10.02", 250]])];
for (const [ad, f] of Object.entries(yol)) for (const [ta, t] of [["tam bölünmüş", TAM], ["son 300 bölünmemiş", KIS]]) { H[`iadesiz, 2. kartın taksiti önce · ${ad} · ${ta}`] = { adim: [...IS1(t), ...ERKEN, ...f("20.10")] }; H[`iade 300, 2. kartın taksiti önce · ${ad} · ${ta}`] = { adim: [...IS1(t), ...ERKEN, iade("15.10", 0, 300), ...f("20.10")] }; }
const sonra = async ({ p, O }) => Object.fromEntries(await Promise.all(Object.entries(O).map(async ([ad, o]) => [ad, { k: await Promise.all(o.k.map(async id => { const r = await p.api.get(p.w(`plans/${id}`)); return r.status === 200 ? r.data.data ?? r.data : null; })) }])));
const oku = await kos({ devirli: false, hucreler: H, okumalar: [KASIM, ARALIK, OCAK, SUBAT], raporlu: false, sonra });
for (const ad of Object.keys(H)) {
  const e = oku.ek[ad]; const t = e.k.map(k => { if (!k) return "kart yok"; const x = k.totals; return `T ${x.total} Tah ${x.paid} Alış ${x.nettedBuy ?? 0} Alc ${x.nettedNote ?? 0} Kalan ${x.remaining} [${k.items.map(i => `${i.remaining}`).join("/")}]`; }).join(" ‖ ");
  console.log(ad.padEnd(78), "borç", String(oku[SUBAT][ad].bakiye / 100).padStart(4), e.k[1].totals.remaining === 500 ? "1. karttan" : e.k[1].totals.remaining === 250 ? "2. karttan" : "karışık", "Gec", [KASIM, ARALIK, OCAK, SUBAT].map(d => oku[d][ad].gecikmis / 100).join("/").padEnd(18), "|", t);
}
process.exit(0);
