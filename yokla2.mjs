import { OCAK, SAAT, W, boot, devret, imp, mizanBakiye, rapor, senaryo, tutar, must } from "./kabul-ortak.mjs";
const ctx = await boot({ now: SAAT }); const { api } = ctx;
try {
  const id = await senaryo(api);
  ctx.server.clock.set(OCAK);
  const { previewOf } = await imp("test/fixtures/devir-d4b1-ortak.mjs");
  const p = await previewOf(api); console.log("önizleme", p.state, JSON.stringify(p).slice(0, 2500));
  const job = await devret(ctx); console.log("iş", JSON.stringify(job).slice(0, 1800));
  console.log("MİZAN 2027", await mizanBakiye(api, "2027-01-01", "2027-12-31"));
  console.log("yıllar", ctx.app.store.get("SELECT value FROM settings WHERE key='devir.years'"));
  const F = `${W}/financial-statements`;
  for (const d of ["2026-12-31", "2027-01-31"]) { const b = await api.get(`${F}/balance-sheet?date=${d}`); console.log(d, JSON.stringify(b.data.toplamlar), b.data.kesinDegil?.map(r => r.kod)); }
  const m = await rapor(api, "hesap-mizani", { from: "2026-01-01", to: "2026-12-31" }); console.log("2026 mizanı canlıda", m.rows.length);
} catch (e) { console.log(e.stack.slice(0, 1500)); process.exitCode = 1; } finally { await ctx.server.close(); }
