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
const kaynak = await boot({ now: NOW });
const ids = await build(kaynak);
const { preview, started } = await startTakas(kaynak.api);
log(`ön izleme ${preview.state} · takas başlatma ${started.status} ${started.status === 200 ? "" : JSON.stringify(started.data).slice(0, 800)}`);
if (started.status !== 200) process.exit(3);
const job = await waitJob(kaynak.api, started.data.id);
log(`takas ${job.state} ${job.state === "done" ? "" : JSON.stringify(job).slice(0, 1500)}`);
save("takas-is", job);
if (job.state !== "done") process.exit(4);
const devirli = await restart(kaynak);
const api = devirli.api;
const apiD = devirsiz.api;
const store = devirli.server.app.store;
log(`devirli user_version ${store.get("PRAGMA user_version").user_version} · devirBase ${devirli.server.app.period.devirBase()} · kilit ${store.setting("ledger.lockedUntil", "")}`);
log(`vat_openings: ${JSON.stringify(store.all("SELECT account, period, minor, date FROM vat_openings"))}`);
log(`archive_refs: ${JSON.stringify(store.all("SELECT src_table, field, year, doc_no FROM archive_refs"))}`);
log(`devir cari satırları: ${JSON.stringify(store.all("SELECT e.id, a.name, e.kind, e.amount, e.date, e.due_date AS due, e.is_opening AS op FROM account_entries e JOIN accounts a ON a.id = e.account_id WHERE e.devir_run <> '' ORDER BY a.name, e.rowid"))}`);
log(`kartlar: ${JSON.stringify(store.all("SELECT p.id, p.name, p.status, p.registered_on AS reg, p.closed_at AS closed, p.total FROM plans p WHERE p.deleted_at IS NULL"))}`);
log(`B/K ≤K satırları: ${JSON.stringify(store.all("SELECT account_id, kind, amount, date, devir_run FROM account_entries WHERE account_id IN (?, ?) AND date <= '2026-12-31'", ids.b, ids.k))}`);
const integ = await must("Mutabakat (devirli)", api.get("/api/workspace/ledger/integrity"));
log(`devirli Mutabakat kırmızı: ${JSON.stringify((integ.checks || []).filter(c => c.ok === false).map(c => [c.code, c.count, c.difference]))}`);
const integD = await must("Mutabakat (devirsiz)", apiD.get("/api/workspace/ledger/integrity"));
log(`devirsiz Mutabakat kırmızı: ${JSON.stringify((integD.checks || []).filter(c => c.ok === false).map(c => [c.code, c.count, c.difference]))}`);
save("devirli-mutabakat", integ);

// ---- (e) yeni yıl mizanı hesap hesap ----
for (const [label, q] of [["2027", "from=2027-01-01&to=2027-12-31"], ["Ocak", "from=2027-01-01&to=2027-01-31"]]) {
  const L = await must(`defter ${label}`, api.get(`/api/workspace/ledger?${q}`));
  const LD = await must(`defter devirsiz ${label}`, apiD.get(`/api/workspace/ledger?${q}`));
  save(`defter-${label}-devirli`, L);
  save(`defter-${label}-devirsiz`, LD);
}
for (const rid of ["hesap-mizani", "alt-hesap-mizani", "mizan", "yevmiye", "kdv-ozeti", "cari-tahsilat", "alacak-yaslandirma", "acik-faturalar", "cari-listesi", "cari-hareketleri", "taksit-tahsilatlari", "kasa-hareketleri", "cek-portfoy"]) {
  for (const [label, q] of [["2027", "from=2027-01-01&to=2027-12-31"], ["2026", "from=2026-01-01&to=2026-12-31"], ["Aralik", "from=2026-12-01&to=2026-12-31"]]) {
    const r = await api.get(`/api/workspace/report-center/${rid}?${q}`);
    const rD = await apiD.get(`/api/workspace/report-center/${rid}?${q}`);
    save(`rc-${rid}-${label}-devirli`, { status: r.status, data: r.data });
    save(`rc-${rid}-${label}-devirsiz`, { status: rD.status, data: rD.data });
  }
}


