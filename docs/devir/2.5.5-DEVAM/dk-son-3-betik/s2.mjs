// Ş2 en küçük örnek: şüpheli müşterinin NORMAL borcu da varken 31.12 kilidi / devir şüpheli tutarı geri çıkarıyor mu? Kilitsiz · kilitli · devirli; 2.5.4 ve yeni kod.
import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os"; import path from "node:path";
const T = "/home/user/ofis---y-netimi/.claude/worktrees/agent-a34a2d33cee999732/test/"; const { bootVersion } = await import(T + "guvenilirlik/surumler.mjs");
const { borcYaz, elle, fatura, faturaya, iade, kos, once, parcaliFatura, supheli } = await import(T + "fixtures/ikiz-255-ortak.mjs");
const eskiAc = async a => { const kok = mkdtempSync(path.join(tmpdir(), "s2-")); const e = await bootVersion("v2.5.4", { dataDir: kok + "/d", backupDir: kok + "/b", now: a.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } }); return { server: { app: e.app, base: e.base, close: () => e.close() }, api: await e.login(), app: e.app }; };
const cek = (gun, sira, tutar) => elle(gun, async (p, o) => { const d = "2027-01-" + gun.slice(0, 2); const r = await p.api.post(p.w("cheques"), { direction: "in", instrument: "cheque", amount: String(tutar), issueDate: d, dueDate: "2027-03-20", accountId: o.C, serialNo: "N" + o.ad + tutar, bankName: "X", invoiceId: o.f[sira].arsiv && o.devirli ? `devir-2026-kalem-inv:${o.f[sira].id}` : o.f[sira].id }); const e = String(r.data?.error || r.error || ""); const m = /Tutarı ([\d.,]+) TL'ye/.exec(e); console.log(`      çek ${tutar}: ${r.status} ${e.slice(0, 420)}`); if (m) { const v = Number(m[1].replace(/\./g, "").replace(",", ".")); if (v > 0) { const r2 = await p.api.post(p.w("cheques"), { direction: "in", instrument: "cheque", amount: String(v), issueDate: d, dueDate: "2027-03-20", accountId: o.C, serialNo: "O" + o.ad + v, bankName: "X", invoiceId: o.f[sira].arsiv && o.devirli ? `devir-2026-kalem-inv:${o.f[sira].id}` : o.f[sira].id }); console.log(`      önerilen ${v}: ${r2.status} ${String(r2.data?.error || r2.error || "").slice(0, 250)}`); } } });
const TEMEL = [parcaliFatura("01.10", 1000), fatura("02.10", 500), iade("05.10", 0, 400), supheli("06.10", 1100)];
const H = {
  "P24 (normal borç yok), tahsilat 800": [...TEMEL, once(faturaya("05.01", 0, 800))],
  "N1: normal borç 500 (Aralık), tahsilat 600 = faturanın açığı": [...TEMEL, borcYaz("10.12", 500), once(faturaya("05.01", 0, 600))],
  "N2: normal borç 500, tahsilat 800": [...TEMEL, borcYaz("10.12", 500), once(faturaya("05.01", 0, 800))],
  "N3: normal borç 100, tahsilat 600": [...TEMEL, borcYaz("10.12", 100), once(faturaya("05.01", 0, 600))],
  "N4: normal borç 500, tahsilat 600 kilitten SONRA": [...TEMEL, borcYaz("10.12", 500), faturaya("06.01", 0, 600)],
  "Ç1: normal borç yok, çek 800 kilitten sonra": [...TEMEL, cek("06.01", 0, 800)],
  "Ç2: normal borç 100, çek 900 kilitten sonra": [...TEMEL, borcYaz("10.12", 100), cek("06.01", 0, 900)],
};
for (const [surum, ac] of [["YENİ", null], ["2.5.4", eskiAc]]) for (const [ad, ayar] of [["kilitsiz", { kilit: false, devirli: false }], ["31.12 kilitli", { kilit: true, devirli: false }], ["devirli", { devirli: true }]]) {
  console.log(`=== ${surum} · ${ad}`);
  try { const r = await kos({ ...ayar, raporlu: false, mutabakat: false, okumalar: ["2027-01-20"], bootIle: ac, hucreler: Object.fromEntries(Object.entries(H).map(([k, adim]) => [k, { adim }])), sonra: async ({ p }) => { const m = await p.ok("m", p.api.get(p.w("ledger/integrity"))); console.log("  Mutabakat", m.ok ? "yeşil" : "KIRMIZI " + JSON.stringify(m.checks.filter(c => c.ok === false).map(c => [c.code, c.difference]))); } });
    for (const [k, x] of Object.entries(r["2027-01-20"])) console.log(`  ${k}: bakiye ${x.bakiye / 100} · şüpheli ${x.supheli / 100} · normal ${(x.bakiye - x.supheli) / 100} · açık ${x.acikFaturalar.map(f => f.kalan / 100)}`); } catch (e) { console.log("  HATA", String(e).slice(0, 500)); }
}
process.exit(0);
