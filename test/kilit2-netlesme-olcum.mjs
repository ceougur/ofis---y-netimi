// 2.5.1 KİLİT PAKETİ TUR 2 — İŞ 4 ÖLÇÜMÜ (CI dışı; test dosyası DEĞİL): BM (e) "satış ↔ ödenecek yönü netleşme asimetrisi" — tur 1 (437bec07, mutant M12) ödenecek yönünde NET görünümün karar (5)
// netleşmesini (iki yükümlülük kaleminin NET'te birbirini kapatması) kilit sınırında "bağsız kapanış" SAYMIYOR; satış yönünde (v2.5.0'dan beri) SAYIYOR. Kod değiştirmeden iki yön × tam / kısmi
// netleşme × kilitli ölçülür: tek borç sırası (NET ve fatura durumu), devir planı (K) ve devirli ↔ devirsiz (test/fixtures/devir-d3-esdeger.mjs). Veri programın KENDİ API'sinden.
//   SATIŞ yönü (müşteri, aynı zamanda tedarikçi): 01.11 satış F1 300 (vadesiz) · 05.11 alış A1 300 (tam) ya da 200 (kısmi) · 10.11 satış F2 200 (vade 10.11) · kilit K (05.01) · 06.01 tahsilat 100 F1'e BAĞLI.
//   ÖDENECEK yönü (aynası): 01.11 alış A1 300 · 05.11 satış F1 300 / 200 · 10.11 alış A2 200 (vade 10.11) · kilit K · 06.01 Ödeme 100 A1'e BAĞLI.
// Kullanım: node test/kilit2-netlesme-olcum.mjs <kök>   (çıktı: satır başına bir JSON)
import path from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = path.resolve(process.argv[2] || ".");
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
const { boot, must } = await imp("test/banka-210-ortak.mjs");
const { buildObligations } = await imp("server/lib/obligation-queue.mjs");
const { createObligationInput } = await imp("server/lib/obligation-input.mjs");
const eqModule = await imp("test/fixtures/devir-d3-esdeger.mjs").catch(() => null);
const K = "2026-12-31";
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const L = (name, price) => ({ name, qty: 1, unitPrice: price, discountRate: 0, vatRate: 0 });
const DAY = "2027-01-10";

async function waitPreview(api, body) {
  const started = await must("ön izleme", api.post("/api/admin/devir/preview", body));
  for (let i = 0; i < 1200; i += 1) {
    const job = await must("ön izleme durumu", api.get(`/api/admin/devir/preview/${started.id}`));
    if (job.state !== "running") return job;
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  throw new Error("ön izleme bitmedi");
}

const ctx = await boot({ now: { time: "2026-11-01T10:00:00+03:00", fixed: true } });
const api = ctx.api;
const clock = iso => ctx.server.clock.set(iso);
try {
  const cases = [["satis-tam", "customer", 300], ["satis-kismi", "customer", 200], ["odenecek-tam", "supplier", 300], ["odenecek-kismi", "supplier", 200]];
  const ids = {};
  for (const [name, type] of cases) ids[name] = { party: (await must(name, api.post("/api/workspace/accounts", { name: `Netleşme ${name}`, type }))).id };
  let n = 0;
  const doc = async (label, kind, party, date, amount, dueDate) =>
    (await must(label, api.post("/api/workspace/invoices", { kind, accountId: party, ...(kind === "purchase" ? { number: `AL-N${(n += 1)}` } : {}), issueDate: date, lines: [L("Kalem", amount)], payment: dueDate ? { ...pay, dueDate } : pay, force: true }))).id;
  // Belge numarası ile tarih sırası uyuşmalı: tarih sırasıyla (bütün senaryolar).
  const sides = type => (type === "customer" ? ["sale", "purchase"] : ["purchase", "sale"]);
  clock("2026-11-01T10:00:00+03:00");
  for (const [name, type] of cases) ids[name].d1 = await doc(`${name} 1`, sides(type)[0], ids[name].party, "2026-11-01", 300);
  clock("2026-11-05T10:00:00+03:00");
  for (const [name, type, counter] of cases) ids[name].x1 = await doc(`${name} karşı`, sides(type)[1], ids[name].party, "2026-11-05", counter);
  clock("2026-11-10T10:00:00+03:00");
  for (const [name, type] of cases) ids[name].d2 = await doc(`${name} 2`, sides(type)[0], ids[name].party, "2026-11-10", 200, "2026-11-10");
  clock("2027-01-05T10:00:00+03:00");
  await must("kilit", api.put("/api/admin/period-lock", { lockedUntil: K }));
  await ctx.app.ledger.snapshots.runPending?.();
  clock("2027-01-06T12:00:00+03:00");
  for (const [name, type] of cases) ids[name].bag = (await must(`${name} bağ`, api.post(`/api/workspace/accounts/${ids[name].party}/entries`, { kind: type === "customer" ? "in" : "out", amount: "100", date: "2027-01-06", note: "Bağlı", invoiceId: ids[name].d1 }))).entryId;
  clock("2027-01-10T12:00:00+03:00");
  const job = await waitPreview(api, { company: "sirket-001", cutoff: K, option: "borc-alacak" });
  const eq = eqModule ? eqModule.createEquivalence(ctx.store) : null;
  for (const [name] of cases) {
    const c = ids[name];
    const label = id => Object.entries(c).find(([, v]) => v === id)?.[0] || id;
    const r = buildObligations(createObligationInput({ store: ctx.store }).accountInput(c.party, DAY));
    const net = r.items.filter(item => item.remaining > 0.005).map(item => [item.invoiceId ? label(item.invoiceId) : item.kind, item.side, item.vade, Math.round(item.remaining * 100)]);
    const state = Object.fromEntries(["d1", "x1", "d2"].map(key => [key, Math.round((r.invoices.get(c[key])?.open || 0) * 100)]));
    const closers = (r.invoices.get(c.d1)?.closers || []).map(row => [row.mode, Math.round(row.amount * 100)]);
    const row = job.result?.plan?.newYear?.cariler?.find(item => item.cari === c.party);
    let devir = null;
    if (eq && row) {
      const out = eq.compare(c.party, row, K, [DAY], { redirect: true })[0];
      devir = { devirli: out.devirli, devirsiz: out.devirsiz, kalemDevirli: out.kalemDevirli, kalemDevirsiz: out.kalemDevirsiz, esit: out.devirli === out.devirsiz && JSON.stringify(out.kalemDevirli) === JSON.stringify(out.kalemDevirsiz) };
    }
    console.log(JSON.stringify({ senaryo: name, net, gecikmis: Math.round(r.overdue(DAY).amount * 100), faturaDurumu: state, d1Kapatanlar: closers, planKalemleri: (row?.satirlar || []).filter(s => s.tur === "acik-kalem").map(s => [s.kalemSinifi, s.tutarMinor, s.vade]), devir }));
  }
} finally {
  await ctx.server.close();
}
