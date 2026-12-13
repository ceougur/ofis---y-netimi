// s6 (NE ARA e — komşular): şüpheli devir satırı kalemlere bölünmüş caride Cari Ekstresi (+PDF / Excel), Cari Mizanı, cari listesi (tablo borcu), Açık Faturalar, Vade Takip; Devir Raporu PDF / Excel.
// Veri: P4a girdisinin D2 örneği (faturalı; 1.000 20.08 + 1.000 belge 01.11 vade 20.11, şüpheli 1.500 10.12) + D1 (Borç Yaz). Devirsiz ↔ devirli (yeni kod).
import path from "node:path";
import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const ROOT = path.resolve(process.env.ROOT || ".");
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
await imp("test/fixtures/surec-saati-sabah.mjs");
const { boot, must } = await imp("test/banka-210-ortak.mjs");
const { K, NOW } = await imp("test/fixtures/devir-d4b1-ortak.mjs");
const { devirliKur } = await imp("test/fixtures/devir-d4a-yeni-yil.mjs");
const open = { cash: [], cheques: [], endorse: [], rest: "open" };
const s = await boot({ now: NOW });
const api = s.api;
await must("kasa", api.post("/api/workspace/cash/opening", { amount: "1000", date: "2026-01-01" }));
const D2 = (await must("D2", api.post("/api/workspace/accounts", { name: "Şüpheli İki Fatura", type: "customer", registeredOn: "2026-01-01" }))).id;
const D1 = (await must("D1", api.post("/api/workspace/accounts", { name: "Şüpheli İki Borç", type: "customer", registeredOn: "2026-01-01" }))).id;
const inv = (d, due, a) => must("satış", api.post("/api/workspace/invoices", { payment: { ...open, dueDate: due }, force: true, cashForce: true, kind: "sale", accountId: D2, issueDate: d, lines: [{ name: "Hizmet", qty: 1, unitPrice: a, discountRate: 0, vatRate: 0 }] }));
await inv("2026-08-20", "2026-08-20", 1000);
await must("D1 b1", api.post(`/api/workspace/accounts/${D1}/entries`, { kind: "debt", amount: "1000", date: "2026-08-20", note: "Borç", similarOk: true }));
await inv("2026-11-01", "2026-11-20", 1000);
await must("D1 b2", api.post(`/api/workspace/accounts/${D1}/entries`, { kind: "debt", amount: "1000", date: "2026-11-20", note: "Borç 2", similarOk: true }));
await must("D2 şüpheli", api.post(`/api/workspace/accounts/${D2}/doubtful`, { amount: "1500", date: "2026-12-10", reason: "lawsuit", note: "Dava" }));
await must("D1 şüpheli", api.post(`/api/workspace/accounts/${D1}/doubtful`, { amount: "1500", date: "2026-12-10", reason: "lawsuit", note: "Dava" }));
const dv = await devirliKur(s, { K, now: NOW });
await must("kilit", api.put("/api/admin/period-lock", { lockedUntil: K, force: true }));
for (const [t, x] of [["DEVIRSIZ", s], ["DEVIRLI", dv]]) {
  for (const [ad, id] of [["D2", D2], ["D1", D1]]) {
    const e = await must("ekstre", x.api.get(`/api/workspace/overview/ekstre?account=${id}&from=2027-01-01&to=2027-12-31`));
    console.log(`# ${t} EKSTRE ${ad}`, JSON.stringify({ anahtar: Object.keys(e), satirlar: (e.rows || e.lines || e.entries || []).map(r => [r.date, r.description || r.label || r.note, r.debit, r.credit, r.balance]), ozet: e.totals || e.summary }).slice(0, 900));
    for (const f of ["pdf", "xlsx"]) { const r = await x.api.get(`/api/workspace/overview/ekstre.${f}?account=${id}&from=2027-01-01&to=2027-12-31`); console.log(`# ${t} EKSTRE.${f} ${ad} ${r.status}`); }
    const card = await must("kart", x.api.get(`/api/workspace/accounts/${id}`));
    console.log(`# ${t} KART ${ad} bakiye=${card.totals?.balance} gecikmis=${card.totals?.overdueDebt} supheli=${JSON.stringify(card.doubtful?.openMinor ?? card.totals?.doubtful ?? null)}`);
  }
  const m = await must("Cari Mizanı", x.api.get("/api/workspace/overview/mizan?from=2027-01-01&to=2027-12-31&idle=1"));
  console.log(`# ${t} CARI MIZANI`, JSON.stringify(m.rows.map(r => [r.name, r.opening, r.debit, r.credit, r.closing])));
  const list = await must("cari listesi", x.api.get("/api/workspace/accounts"));
  console.log(`# ${t} CARI LISTESI`, JSON.stringify((list.accounts || list.rows || []).map(r => [r.name, r.balance, r.debt ?? r.tableDebt ?? null, r.overdueDebt ?? null])));
  const vt = await x.api.get("/api/workspace/overview/vade-takip");
  console.log(`# ${t} VADE TAKIP ${vt.status}`, JSON.stringify(vt.data?.summary || vt.data?.totals || Object.keys(vt.data || {})).slice(0, 300));
  const of = await x.api.get("/api/workspace/invoices/open-items");
  console.log(`# ${t} ACIK FATURA ${of.status}`, JSON.stringify((of.data?.items || of.data?.rows || []).map(i => [i.accountName, i.open, i.dueDate])).slice(0, 400));
}
for (const f of ["", ".pdf", ".xlsx"]) { const r = await dv.api.get(`/api/admin/devir/rapor${f}?company=sirket-001&year=2026`); console.log(`# DEVIR RAPORU${f} ${r.status} ${f ? (r.data?.length ?? r.headers?.["content-length"] ?? "") : JSON.stringify((r.data?.rapor?.rows || r.data?.rapor?.satirlar || []).filter(x => JSON.stringify(x).includes("Şüpheli")).map(x => JSON.stringify(x).slice(0, 200)))}`); }
await s.server.app.close();
await dv.server.app.close();
process.exit(0);
