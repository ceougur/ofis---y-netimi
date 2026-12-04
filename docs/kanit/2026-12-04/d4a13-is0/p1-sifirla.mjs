// dk-a611 sonda 1: devirli dosyada Şirket Verisini Sıfırla — göç 60 (payment_openings) ve 63 (vat_invoice_openings) satırları kalıyor mu?
// Kullanım: ROOT=<kod ağacı> node p1-sifirla.mjs <kip: movements|all>
const ROOT = process.env.ROOT;
const mode = process.argv[2] || "movements";
const imp = p => import(`${ROOT}/test/${p}`);
const { boot, must } = await imp("banka-210-ortak.mjs");
const { applyDry, NOW } = await imp("fixtures/devir-d4b1-ortak.mjs");
const { restart, startTakas, waitJob } = await imp("fixtures/devir-d4b2-ortak.mjs");
const { ADMIN_PASSWORD } = await imp("helpers.mjs");

async function build(side) {
  const api = side.api;
  const clock = side.server.clock;
  clock.set("2026-11-10T10:00:00+03:00");
  await api.post("/api/workspace/bank/setup/dismiss", {});
  await must("KT-1", api.post("/api/workspace/cases/KT-1/payments", { amount: "1000", date: "2026-11-10", method: "cash", note: "Kasım", caseTitle: "Kayıt Bir" }));
  clock.set("2026-12-01T10:00:00+03:00");
  const c = (await must("müşteri", api.post("/api/workspace/accounts", { name: "KDV Müşterisi", type: "customer" }))).id;
  const s = (await must("tedarikçi", api.post("/api/workspace/accounts", { name: "KDV Tedarikçisi", type: "supplier" }))).id;
  const line = (unitPrice, vatRate = 20) => ({ name: "Hizmet", qty: 1, unitPrice, discountRate: 0, vatRate });
  const inv = (label, body) => must(label, api.post("/api/workspace/invoices", { payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, ...body }));
  clock.set("2026-12-05T10:00:00+03:00");
  await inv("S-12", { kind: "sale", accountId: c, issueDate: "2026-12-05", lines: [line(1000)] });
  clock.set("2026-12-20T10:00:00+03:00");
  await inv("A-12", { kind: "purchase", accountId: s, number: "A-12", issueDate: "2026-12-20", vatPeriod: "2027-01", lines: [line(300)] });
  clock.set("2026-12-31T18:00:00+03:00");
  await must("Aralık mahsup", api.post("/api/workspace/tax/vat-offset", { month: "2026-12" }));
  clock.set("2027-01-03T10:00:00+03:00");
  await must("KT-1 Ocak", api.post("/api/workspace/cases/KT-1/payments", { amount: "200", date: "2027-01-03", method: "cash", note: "Ocak", caseTitle: "Kayıt Bir" }));
  clock.set(NOW.time);
}
const snap = async (label, side) => {
  const api = side.api;
  const store = side.app.store;
  const cnt = t => (store.get("SELECT 1 AS f FROM sqlite_master WHERE type='table' AND name=?", t) ? store.get(`SELECT COUNT(*) AS n FROM ${t}`).n : "tablo yok");
  const trial = (await must("mizan", api.get("/api/workspace/ledger"))).trial;
  const acc = Object.fromEntries(trial.accounts.filter(r => r.balance !== 0).map(r => [r.code, r.balance]));
  const kdv = await must("KDV Özeti", api.get("/api/workspace/report-center/kdv-ozeti?from=2027-01-01&to=2027-01-31"));
  const integ = await must("Mutabakat", api.get("/api/workspace/ledger/integrity"));
  const yev = await must("yevmiye", api.get("/api/workspace/report-center/yevmiye?from=2027-01-01&to=2027-01-31"));
  console.log(JSON.stringify({
    label,
    satir: { payments: cnt("payments"), invoices: cnt("invoices"), payment_openings: cnt("payment_openings"), vat_invoice_openings: cnt("vat_invoice_openings"), vat_openings: cnt("vat_openings"), archive_refs: cnt("archive_refs") },
    mizanBakiye: acc,
    kdvOcakSatir: kdv.rows.length, kdvOcakIlkSatir: kdv.rows[0] || null, kdvOzet: kdv.summary,
    mutabakat: { ok: integ.ok, kirmizi: integ.checks.filter(x => !x.ok).map(x => x.code) },
    yevmiyeOcakSatir: yev.rows.length, yevmiyeIlk: yev.rows.slice(0, 3),
  }));
};
const reset = async (side, label) => {
  const r = await side.api.post("/api/companies/sirket-001/reset", { mode, confirm: "001", password: ADMIN_PASSWORD });
  console.log(JSON.stringify({ label, resetStatus: r.status, counts: r.data?.counts ? Object.fromEntries(Object.entries(r.data.counts).filter(([, v]) => v)) : r.data }));
};

const devirsiz = await boot({ now: NOW });
await build(devirsiz);
const kaynak = await boot({ now: NOW });
await build(kaynak);
const dry = await applyDry(kaynak.api, { option: "borc-alacak" });
console.log(JSON.stringify({ kuru: dry.job?.state }));
const { started } = await startTakas(kaynak.api);
const job = await waitJob(kaynak.api, started.data.id);
console.log(JSON.stringify({ takas: job.state, neden: job.nedenler?.slice?.(0, 2) }));
const devirli = await restart(kaynak);
await snap("devirsiz-once", devirsiz);
await snap("devirli-once", devirli);
await reset(devirsiz, "devirsiz");
await reset(devirli, "devirli");
await snap("devirsiz-sonra", devirsiz);
await snap("devirli-sonra", devirli);
await devirsiz.server.close();
await devirli.server.close();
process.exit(0);
