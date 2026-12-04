// DK-D4a2345 E2 — DEVİRLİ DOSYA: programın KENDİ takaslı devriyle (API) kurulan yeni yıl ↔ aynı senaryonun devirsiz dosyası. Ölçülenler:
//  (c) devirli dosyada işlemi reddeden iletiler (cari türü, evrak kartı notu, kart kapama / carisi / silme, cari sil), (d) geçen yılın dönemi seçilince raporlar,
//  (e) yeni yıl mizanında hesap hesap borç / alacak / bakiye (devirli ↔ devirsiz), (b) kapı yolu ve taban sapması.
// Kullanım: node e2-devirli.mjs <kod kökü> <çıktı klasörü>
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const [root, out] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const imp = rel => import(pathToFileURL(path.join(root, rel)).href);
const { boot, must } = await imp("test/banka-210-ortak.mjs");
const { NOW } = await imp("test/fixtures/devir-d4b1-ortak.mjs");
const { restart, startTakas, waitJob } = await imp("test/fixtures/devir-d4b2-ortak.mjs");
const log = (...a) => console.log(...a);
const save = (name, data) => writeFileSync(path.join(out, `${name}.json`), JSON.stringify(data, null, 1));
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };

async function build(side) {
  const api = side.api;
  const clock = side.server.clock;
  await api.post("/api/workspace/bank/setup/dismiss", {});
  clock.set("2026-09-15T10:00:00+03:00");
  const ids = {};
  for (const [key, name, type] of [["a", "Uzman Müşteri", "customer"], ["b", "Kartlı Müşteri", "customer"], ["t", "Tedarikçi Te", "supplier"], ["e", "Evrak Müşteri", "customer"], ["k", "Kapalı Kart Müşteri", "customer"]]) ids[key] = (await must(key, api.post("/api/workspace/accounts", { name, type }))).id;
  await must("kasa açılışı", api.post("/api/workspace/cash/opening", { amount: "50000", date: "2026-01-01" }));
  ids.plan = (await must("kart", api.post("/api/workspace/plans", { name: "Kartlı Müşteri", registeredOn: "2026-09-01", total: "6000", accountId: ids.b, mode: "auto", count: "6", firstDue: "2026-10-01" }))).id;
  ids.plan2 = (await must("kart2", api.post("/api/workspace/plans", { name: "Kapalı Kart Müşteri", registeredOn: "2026-09-01", total: "900", accountId: ids.k, mode: "auto", count: "3", firstDue: "2026-10-01" }))).id;
  clock.set("2026-12-28T10:00:00+03:00");
  await must("kart tahsilat 1", api.post(`/api/workspace/plans/${ids.plan}/entries`, { kind: "in", amount: "1000", date: "2026-10-01", method: "cash", cashForce: true }));
  await must("kart tahsilat 2", api.post(`/api/workspace/plans/${ids.plan}/entries`, { kind: "in", amount: "1000", date: "2026-11-01", method: "cash", cashForce: true }));
  await must("kart2 tahsilat", api.post(`/api/workspace/plans/${ids.plan2}/entries`, { kind: "in", amount: "900", date: "2026-11-01", method: "cash", cashForce: true }));
  ids.fa = (await must("Aralık faturası", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.a, issueDate: "2026-11-10", lines: [{ name: "Hizmet", qty: 1, unitPrice: 10000, discountRate: 0, vatRate: 0 }], payment: { ...pay, dueDate: "2026-11-30" }, force: true }))).id;
  await must("Aralık tahsilatı", api.post(`/api/workspace/accounts/${ids.a}/entries`, { kind: "in", amount: "4000", date: "2026-12-20", note: "Aralık tahsilatı", method: "cash", cashForce: true, similarOk: true }));
  ids.fe = (await must("KDV'li satış", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.e, issueDate: "2026-12-12", lines: [{ name: "Ürün", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 20 }], payment: { ...pay, dueDate: "2027-01-15" }, force: true }))).id;
  ids.ft = (await must("KDV'li alış", api.post("/api/workspace/invoices", { kind: "purchase", accountId: ids.t, number: "AL-1", issueDate: "2026-12-15", lines: [{ name: "Malzeme", qty: 1, unitPrice: 5000, discountRate: 0, vatRate: 20 }], payment: { ...pay, dueDate: "2027-01-20" }, force: true }))).id;
  ids.chq = (await must("çek", api.post("/api/workspace/cheques", { direction: "in", instrument: "cheque", serialNo: "DK-1", bank: "Akbank", accountId: ids.e, amount: "1200", issueDate: "2026-12-05", dueDate: "2027-01-04" }))).id;
  ids.chq2 = (await must("çek2", api.post("/api/workspace/cheques", { direction: "in", instrument: "cheque", serialNo: "DK-2", bank: "Akbank", accountId: ids.e, amount: "800", issueDate: "2026-12-06", dueDate: "2027-03-04" }))).id;
  clock.set("2026-12-31T10:00:00+03:00");
  await must("K günü gider", api.post("/api/workspace/cash", { kind: "out", amount: "25", date: "2026-12-31", description: "K günü gideri" }));
  clock.set(NOW.time);
  await must("Ocak tahsilatı", api.post(`/api/workspace/accounts/${ids.a}/entries`, { kind: "in", amount: "1000", date: "2027-01-02", note: "Ocak tahsilatı", method: "cash", cashForce: true, similarOk: true }));
  await must("kart Ocak", api.post(`/api/workspace/plans/${ids.plan}/entries`, { kind: "in", amount: "1000", date: "2027-01-03", method: "cash", cashForce: true }));
  await must("çek tahsil (Ocak)", api.post(`/api/workspace/cheques/${ids.chq}/actions`, { action: "collect", date: "2027-01-04", method: "cash", cashForce: true }));
  await must("Aralık KDV mahsubu (ana oturum eki — TUR 8 S-D4A2-1 = A durdurmasın)", api.post("/api/workspace/tax/vat-offset", { month: "2026-12" }));
  return ids;
}

const devirsiz = await boot({ now: NOW });
const idsD = await build(devirsiz);
for (const option of ["borc-alacak", "sadece-bakiye"]) {
  const kaynak = await boot({ now: NOW });
  const ids = await build(kaynak);
  const { started } = await startTakas(kaynak.api, { option });
  const job = await waitJob(kaynak.api, started.data.id);
  const devirli = await restart(kaynak);
  const api = devirli.api;
  const r = await api.get("/api/workspace/report-center/alacak-yaslandirma");
  const rD = await devirsiz.api.get("/api/workspace/report-center/alacak-yaslandirma");
  const pick = d => (d?.rows || []).map(row => [row[0], row[2], row[3], row[4], row[7], row[10]]);
  log(`${option} takas ${job.state}`);
  log(`  devirli  yaşlandırma [cari, gelmemiş, 1–30, 31–60, faturasız, toplam]: ${JSON.stringify(pick(r.data))}`);
  log(`  devirsiz yaşlandırma: ${JSON.stringify(pick(rD.data))}`);
  const ac = await api.get("/api/workspace/report-center/acik-faturalar");
  log(`  Açık Faturalar devirli özet: ${JSON.stringify(ac.data?.summary)}`);
  log(`  devir satırları: ${JSON.stringify(devirli.server.app.store.all("SELECT a.name, e.kind, e.amount, e.due_date AS due FROM account_entries e JOIN accounts a ON a.id = e.account_id WHERE e.devir_run <> '' AND a.name = 'Uzman Müşteri'"))}`);
  await devirli.server.close();
}
await devirsiz.server.close();
log("bitti");
