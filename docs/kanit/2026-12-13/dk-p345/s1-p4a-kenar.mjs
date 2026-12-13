// DAR KONTROL P4a+P3b+P5 — s1: P4a kenarları (NE ARA b + a 'K sonrası şüpheliden tahsilat' + P4a-b Nakit Akış). ROOT=<kod kopyası>.
// Veri programın API'sinden; saat sahte 05.01.2027; devirli dosya programın kendi takaslı devriyle (devirliKur).
import path from "node:path";
import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const ROOT = path.resolve(process.env.ROOT || ".");
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
await imp("test/fixtures/surec-saati-sabah.mjs");
const { boot, must } = await imp("test/banka-210-ortak.mjs");
const { K, NOW } = await imp("test/fixtures/devir-d4b1-ortak.mjs");
const { devirliKur } = await imp("test/fixtures/devir-d4a-yeni-yil.mjs");
const { hesapMizani } = await imp("test/fixtures/devir-d4a9-ortak.mjs");
const open = { cash: [], cheques: [], endorse: [], rest: "open" };
const hizmet = (p, q = 1) => [{ name: "Hizmet", qty: q, unitPrice: p, discountRate: 0, vatRate: 0 }];
const AD = { E1: "Çok Kayıtlı Şüpheli", E2: "Kartlı Şüpheli", E3: "Karşılıklı Şüpheli", E4: "Sonradan Tahsilat", E5: "Kısmi İade Tedarikçi" };
async function veri(api) {
  const ids = {};
  await must("kasa", api.post("/api/workspace/cash/opening", { amount: "20000", date: "2026-01-01" }));
  for (const [k, ad] of Object.entries(AD)) ids[k] = (await must(ad, api.post("/api/workspace/accounts", { name: ad, type: k === "E5" ? "supplier" : "customer", registeredOn: "2026-01-01" }))).id;
  const inv = (label, body) => must(label, api.post("/api/workspace/invoices", { payment: open, force: true, cashForce: true, ...body }));
  const sat = (k, d, a, due = d) => inv(`${k} satış ${d}`, { kind: "sale", accountId: ids[k], issueDate: d, lines: hizmet(a), payment: { ...open, dueDate: due } });
  // tarih sırasıyla
  await sat("E1", "2026-06-15", 1000);
  await sat("E3", "2026-07-20", 1000);
  const plan = await must("E2 kart", api.post("/api/workspace/plans", { accountId: ids.E2, name: AD.E2, total: "3.000", mode: "auto", count: 3, firstDue: "2026-08-15", registeredOn: "2026-08-01" }));
  await sat("E4", "2026-08-20", 1000);
  await sat("E1", "2026-09-15", 1000);
  await must("E1 şüpheli A", api.post(`/api/workspace/accounts/${ids.E1}/doubtful`, { amount: "800", date: "2026-10-01", reason: "lawsuit", note: "Dava A" }));
  await sat("E3", "2026-10-20", 1000);
  await must("E2 Borç Yaz", api.post(`/api/workspace/accounts/${ids.E2}/entries`, { kind: "debt", amount: "500", date: "2026-11-01", note: "Borç Dekontu", similarOk: true }));
  await sat("E4", "2026-11-01", 1000, "2026-11-20");
  const a5 = await inv("E5 alış", { kind: "purchase", accountId: ids.E5, number: "AL-DK-5", issueDate: "2026-11-01", lines: hizmet(100, 10) });
  await sat("E1", "2026-11-15", 1000);
  await must("E5 ödeme", api.post(`/api/workspace/accounts/${ids.E5}/entries`, { kind: "out", amount: "900", date: "2026-11-20", method: "cash", cashForce: true }));
  const e3 = await must("E3 şüpheli", api.post(`/api/workspace/accounts/${ids.E3}/doubtful`, { amount: "1500", date: "2026-12-05", reason: "lawsuit", note: "Dava" }));
  await must("E1 şüpheli B", api.post(`/api/workspace/accounts/${ids.E1}/doubtful`, { amount: "900", date: "2026-12-10", reason: "lawsuit", note: "Dava B" }));
  await must("E2 şüpheli", api.post(`/api/workspace/accounts/${ids.E2}/doubtful`, { amount: "2000", date: "2026-12-10", reason: "lawsuit", note: "Dava" }));
  await must("E4 şüpheli", api.post(`/api/workspace/accounts/${ids.E4}/doubtful`, { amount: "1500", date: "2026-12-10", reason: "lawsuit", note: "Dava" }));
  const recId = e3.id || e3.record?.id || (await must("E3 kayıtlar", api.get(`/api/workspace/accounts/${ids.E3}/doubtful`))).records?.[0]?.id;
  await must("E3 karşılık", api.post(`/api/workspace/accounts/${ids.E3}/doubtful/${recId}/provision`, { amount: "600", date: "2026-12-15" }));
  const line0 = (await must("E5 oku", api.get(`/api/workspace/invoices/${a5.id}`))).lines[0].id;
  await inv("E5 iade", { kind: "purchase_return", accountId: ids.E5, originalId: a5.id, issueDate: "2026-12-16", lines: [{ originLineId: line0, qty: 2 }] });
  ids.plan = plan.id || plan.plan?.id;
  return ids;
}
async function oku(side) {
  const ay = await must("Alacak Yaşlandırma", side.api.get("/api/workspace/report-center/alacak-yaslandirma"));
  const out = {};
  for (const [k, ad] of Object.entries(AD)) {
    const row = ay.rows.find(r => r[0] === ad);
    out[k] = row ? ay.headers.slice(1).map((h, i) => `${h}=${row[i + 1]}`).filter(t => !t.endsWith("=")).join(" | ") : "(satır yok)";
  }
  return { out, ozet: ay.summary };
}
const mizan = async side => {
  const rows = (await hesapMizani(side.api, "2027-01-01", "2027-12-31")).rows;
  return Object.fromEntries(["120", "128", "129"].map(c => [c, rows[c]?.balance ?? null]));
};
const nakit = async side => {
  const d = await must("Nakit Akış", side.api.get("/api/workspace/overview/nakit-akisi"));
  const pick = rows => rows.filter(r => Object.values(AD).includes(r.party)).map(r => `${r.date} ${r.direction} ${r.amount} ${r.party} ${r.source}`);
  return { rows: pick(d.rows || []), overdue: pick(d.overdue || []), opening: d.opening, closing: d.closing, rowTotal: d.rowTotal };
};
const log = (t, v) => console.log(`# ${t} ${JSON.stringify(v)}`);
const devirsiz = await boot({ now: NOW });
const ids = await veri(devirsiz.api);
const devirli = await devirliKur(devirsiz, { K, now: NOW });
await must("kilit K", devirsiz.api.put("/api/admin/period-lock", { lockedUntil: K, force: true }));
const parca = devirli.store.all("SELECT account_id AS a, id, amount, due_date AS vade, note FROM account_entries WHERE id LIKE 'devir-%-supheli-%' ORDER BY id");
const adOf = id => Object.entries(ids).find(([, v]) => v === id)?.[0] || id;
log("PARCALAR", parca.map(r => [adOf(r.a), r.id.replace(/^devir-\d{4}-supheli-[^:]+/, ""), r.amount, r.vade, r.note]));
for (const [t, s] of [["DEVIRSIZ", devirsiz], ["DEVIRLI", devirli]]) {
  const o = await oku(s);
  for (const k of Object.keys(AD)) log(`${t} ${k}`, o.out[k]);
  log(`${t} OZET`, o.ozet);
  log(`${t} MIZAN`, await mizan(s));
}
log("NAKIT DEVIRSIZ", await nakit(devirsiz));
log("NAKIT DEVIRLI", await nakit(devirli));
// K sonrası: E4'e bağsız tahsilat 1.200 (ilk parçayı aşar), E1'e 500.
for (const s of [devirsiz, devirli]) {
  await must("E4 tahsilat", s.api.post(`/api/workspace/accounts/${ids.E4}/entries`, { kind: "in", amount: "1200", date: "2027-01-03", method: "cash", cashForce: true }));
  await must("E1 tahsilat", s.api.post(`/api/workspace/accounts/${ids.E1}/entries`, { kind: "in", amount: "500", date: "2027-01-04", method: "cash", cashForce: true }));
}
for (const [t, s] of [["SONRA DEVIRSIZ", devirsiz], ["SONRA DEVIRLI", devirli]]) {
  const o = await oku(s);
  for (const k of ["E1", "E4"]) log(`${t} ${k}`, o.out[k]);
  log(`${t} OZET`, o.ozet);
  const sup = await must("şüpheli", s.api.get(`/api/workspace/accounts/${ids.E4}`));
  log(`${t} E4 kart`, { bakiye: sup.totals?.balance ?? sup.balance, gecikmis: sup.totals?.overdueDebt });
}
await devirsiz.server.close?.();
await devirli.server.close?.();
process.exit(0);
