// ET-05: devirden önce yazılmış Ocak iadesi devirden sonra iptal. node e05.mjs <kök>
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const X = await import(`${process.argv[2]}/test/fixtures/ikiz-255-ortak.mjs`); const { taksitliFatura, parcaliFatura, fatura, borcKarti, iade, once, elle, kos, tahsilat, karttan, supheli } = X; const j = x => JSON.stringify(x);
const iptal = (gun, n = 0) => elle(gun, async (p, o) => { try { await p.iptal(o.i[n]); } catch (e) { (o.hata ||= []).push(String(e.message).slice(0, 200)); console.log(o.ad, "İPTAL RED", String(e.message).slice(0, 260)); } });
const H = {
  A: { adim: [taksitliFatura("01.12", 900, 3, "10.01"), once(iade("04.01", 0, 300)), iptal("12.01")] },
  B: { adim: [taksitliFatura("01.12", 900, 3, "10.01"), tahsilat("20.12", 300), once(iade("04.01", 0, 300)), iptal("12.01")] },
  C: { adim: [taksitliFatura("01.12", 900, 3, "10.01"), once(iade("03.01", 0, 300)), once(iade("04.01", 0, 200)), iptal("12.01", 0)] },
  D: { adim: [taksitliFatura("01.12", 900, 3, "10.01"), once(iade("04.01", 0, 300)), karttan("08.01", 0, 300), iptal("12.01")] },
  E: { adim: [parcaliFatura("01.12", 900, "10.12"), borcKarti("02.12", "02.12", 900, 3, "10.01"), once(iade("04.01", 0, 300)), iptal("12.01")] },
  F: { adim: [taksitliFatura("01.12", 900, 3, "10.01"), iade("07.01", 0, 300), iptal("12.01")] },
  G: { adim: [taksitliFatura("01.12", 900, 3, "10.01"), fatura("05.12", 400, "20.12"), once(iade("04.01", 0, 900)), iptal("12.01")] },
  I: { adim: [taksitliFatura("01.12", 900, 3, "10.01"), supheli("20.12", 200), once(iade("04.01", 0, 300)), iptal("12.01")] },
  J: { adim: [taksitliFatura("01.12", 900, 3, "10.01"), once(iade("04.01", 0, 300))] },
};
const oku = ["2027-01-10", "2027-01-20", "2027-02-20", "2027-05-12"]; const S = {};
for (const d of [false, true]) { try { S[d] = await kos({ devirli: d, kilit: process.argv[3] !== "kilitsiz", hucreler: H, okumalar: oku, raporlu: false, mutabakat: true }); } catch (e) { console.log(d ? "DEVİRLİ" : "DEVİRSİZ", "HATA", String(e.message).slice(0, 700)); } }
if (S[true] && S[false]) for (const no of Object.keys(H)) for (const g of oku) { const z = v => `bak ${v.bakiye / 100} gec ${v.gecikmis / 100} kart ${v.kartlar.map(k => `${k.toplam / 100}/${k.kalan / 100} [${k.satirlar.map(s => s.replace(/00(?=→|$)/g, "")).join(" ")}]`).join(" ")} açıkF ${v.acikFaturalar.map(a => a.kalan / 100).join(",")}`; const a = z(S[false][g][no]), b = z(S[true][g][no]); console.log(no, g.slice(5), a === b ? "AYNI " + a : `FARK\n     devirsiz ${a}\n     devirli  ${b}`); }
process.exit(0);
