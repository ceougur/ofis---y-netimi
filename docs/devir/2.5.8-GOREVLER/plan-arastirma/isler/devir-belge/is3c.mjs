// İş 3'ün komşusu: Mahsup Et adayları (Alacak Yaz) ve iki ESKİ belgenin birbirine mahsubu. node is3c.mjs <ağaç>
const [agac] = process.argv.slice(2);
const { fatura, alis, elle, g, kos, OCAK } = await import(`${agac}/test/fixtures/ikiz-255-ortak.mjs`);
const adaylar = (gun, sira) => elle(gun, async (p, o) => { const r = await p.api.get(p.w(`invoices/${o.f[sira].id}/offsets`)); (o.not ||= []).push(`${gun} ${sira + 1}. belgenin Mahsup Et adayları: ${r.status} ${r.status === 200 ? [...r.data.invoices.map(x => `${x.number} ${x.open}`), ...r.data.entries.map(x => `${x.label} (${x.note}) ${x.left}`)].join(" · ") || "yok" : r.data.error}`); });
const H = {
  AY: { ad: "satış 400 + Alacak Yaz 600; Ocak'ta satış 900 ve onun Mahsup Et'i", adim: [fatura("05.12", 400, "20.12"), elle("10.12", (p, o) => p.kayit(o.C, "credit", 600, g("10.12"))), fatura("09.01", 900, "20.02"), adaylar("11.01", 1)] },
  AY2: { ad: "satış 600 + Alacak Yaz 600; Ocak'ta satış 900 ve onun Mahsup Et'i", adim: [fatura("05.12", 600, "20.12"), elle("10.12", (p, o) => p.kayit(o.C, "credit", 600, g("10.12"))), fatura("09.01", 900, "20.02"), adaylar("11.01", 1)] },
  ESKI: { ad: "satış 400 + alış 400, ikisi de 2026; Ocak'ta birbirine Mahsup Et", adim: [fatura("05.12", 400, "20.12"), alis("10.12", 400, "20.12"), adaylar("11.01", 0), elle("12.01", async (p, o) => { const r = await p.api.post(p.w(`invoices/${o.f[0].id}/offsets`), { counterType: "invoice", counterId: o.f[1].id, amount: "400", date: "2027-01-12" }); o.not.push(`Mahsup Et: ${r.status} ${r.status === 200 ? "" : r.data.error}`); const { rows } = await p.rapor("acik-faturalar", `account=${o.C}`); o.not.push(`Açık Faturalar satırı: ${rows.length}`); })] },
};
const r = {};
for (const devirli of [false, true]) r[devirli ? "devirli" : "devirsiz"] = await kos({ devirli, hucreler: H, okumalar: [OCAK], raporlu: false, sonra: async ({ O }) => Object.fromEntries(Object.entries(O).map(([no, o]) => [no, o.not])) });
for (const [no, h] of Object.entries(H)) { console.log(`\n${no}) ${h.ad}`); for (const [ad, x] of Object.entries(r)) console.log(`  ${ad.padEnd(8)} bakiye ${x[OCAK][no].bakiye / 100}\n    ${x.ek[no].join("\n    ")}`); }
process.exit(0);
