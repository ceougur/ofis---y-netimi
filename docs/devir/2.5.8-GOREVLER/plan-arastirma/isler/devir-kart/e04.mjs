// ET-04: çek devirden sonra karşılıksız. P portföyde, C ciro edilmiş, CK ciro + faturaya bağlı, CT taksitli, CI iki fatura. node e04.mjs <kök>
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const X = await import(`${process.argv[2]}/test/fixtures/ikiz-255-ortak.mjs`); const { fatura, cek, karsiliksiz, elle, kos, g, taksitliFatura, tahsilat, borcKarti } = X; const j = x => JSON.stringify(x);
const ciro = (gun, n = 0) => elle(gun, async (p, o) => { o.T ||= await p.cari("Ted " + o.ad, "supplier"); await p.ok("ciro", p.api.post(p.w(`cheques/${o.c[n]}/actions`), { action: "endorse", date: g(gun), accountId: o.T })); });
const bagli = (gun, tut, vade, sira = 0) => elle(gun, async (p, o) => { o.c = [...(o.c || []), (await p.ok("çek", p.api.post(p.w("cheques"), { direction: "in", instrument: "cheque", accountId: o.C, amount: String(tut), issueDate: g(gun), dueDate: g(vade), serialNo: o.ad + (o.c || []).length, bank: "Ziraat", invoiceId: o.f[sira].id }))).id]; });
const H = {
  P: { adim: [fatura("01.10", 1500, "20.10"), cek("05.11", 1500, "10.01"), karsiliksiz("12.01", 0)] },
  C: { adim: [fatura("01.10", 1500, "20.10"), cek("05.11", 1500, "10.01"), ciro("06.11"), karsiliksiz("12.01", 0)] },
  CK: { adim: [fatura("01.10", 1500, "20.10"), bagli("05.11", 1500, "10.01"), ciro("06.11"), karsiliksiz("12.01", 0)] },
  CI: { adim: [fatura("01.10", 1500, "20.10"), fatura("02.10", 700, "25.10"), cek("05.11", 1800, "10.01"), ciro("06.11"), karsiliksiz("12.01", 0)] },
  CT: { adim: [taksitliFatura("01.10", 900, 3, "20.10"), cek("05.11", 600, "10.01"), ciro("06.11"), karsiliksiz("12.01", 0)] },
  CA: { adim: [fatura("01.10", 1500, "20.10"), cek("05.11", 1500, "10.01"), ciro("06.11"), karsiliksiz("12.01", 0), tahsilat("14.01", 400)] },
};
const oku = ["2027-01-10", "2027-01-20", "2027-02-20"]; const S = {};
for (const d of [false, true]) { try { S[d] = await kos({ devirli: d, kilit: process.argv[3] !== "kilitsiz", hucreler: H, okumalar: oku, raporlu: true, mutabakat: true }); } catch (e) { console.log(d ? "DEVİRLİ" : "DEVİRSİZ", "HATA", String(e.message).slice(0, 700)); } }
if (S[true] && S[false]) for (const no of Object.keys(H)) for (const gn of oku) { const z = v => `bak ${v.bakiye / 100} gec ${v.gecikmis / 100} kart ${j(v.kartlar.map(k => k.satirlar))} açıkF ${j(v.acikFaturalar.map(a => [a.no, a.kalan / 100, a.vade]))} yaş ${j((v["alacak-yaslandirma"] || []).map(r => r.slice(1)))}`; const a = z(S[false][gn][no]), b = z(S[true][gn][no]); console.log(no, gn.slice(5), a === b ? "AYNI " + a : `FARK\n     devirsiz ${a}\n     devirli  ${b}`); }
process.exit(0);
