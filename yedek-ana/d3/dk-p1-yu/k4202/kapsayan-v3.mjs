// DAR KONTROL P1 — yorum (6) kapsayan Mevcut Borç kartı: KS41-2 = B örneği (kart 900 / Kalan 600; 700 → 'Kalanı Aşan Tutar'; bakiye 600, 15.03 gecikmiş 300) ve kilit geçmişi (S-P1C-1 = B: aynı kilit günü → aynı kart).
// Kullanım: TZ=UTC [OKU_ZAMAN=2027-02-20T10:00:00+03:00] [ILK_VADE=2027-02-15] node kapsayan.mjs <ağaç>
import { mkdtempSync, rmSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const tree = path.resolve(process.argv[2]);
const { CURRENT, bootVersion } = await import(pathToFileURL(path.join(tree, "test/guvenilirlik/surumler.mjs")).href);
const must = async (label, p) => { const r = await p; if (!(r.status >= 200 && r.status < 300)) throw new Error(`${label}: ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`); return r.data; };
const bekle = () => new Promise(resolve => setTimeout(resolve, 30));
const out = { tree, adimlar: [] };
const root = mkdtempSync(path.join(process.env.TMPDIR || "/tmp", "dkp1m-"));
const a = await bootVersion(CURRENT, { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), now: { time: process.env.OKU_ZAMAN || "2027-03-15T10:00:00+03:00", fixed: true }, integrityScan: false });
try {
  const api = await a.login();
  const store = a.app.store;
  const urun = (await must("urun", api.post("/api/workspace/stock", { kind: "service", code: "KAHIN-HZM", name: "Kâhin Hizmeti", unit: "Adet", salePrice: "100" }))).id;
  const C = (await must("cari", api.post("/api/workspace/accounts", { name: "M Kapsayan", type: "customer", registeredOn: "2026-09-01" }))).id;
  const f = await must("F", api.post("/api/workspace/invoices", { kind: "sale", accountId: C, issueDate: "2026-12-01", scenario: "service_sale", lines: [{ itemId: urun, qty: 3, unitPrice: "300,00", vatRate: 0 }], payment: { rest: "open" } }));
  const line = f.lines?.[0]?.id || (await must("F", api.get(`/api/workspace/invoices/${f.id}`))).lines[0].id;
  const P = (await must("kart", api.post("/api/workspace/plans", { name: "Kart M", registeredOn: "2026-12-02", total: "900", accountId: C, mode: "auto", count: "3", firstDue: process.env.ILK_VADE || "2027-01-15", coversBalance: true }))).id;
  const oku = async tag => {
    const plan = (await api.get(`/api/workspace/plans/${P}`)).data || {};
    const acc = (await api.get(`/api/workspace/accounts/${C}`)).data?.totals || {};
    out.adimlar.push({ tag, toplamDB: store.get("SELECT total FROM plans WHERE id = ?", P)?.total, odenen: plan.totals?.paid, kalan: plan.totals?.remaining, taksit: (plan.items || []).map(i => `${i.dueDate}:${i.amount}/${i.paid ?? "-"}`).join(" "), bakiye: acc.balance, gecikmisBorc: acc.overdueDebt, gecikmisEski: acc.overdue });
  };
  await oku("0-kurulum");
  await bekle(); await must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true })); await bekle();
  await must("iade", api.post("/api/workspace/invoices", { kind: "sale_return", originalId: f.id, issueDate: "2027-01-10", lines: [{ originLineId: line, qty: 1 }], payment: {} }));
  await oku("1-kilitli-iade-300");
  const t700 = await api.post(`/api/workspace/plans/${P}/entries`, { kind: "in", amount: "700", method: "cash", date: "2027-01-20", cashForce: true });
  out.tahsilat700 = `${t700.status} ${t700.data?.code || ""} ${String(t700.data?.error || "").slice(0, 220)}`;
  await oku("2-700-sonrasi");
  for (const [tag, day] of [["3-kilit-kalkti", ""], ["4-kilit-31.12", "2026-12-31"], ["5-kilit-30.11 (faturadan önce)", "2026-11-30"], ["6-kilit-31.12 yeniden", "2026-12-31"], ["7-kilit-31.01 (ileri)", "2027-01-31"]]) {
    await bekle();
    const r = await api.put("/api/admin/period-lock", { lockedUntil: day, force: true });
    await bekle();
    await oku(`${tag} [${r.status}]`);
  }
} catch (e) {
  out.HATA = String(e.stack || e).slice(0, 600);
} finally {
  await a.close();
  rmSync(root, { recursive: true, force: true });
}
process.stdout.write(JSON.stringify(out, null, 1));
