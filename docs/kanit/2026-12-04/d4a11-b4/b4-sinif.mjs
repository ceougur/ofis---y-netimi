// D4a TUR 11 İş 0 (a) / İş 1 — B4 SINIF DENEMESİ: devirsiz şirket (sınıf başına bir cari) → programın kendi devri (devirliKur: ön izleme + kuru koşu + takas) iki seçenekte →
// Alacak Yaşlandırma satırları devirsiz ↔ devirli + devrin yazdığı cari satırları (veri tabanından).
// Kullanım: node b4-sinif.mjs <kod kökü>
import path from "node:path";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const [root] = process.argv.slice(2);
const imp = rel => import(pathToFileURL(path.join(root, rel)).href);
const { boot, must } = await imp("test/banka-210-ortak.mjs");
const { devirliKur } = await imp("test/fixtures/devir-d4a-yeni-yil.mjs");
const K = "2026-12-31";
const NOW = { time: "2027-01-05T10:00:00+03:00", fixed: true };
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const log = (...a) => console.log(...a);

const devirsiz = await boot({ now: NOW });
const api = devirsiz.api;
const clock = devirsiz.server.clock;
await api.post("/api/workspace/bank/setup/dismiss", {});
clock.set("2026-08-01T10:00:00+03:00");
const acc = async (name, extra = {}) => (await must(name, api.post("/api/workspace/accounts", { name, type: "customer", ...extra }))).id;
const sale = (accountId, issueDate, amount, dueDate) => must(`fatura ${issueDate}`, api.post("/api/workspace/invoices", { kind: "sale", accountId, issueDate, lines: [{ name: "Hizmet", qty: 1, unitPrice: amount, discountRate: 0, vatRate: 0 }], payment: { ...pay, dueDate }, force: true }));
const tahsil = (accountId, amount, date) => must(`tahsilat ${date}`, api.post(`/api/workspace/accounts/${accountId}/entries`, { kind: "in", amount: String(amount), date, note: "Tahsilat", method: "cash", cashForce: true, similarOk: true }));
const borcYaz = (accountId, amount, date, dueDate = "") => must(`borç yaz ${date}`, api.post(`/api/workspace/accounts/${accountId}/entries`, { kind: "debt", amount: String(amount), date, note: "Borç Dekontu", ...(dueDate ? { dueDate } : {}), similarOk: true }));
const ids = {};
await must("kasa açılışı", api.post("/api/workspace/cash/opening", { amount: "90000", date: "2026-01-01" }));
ids.tam = await acc("S1 Tam Açık Fatura");
ids.kismi = await acc("S2 Kısmen Ödenmiş Fatura");
ids.iki = await acc("S3 İki Açık Fatura");
ids.acilis = await acc("S4 Açılış Borcu", { openingBalance: "2500", registeredOn: "2026-08-01" });
ids.dekont = await acc("S5 Borç Dekontu Vadeli");
ids.alacakli = await acc("S6 Alacaklı Cari");
ids.kart = await acc("S7 Kartlı Cari");
ids.evrak = await acc("S8 Evraklı Cari");
ids.karma = await acc("S9 Fatura ve Dekont");
clock.set("2026-12-30T10:00:00+03:00");
// Fatura numarası tarih sırasıyla (chronology) — faturalar belge tarihine göre sırayla.
await sale(ids.iki, "2026-09-01", 2000, "2026-10-15");
await sale(ids.tam, "2026-10-20", 3000, "2026-11-30");
await sale(ids.karma, "2026-11-01", 2000, "2026-11-25");
await sale(ids.kismi, "2026-11-10", 10000, "2026-11-30");
await sale(ids.iki, "2026-12-01", 1500, "2027-01-20");
await sale(ids.evrak, "2026-12-01", 1200, "2026-12-10");
await tahsil(ids.kismi, 4000, "2026-12-20");
await tahsil(ids.acilis, 500, "2026-11-15");
await borcYaz(ids.dekont, 1800, "2026-10-01");
await borcYaz(ids.dekont, 700, "2026-12-28", "2027-02-10");
await tahsil(ids.dekont, 300, "2026-12-29");
await must("alacak yaz", api.post(`/api/workspace/accounts/${ids.alacakli}/entries`, { kind: "credit", amount: "1000", date: "2026-11-05", note: "Alacak Dekontu", similarOk: true }));
ids.plan = (await must("kart", api.post("/api/workspace/plans", { name: "S7 Kartlı Cari", registeredOn: "2026-09-01", total: "6000", accountId: ids.kart, mode: "auto", count: "6", firstDue: "2026-10-01" }))).id;
await must("kart tahsilat 1", api.post(`/api/workspace/plans/${ids.plan}/entries`, { kind: "in", amount: "1000", date: "2026-10-01", method: "cash", cashForce: true }));
await must("çek", api.post("/api/workspace/cheques", { direction: "in", instrument: "cheque", serialNo: "B4-1", bank: "Akbank", accountId: ids.evrak, amount: "800", issueDate: "2026-12-05", dueDate: "2027-03-04" }));
await borcYaz(ids.karma, 900, "2026-12-15");
await tahsil(ids.karma, 600, "2026-12-27");
clock.set(NOW.time);
await tahsil(ids.kismi, 1000, "2027-01-02");
await tahsil(ids.dekont, 100, "2027-01-03");

