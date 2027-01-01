// Satır 59: karttan alınan sabah ödemesi, öğleden sonra şüpheli — 2.5.8 davranışı; tür tür
import { kur } from "./lib.mjs"; const A = await kur(process.argv[2]); const s = A.saat("2026-11-08"); const side = await A.boot({ log: A.createLogger("silent"), now: s.now }); const G = "2026-11-08";
try { const company = (await side.api.post("/api/companies", { name: "S" })).data.company.id, p = A.islemler(side.api, company);
  for (const tur of ["bağsız", "faturaya", "karttan YB", "karttan MB", "MB cariden", "karttan MB, önce şüpheli 50"]) { const C = await p.cari(tur); let inv = "", k = "";
    if (tur === "karttan YB") k = await p.kart(C, "2026-11-01", 500, 1, "2026-11-05"); else inv = (await p.fatura(C, "2026-11-01", 1, { rest: "open" }, { fiyat: 500 })).id; if (/MB/.test(tur)) k = await p.borcKarti(C, "2026-11-01", 500, 1, "2026-11-05");
    if (/önce/.test(tur)) await p.supheli(C, 50, "2026-11-05");
    if (/karttan/.test(tur)) await p.karttan(C, 100, G, k); else await p.kayit(C, "in", 100, G, tur === "faturaya" ? { invoiceId: inv } : {});
    await p.supheli(C, /önce/.test(tur) ? 350 : 400, G); const c = await p.ok("c", p.api.get(p.w(`accounts/${C}`))); const { records } = await p.ok("ş", p.api.get(p.w(`accounts/${C}/doubtful`))); console.log(tur.padEnd(28), "bakiye", c.totals.balance, "gecikmiş", c.totals.overdueDebt, "şüpheli", records.map(r => r.remainingMinor / 100).join("+")); }
} finally { await side.server.close(); }
