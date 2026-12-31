// Öneri süzgeci: tam, eksik, FAZLA ödemeli; davalık (şüpheli) ve Değersiz'li cari; tevkifatlı, dövizli belge; serbest meslek makbuzu. sil → geri yükle.
import { ac, fark, S, W } from "./ortak.mjs";
const T = {
  "tam ödenmiş": async (P, C) => { const f = await P.fatura(C, "2026-10-01", [S("Hizmet", 1, 900)]); await P.kayit(C, "in", 900, "2026-10-10"); return f; },
  "eksik ödenmiş": async (P, C) => { const f = await P.fatura(C, "2026-10-01", [S("Hizmet", 1, 900)]); await P.kayit(C, "in", 400, "2026-10-10"); return f; },
  "FAZLA ödenmiş (avans)": async (P, C) => { const f = await P.fatura(C, "2026-10-01", [S("Hizmet", 1, 900)]); await P.kayit(C, "in", 1300, "2026-10-10"); return f; },
  "davalık: 500'ü şüphelide": async (P, C) => { const f = await P.fatura(C, "2026-10-01", [S("Hizmet", 1, 900)]); await P.fatura(C, "2026-10-02", [S("Hizmet", 1, 700)]); await P.ok("ş", P.api.post(`${W}accounts/${C}/doubtful`, { amount: "500", date: "2026-10-10", reason: "other" })); return f; },
  "davalık: 300'ü değersiz yazılmış": async (P, C) => { const f = await P.fatura(C, "2026-10-01", [S("Hizmet", 1, 900)]); await P.fatura(C, "2026-10-02", [S("Hizmet", 1, 700)]); await P.ok("ş", P.api.post(`${W}accounts/${C}/doubtful`, { amount: "500", date: "2026-10-10", reason: "other" })); const d = P.store.get("SELECT id FROM doubtful_receivables").id; await P.ok("d", P.api.post(`${W}accounts/${C}/doubtful/${d}/write-off`, { amount: "300", date: "2026-10-12" })); return f; },
  "tevkifatlı": (P, C) => P.fatura(C, "2026-10-01", [S("Temizlik", 1, 1000, { vatRate: 20, withholdingCode: "612" })]),
  "dövizli": (P, C) => P.fatura(C, "2026-10-01", [S("Hizmet", 1, 100, { vatRate: 20 })], {}, { currency: "USD", rate: 40 }),
  "serbest meslek makbuzu": (P, C) => P.fatura(C, "2026-10-01", [S("Danışmanlık", 1, 1000, { vatRate: 20 })], {}, { kind: "smm", scenario: "smm" }),
};
for (const [ad, k] of Object.entries(T)) { const P = await ac(); try { const C = await P.cari("Ali"); const f = await k(P, C); const once = await P.oku(); const d = await P.api.del(`${W}invoices/${f.id}?force=1&cashForce=1`); if (d.status !== 200) console.log(`${ad}: SİLME ${d.status} ${d.code ?? ""} ${d.error}`.slice(0, 420)); else { const r = await P.geri(f.id); const f2 = fark(once, await P.oku()); console.log(`${ad}: bakiye ${once["Ali bakiye"] / 100}, geri ${r.status} ${r.error ?? r.data.message} → ${f2.length ? `FARKLI ${f2.length}: ${f2.filter(x => /bakiye|gecikmiş|şüpheli/.test(x)).join("; ")}` : "AYNI"}`); } } catch (e) { console.log(ad, "HATA", e.message.slice(0, 400)); } await P.kapat(); }
process.exit(0);