const names = Object.fromEntries(Object.entries(ids).filter(([k]) => k !== "plan").map(([k, v]) => [v, k]));
const aging = async side => {
  const r = await must("alacak-yaslandirma", side.api.get("/api/workspace/report-center/alacak-yaslandirma"));
  return { header: r.columns?.map(c => c.label || c[1] || c) || r.header, rows: Object.fromEntries((r.rows || []).map(row => [row[0], row])), summary: r.summary };
};
const base = await aging(devirsiz);
log(`sütunlar: ${JSON.stringify(base.header)}`);
let diff = 0;
for (const option of ["borc-alacak", "sadece-bakiye"]) {
  const devirli = await devirliKur(devirsiz, { K, option, now: NOW });
  const got = await aging(devirli);
  log(`== ${option}`);
  for (const name of new Set([...Object.keys(base.rows), ...Object.keys(got.rows)])) {
    const a = base.rows[name] || null;
    const b = got.rows[name] || null;
    const strip = row => (row ? row.filter((_, i) => i !== 7) : null);
    const same = JSON.stringify(strip(a)) === JSON.stringify(strip(b));
    if (!same) diff += 1;
    log(`  ${same ? "AYNI " : "FARK "} ${name}\n     devirsiz ${JSON.stringify(a)}\n     devirli  ${JSON.stringify(b)}`);
  }
  log(`  özet devirsiz ${JSON.stringify(base.summary)}\n  özet devirli  ${JSON.stringify(got.summary)}`);
  const rows = devirli.store.all("SELECT e.account_id AS a, e.id, e.kind, e.amount, e.date, e.due_date AS due, e.devir_role AS role, e.note FROM account_entries e WHERE e.devir_run <> '' ORDER BY e.account_id, e.rowid");
  for (const row of rows) log(`     satır ${names[row.a] || row.a} · ${row.id.replace(/^devir-2026-/, "")} · ${row.kind} ${row.amount} · tarih ${row.date} · vade ${row.due || "-"} · rol ${row.role || "-"} · ${row.note}`);
  const bal = await must("cari listesi", devirli.api.get("/api/workspace/accounts"));
  const balD = await must("cari listesi", devirsiz.api.get("/api/workspace/accounts"));
  const b1 = Object.fromEntries(bal.accounts.map(a => [a.name, a.balance]));
  const b0 = Object.fromEntries(balD.accounts.map(a => [a.name, a.balance]));
  log(`  bakiyeler devirli = devirsiz: ${JSON.stringify(b1) === JSON.stringify(b0)} ${JSON.stringify(b1)}`);
  await devirli.server.close();
}
await devirsiz.server.close();
log(`# sınıf farkı ${diff}`);
process.exit(0);
