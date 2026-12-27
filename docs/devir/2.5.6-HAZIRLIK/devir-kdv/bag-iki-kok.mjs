// İkinci yıl devri: 2026 belgesine bağlı kayıt 31.12.2027 devrini durduruyor mu? Kullanım: node ikinci-bag.mjs <program kökü> [ilk=2026] [hücre,…]
// Her hücre ayrı şirkette; ilk devir <ilk>-12-31, ikinci devir ertesi yıl sonu. Beklenen: iki devir de "done", bakiye devirden önce = sonra, Mutabakat Testi yeşil.
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
import { mkdtempSync, rmSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const KOK = process.argv[2], Y = Number(process.argv[3] || 2026), SEC = process.argv[4] ? process.argv[4].split(",") : null;
const al = f => import(pathToFileURL(path.join(KOK, f)).href);
const { boot } = await al("test/banka-210-ortak.mjs");
const { previewOf } = await al("test/fixtures/devir-d4b1-ortak.mjs");
const { waitJob } = await al("test/fixtures/devir-d4b2-ortak.mjs");
const { islemler, saat } = await al("test/fixtures/para-254-ortak.mjs");
const g = (y, md) => `${Y + y}-${md}`;
const cekli = (tutar, vade) => ({ cash: [], cheques: [{ instrument: "cheque", amount: String(tutar), dueDate: vade, serialNo: `C${Math.random().toString(36).slice(2, 7)}`, bank: "Ziraat", drawer: "Keşideci" }], endorse: [], rest: "open" });
const acik = { rest: "open" };
const cekId = async p => (await p.ok("çekler", p.api.get(p.w("cheques?limit=50")))).cheques[0].id;
const bagli = async (p, o, gun, tutar, ek = {}) => { const [f] = await p.secici(o.C, o.taraf || "sale"); if (!f) throw new Error("Kapatılacak Fatura listesi boş"); return p.kayit(o.C, o.taraf === "purchase" ? "out" : "in", tutar, gun, { invoiceId: f.id, ...ek }); };
// [2026 işleri, 2027 işleri, 2028'de ikinci devirden ÖNCE yapılan işler]
const H = {
  cekliSatis: [async (p, o) => { o.f = await p.fatura(o.C, g(0, "12-01"), 1, cekli(500, g(2, "03-01")), { fiyat: 800, vade: g(1, "02-10") }); }],
  cekliSatisCiro: [async (p, o) => { o.f = await p.fatura(o.C, g(0, "12-01"), 1, cekli(500, g(1, "02-01")), { fiyat: 800, vade: g(1, "02-10") }); const T = await p.cari("Tedarikçi"); await p.ok("ciro", p.api.post(p.w(`cheques/${await cekId(p)}/actions`), { action: "endorse", date: g(0, "12-10"), accountId: T, similarOk: true })); }],
  cekliAlis: [async (p, o) => { o.taraf = "purchase"; o.f = await p.fatura(o.C, g(0, "12-01"), 1, cekli(500, g(2, "03-01")), { fiyat: 800, vade: g(1, "02-10"), kind: "purchase" }); }],
  cekliTam: [async (p, o) => { o.f = await p.fatura(o.C, g(0, "12-01"), 1, cekli(800, g(2, "03-01")), { fiyat: 800, vade: g(1, "02-10") }); }],
  cekliTahsil2027: [async (p, o) => { o.f = await p.fatura(o.C, g(0, "12-01"), 1, cekli(500, g(1, "03-01")), { fiyat: 800, vade: g(1, "02-10") }); }, async p => p.ok("tahsil", p.api.post(p.w(`cheques/${await cekId(p)}/actions`), { action: "collect", method: "cash", date: g(1, "03-01"), cashForce: true }))],
  cekliFaturaKapandi: [async (p, o) => { o.f = await p.fatura(o.C, g(0, "12-01"), 1, cekli(500, g(2, "03-01")), { fiyat: 800, vade: g(1, "02-10") }); }, (p, o) => bagli(p, o, g(1, "05-01"), 300)],
  nakit2027: [async (p, o) => { o.f = await p.fatura(o.C, g(0, "12-01"), 1, acik, { fiyat: 800, vade: g(1, "02-10") }); }, (p, o) => bagli(p, o, g(1, "05-01"), 300)],
  nakit2028: [async (p, o) => { o.f = await p.fatura(o.C, g(0, "12-01"), 1, acik, { fiyat: 800, vade: g(1, "02-10") }); }, null, (p, o) => bagli(p, o, g(2, "01-03"), 300)],
  cek2028: [async (p, o) => { o.f = await p.fatura(o.C, g(0, "12-01"), 1, acik, { fiyat: 800, vade: g(1, "02-10") }); }, null, async (p, o) => { const [f] = await p.secici(o.C); await p.ok("çek", p.api.post(p.w("cheques"), { direction: "in", instrument: "cheque", accountId: o.C, invoiceId: f.id, amount: "300", issueDate: g(2, "01-03"), dueDate: g(2, "03-03"), serialNo: "X1", bank: "Ziraat", similarOk: true })); }],
  iade2028: [async (p, o) => { o.f = await p.fatura(o.C, g(0, "12-01"), 2, acik, { fiyat: 400, vade: g(1, "02-10") }); }, null, async (p, o) => { o.f.arsiv = `arsiv:${Y}:${o.f.id}`; o.iade = await p.iade(o.C, o.f, g(2, "01-03"), 1); }],
  mahsup2028: [async (p, o) => { o.f = await p.fatura(o.C, g(0, "12-01"), 1, acik, { fiyat: 800, vade: g(1, "02-10") }); }, async (p, o) => { o.a = await p.fatura(o.C, g(1, "06-01"), 1, acik, { fiyat: 300, vade: g(1, "07-01"), kind: "purchase" }); }, async (p, o) => { const [f] = await p.secici(o.C); await p.mahsup(o.a.id, "entry", f.id, 300, g(2, "01-03")); }],
  borcYazTahsil2028: [(p, o) => p.kayit(o.C, "debt", 800, g(0, "12-01")), null, (p, o) => p.kayit(o.C, "in", 300, g(2, "01-03"))],
};
const kok = mkdtempSync(path.join(process.env.TMPDIR || "/tmp", "ib-"));
const s = saat(`${Y}-06-01`);
let side = await boot({ dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups"), maxCompanies: 40, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" }, now: s.now });
let { api } = side;
const O = {};
const adimla = async (no, f) => { if (!f || O[no].hata) return; try { await f(O[no].p, O[no]); } catch (e) { O[no].hata = String(e.message).slice(0, 420); } };
const bakiye = async o => { const l = (await o.p.ok("cariler", api.get(o.p.w("accounts?limit=100")))).accounts; return l.find(a => a.id === o.C).balance; };
const devret = async (o, K) => {
  const govde = { company: o.co, cutoff: K, option: "borc-alacak" };
  const on = await previewOf(api, govde);
  if (on.state !== "done") throw new Error(`ön izleme ${on.state} ${JSON.stringify(on.error || {}).slice(0, 300)}`);
  const b = await api.post("/api/admin/devir/uygula", { ...govde, previewId: on.id });
  if (b.status !== 200) throw new Error(`DEVİR BAŞLAMADI ${K}: ${JSON.stringify(b.data).slice(0, 600)}`);
  const is = await waitJob(api, b.data.id);
  if (is.state !== "done") throw new Error(`DEVİR DURDU ${K}: ${(is.nedenler || []).map(n => n.neOldu || n.metin).join(" | ").slice(0, 500)}`);
};
const sec = Object.keys(H).filter(no => !SEC || SEC.includes(no));
for (const no of sec) { const co = (await api.post("/api/companies", { name: no })).data.company.id; O[no] = { co, p: islemler(api, co), hata: "" }; O[no].C = await O[no].p.cari(`Cari ${no}`); }
const T0 = Date.now();
s.gun(g(0, "12-28")); for (const no of sec) await adimla(no, H[no][0]);
s.gun(g(1, "01-05")); for (const no of sec) await adimla(no, (p, o) => devret(o, g(0, "12-31")));
s.gun(g(1, "12-28")); for (const no of sec) await adimla(no, H[no][1]);
s.gun(g(2, "01-04")); for (const no of sec) await adimla(no, H[no][2]);
if (process.argv[5]) { await side.server.app.close(); const al2 = f => import(pathToFileURL(path.join(process.argv[5], f)).href); const B = await al2("test/banka-210-ortak.mjs"); const I = await al2("test/fixtures/para-254-ortak.mjs");
  side = await B.boot({ dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups"), maxCompanies: 40, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" }, now: s.now }); api = side.api; for (const no of sec) O[no].p = I.islemler(api, O[no].co); }
