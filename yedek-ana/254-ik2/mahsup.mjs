// Mahsup Et adayları: kartının 150'si şüpheliye alınmış müşteriden yeni yılda alış 80 — devirsiz ↔ devirli; kod: yeni | d2t2 | eski | s253
import path from "node:path";
const kok = process.argv[2];
const { boot } = await import(path.join(kok, "test/banka-210-ortak.mjs"));
const { islemler, saat } = await import(path.join(kok, "test/fixtures/para-254-ortak.mjs"));
const { waitJob } = await import(path.join(kok, "test/fixtures/devir-d4b2-ortak.mjs"));
const { previewOf } = await import(path.join(kok, "test/fixtures/devir-d4b1-ortak.mjs"));
for (const devirli of [false, true]) {
  const s = saat("2026-01-02");
  const side = await boot({ now: s.now });
  try {
    const company = (await side.api.post("/api/companies", { name: "Mahsup" })).data.company.id;
    const p = islemler(side.api, company);
    s.gun("2026-12-01");
    const C = await p.cari("M", "both").catch(() => p.cari("M"));
    s.gun("2026-12-04");
    await p.fatura(C, "2026-12-04", 3, { cash: [], rest: "installments", installments: { count: 3, firstDue: "2027-05-05", everyMonths: 1 } }, { fiyat: 100 });
    s.gun("2026-12-05"); await p.fatura(C, "2026-12-05", 1, { rest: "open" }, { fiyat: 70, vade: "2027-06-06" });
    s.gun("2026-12-10"); await p.supheli(C, 150, "2026-12-10");
    s.gun("2027-01-05");
    if (devirli) {
      const on = await previewOf(side.api, company, "2026-12-31").catch(e => ({ hata: String(e).slice(0, 200) }));
      const r = await side.api.post("/api/admin/devir/start", { company, cutoff: "2026-12-31" }).catch(() => null);
      if (!r || r.status >= 300) console.log("başlat", r?.status, JSON.stringify(r?.data).slice(0, 200), Object.keys(on || {}).slice(0, 5));
      else await waitJob(side.api, r.data.job?.id || r.data.id);
    }
    s.gun("2027-01-12");
    const alis = await p.fatura(C, "2027-01-12", 1, { rest: "open" }, { kind: "purchase", fiyat: 80, vade: "2027-06-01" });
    const a = await p.ok("aday", p.api.get(p.w(`invoices/${alis.id}/offsets`)));
    console.log(devirli ? "devirli " : "devirsiz", "fatura", JSON.stringify((a.invoices || []).map(r => [r.number, r.left ?? r.open])), "satır", JSON.stringify((a.entries || []).map(r => [r.id.slice(0, 40), r.label, r.left])));
  } finally { await side.server.close(); }
}
