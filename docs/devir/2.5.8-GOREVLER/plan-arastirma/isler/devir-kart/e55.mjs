// ET-55. node e55.mjs <kök> ; ekran bağı sunuyor mu, devir ne diyor, çare işe yarıyor mu
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const kok = process.argv[2]; const F = `${kok}/test/fixtures/`;
const X = await import(F + "ikiz-255-ortak.mjs"); const { fatura, borcKarti, elle, kos, g, once, supheli } = X;
const { previewOf } = await import(F + "devir-d4b1-ortak.mjs"); const { waitJob } = await import(F + "devir-d4b2-ortak.mjs");
const j = x => JSON.stringify(x);
const bagli = (tut, bos) => once(elle("04.01", async (p, o) => {
  const liste = await p.secici(o.C); console.log("   Kapatılacak Fatura listesi:", j(liste));
  const id = bos ? "" : (liste.find(r => r.no === o.f[0].no)?.id || o.f[0].id);
  const r = tut === "cek" ? await p.api.post(p.w("cheques"), { direction: "in", instrument: "cheque", accountId: o.C, amount: "200", issueDate: g("04.01"), dueDate: g("01.03"), serialNo: "M1", bank: "Ziraat", planId: "", invoiceId: id })
    : await p.api.post(p.w(`accounts/${o.C}/entries`), { kind: "in", amount: "200", date: g("04.01"), method: "cash", similarOk: true, cashForce: true, invoiceId: id });
  o.kayit = r.data?.id || r.data?.entry?.id; console.log("   tahsilat", tut, bos ? "faturasız" : "faturaya bağlı", r.status, j(r.data).slice(0, 150));
}));
const secim = (process.argv[3] || "tahsilat,cek,bossuz").split(",");
for (const [ad, tut, bos, sup] of [["tahsilat", "tahsilat", false, true], ["cek", "cek", false, true], ["bossuz", "tahsilat", true, true], ["cekbos", "cek", true, true], ["supsuz", "tahsilat", false, false]]) {
  if (!secim.includes(ad)) continue;
  const H = () => ({ A: { adim: [fatura("01.12", 900, "10.12"), borcKarti("02.12", "02.12", 900, 3, "10.01"), ...(sup ? [supheli("20.12", 300)] : []), bagli(tut, bos)] } });
  console.log("==", ad, "şüpheli", sup);
  for (const devirli of [false, true]) {
    try {
      const r = await kos({ devirli, hucreler: H(), okumalar: ["2027-01-20", "2027-02-20"], raporlu: true, sonra: async ({ p, O }) => ({ h: await p.hareketler(O.A.C), m120: await p.hesap("120"), m128: await p.hesap("128") }) });
      for (const gun of ["2027-01-20", "2027-02-20"]) { const v = r[gun].A; console.log(devirli ? "  DEVİRLİ " : "  devirsiz", gun, "bakiye", v.bakiye / 100, "gec", v.gecikmis / 100, "şüph", v.supheli / 100, "kart", j(v.kartlar[0]), "yaş", j(v["alacak-yaslandirma"]), "açıkF", j(v.acikFaturalar)); }
      console.log("   120/128", j(r.ek.m120), j(r.ek.m128));
    } catch (e) { console.log("  devirli", devirli, "DURDU", String(e.message).slice(0, 1800)); }
  }
}
process.exit(0);
