import { SAAT, W, boot, devret, must, mizanBakiye, rapor, senaryo, tl } from "./kabul-ortak.mjs";
const ctx = await boot({ now: SAAT }); const { api } = ctx;
const t0 = Date.now();
try {
  const id = await senaryo(api); console.log("senaryo ms", Date.now() - t0);
  const F = `${W}/financial-statements`;
  const g = await must("gt", api.get(`${F}/income-statement?from=2026-01-01&to=2026-12-31`));
  console.log(g.items.filter(i => i.hesaplar.length).map(i => `${i.kod} ${tl(i.tutarMinor)} [${i.hesaplar.map(h => `${h.hesap}:${tl(h.tutarMinor)}{${h.altlar.map(a => `${a.hesap}:${tl(a.tutarMinor)}`)}}`)}]`).join("\n"), JSON.stringify(g.subtotals), g.kesinDegil.map(r => r.kod));
  const b = await must("bs", api.get(`${F}/balance-sheet?date=2026-12-31`));
  console.log([...b.aktif.gruplar, ...b.pasif.gruplar].flatMap(x => x.kalemler).filter(k => k.hesaplar.length).map(k => `${k.kod} ${k.ad} ${tl(k.tutarMinor)} [${k.hesaplar.map(h => `${h.hesap}:${tl(h.tutarMinor)}`)}]`).join("\n"), JSON.stringify(b.toplamlar), b.kesinDegil.map(r => r.kod));
  console.log("MİZAN", await mizanBakiye(api, "2026-01-01", "2026-12-31"));
  const y = await rapor(api, "yevmiye", { from: "2026-01-01", to: "2026-12-31" }); console.log("YEV", y.total, JSON.stringify(y.footers), JSON.stringify(y.summary), JSON.stringify(y.headers));
  const k = await rapor(api, "kdv-ozeti", { from: "2026-01-01", to: "2026-12-31" }); console.log("KDV", JSON.stringify(k.headers), JSON.stringify(k.rows).slice(0, 1500), JSON.stringify(k.footers), JSON.stringify(k.summary));
  const p = await api.post(`${W}/cases/DOSYA-1/payments`, { amount: "300", date: "2026-11-20", method: "cash", caseTitle: "Dosya 1" }); console.log("kayıt tahsilatı", p.status, JSON.stringify(p.data).slice(0, 200));
  const i = await api.post(`${W}/accounts/${id.deniz}/entries`, { kind: "debt", amount: "500", date: "2027-01-15", note: "ileri", similarOk: true }); console.log("ileri tarih", i.status, i.error, i.code);
  if (i.status === 200) console.log("sil", (await api.del(`${W}/accounts/${id.deniz}/entries/${i.data.id || i.data.entry?.id}`)).status);
  const s = await api.del(`${W}/cases/DOSYA-1/payments/${p.data.id}`); console.log("tahsilat sil", s.status, s.error);
  console.log("ms", Date.now() - t0); await devret(ctx); console.log("devir ms", Date.now() - t0);
  console.log("MİZAN 2027", await mizanBakiye(api, "2027-01-01", "2027-12-31"));
} catch (e) { console.log(e.stack.slice(0, 1500)); process.exitCode = 1; } finally { await ctx.server.close(); }
