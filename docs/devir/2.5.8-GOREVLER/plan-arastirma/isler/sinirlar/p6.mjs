// Sınır 1'in gerçek nedeni: 31.12 kilidi, Ocak'ta bağlı tahsilattan SONRA konunca şüpheli tutar değişir (hiç devredilmemiş dosya). KILITSIZ=1 → kilit yok.
import { hazir } from "./ikiz.mjs";
const h = await hazir(process.argv[2]); const o = ["2027-01-04", "2027-01-20", "2027-02-20"];
const f = (a, s = 5000, b = 5000) => ({ adim: [["2026-11-05", "satis", 5000], ["2026-11-10", "alis", a], ["2026-11-20", "satis", 12000, { vade: "2027-02-10" }], ["2026-12-10", "supheli", s], ["2027-01-02", "bagli", b, { f: 0 }]], oku: o });
const H = { "alış 8.000 (fatura tam kapalı)": f(8000, 5000), "alış 3.000 (açığı 2.000)": f(3000), "alış yok": { adim: f(1).adim.filter(x => x[1] !== "alis"), oku: o } };
for (const [ad, devirli, k] of [["kilitsiz", false, "1"], ["kilitli", false, ""], ["devirli", true, ""]]) {
  for (const no in H) { process.env.KILITSIZ = k; if (!k) delete process.env.KILITSIZ;
    try { const r = await h.kos({ [no]: H[no] }, { devirli, sonra: async ({ p }) => `120 ${await p.hesap("120") / 100} · 128 ${await p.hesap("128") / 100}` }); for (const g of o) { const x = r.out[no][g]; console.log(ad.padEnd(9), no.padEnd(32), g, `bakiye ${x.bakiye} şüpheli ${x.supheli} gecikmiş ${x.gecikmis}`); } console.log("   ", r.ek, "mutabakat", r.mut, r.red[no].join("|")); } catch (e) { console.log(ad, no, "HATA", e.message.slice(0, 700)); } }
}
process.exit(0);
