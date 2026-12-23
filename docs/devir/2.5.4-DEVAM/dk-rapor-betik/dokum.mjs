// dokum.mjs <kok> <dir> <cikti> [sirket] [gun]: bütün raporlar / ekranlar / roller → JSON
import { ac, YENI, SON3, ESKI, kaydet, at, pdfText, xlsxRows } from "./ortak.mjs";
const [kok, dir, cikti, company = "sirket-001", gun = "2026-12-20", kisa = ""] = process.argv.slice(2); const root = { yeni: YENI, eski: ESKI, son3: SON3 }[kok];
const side = await ac(root, dir, { time: `${gun}T10:00:00+03:00`, fixed: true }); const out = {};
const roller = { admin: side.client };
if (!kisa) for (const role of ["muhasebe", "avukat", "personel"]) { const c = side.server.client(); const r = await c.post("/api/auth/login", { username: `y-${role}`, password: "Personel-2026!" }); if (r.status !== 200) console.log(role, r.status, JSON.stringify(r.data).slice(0, 200)); roller[role] = c; }
const al = async (rol, url) => { const r = await roller[rol].get(at(url, company)); out[`${rol} ${url}`] = { s: r.status, d: r.data?.data ?? r.data }; return out[`${rol} ${url}`].d; };
const TIP = ["", "customer", "supplier", "other"], YAN = ["", "debtor", "creditor", "nonzero", "zero", "overdue"], DON = ["today", "yesterday", "thisWeek", "lastWeek", "thisMonth", "lastMonth", "thisQuarter", "lastQuarter", "thisYear", "lastYear", "last7", "last30", "last90", "all"];
for (const rol of Object.keys(roller)) {
  const kat = await al(rol, "/api/workspace/report-center");
  for (const r of kat.reports || []) if (!r.accountRequired) { if (rol === "admin") for (const p of ["", "preset=all"]) await al(rol, `/api/workspace/report-center/${r.id}${p ? `?${p}` : ""}`); }
  for (const u of ["report-center/cari-listesi", "report-center/mizan?side=overdue", "report-center/cari-listesi?side=overdue", "overview", "overview/mizan?preset=all&side=overdue", "overview/vade-takip?preset=all", "accounts?status=all&limit=5000", "accounts?status=all&balance=overdue&limit=5000", "accounts/group-summary"]) await al(rol, `/api/workspace/${u}`);
  for (const u of ["/api/companies/report", "/api/mobil/reports", "/api/mobil/reports/cari-listesi", "/api/mobil/reports/cari-listesi?side=overdue", "/api/mobil/reports/mizan?side=overdue&preset=all", "/api/mobil/accounts", "/api/mobil/summary", "/api/mobil/session"]) await al(rol, u);
}
for (const t of TIP) for (const s of YAN) {
  const q = `type=${t}&side=${s}`; await al("admin", `/api/workspace/report-center/cari-listesi?${q}`);
  if (company === "sirket-001" || true) { const p = await side.client.raw("GET", at(`/api/workspace/report-center/cari-listesi/pdf?${q}`, company)); const e = await side.client.raw("GET", at(`/api/workspace/report-center/cari-listesi/xlsx?${q}`, company)); out[`pdf ${q}`] = { s: p.status, d: pdfText(p.buffer) }; out[`xlsx ${q}`] = { s: e.status, d: xlsxRows(e.buffer) }; }
  await al("admin", `/api/workspace/accounts?status=all&limit=5000&type=${t}&balance=${s || "all"}`);
  for (const d of DON) { await al("admin", `/api/workspace/overview/mizan?limit=5000&preset=${d}&${q}`); await al("admin", `/api/workspace/report-center/mizan?preset=${d}&${q}`); }
}
for (const u of ["overview/mizan.xlsx?preset=all&side=overdue", "report-center/mizan/xlsx?preset=all&side=overdue"]) { const e = await side.client.raw("GET", at(`/api/workspace/${u}`, company)); out[`xlsx ${u}`] = { s: e.status, d: xlsxRows(e.buffer) }; }
for (const u of ["overview/mizan.pdf?preset=all&side=overdue", "report-center/mizan/pdf?preset=all&side=overdue"]) { const e = await side.client.raw("GET", at(`/api/workspace/${u}`, company)); out[`pdf ${u}`] = { s: e.status, d: pdfText(e.buffer) }; }
kaydet(cikti, out); console.log(kok, Object.keys(out).length, "okuma"); await side.kapat();
