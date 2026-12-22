import { ac, say } from "../ortak.mjs";
// X 3.600 (vade 01.07), Y 2.400 (vade 01.08) — ikisi de 2026; Beta 7.400
const H = {
  S1: { sup: [6000] }, S2: { sup: [5000] }, S5: { sup: [6000], sonra: d => o => d.kayit(o.C, "in", 1000, "2027-01-06", { invoiceId: o.Y }) },
};
for (const kip of ["devirsiz", "devirli"]) {
  const d = await ac("2026-01-02"); try {
    await d.sirket("D1 Şirketi"); const O = {};
    d.gun("2026-06-01"); for (const h of Object.keys(H)) { const C = await d.cari(`Cari ${h}`); O[h] = { C, x: await d.fatura(C, "2026-06-01", 12, 300, { vade: "2026-07-01" }) }; }
    d.gun("2026-06-15"); for (const h of Object.keys(H)) O[h].y = await d.fatura(O[h].C, "2026-06-15", 8, 300, { vade: "2026-08-01" });
    d.gun("2026-12-20"); for (const h of Object.keys(H)) for (const s of H[h].sup) await d.supheli(O[h].C, s, "2026-12-20");
    d.gun("2027-01-05"); if (kip === "devirli") await d.devir(); else await d.kilit("2026-12-31");
    for (const h of Object.keys(H)) {
      const L = await d.ok("açık", "get", `invoices?tab=all&status=issued&pay=open&side=sale&account=${O[h].C}&limit=200`);
      if (h === "S1") console.log(kip, Object.keys(L).join(" "), JSON.stringify(L.invoices?.[0])?.slice(0, 700));
      console.log(kip, h, "seçici", JSON.stringify((L.invoices || []).map(i => [i.number, i.remaining ?? i.open, i.openAmount])), JSON.stringify(L.devirKalemleri || []));
      const c = await d.cariOku(O[h].C); console.log(JSON.stringify(c.totals));
    }
    for (const u of ["/api/workspace/reports/open-invoices", "/api/workspace/invoices/open", "/api/workspace/reports"]) { const r = await d.ham("get", u); console.log(u, r.status, JSON.stringify(r.data)?.slice(0, 300)); }
    console.log(await d.mutabakat());
  } catch (e) { console.log(kip, "HATA", e.message); } finally { await d.kapat(); }
}
