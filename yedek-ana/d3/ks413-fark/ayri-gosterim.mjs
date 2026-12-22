// ayri-gosterim (22.12.2026; ana oturum) — SORU: 2.5.2'nin bilinen sınırı 'kilit yokken yazılmış iadenin kapattığı kısım taksit kartında ayrı gösterilmez' 2.5.3'te DÜZELDİ Mİ (docs/2.5.3-DEGISIKLIKLER.md
// 'bu sürümde düzelenler' listesinde yazıyor)? KS41-3 geri alınınca cümle hâlâ doğru mu? Ölçü: kart penceresinin toplamları (Toplam / Tahsil Edilen / İade ile Kapanan / Kalan) ve taksit durumları.
// Sınıflar: K1 kendi taksitli fatura kartı · K2 faturayı kapsayan Mevcut Borç kartı (iade faturaya bağlı) · K3 Mevcut Borç kartı (Borç Yaz'dan), iade FATURASIZ (stok iadesi) · K4 kendi kartı, faturasız iade.
// Her sınıf kilitsiz; KILIT=1 ise iade kilit VARKEN yazılır ve kilit durur (2.5.2'de ayrı gösterilen sınıf hangisiydi, karşılaştırma için). Kullanım: FARK_AGAC=<yeni kod kökü> node ayri-gosterim.mjs
import { mkdtempSync, rmSync } from "node:fs";
import path from "node:path"; import { tmpdir } from "node:os"; import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const { CURRENT, bootVersion } = await import(pathToFileURL(path.join(process.env.FARK_AGAC, "test", "guvenilirlik", "surumler.mjs")).href);
const W = p => `/api/workspace/${p}`, KILIT = process.env.KILIT === "1";
const ok = async (ad, p) => { const r = await p; if (!(r.status >= 200 && r.status < 300)) throw new Error(`${ad}: ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`); return r.data?.data ?? r.data; };
const taksitli = { cash: [], cheques: [], endorse: [], rest: "installments", installments: { count: 3, firstDue: "2027-02-01", everyMonths: 1 } };
const acik = { cash: [], cheques: [], endorse: [], rest: "open" };
for (const [ad, surum] of [["yeni", CURRENT], ["v252", "v2.5.2"]]) {
  const kok = mkdtempSync(path.join(tmpdir(), `ayri-${ad}-`)), saat = { gun: "2026-12-01", n: 0 };
  const s = await bootVersion(surum, { dataDir: path.join(kok, "d"), backupDir: path.join(kok, "b"), now: () => new Date(Date.parse(`${saat.gun}T09:00:00+03:00`) + (saat.n += 7)), integrityScan: false });
  try {
    const api = await s.login();
    const cariAc = async isim => (await ok("cari", api.post(W("accounts"), { name: isim, type: "customer" }))).id;
    const satis = async (C, odeme) => { const f = await ok("F", api.post(W("invoices"), { kind: "sale", accountId: C, issueDate: "2026-12-01", lines: [{ name: "Mal", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: odeme })); const o = await ok("F oku", api.get(W(`invoices/${f.id}`))); return { id: f.id, kalem: o.lines[0].id }; };
    const kartAc = async C => (await ok("kart", api.post(W("plans"), { accountId: C, name: "Mevcut Borç", total: "900", count: 3, firstDue: "2027-02-01", registeredOn: "2026-12-01", coversBalance: true }))).id;
    const C = {}; for (const k of ["K1", "K2", "K3", "K4"]) C[k] = await cariAc(k);
    const f1 = await satis(C.K1, taksitli), f2 = await satis(C.K2, acik); await kartAc(C.K2);
    await ok("borç", api.post(W(`accounts/${C.K3}/entries`), { kind: "debt", amount: "900", date: "2026-12-01", dueDate: "2026-12-01", note: "borç" })); await kartAc(C.K3);
    await satis(C.K4, taksitli);
    saat.gun = "2027-01-10"; if (KILIT) await ok("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
    const iade = (c, f) => ok("iade", api.post(W("invoices"), { kind: "sale_return", accountId: c, issueDate: "2027-01-10", ...(f ? { originalId: f.id } : {}), lines: [{ ...(f ? { originLineId: f.kalem } : {}), name: "Mal", qty: 1, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { rest: "open" } }));
    const mal = (await ok("stok", api.post(W("stock"), { name: "Mal S", unit: "Adet", openingQty: "10" }))).id;
    const stokIade = c => ok("stok iadesi", api.post(W(`stock/${mal}/moves`), { kind: "in", reason: "return", qty: "1", unitPrice: "300", pay: "account", accountId: c, date: "2027-01-10", note: "faturasız iade" }));
    await iade(C.K1, f1); await iade(C.K2, f2); await stokIade(C.K3); await stokIade(C.K4);
    for (const k of ["K1", "K2", "K3", "K4"]) { const a = await ok("cari oku", api.get(W(`accounts/${C[k]}`))); const p = await ok("kart oku", api.get(W(`plans/${a.plans[0].id}`))); const t = p.totals;
      console.log(`${ad} ${k}${KILIT ? " kilitli" : ""}: bakiye ${a.totals.balance} · kart Toplam ${t.total} / Tahsil ${t.paid} / İade ile Kapanan ${t.returned ?? "—"} / Kalan ${t.remaining} · taksitler ${(p.items || []).map(i => `${i.dueDate.slice(5)} ${i.amount} ${i.state}${i.returned ? ` iade ${i.returned}` : ""}`).join(" | ")}`); }
  } finally { await s.close(); rmSync(kok, { recursive: true, force: true }); }
}
