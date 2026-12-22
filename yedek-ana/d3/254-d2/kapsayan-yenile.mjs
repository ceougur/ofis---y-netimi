// 2.5.4 D2 hazırlık (ana oturum, 22.12.2026) — SORU: Devri Yenile oturumunda, taksitsiz faturanın iadesi Mevcut Borç kartının bir taksitini SİLERSE Bitir'den sonra yeni yılda o taksit kalıyor mu?
// Kâhin: aynı iade devirden ÖNCE girilmiş ikinci kurulumun kendi devri. DEPO=<ağaç> node kapsayan-yenile.mjs [iade adedi…]
import path from "node:path";
import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const DEPO = process.env.DEPO;
const im = p => import(pathToFileURL(path.join(DEPO, p)).href);
const { NOW, at, boot, takas } = await im("test/fixtures/devir-d4b2-ortak.mjs");
const { liveOf, must } = await im("test/fixtures/devir-d4c1-ortak.mjs");
const { bitir, oturum, read, yenileBaslat } = await im("test/fixtures/d4c2-yenile-ortak.mjs");
const { removeTestDir } = await im("test/helpers.mjs");
const acik = [];
const ac = async () => {
  const side = await boot({ now: NOW }); acik.push(side);
  side.company = (await must("002", side.api.post("/api/companies", { name: "Sirket" }))).company.id;
  return side;
};
async function veri(s) {
  const post = (l, u, b) => must(l, s.api.post(at(u, s.company), b));
  await post("kasa", "/api/workspace/cash/opening", { amount: "50000", date: "2026-01-01" });
  s.c = (await post("cari", "/api/workspace/accounts", { name: "Müşteri A", type: "customer" })).id;
  s.f = (await post("fatura", "/api/workspace/invoices", { kind: "sale", accountId: s.c, issueDate: "2026-12-10", lines: [{ name: "Hizmet", qty: 10, unitPrice: 100, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2026-12-10" } })).id;
  s.fs = (await must("fatura", s.api.get(at(`/api/workspace/invoices/${s.f}`, s.company)))).lines[0].id;
  const k = await post("kart", "/api/workspace/plans", { accountId: s.c, name: "Mevcut Borç", total: "1000", registeredOn: "2026-12-11", mode: "auto", count: 4, firstDue: "2027-01-02", coversBalance: true });
  s.plan = k.id;
}
const iade = (s, adet, job) => must("iade", s.api.post(job ? oturum("/api/workspace/invoices", s.company, job) : at("/api/workspace/invoices", s.company), { kind: "sale_return", originalId: s.f, issueDate: "2026-12-20", lines: [{ originLineId: s.fs, qty: adet }], payment: {}, force: true, cashForce: true }));
async function oku(s, ad) {
  const dosya = liveOf(s, s.company);
  const p = read(dosya, "SELECT ROUND(total,2) AS total, status, covers_balance AS kapsar FROM plans WHERE id = ?", s.plan)[0];
  const t = read(dosya, "SELECT due_date AS vade, ROUND(amount,2) AS tutar FROM plan_items WHERE plan_id = ? ORDER BY due_date, seq", s.plan);
  const api = (await must("kart", s.api.get(at(`/api/workspace/plans/${s.plan}`, s.company))));
  const cari = (await must("cari kartı", s.api.get(at(`/api/workspace/accounts/${s.c}`, s.company)))).totals;
  const mut = await s.api.get(at("/api/workspace/ledger/integrity", s.company));
  console.log(`  ${ad}: kart toplam ${p?.total} (${p?.status}); taksitler ${t.map(x => `${x.vade}=${x.tutar}`).join(" ")} (toplam ${t.reduce((a, x) => a + x.tutar, 0)})`);
  console.log(`     ekran: Toplam ${api.totals.total} / Tahsil ${api.totals.paid} / Kalan ${api.totals.remaining}; satırlar ${api.items.map(i => `${i.dueDate}:${i.amount}→${i.remaining}`).join(" ")}`);
  console.log(`     cari: bakiye ${cari.balance}, gecikmiş borç ${cari.overdueDebt}, eski tarih ${cari.overdueSince || "-"}; mutabakat ${mut.status} hata ${(mut.data?.errors || mut.data?.issues || []).length ?? "?"} uyarı ${(mut.data?.warnings || []).length ?? "?"}`);
  return JSON.stringify({ p, t, k: api.totals.remaining, satir: api.items.map(i => [i.dueDate, i.amount, i.remaining]), g: cari.overdueDebt, b: cari.balance });
}
console.log("DEPO", DEPO, "saat", NOW, "TZ", process.env.TZ);
for (const adet of (process.argv.slice(2).length ? process.argv.slice(2) : ["3"]).map(Number)) {
  console.log(`== iade ${adet * 100} TL (fatura 1.000, kart 4 × 250)`);
  const kah = await ac(), otu = await ac();
  await veri(kah); await veri(otu);
  await iade(kah, adet, null);
  const t1 = await takas(kah.api, { company: kah.company }); console.log("  kâhin devir", t1.job.state);
  const t2 = await takas(otu.api, { company: otu.company }); console.log("  oturum tarafı ilk devir", t2.job.state);
  const job = await yenileBaslat(otu.api, otu.company);
  await iade(otu, adet, job);
  const b = await bitir(otu.api, job);
  console.log("  Bitir:", b.state, b.nedenler ? JSON.stringify(b.nedenler).slice(0, 400) : "");
  const k = await oku(kah, "KÂHİN (iade devirden önce)"), o = await oku(otu, "OTURUM (Devri Yenile)");
  console.log(k === o ? "  SONUÇ: AYNI" : "  SONUÇ: FARKLI");
}
for (const s of acik) { await s.server.app.close().catch(() => {}); removeTestDir(s.server.root); }
