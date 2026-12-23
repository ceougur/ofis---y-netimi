import { SAAT, W, arsivDosyalari, boot, devret, mizanBakiye, rapor, senaryo } from "./kabul-ortak.mjs";
const ctx = await boot({ now: SAAT }); let yeni;
try {
  await senaryo(ctx.api);
  yeni = await devret(ctx); const { api } = yeni;
  console.log(await arsivDosyalari(yeni.server.dataDir));
  console.log("MİZAN 2027", await mizanBakiye(api, "2027-01-01", "2027-12-31"));
  const F = `${W}/financial-statements`;
  for (const q of ["balance-sheet?date=2026-12-31", "balance-sheet?date=2027-01-31", "income-statement?from=2026-01-01&to=2026-12-31"]) { const b = await api.get(`${F}/${q}`); console.log(q, JSON.stringify(b.data.toplamlar || b.data.subtotals), b.data.kesinDegil?.map(r => r.kod)); }
  const a = await api.get(`${F}/income-statement?from=2026-01-01&to=2026-12-31&hofArchive=2026`); console.log("arşiv?", a.status, JSON.stringify(a.data.subtotals));
  const m = await rapor(api, "hesap-mizani", { from: "2026-01-01", to: "2026-12-31" }); console.log("2026 mizanı canlıda", m.rows.length);
} catch (e) { console.log(e.stack.slice(0, 1500)); process.exitCode = 1; } finally { await (yeni || ctx).server.close(); }