// ---- ek ekranlar: devirli ↔ devirsiz ----
for (const url of ["/api/workspace/dues", "/api/workspace/overview/vade-takip?from=2027-01-01&to=2027-12-31", "/api/workspace/overview/nakit-akisi?from=2027-01-01&to=2027-12-31", "/api/workspace/accounts?status=all", "/api/workspace/invoices/portfolio", "/api/workspace/cheques?status=all", "/api/workspace/plans?status=all", "/api/workspace/overview", "/api/workspace/doubtful"]) {
  const r = await api.get(url);
  const rD = await apiD.get(url);
  const n = url.replace(/[^a-zA-Z0-9]+/g, "_").slice(0, 80);
  save(`ek-${n}-devirli`, { status: r.status, data: r.data });
  save(`ek-${n}-devirsiz`, { status: rD.status, data: rD.data });
}
for (const [k, id, idD] of [["a", ids.a, idsD.a], ["b", ids.b, idsD.b], ["e", ids.e, idsD.e], ["t", ids.t, idsD.t]]) {
  save(`ek-cari-${k}-devirli`, (await api.get(`/api/workspace/accounts/${id}`)).data);
  save(`ek-cari-${k}-devirsiz`, (await apiD.get(`/api/workspace/accounts/${idD}`)).data);
}
// ---- (c) işlemi reddeden iletiler ----
const probe = async (label, promise) => {
  const r = await promise;
  const d = r.data || {};
  log(`PROBE ${label}: ${r.status} kod=${d.code || ""} ileti=${JSON.stringify(d.error || "").slice(0, 600)}${d.ileti ? ` · başlık=${d.ileti.baslik}` : ""}`);
  return r;
};
const withRow = async (url, patch) => { const g = await api.get(url); const d = g.data?.plan || g.data?.cheque || g.data?.account || g.data || {}; return api.put(url, { ...d, ...patch }); };
await probe("cari türü (açık kalemli A)", api.put(`/api/workspace/accounts/${ids.a}`, { name: "Uzman Müşteri", type: "supplier" }));
await probe("cari türü (kartlı B)", api.put(`/api/workspace/accounts/${ids.b}`, { name: "Kartlı Müşteri", type: "other" }));
await probe("cari türü (tedarikçi T)", api.put(`/api/workspace/accounts/${ids.t}`, { name: "Tedarikçi Te", type: "customer" }));
await probe("cari türü (kapalı kart K)", api.put(`/api/workspace/accounts/${ids.k}`, { name: "Kapalı Kart Müşteri", type: "supplier" }));
await probe("cari sil (A)", api.del(`/api/workspace/accounts/${ids.a}`));
await probe("kart carisi (devir kartı)", withRow(`/api/workspace/plans/${ids.plan}`, { accountId: ids.e }));
await probe("kart sil (devir kartı)", api.del(`/api/workspace/plans/${ids.plan}`));
await probe("kart kapat (devir kartı)", withRow(`/api/workspace/plans/${ids.plan}`, { status: "closed" }));
{ const g = await apiD.get(`/api/workspace/plans/${idsD.plan}`); const d = g.data?.plan || g.data || {}; const r = await apiD.put(`/api/workspace/plans/${idsD.plan}`, { ...d, status: "closed" }); log(`DEVİRSİZ kart kapat: ${r.status} ${JSON.stringify(r.data?.error || "")}`); }
await probe("kart2 (K'de ödenmiş) yeniden aç", withRow(`/api/workspace/plans/${ids.plan2}`, { status: "active" }));
const chq = await must("evrak kartı (Ocak'ta tahsil edilmiş)", api.get(`/api/workspace/cheques/${ids.chq}`));
log(`EVRAK chq coreNote=${JSON.stringify(chq.coreNote || chq.cheque?.coreNote)} · lockNote=${JSON.stringify(chq.lockNote || chq.cheque?.lockNote)}`);
const chq2 = await must("evrak kartı (portföyde)", api.get(`/api/workspace/cheques/${ids.chq2}`));
log(`EVRAK chq2 coreNote=${JSON.stringify(chq2.coreNote || chq2.cheque?.coreNote)} · lockNote=${JSON.stringify(chq2.lockNote || chq2.cheque?.lockNote)}`);
await probe("evrak sil (portföy, devirli)", api.del(`/api/workspace/cheques/${ids.chq2}`));
await probe("evrak tutar değiştir (portföy, devirli)", withRow(`/api/workspace/cheques/${ids.chq2}`, { amount: "900" }));
await probe("evrak tahsili geri al (Ocak)", api.post(`/api/workspace/cheques/${ids.chq}/undo`, {}));
{ const r = await apiD.post(`/api/workspace/cheques/${idsD.chq}/undo`, {}); log(`DEVİRSİZ evrak geri al: ${r.status} ${JSON.stringify(r.data?.error || "")}`); }
const chqU = await must("evrak kartı (geri alındıktan sonra)", api.get(`/api/workspace/cheques/${ids.chq}`));
log(`EVRAK chq (geri alınmış) coreNote=${JSON.stringify(chqU.coreNote || chqU.cheque?.coreNote)} · lockNote=${JSON.stringify(chqU.lockNote || chqU.cheque?.lockNote)}`);
const entries = store.all("SELECT id, kind, amount, date FROM account_entries WHERE account_id = ? AND devir_run <> ''", ids.a);
for (const e of entries) await probe(`devir satırı sil (${e.id.slice(0, 40)})`, api.del(`/api/workspace/accounts/${ids.a}/entries/${e.id}`));
const lockView = await must("kilit görünümü", api.get("/api/workspace/ledger/lock"));
log(`KİLİT unlock=${JSON.stringify(lockView.unlock)}`);
await probe("kilit kaldır", api.put("/api/admin/period-lock", { lockedUntil: "" }));

