// B1: kalkan kaleme devirden SONRA yazılmış bağ; Yenile iki kez (düzeltmesiz)
import * as L from "./lib.mjs";
const hangi = (process.argv[2] || "tah,cek,mahsup,iade").split(",");
const T = hangi.map((t, i) => ({ no: `Y${i}${t}`, alis: false, q1: 3, pay: "taksit", q2: 1, D: 0, ode: 900, odeGun: "2026-12-10", aralik: 0, ocak: 1, jan4: null, post: [{ t, hedef: "f2", tut: 250, zorla: true }] }));
const kok = L.yeniDizin("b1"); const O = {}; let company; const s0 = L.saat("2026-01-02");
const eski = await L.bootVersion("v2.5.3", { ...L.dizinOf(kok), now: s0.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
{ const api = await eski.login(); company = (await api.post("/api/companies", { name: "Yenile İki Kez" })).data.company.id; const p = L.islemler(api, company); await L.once(p, s0, T, O); s0.gun("2027-01-05"); const { job } = await L.takas(api, { company }); console.log("eski devir", job.state); await eski.close(); }
const s = L.saat("2027-01-06"); const side = await L.boot({ ...L.dizinOf(kok), now: s.now }); const p = L.islemler(side.api, company);
const r = await L.sonra(p, side, company, T, O, { devirli: true }); console.log("red", JSON.stringify(r.red));
s.gun("2027-02-05");
const bag = () => { const f = L.liveOf(side, company); const q = (ad, sql) => L.read(f, sql).map(x => `${ad}: bag='${x.bag}' künye=${x.no ?? "YOK"}`);
  return [...q("tahsilat", "SELECT e.invoice_id AS bag, r.doc_no AS no FROM account_entries e LEFT JOIN archive_refs r ON r.src_table='account_entries' AND r.src_id=e.id WHERE e.note='sonradan bağlı'"),
    ...q("çek olayı", "SELECT e.invoice_id AS bag, r.doc_no AS no FROM cheque_events e LEFT JOIN archive_refs r ON r.src_table='cheque_events' AND r.src_id=e.id"),
    ...q("mahsup", "SELECT e.counter_id AS bag, r.doc_no AS no FROM invoice_offsets e LEFT JOIN archive_refs r ON r.src_table='invoice_offsets' AND r.src_id=e.id"),
    ...q("iade", "SELECT e.original_id AS bag, r.doc_no AS no FROM invoices e LEFT JOIN archive_refs r ON r.src_table='invoices' AND r.src_id=e.id WHERE e.kind='sale_return' AND e.issue_date='2027-01-06'")]; };
const bas = async ad => { const m = await L.mut(p); console.log(`--- ${ad}: mutabakat ${m.ok}`, m.ok ? "" : JSON.stringify(m.kirmizi).slice(0, 400)); for (const x of bag()) console.log("   ", x); };
await bas("yenilemeden önce");
for (const n of [1, 2, 3]) { const j = await L.yenile(side, company); console.log(`YENİLE ${n}: ${j.state}`, j.state === "done" ? "" : JSON.stringify((j.nedenler || []).map(x => [x.kod, x.baslik, x.neOldu, x.neYapmali])).slice(0, 1500)); await bas(`${n}. yenilemeden sonra`); if (j.state !== "done") break; }
await side.server.app.close(); L.sil(kok);
