// Cari görme yetkisi OLMAYAN finans kullanıcısının Nakit Akışı: devirli ↔ devirsiz (şüpheliye alınmış fatura; yeni yılda açık alış). KOK = ağaç, DEVIRLI = 0 / 1.
import { ac } from "./ortak.mjs";
const devirli = process.env.DEVIRLI === "1";
const d = await ac("2026-01-02"); const co = await d.sirket("Deneme");
const C = {}; for (const n of ["D1", "D2", "D3", "D4", "D5"]) C[n] = await d.cari(`Cari ${n}`);
d.gun("2026-09-01");
const X = {}; for (const n of ["D1", "D2", "D3", "D4"]) X[n] = await d.fatura(C[n], "2026-09-01", 10, 100, { vade: "2026-10-01" });
X.D5 = await d.fatura(C.D5, "2026-09-01", 10, 100, { vade: "2027-02-15" });
d.gun("2026-12-20"); await d.supheli(C.D1, 600, "2026-12-20"); await d.supheli(C.D2, 1000, "2026-12-20"); await d.supheli(C.D5, 600, "2026-12-20");
const rol = (await d.ok("rol", "post", "/api/admin/roles", { name: "Finans Okuyucu", permissions: ["overview.view"] })); const rolId = rol.id ?? rol.role?.id;
const u = await d.ok("kullanıcı", "post", "/api/admin/users", { username: "okuyucu", name: "Okuyucu", role: rolId, password: "Okuyucu-2026!", mustChangePassword: false }); const uid = u.id ?? u.user?.id;
await d.ok("şirket izni", "put", `/api/companies/access/${uid}`, { companies: [co] });
d.gun("2027-01-03"); await d.fatura(C.D3, "2027-01-03", 3, 100, { kind: "purchase", vade: "2027-01-20" });
d.gun("2027-01-05"); if (devirli) await d.devir();
d.gun("2027-01-06");
const k = d.s.client(); const g = await k.login("okuyucu", "Okuyucu-2026!"); if (g.status !== 200) throw new Error(`giriş ${g.status}`);
const oku = async (ad, al) => {
  const r = await al(`/api/workspace/overview/nakit-akisi?preset=next90&overdue=1&hofCompany=${co}`); if (r.status !== 200) return console.log(ad, "KOD", r.status, JSON.stringify(r.data).slice(0, 200));
  const v = r.data?.data ?? r.data; const rows = v.rows || v.flows || []; const g = {};
  for (const x of [...(v.overdue?.rows || v.overdue || []), ...rows].flat()) { const p = String(x.party || x.name || x.detail || ""); const m = /Cari (D\d)/.exec(JSON.stringify(x)); if (m) (g[m[1]] ||= []).push(`${x.date || x.dueDate} ${x.source || x.kind || x.label || ""} ${x.in ? `+${x.in}` : x.out ? `-${x.out}` : `${x.direction || x.dir || ""}${x.amount}`}`); }
  console.log(ad, JSON.stringify(Object.fromEntries(Object.entries(g).sort())));
  if (process.env.HAM) console.log(Object.keys(v).join(","), JSON.stringify(rows.slice(0, 2)).slice(0, 600));
};
await oku("yetkisiz", url => k.get(url)); await oku("yönetici", url => d.api.get(url));
await d.kapat(); process.exit(0);
