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
const { previewOf } = await import(pathToFileURL(path.join(kok, "test/fixtures/devir-d4b1-ortak.mjs")).href);
const iadeli = async d => { await d.fatura(1000, "2026-10-01"); await d.fatura(500, "2026-10-02"); await d.fatura(400, "2026-10-05", { kind: "sale_return", originalId: d.f[0] }); d.gun = "2026-10-06"; await d.supheli(1100, "2026-10-06"); d.gun = "2026-10-20"; await d.kayit("in", 800, "2026-10-20", 0); };
for (const surum of ["v2.5.4", "guncel"]) {
  const kok2 = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "y1f-")); const d = await dosya(surum, { dataDir: path.join(kok2, "v"), backupDir: path.join(kok2, "y") }); await d.cari(); await iadeli(d);
  console.log(`\n${surum}\n  iade + 800 tahsilat, kilit yok : ${await d.oku()}`); d.gun = "2027-01-05"; await d.kilit("2026-12-31"); console.log(`  sonra 31.12 kilitlenir         : ${await d.oku()}`);
  const m = (await d.api.get(`${W}/ledger/integrity`)).data; for (const c of (m.checks || []).filter(c => c.ok === false)) console.log("   ", c.name, "|", (c.sample || [])[0]);
  await d.kilit(""); try { const job = await previewOf(d.api, { company: "sirket-001" }); const od = job.result?.onDenetim; console.log("  devir ön denetimi: durduran", (od?.durdurur || []).map(x => `${x.baslik}: ${x.neOldu} → ${(x.neYapmali || [])[0]}`).join(" || ").slice(0, 900) || "yok", job.state); } catch (e) { console.log("  ön denetim:", String(e.message).slice(0, 300)); }
  if (d.red.length) console.log("  RET:", d.red.join(" | ")); await d.p.close(); rmSync(kok2, { recursive: true, force: true });
}
