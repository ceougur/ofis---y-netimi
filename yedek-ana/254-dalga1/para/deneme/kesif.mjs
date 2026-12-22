import { ac } from "../ortak.mjs"; const d = await ac("2026-06-01");
await d.sirket("Keşif"); const C = await d.cari("Delta"); const x = await d.fatura(C, "2026-06-01", 12, 300, { vade: "2026-07-01" }); await d.supheli(C, 1000, "2026-06-01"); d.gun("2026-12-31");
const r = await d.acikFaturalar(C); console.log(JSON.stringify(r).slice(0, 900)); console.log(JSON.stringify(await d.secici(C)));
const y = await d.ok("yaş", "get", "report-center/alacak-yaslandirma"); console.log(JSON.stringify(y.headers), JSON.stringify(y.rows)); const l = await d.ok("l", "get", "ledger"); console.log(Object.keys(l).join(" "), JSON.stringify(l.trial).slice(0, 400));
const c = await d.cariOku(C); console.log(Object.keys(c).join(" "), JSON.stringify(c.ledger || c.lines || c.entries).slice(0, 700)); const v = await d.ok("vt", "get", "overview/vade-takip?from=2026-01-01&to=2027-12-31"); console.log(JSON.stringify(v).slice(0, 900)); const o = await d.ok("ov", "get", "overview"); console.log(JSON.stringify(o.invoices || o).slice(0, 400));
await d.kapat();
