// Şüpheli müşteride faturanın açığını aşan bağlı tahsilat: 2.5.4 ile yeni kod yan yana. Her örnek AYRI dosya. node y1c.mjs <ağaç>
import { mkdtempSync, rmSync } from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url"; import { tmpdir } from "node:os";
const kok = path.resolve(process.argv[2]); const { bootVersion } = await import(pathToFileURL(path.join(kok, "test/guvenilirlik/surumler.mjs")).href);
const W = "/api/workspace";
async function dosya(surum, yer) {
  const d = { gun: "2026-10-01" }; const opt = { ...yer, now: () => new Date(`${d.gun}T09:00:00Z`), env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } };
  const p = await bootVersion(surum, opt); const api = await p.login(); const red = [];
  const ok = async (ad, q) => { const r = await q; if (r.status !== 200) red.push(`${ad}: ${r.status} ${String(r.data?.error || "").slice(0, 230)}`); return r; };
  Object.assign(d, { p, api, red, f: [], cari: async () => (d.id = (await ok("cari", api.post(`${W}/accounts`, { name: "Deniz Yapı", type: "customer", registeredOn: "2026-09-01" }))).data.id),
    fatura: async (tutar, gun, ek = {}) => { d.gun = gun; const r = await ok(`fatura ${tutar}`, api.post(`${W}/invoices`, { kind: "sale", accountId: d.id, issueDate: gun, lines: ek.kind === "sale_return" ? [{ originLineId: (await api.get(`${W}/invoices/${ek.originalId}`)).data.lines[0].id, qty: tutar / 100 }] : [{ name: "Halı", qty: tutar / 100, unitPrice: 100, vatRate: 0 }], payment: ek.kind ? { cash: [] } : { rest: "open" }, ...ek })); if (!ek.kind) d.f.push(r.data?.id); },
    kayit: (kind, tutar, gun, inv) => ok(`${kind} ${tutar} (${gun})`, api.post(`${W}/accounts/${d.id}/entries`, { kind, amount: String(tutar), date: gun, note: "n", similarOk: true, ...(kind === "in" ? { method: "cash" } : {}), ...(inv !== undefined ? { invoiceId: d.f[inv] } : {}) })),
    supheli: async (tutar, gun) => { const r = await ok(`şüpheli ${tutar}`, api.post(`${W}/accounts/${d.id}/doubtful`, { amount: String(tutar), date: gun, reason: "other" })); d.r = r.data?.record?.id; },
    degersiz: (tutar, gun) => ok(`değersiz ${tutar}`, api.post(`${W}/accounts/${d.id}/doubtful/${d.r}/write-off`, { amount: String(tutar), date: gun })),
    kilit: gun => ok(`kilit ${gun}`, api.put("/api/admin/period-lock", { lockedUntil: gun, force: true })),
    oku: async () => { const t = (await api.get(`${W}/accounts/${d.id}`)).data.totals.balance; const s = (await api.get(`${W}/accounts/${d.id}/doubtful`)).data; const f = []; for (const i of d.f) f.push((await api.get(`${W}/invoices/${i}`)).data?.open); const l = (await api.get(`${W}/ledger`)).data?.trial?.accounts || []; const h = k => l.filter(x => x.code === k).reduce((a, x) => a + x.balance, 0); const m = (await api.get(`${W}/ledger/integrity`)).data; return `bakiye ${t} · şüpheli ${(s.records || []).map(x => (x.remainingMinor ?? 0) / 100).join("+") || 0} · normal (120) ${Math.round(h("120") * 100) / 100} · açıklar ${f.join(" / ")} · Mutabakat ${m?.ok ? "temiz" : `KIRMIZI: ${(m?.checks || []).filter(c => c.ok === false).map(c => c.code).join(",")}`}`; } });
  return d;
}
const ornekler = {
  "1 geriye tarihli (20 Ekim'de girilen, 10 Ekim tarihli 800; normal borç 400)": async d => { await d.fatura(600, "2026-10-01"); await d.fatura(500, "2026-10-02"); d.gun = "2026-10-06"; await d.supheli(1100, "2026-10-06"); d.gun = "2026-10-20"; await d.kayit("debt", 400, "2026-10-20"); await d.kayit("in", 800, "2026-10-10", 0); },
  "2 aynı, 800 aynı gün tarihli": async d => { await d.fatura(600, "2026-10-01"); await d.fatura(500, "2026-10-02"); d.gun = "2026-10-06"; await d.supheli(1100, "2026-10-06"); d.gun = "2026-10-20"; await d.kayit("debt", 400, "2026-10-20"); await d.kayit("in", 800, "2026-10-20", 0); },
  "3 (1) + 500 Değersiz": async d => { await d.fatura(600, "2026-10-01"); await d.fatura(500, "2026-10-02"); d.gun = "2026-10-06"; await d.supheli(1100, "2026-10-06"); d.gun = "2026-10-20"; await d.kayit("debt", 400, "2026-10-20"); await d.kayit("in", 800, "2026-10-10", 0); await d.degersiz(500, "2026-10-20"); },
  "4 sade (600 ve 500, ikisi şüpheli; 800 ilkine)": async d => { await d.fatura(600, "2026-10-01"); await d.fatura(500, "2026-10-02"); d.gun = "2026-10-06"; await d.supheli(1100, "2026-10-06"); d.gun = "2026-10-20"; await d.kayit("in", 800, "2026-10-20", 0); },
  "5 iadeli (1.000 − 400 iade ve 500; 800 ilkine)": async d => { await d.fatura(1000, "2026-10-01"); await d.fatura(500, "2026-10-02"); await d.fatura(400, "2026-10-05", { kind: "sale_return", originalId: d.f[0] }); d.gun = "2026-10-06"; await d.supheli(1100, "2026-10-06"); d.gun = "2026-10-20"; await d.kayit("in", 800, "2026-10-20", 0); },
  "6 iadeli, 31.12 kilitli, 800 5 Ocak'ta": async d => { await d.fatura(1000, "2026-10-01"); await d.fatura(500, "2026-10-02"); await d.fatura(400, "2026-10-05", { kind: "sale_return", originalId: d.f[0] }); d.gun = "2026-10-06"; await d.supheli(1100, "2026-10-06"); d.gun = "2027-01-05"; await d.kilit("2026-12-31"); await d.kayit("in", 800, "2027-01-05", 0); },
  "7 sade, 31.12 kilitli, 800 5 Ocak'ta": async d => { await d.fatura(600, "2026-10-01"); await d.fatura(500, "2026-10-02"); d.gun = "2026-10-06"; await d.supheli(1100, "2026-10-06"); d.gun = "2027-01-05"; await d.kilit("2026-12-31"); await d.kayit("in", 800, "2027-01-05", 0); },
};
for (const [ad, kur] of Object.entries(ornekler).filter(([ad]) => !process.env.ORNEK || process.env.ORNEK.split(",").some(n => ad.startsWith(n)))) {
  console.log(`\n${ad}`); const kok2 = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "y1c-")); const yer = { dataDir: path.join(kok2, "v"), backupDir: path.join(kok2, "y") };
  const e = await dosya("v2.5.4", yer); await e.cari(); await kur(e); console.log("  2.5.4            ", await e.oku(), e.red.length ? `\n     RET: ${e.red.join(" | ")}` : ""); await e.p.close();
  const y = await dosya("guncel", yer); y.gun = e.gun; y.id = e.id; y.f = e.f; console.log("  aynı dosya yenide", await y.oku()); await y.p.close();
  const kok3 = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "y1c-")); const n = await dosya("guncel", { dataDir: path.join(kok3, "v"), backupDir: path.join(kok3, "y") }); await n.cari(); await kur(n); console.log("  baştan yenide    ", await n.oku(), n.red.length ? `\n     RET: ${n.red.join(" | ")}` : ""); await n.p.close();
  rmSync(kok2, { recursive: true, force: true }); rmSync(kok3, { recursive: true, force: true });
}
