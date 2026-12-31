// ET-07: üç dosya yan yana: devredilmemiş (kilitli), Borç ve Alacakları Aktar, Sadece Bakiyeyi Aktar. node e07.mjs <kök>
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const X = await import(`${process.argv[2]}/test/fixtures/ikiz-255-ortak.mjs`); const { fatura, parcaliFatura, taksitliFatura, kart, karttan, karsiliksiz, elle, kos, g, iade, supheli, tahsilat, alis, borcYaz, kartiKapat, taksite, dagit } = X; const j = x => JSON.stringify(x);
const cekTaksite = (gun, no, tutar, vade) => elle(gun, async (p, o) => { const { items } = await p.ok("k", p.api.get(p.w(`plans/${o.k[0]}`))); o.c = [...(o.c || []), (await p.ok("cek", p.api.post(p.w("cheques"), { direction: "in", instrument: "cheque", accountId: o.C, planId: o.k[0], itemId: items[no - 1].id, amount: String(tutar), issueDate: g(gun), dueDate: g(vade), serialNo: `${o.ad}-1`, bank: "Ziraat" }))).id]; });
const alacakYaz = (gun, t) => elle(gun, (p, o) => p.kayit(o.C, "credit", t, g(gun)));
const H = {
  A: { adim: [kart("02.11", 3, 200, "01.12"), cekTaksite("05.11", 1, 200, "08.01"), karsiliksiz("10.01", 0)] },
  B: { adim: [taksitliFatura("02.09", 600, 3, "01.12"), iade("10.10", 0, 200)] },
  C: { adim: [kart("02.11", 3, 200, "01.12"), alacakYaz("20.11", 200)] },
  D: { adim: [kart("02.11", 3, 200, "01.12"), alis("20.11", 200)] },
  E: { adim: [parcaliFatura("01.11", 900, "01.11"), kart("02.11", 2, 300, "10.11"), karttan("20.12", 0, 300), tahsilat("12.01", 300)] },
  F: { adim: [kart("02.11", 3, 200, "01.12"), tahsilat("05.12", 300), tahsilat("12.01", 100)] },
  G: { adim: [kart("02.11", 3, 200, "01.12"), taksite("05.12", 0, 2, 200), tahsilat("12.01", 100)] },
  I: { adim: [fatura("01.10", 900, "20.10"), supheli("05.11", 300), tahsilat("12.01", 400)] },
  K: { adim: [fatura("01.10", 500, "20.10"), kart("02.11", 3, 200, "01.12"), tahsilat("05.12", 700), dagit("08.01", 0, 2, "15.01")] },
};
const oku = ["2027-01-20", "2027-02-20"]; const S = {};
const sonra = async ({ p, O }) => { const out = {}; for (const [no, o] of Object.entries(O)) { out[no] = []; for (const id of o.k) { const { totals: x } = await p.ok("k", p.api.get(p.w(`plans/${id}`))); out[no].push([x.total, x.paid, x.returned, x.remaining, x.netted ?? "", x.overdue]); } } return out; };
for (const [ad, devirli, option] of [["yok", false, ""], ["borcalacak", true, "borc-alacak"], ["bakiye", true, "sadece-bakiye"]]) { try { S[ad] = await kos({ devirli, option, hucreler: H, okumalar: oku, raporlu: true, mutabakat: true, sonra }); } catch (e) { console.log(ad, "HATA", String(e.message).slice(0, 700)); } }
for (const no of Object.keys(H)) for (const gn of oku) { const z = (s, n) => s ? `bak ${s[gn][no].bakiye / 100} gec ${s[gn][no].gecikmis / 100} kart ${j(s[gn][no].kartlar.map(k => k.satirlar))} [top,ödenen,iade,kalan] ${j(gn === oku[1] ? s.ek[no] : 0)} açıkF ${j(s[gn][no].acikFaturalar.map(a => a.kalan / 100))} yaş ${j((s[gn][no]["alacak-yaslandirma"] || []).map(r => r.slice(1).map(x => x.replace(",00 TL", ""))))}` : "yok"; const [a, b, c] = [S.yok, S.borcalacak, S.bakiye].map(z); console.log(no, gn.slice(5), b === a ? "borç-alacak=ikiz" : "borç-alacak FARK", "·", c === a ? "bakiye=ikiz" : "bakiye FARK"); if (b !== a || c !== a) console.log("    ikiz  ", a, b !== a ? "\n    b-a   " + b : "", c !== a ? "\n    bakiye " + c : ""); }
process.exit(0);
