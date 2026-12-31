// ET-47 (b): Mahsup Et'te geçen yılın Alacak / Borç Yaz'ı. node mahsup.mjs <ağaç>
const [agac] = process.argv.slice(2);
const m = await import(`${agac}/test/fixtures/ikiz-255-ortak.mjs`);
const { fatura, alis, borcYaz, tahsilat, odeme, elle, g, kos, OCAK, SUBAT } = m;
const alacakYaz = (gun, t) => elle(gun, (p, o) => p.kayit(o.C, "credit", t, g(gun)));
const mahsup = (gun, sira, t) => elle(gun, async (p, o) => {
  const url = p.w(`invoices/${o.f[sira].id}/offsets`); const r = await p.api.get(url); const e = r.data.entries[0];
  (o.not ||= []).push(`aday: ${r.data.entries.map(x => `${x.label} ${x.left}`).join(" · ") || "yok"}`);
  if (!e) return; const w = await p.api.post(url, { counterType: "entry", counterId: e.id, amount: String(Math.min(t, e.left)), date: g(gun) }); o.not.push(`mahsup ${Math.min(t, e.left)}: ${w.status} ${w.data.error || ""}`); });
const H = {
  AY: { adim: [fatura("05.12", 400, "20.12"), alacakYaz("10.12", 600), fatura("09.01", 900, "20.02"), mahsup("11.01", 1, 600)] },
  AY2: { adim: [fatura("05.12", 600, "20.12"), alacakYaz("10.12", 600), fatura("09.01", 900, "20.02"), mahsup("11.01", 1, 600)] },
  AY3: { adim: [fatura("05.12", 600, "20.12"), alacakYaz("10.12", 600), fatura("09.01", 900, "20.02"), mahsup("11.01", 1, 250), tahsilat("14.01", 300), mahsup("16.01", 1, 600)] },
  BY: { adim: [alis("05.12", 400, "20.12"), borcYaz("10.12", 600), alis("09.01", 900, "20.02"), mahsup("11.01", 1, 600), odeme("15.01", 100)] },
  SADE: { adim: [alacakYaz("10.12", 600), fatura("09.01", 900, "20.02"), mahsup("11.01", 0, 600)] },
};
const r = {};
for (const devirli of [false, true]) { const x = await kos({ devirli, hucreler: H, okumalar: [OCAK, SUBAT], raporlu: false, mutabakat: true, sonra: async ({ p, O }) => { const y = {}; for (const [no, o] of Object.entries(O)) { const { headers, rows } = await p.rapor("acik-faturalar", `account=${o.C}`); const i = ["Fatura Tarihi", "Taraf", "Kalan"].map(a => headers.indexOf(a)); y[no] = [...(o.not || []), `açık: ${rows.map(z => i.map(k => z[k]).join(" ")).join(" | ")}`]; } return y; } }); r[devirli] = Object.fromEntries(Object.keys(H).map(no => [no, [...x.ek[no], ...[OCAK, SUBAT].map(gun => `${gun} bakiye ${x[gun][no].bakiye / 100} gecikmiş ${x[gun][no].gecikmis / 100} açık ${x[gun][no].acikFaturalar.map(z => z.kalan / 100).join("+")}`)]])); }
for (const no of Object.keys(H)) { console.log(`\n${no}`); r.false[no].forEach((v, i) => console.log(`  ${v}${v === r.true[no][i] ? "" : `\n    devirli ${r.true[no][i]}  <<< FARK`}`)); }
process.exit(0);
