// ET-07: düzeltmesiz devirle ("Sadece Bakiyeyi Aktar", ESKI=1) devredilmiş dosya, düzeltilmiş kodla Devri Yenile → kart düzelir mi
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9"; process.env.ESKI = "1";
const F = `${process.argv[2]}/test/fixtures/`; const { kart, karsiliksiz, elle, kos, g, sorgu } = await import(F + "ikiz-255-ortak.mjs"); const Y = await import(F + "d4c2-yenile-ortak.mjs"); const j = JSON.stringify;
const cek = elle("05.11", async (p, o) => { const { items } = await p.ok("k", p.api.get(p.w(`plans/${o.k[0]}`))); o.c = [(await p.ok("cek", p.api.post(p.w("cheques"), { direction: "in", instrument: "cheque", accountId: o.C, planId: o.k[0], itemId: items[0].id, amount: "200", issueDate: g("05.11"), dueDate: g("08.01"), serialNo: "1", bank: "Ziraat" }))).id]; });
await kos({ devirli: true, option: "sadece-bakiye", hucreler: { A: { adim: [kart("02.11", 3, 200, "01.12"), cek, karsiliksiz("10.01", 0)] } }, okumalar: ["2027-01-20"], raporlu: false, sonra: async ({ p, O, side, company, dosya }) => {
  const n = () => sorgu(dosya, "SELECT COUNT(*) AS n FROM devir_history")[0].n; console.log("eski devir: geçmiş satırı", n(), j(await p.oku(O.A.C)));
  delete process.env.ESKI; for (const k of [1, 2]) { const is = await Y.bitir(side.api, await Y.yenileBaslat(side.api, company)); console.log("Devri Yenile", k, is.state, j(is.nedenler || "").slice(0, 300), "geçmiş", n(), j(await p.oku(O.A.C))); await p.mutabakat("yenile"); } } });
process.exit(0);
