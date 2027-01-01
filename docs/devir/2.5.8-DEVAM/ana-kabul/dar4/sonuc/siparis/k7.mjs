// devirli = devirsiz, kaporalı: node k2.mjs <ağaç> [süzgeç]
const [agac, suz = ""] = process.argv.slice(2);
const X = await import(`${agac}/test/fixtures/ikiz-255-ortak.mjs`);
const { g, kos, tahsilat, borcYaz, iade, elle, once, fatura, kart, devret, karttan, alis, odeme, taksitliFatura } = X;
const kay = {}; let yan = "";
const pay = (adet, ilk, kutu) => ({ cash: [], cheques: [], endorse: [], rest: "installments", installments: { count: adet, firstDue: g(ilk), everyMonths: 1 }, deductAdvance: kutu });
const kes = (gun, tutar, adet, ilk, kutu = true) => elle(gun, async (p, o) => {
  const body = { kind: "sale", accountId: o.C, issueDate: g(gun), lines: [{ name: "H", qty: tutar / 10, unitPrice: 10, discountRate: 0, vatRate: 0 }], payment: pay(adet, ilk, kutu) };
  (kay[yan] ||= {})[o.ad] = JSON.stringify((await p.ok("calc", p.api.post(p.w("invoices/calc"), body))).advance);
  const f = await p.fatura(o.C, g(gun), tutar / 10, pay(adet, ilk, kutu), { fiyat: 10 }); o.f.push(f);
  const id = (await p.ok("f", p.api.get(p.w(`invoices/${f.id}`)))).planId; if (id) o.k.push(id); });
const duzelt = (gun, sira, tutar, adet, ilk) => elle(gun, async (p, o) => { const f = o.f[sira]; const r = await p.api.post(p.w(`invoices/${f.id}/edit`), { kind: "sale", accountId: o.C, issueDate: (await p.ok("f", p.api.get(p.w(`invoices/${f.id}`)))).issueDate, lines: [{ name: "H", qty: tutar / 10, unitPrice: 10, discountRate: 0, vatRate: 0 }], payment: pay(adet, ilk, true), cashForce: true });
  if (r.status !== 200) { ((kay[yan] ||= {})[o.ad] = JSON.stringify(r.data).slice(0, 300)); return; } o.k = [r.data.planId ?? r.data.data?.planId].filter(Boolean); });
const iadeIptal = gun => elle(gun, (p, o) => p.iptal(o.i.at(-1)));
const aboz = elle;
const H = {
  Z_TamIadeOcakDevirOncesiIptalSonra: { adim: [tahsilat("05.12", 5000), kes("10.12", 30000, 5, "10.01"), once(iade("03.01", 0, 30000)), iadeIptal("08.01")] },
  Z2_ikizIadesiz: { adim: [tahsilat("05.12", 5000), kes("10.12", 30000, 5, "10.01")] },
  A_KaporaAralik: { adim: [tahsilat("20.12", 5000), kes("08.01", 30000, 5, "10.02")] },
  C_EskiBorc3000: { adim: [fatura("15.11", 3000, "20.11"), tahsilat("20.12", 5000), kes("08.01", 30000, 5, "10.02")] },
  F_FazlaOdeme500: { adim: [fatura("15.11", 1000, "20.11"), tahsilat("20.12", 1500), kes("08.01", 12000, 12, "10.02")] },
  G_AlacakYaz: { adim: [elle("20.12", (p, o) => p.kayit(o.C, "credit", 5000, g("20.12"))), kes("08.01", 30000, 5, "10.02")] },
  H_IadeAlacagi: { adim: [fatura("15.11", 1000, "20.11"), tahsilat("20.11", 1000), iade("10.12", 0, 500), kes("08.01", 12000, 12, "10.02")] },
  B_AralikFatura: { adim: [tahsilat("05.12", 5000), kes("10.12", 30000, 5, "10.01")] },
  B1_sonraIade6000: { adim: [tahsilat("05.12", 5000), kes("10.12", 30000, 5, "10.01"), iade("15.01", 0, 6000)] },
  B2_sonraTamIadeIptal: { adim: [tahsilat("05.12", 5000), kes("10.12", 30000, 5, "10.01"), iade("15.01", 0, 30000), iadeIptal("16.01")] },
  B3_ocakKismiTahsilat: { adim: [tahsilat("05.12", 5000), kes("10.12", 30000, 5, "10.01"), tahsilat("10.01", 5000), karttan("18.01", 0, 1000)] },
  D_OcakFaturaDevirOncesi: { adim: [tahsilat("20.12", 5000), once(kes("03.01", 30000, 5, "10.02")), duzelt("12.01", 0, 36000, 5, "10.02")] },
  E_EskiKart: { adim: [kart("01.12", 5, 1000, "10.01"), tahsilat("20.12", 5000), kes("08.01", 30000, 5, "10.02")] },
  E2_EskiKartAyniGun: { adim: [kart("01.12", 5, 1000, "10.01"), tahsilat("08.01", 5000), kes("08.01", 30000, 5, "10.02")] },
  J_Kaporasilinen: { adim: [tahsilat("05.12", 5000), kes("10.12", 30000, 5, "10.01"), odeme("20.12", 2000)] },
};
const hucre = Object.fromEntries(Object.entries(H).filter(([ad]) => ad.includes(suz)));
const r = {};
for (const devirli of [false, true]) { yan = devirli ? "devirli" : "devirsiz"; try { r[yan] = await kos({ devirli, hucreler: hucre, okumalar: ["2027-01-20", "2027-02-20"], raporlu: false }); } catch (e) { console.log(yan, "HATA", e.message.slice(0, 900)); } }
for (const no of Object.keys(hucre)) { console.log(no); for (const y of ["devirsiz", "devirli"]) { const o = r[y]; console.log(`  ${y}: hesap ${kay[y]?.[`Cari ${no}`]}`); if (o) for (const gun of ["2027-01-20", "2027-02-20"]) { const v = o[gun][no]; console.log(`    ${gun} bakiye ${v.bakiye / 100} gecikmiş ${v.gecikmis / 100} kart ${v.kartlar.map(x => `[T${x.toplam / 100} K${x.kalan / 100}] ${x.satirlar.map(s => s.split("→").map(n => n / 100).join("→")).join(" ")}`).join(" | ")} açık ${v.acikFaturalar.map(a => `${a.vade}:${a.kalan}`).join(",")}`); } } }
