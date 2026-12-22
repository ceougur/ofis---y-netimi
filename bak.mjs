import { ac } from "./ortak.mjs";
const d = await ac("2026-01-02"); await d.sirket("Bak");
d.gun("2026-12-01"); const C = await d.cari("Bakılan"); const f = await d.fatura(C, "2026-12-01", 3, 300, { rest: "installments", installments: { count: 3, firstDue: "2027-02-01", everyMonths: 1 } });
d.gun("2026-12-05"); await d.kayit(C, "in", 600, "2026-12-05"); d.gun("2026-12-20"); const g = await d.fatura(C, "2026-12-20", 2, 300, { rest: "installments", installments: { count: 2, firstDue: "2027-01-15", everyMonths: 1 } });
d.gun("2027-01-20"); console.log("fatura", JSON.stringify(f), JSON.stringify(g));
const c = await d.cariOku(C); console.log("cari totals", JSON.stringify(c.totals)); console.log("plan ozet", JSON.stringify(c.plans[0]).slice(0, 900));
const k = await d.kartOku(c.plans[0].id); console.log("kart totals", JSON.stringify(k.totals)); console.log("items", JSON.stringify(k.items).slice(0, 900));
const L = await d.ok("liste", "get", "plans"); console.log("liste", Object.keys(L).join(","), JSON.stringify(L.plans[0]).slice(0, 1200));
for (const r of ["alacak-yaslandirma", "geciken-taksitler", "taksit-vadeleri", "taksit-kartlari", "acik-faturalar"]) { const x = await d.ok(r, "get", `report-center/${r}`); console.log(r, JSON.stringify(x.headers), JSON.stringify(x.rows).slice(0, 700), JSON.stringify(x.summary).slice(0, 300)); }
await d.kapat(); process.exit(0);