// ---- (b) kapı yolu: yeni yılda dört yazım ----
const gate = () => devirli.server.app.integrity?.stats?.().gate || {};
const w = async (label, promise) => {
  const r = await promise;
  const g = gate();
  log(`YAZIM ${label}: ${r.status} · kapı ${g.path}${g.reason ? ` (${g.reason})` : ""}`);
};
await w("borç yaz", api.post(`/api/workspace/accounts/${ids.a}/entries`, { kind: "debt", amount: "50", date: "2027-01-05", note: "Ocak borç", similarOk: true }));
await w("tahsilat", api.post(`/api/workspace/accounts/${ids.e}/entries`, { kind: "in", amount: "60", date: "2027-01-05", note: "Ocak", method: "cash", cashForce: true, similarOk: true }));
await w("kasa gider", api.post("/api/workspace/cash", { kind: "out", amount: "5", date: "2027-01-05", description: "gider" }));
await must("D borç", apiD.post(`/api/workspace/accounts/${idsD.a}/entries`, { kind: "debt", amount: "50", date: "2027-01-05", note: "Ocak borç", similarOk: true }));
await must("D tahsilat", apiD.post(`/api/workspace/accounts/${idsD.e}/entries`, { kind: "in", amount: "60", date: "2027-01-05", note: "Ocak", method: "cash", cashForce: true, similarOk: true }));
await must("D gider", apiD.post("/api/workspace/cash", { kind: "out", amount: "5", date: "2027-01-05", description: "gider" }));
const base = devirli.server.app.integrity?.stats?.() || {};
log(`kapı istatistiği: ${JSON.stringify(base).slice(0, 1200)}`);
const arch = await api.get("/api/admin/devir/archives");
save("arsivler", arch.data);
{
  const { copyFileSync, existsSync } = await import("node:fs");
  const found = JSON.stringify(arch.data).match(/"([^"]*\\.sqlite)"/g) || [];
  log(`ARŞİV yolları: ${found.join(" ")}`);
  const dataDir = devirli.server.dataDir || "";
  log(`dataDir ${dataDir}`);
  const { readdirSync, statSync } = await import("node:fs");
  const walk = dir => readdirSync(dir).flatMap(name => { const full = path.join(dir, name); return statSync(full).isDirectory() ? walk(full) : [full]; });
  const files = dataDir ? walk(path.dirname(dataDir)).filter(f => /\.sqlite$/.test(f)) : [];
  log(`sqlite dosyaları: ${files.join(" | ")}`);
  for (const f of files) if (/ars[iı]v/i.test(f)) { copyFileSync(f, path.join(out, `arsiv-${path.basename(f)}`)); log(`kopyalandı ${f}`); }
  const rows = store.all("SELECT key, value FROM settings WHERE key IN ('devir.years', 'devir.archive')");
  log(`ayarlar ${JSON.stringify(rows)}`);
}
const integEnd = await must("Mutabakat (devirli, son)", api.get("/api/workspace/ledger/integrity"));
log(`SON devirli Mutabakat kırmızı: ${JSON.stringify((integEnd.checks || []).filter(c => c.ok === false).map(c => [c.code, c.count, c.sample]))}`);
const integEndD = await must("Mutabakat (devirsiz, son)", apiD.get("/api/workspace/ledger/integrity"));
log(`SON devirsiz Mutabakat kırmızı: ${JSON.stringify((integEndD.checks || []).filter(c => c.ok === false).map(c => [c.code, c.count, c.sample]))}`);
for (const [k, id, idD] of [["a", ids.a, idsD.a], ["b", ids.b, idsD.b], ["e", ids.e, idsD.e]]) {
  save(`son-cari-${k}-devirli`, (await api.get(`/api/workspace/accounts/${id}`)).data);
  save(`son-cari-${k}-devirsiz`, (await apiD.get(`/api/workspace/accounts/${idD}`)).data);
}
save("son-mizan-devirli", (await api.get("/api/workspace/report-center/hesap-mizani?from=2027-01-01&to=2027-12-31")).data);
save("son-mizan-devirsiz", (await apiD.get("/api/workspace/report-center/hesap-mizani?from=2027-01-01&to=2027-12-31")).data);
save("son-plan-devirli", (await api.get(`/api/workspace/plans/${ids.plan}`)).data);
save("son-plan-devirsiz", (await apiD.get(`/api/workspace/plans/${idsD.plan}`)).data);
await devirsiz.server.close();
await devirli.server.close();
log("bitti");
