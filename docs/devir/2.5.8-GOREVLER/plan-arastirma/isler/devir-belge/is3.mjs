// İş 3: 31.12'de karşılıklı kapanmış belge; devirsiz ikiz ↔ devirli. node is3.mjs <ağaç>
const [agac] = process.argv.slice(2);
const F = await import(`${agac}/test/fixtures/ikiz-255-ortak.mjs`);
const { fatura, alis, elle, g, kos, tahsilat, OCAK } = F;
const tl = k => k / 100;
const listeler = (gun, ad = "liste") => elle(gun, async (p, o) => { o.not = [...(o.not || []), `${ad}: satış [${(await p.secici(o.C, "sale")).map(r => `${r.no} ${tl(r.kalan)}`)}] alış [${(await p.secici(o.C, "purchase")).map(r => `${r.no} ${tl(r.kalan)}`)}]`]; });
const bagli = (gun, sira, kind, tutar) => elle(gun, async (p, o) => {
  const f = o.f[sira]; const aday = (await p.secici(o.C, f.kind === "purchase" ? "purchase" : "sale")).find(r => r.no === f.no);
  if (!aday) return o.not.push(`${kind} ${tutar}: ${f.kind} listede YOK → bağlanamadı, bağsız yazıldı`, String((await p.kayit(o.C, kind, tutar, g(gun))).id).slice(0, 0));
  const r = await p.api.post(p.w(`accounts/${o.C}/entries`), { kind, amount: String(tutar), date: g(gun), note: "bağlı", method: "cash", similarOk: true, cashForce: true, invoiceId: aday.id });
  o.not.push(`${kind} ${tutar} bağlı: ${r.status} ${r.status === 200 ? "" : JSON.stringify(r.data)}`);
});
const mahsupEt = (gun, yeniSira, eskiSira, tutar) => elle(gun, async (p, o) => {
  const y = o.f[yeniSira], e = o.f[eskiSira];
  const aday = (await p.secici(o.C, e.kind === "purchase" ? "purchase" : "sale")).find(r => r.no === e.no);
  if (!aday) return o.not.push(`Mahsup Et ${tutar}: karşı belge listede YOK`);
  const r = await p.api.post(p.w(`invoices/${y.id}/offsets`), { counterType: String(aday.id).startsWith("devir-") ? "entry" : "invoice", counterId: aday.id, amount: String(tutar), date: g(gun) });
  o.not.push(`Mahsup Et ${tutar}: ${r.status} ${r.status === 200 ? "" : JSON.stringify(r.data)}`);
});
const acik = gun => elle(gun, async (p, o) => { const { headers, rows } = await p.rapor("acik-faturalar", `account=${o.C}`); const i = ["Fatura No", "Taraf", "Kalan"].map(a => headers.indexOf(a)); o.not.push(`Açık Faturalar: ${rows.map(r => i.map(x => r[x]).join(" ")).join(" · ") || "boş"}`); });
const H = {
  A: { ad: "satış 400 + alış 400; Ocak'ta satışa bağlı 400 tahsilat", adim: [fatura("05.12", 400, "20.12"), alis("10.12", 400, "20.12"), listeler("10.01"), acik("10.01"), bagli("11.01", 0, "in", 400), listeler("12.01", "sonra"), acik("12.01")] },
  B: { ad: "satış 400 + alış 400; Ocak'ta alışa bağlı 400 ödeme", adim: [fatura("05.12", 400, "20.12"), alis("10.12", 400, "20.12"), listeler("10.01"), bagli("11.01", 1, "out", 400), listeler("12.01", "sonra"), acik("12.01")] },
  C: { ad: "satış 4.000 + alış 1.500; Ocak'ta yeni satış 2.000, alışla Mahsup Et 1.500", adim: [fatura("05.12", 4000, "20.12"), alis("10.12", 1500, "31.03"), fatura("09.01", 2000, "20.02"), listeler("10.01"), mahsupEt("11.01", 2, 1, 1500), listeler("12.01", "sonra"), acik("12.01")] },
  D: { ad: "satış 400 + Alacak Yaz 600", adim: [fatura("05.12", 400, "20.12"), elle("10.12", (p, o) => p.kayit(o.C, "credit", 600, g("10.12"))), listeler("10.01"), acik("10.01"), bagli("11.01", 0, "in", 400), acik("12.01")] },
  E: { ad: "satış 4.000 + alış 1.500; Ocak'ta 4.000 bağsız tahsilat, sonra alışa 1.500 ödeme bağlı", adim: [fatura("05.12", 4000, "20.12"), alis("10.12", 1500, "20.12"), tahsilat("08.01", 4000), listeler("10.01"), bagli("11.01", 1, "out", 1500), listeler("12.01", "sonra"), acik("12.01")] },
  F: { ad: "iki satış 400 + 600, alış 1.000; Ocak'ta İKİNCİ satışa bağlı 600", adim: [fatura("05.12", 400, "20.12"), fatura("06.12", 600, "25.12"), alis("10.12", 1000, "25.12"), listeler("10.01"), bagli("11.01", 1, "in", 600), listeler("12.01", "sonra"), acik("12.01")] },
};
const r = {};
for (const devirli of [false, true]) r[devirli ? "devirli" : "devirsiz"] = await kos({ devirli, hucreler: H, okumalar: [OCAK], raporlu: false, sonra: async ({ O }) => Object.fromEntries(Object.entries(O).map(([no, o]) => [no, o.not])) });
for (const [no, h] of Object.entries(H)) { console.log(`\n${no}) ${h.ad}`); for (const [ad, x] of Object.entries(r)) console.log(`  ${ad.padEnd(8)} bakiye ${tl(x[OCAK][no].bakiye)} gecikmiş ${tl(x[OCAK][no].gecikmis)}\n    ${x.ek[no].filter(Boolean).join("\n    ")}`); }
process.exit(0);