for (const no of sec) await adimla(no, async (p, o) => { o.once = await bakiye(o); await devret(o, g(1, "12-31")); o.sonra = await bakiye(o); await p.mutabakat(no); if (o.once !== o.sonra) throw new Error(`BAKİYE ${o.once} → ${o.sonra}`); });
import { DatabaseSync } from "node:sqlite"; import { readdirSync } from "node:fs";
const dosyalar = readdirSync(path.join(kok, "data"), { recursive: true }).filter(f => f.endsWith("destekofis.sqlite") && !f.includes("arsiv"));
for (const no of sec) { const o = O[no]; let liste = ""; try { liste = JSON.stringify((await o.p.secici(o.C, o.taraf || "sale")).map(f => [String(f.id).slice(0, 34), f.number, f.total, f.remaining])); } catch (e) { liste = String(e.message).slice(0, 80); }
  const bag = []; for (const f of dosyalar) { const db = new DatabaseSync(path.join(kok, "data", f), { readOnly: true }); if (!db.prepare("SELECT 1 FROM accounts WHERE id = ?").get(o.C)) { db.close(); continue; }
    const kisa = v => String(v || "''").replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, "<F>");
    const var_ = id => (id && (db.prepare("SELECT 1 FROM account_entries WHERE id = ?").get(id) || db.prepare("SELECT 1 FROM invoices WHERE id = ?").get(id)) ? "VAR" : id ? "YETİM" : "boş");
    for (const [t, c] of [["account_entries", "invoice_id"], ["cheque_events", "invoice_id"], ["cheques", "invoice_id"], ["invoices", "original_id"], ["invoice_offsets", "invoice_id"], ["invoice_offsets", "counter_id"]]) for (const r of db.prepare(`SELECT id, ${c} AS v FROM ${t} WHERE ${c} LIKE 'devir-%'`).all()) bag.push(`${t}.${c}=${kisa(r.v)}:${var_(r.v)}`);
    for (const r of db.prepare("SELECT src_table t, field f, year y, doc_no n, archive_id a FROM archive_refs").all()) bag.push(`REF ${r.t}.${r.f} ${r.y} no=${r.n || "-"} ${kisa(r.a)}`);
    db.close(); }
  console.log(`# ${no} seçici ${liste} | ${bag.join(" ; ")}`); }
let kotu = 0;
for (const no of sec) { if (O[no].hata) kotu += 1; console.log(`${O[no].hata ? "✗" : "✓"} ${no}: ${O[no].hata || `bakiye ${O[no].sonra}`}`); }
console.log(`${sec.length - kotu} / ${sec.length} geçti · ${Math.round((Date.now() - T0) / 1000)} sn`);
await side.server.app.close();
rmSync(kok, { recursive: true, force: true });
process.exit(kotu ? 1 : 0);
