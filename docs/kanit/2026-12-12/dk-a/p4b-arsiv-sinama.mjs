// Dar kontrol A (2.5.3) — P4b sınaması: arşiv bozuk / yok iken Açık Faturalar ve cari silme (NE ARA (f), (g)). Veri: test/p4b-devirli-raporlar-253.test.mjs'in veri() işlevi AYNEN
// (aşağıya kopyalandı); devir programın kendi takaslı devri (borc-alacak). Komut: TZ=<tz> HUKUK_LICENSE_URL=http://127.0.0.1:9 node docs/kanit/2026-12-12/dk-a/p4b-arsiv-sinama.mjs
import "../../../../test/fixtures/surec-saati-sabah.mjs";
import { copyFileSync, existsSync, renameSync, writeFileSync } from "node:fs";
import { NOW, boot, must, restart, takas } from "../../../../test/fixtures/devir-d4b2-ortak.mjs";
import { archiveFileOf } from "../../../../server/lib/devir/archives.mjs";
import { removeTestDir } from "../../../../test/helpers.mjs";
const open = { cash: [], cheques: [], endorse: [], rest: "open" };
const pesin = { cash: [{ amount: 240, method: "cash" }], cheques: [], endorse: [], rest: "none" };
async function veri(api) {
  const ids = {};
  const post = (label, url, body) => must(label, api.post(url, body));
  await post("kasa", "/api/workspace/cash/opening", { amount: "20000", date: "2026-01-01" });
  const cari = async (name, type) => (await post(name, "/api/workspace/accounts", { name, type })).id;
  ids.K1 = await cari("Kısmi Müşteri", "customer");
  ids.K2 = await cari("Açık Müşteri", "customer");
  ids.K3 = await cari("Sonra Ödeyen Müşteri", "customer");
  ids.T1 = await cari("Kısmi Tedarikçi", "supplier");
  ids.M3 = await cari("İadeli Müşteri", "customer");
  ids.Q = await cari("İptalli Cari", "customer");
  ids.R = await cari("Hareketsiz Cari", "customer");
  const fatura = (kind, accountId, issueDate, dueDate, amount, number) =>
    post(`${kind} ${amount}`, "/api/workspace/invoices", { kind, ...(number ? { number } : {}), accountId, issueDate, lines: [{ name: "Hizmet", qty: 1, unitPrice: amount, discountRate: 0, vatRate: 0 }], payment: { ...open, dueDate }, force: true, cashForce: true });
  // Satış serisi tarih sırasıyla yazılır (numara ↔ tarih sırası — 'chronology').
  // Q: tek işi iptal edilmiş fatura (01.11).
  const iptal = await fatura("sale", ids.Q, "2026-11-01", "2026-11-30", 100);
  await post("Q iptal", `/api/workspace/invoices/${iptal.id}/cancel`, { reason: "P4b deneme", cashForce: true });
  // K1: 800 (vade 10.12), K'den önce 500 tahsil (bağsız → en eski vadeli fatura) → Kalan 300.
  await fatura("sale", ids.K1, "2026-11-20", "2026-12-10", 800);
  await post("K1 tahsilat 500", `/api/workspace/accounts/${ids.K1}/entries`, { kind: "in", amount: "500", date: "2026-12-05", method: "cash", cashForce: true });
  // T1: alış 700 (vade 22.12), K'den önce 250 ödendi → Kalan 450 (Borç (Alış)).
  await fatura("purchase", ids.T1, "2026-12-02", "2026-12-22", 700, "ALS-P4B-1");
  await post("T1 ödeme 250", `/api/workspace/accounts/${ids.T1}/entries`, { kind: "out", amount: "250", date: "2026-12-08", method: "cash", cashForce: true });
  // M3 (dk-son f'in M3'ü): peşin satış 240 (06.12) → açık satıştan iade 120 (16.12) + açık satış 50 (18.12, vade 20.12) → iade Kalan 70 (devirde iade cari satırı kalemi — 'line' yolu).
  const satis = await post("M3 peşin satış", "/api/workspace/invoices", { kind: "sale", accountId: ids.M3, issueDate: "2026-12-06", lines: [{ name: "Parça", qty: 2, unitPrice: 100, discountRate: 0, vatRate: 20 }], payment: pesin, force: true, cashForce: true });
  // K2: 600 tam açık (vade 28.12); K'den sonra 200 → Kalan 400.
  await fatura("sale", ids.K2, "2026-12-12", "2026-12-28", 600);
  // K3: 1.000 açık (vade 15.01.2027); K'den sonra tamamı ödenir → listede yok.
  await fatura("sale", ids.K3, "2026-12-15", "2027-01-15", 1000);
  const det = await must("det", api.get(`/api/workspace/invoices/${satis.id}`));
  await post("M3 iade", "/api/workspace/invoices", { kind: "sale_return", originalId: satis.id, issueDate: "2026-12-16", lines: [{ originLineId: det.lines[0].id, qty: 1 }], payment: open, force: true, cashForce: true });
  await fatura("sale", ids.M3, "2026-12-18", "2026-12-20", 50);
  // Stok: U (10 alış @100 Haziran, 3 çıkış Temmuz → K'de 7); N (1 alış @50, 4 çıkış → K'de −3). Ocak: U 2 alış @130.
  const urun = async name => (await post(name, "/api/workspace/stock", { name, unit: "Adet", minQty: "", unitPrice: "", openingQty: "", openingCash: false, openingDate: "" })).id;
  ids.U = await urun("P4b Ürün Artı");
  ids.N = await urun("P4b Ürün Eksi");
  const hareket = (item, body) => post(`stok ${body.kind}`, `/api/workspace/stock/${item}/moves`, { note: "p4b", ...body });
  await hareket(ids.U, { kind: "in", qty: "10", unitPrice: "100", date: "2026-06-01", pay: "cash", cashForce: true });
  await hareket(ids.U, { kind: "out", qty: "3", date: "2026-07-01", pay: "none" });
  await hareket(ids.N, { kind: "in", qty: "1", unitPrice: "50", date: "2026-06-02", pay: "cash", cashForce: true });
  await hareket(ids.N, { kind: "out", qty: "4", date: "2026-07-02", pay: "none", force: true, allowNegative: true });
  await post("KDV Aralık", "/api/workspace/tax/vat-offset", { month: "2026-12" });
  return ids;
}
const out = { tz: process.env.TZ || "" };
let side = await boot({ now: NOW });
const sides = [side];
try {
  const ids = await veri(side.api);
  const { job } = await takas(side.api, { option: "borc-alacak" });
  out.devir = job.state;
  side = await restart(side, { now: NOW });
  sides.push(side);
  const api = side.api;
  const dataDir = side.server.dataDir || "";
  const read = async etiket => {
    const af = await api.get("/api/workspace/report-center/acik-faturalar");
    const k1 = (af.data?.rows || []).filter(row => row[3] === "Kısmi Müşteri").map(row => `${row[5]} / ${row[6]}`);
    const m3 = (af.data?.rows || []).filter(row => row[3] === "İadeli Müşteri").map(row => `${row[5]} / ${row[6]}`);
    const q = await api.get(`/api/workspace/accounts/${ids.Q}`);
    const r = await api.get(`/api/workspace/accounts/${ids.R}`);
    out[etiket] = { af: af.status, k1, m3, footer: (af.data?.footers || []).map(row => row.join("|")), qBlock: q.data?.deleteBlock || "", rBlock: r.data?.deleteBlock || "", kartDurum: [q.status, r.status] };
  };
  out.dataDir = dataDir ? "var" : "yok";
  const file = dataDir ? archiveFileOf(dataDir, "2026") : "";
  out.arsivVar = Boolean(file && existsSync(file));
  await read("normal");
  if (out.arsivVar) {
    copyFileSync(file, `${file}.dka-yedek`);
    writeFileSync(file, Buffer.alloc(8192, 7));
    await read("bozuk");
    renameSync(file, `${file}.dka-yok`);
    await read("yok");
    copyFileSync(`${file}.dka-yedek`, file);
    await read("geri");
  }
  out.mutabakat = ((await api.get("/api/workspace/ledger/integrity")).data?.checks || []).filter(check => check.ok === false).map(check => check.code);
} catch (error) {
  out.hata = String(error?.stack || error).slice(0, 1500);
} finally {
  for (const s of sides) await s.server.app.close().catch(() => {});
  for (const s of sides) if (s.server.root) removeTestDir(s.server.root);
}
console.log(JSON.stringify(out, null, 1));
