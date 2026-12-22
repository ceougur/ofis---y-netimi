// R1: sürüm farkıyla kalkan kalem SONRAKİ yenilemede (düzeltmeyle) geri gelir — kullanıcının devirden sonra yazdığı bağ kaleme döner mi? İkiz: düzeltme devirden önce yapılmış, yeni kodla devredilmiş dosya.
const L = await import("/root/destek-ortam/dk-d1b2/lib.mjs");
const turler = (process.argv[2] || "tah,cek,mahsup,iade").split(",");
const tarif = () => turler.map((t, i) => ({ no: `R${i}${t}`, alis: false, q1: 3, pay: "taksit", q2: 1, D: 0, ode: 900, odeGun: "2026-12-10", aralik: 0, ocak: 1, jan4: null, post: [{ t, hedef: "f2", tut: 250, zorla: true }] }));
const bagOku = (side, company) => { const f = L.liveOf(side, company); const q = (ad, sql) => L.read(f, sql).map(x => `${ad}: bag='${String(x.bag).replace(/inv:.*/, "inv:…")}' künye=${x.no ?? "YOK"}`);
  return [...q("tahsilat", "SELECT e.invoice_id AS bag, r.doc_no AS no FROM account_entries e LEFT JOIN archive_refs r ON r.src_table='account_entries' AND r.src_id=e.id WHERE e.note='sonradan bağlı'"),
    ...q("çek olayı", "SELECT e.invoice_id AS bag, r.doc_no AS no FROM cheque_events e LEFT JOIN archive_refs r ON r.src_table='cheque_events' AND r.src_id=e.id"),
    ...q("çek", "SELECT e.invoice_id AS bag, r.doc_no AS no FROM cheques e LEFT JOIN archive_refs r ON r.src_table='cheques' AND r.src_id=e.id"),
    ...q("mahsup", "SELECT e.counter_id AS bag, r.doc_no AS no FROM invoice_offsets e LEFT JOIN archive_refs r ON r.src_table='invoice_offsets' AND r.src_id=e.id"),
    ...q("iade", "SELECT e.original_id AS bag, r.doc_no AS no FROM invoices e LEFT JOIN archive_refs r ON r.src_table='invoices' AND r.src_id=e.id WHERE e.kind='sale_return' AND e.issue_date='2027-01-06'")]; };
const odemeyiSil = (T, O) => async p => { for (const s of T) { const c = await p.ok("cari", p.api.get(p.w(`accounts/${O[s.no].C}`))); const e = (c.entries || c.lines || []).find(x => x.kind === "in" && Number(x.amount) === 900 && x.date === "2026-12-10"); if (!e) throw new Error("ödeme bulunamadı " + Object.keys(c)); await p.ok("sil", p.api.del(p.w(`accounts/${O[s.no].C}/entries/${e.id}`))); } };
const yaz = async (ad, side, company, p, T, O) => { const m = await L.mut(p); console.log(`--- ${ad}: mutabakat ${m.ok}`, m.ok ? "" : JSON.stringify(m.kirmizi).slice(0, 500)); for (const x of bagOku(side, company)) console.log("   ", x); const h = await L.okuHepsi(p, T, O); for (const [k, v] of Object.entries(h)) console.log("   ", k, JSON.stringify(v)); };
// A: 2.5.3 ile devredilmiş dosya, iki yenileme
{ const T = tarif(); const kok = L.yeniDizin("r1a"); const O = {}; let company; const s0 = L.saat("2026-01-02");
  const eski = await L.bootVersion("v2.5.3", { ...L.dizinOf(kok), now: s0.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
  { const api = await eski.login(); company = (await api.post("/api/companies", { name: "Yenile" })).data.company.id; const p = L.islemler(api, company); await L.once(p, s0, T, O); s0.gun("2027-01-05"); const { job } = await L.takas(api, { company }); console.log("2.5.3 devri:", job.state); await eski.close(); }
  const s = L.saat("2027-01-06"); const side = await L.boot({ ...L.dizinOf(kok), now: s.now }); const p = L.islemler(side.api, company);
  const r = await L.sonra(p, side, company, T, O, { devirli: true }); console.log("red", JSON.stringify(r.red)); s.gun("2027-02-05");
  await yaz("yenilemeden önce", side, company, p, T, O);
  let j = await L.yenile(side, company); console.log("YENİLE 1:", j.state, JSON.stringify((j.nedenler || []).map(x => [x.kod, x.neOldu])).slice(0, 700)); await yaz("1. yenilemeden sonra", side, company, p, T, O);
  j = await L.yenile(side, company, odemeyiSil(T, O)); console.log("YENİLE 2 (Aralık ödemesi silindi):", j.state, JSON.stringify((j.nedenler || []).map(x => [x.kod, x.neOldu])).slice(0, 700)); await yaz("2. yenilemeden sonra", side, company, p, T, O);
  await side.server.app.close(); L.sil(kok); }
// B: ikiz — ödeme hiç yok, yeni kodla devredilir, aynı kayıtlar sonradan
{ const T = tarif().map(s => ({ ...s, ode: 0 })); const kok = L.yeniDizin("r1b"); const O = {}; const s = L.saat("2026-01-02"); const side = await L.boot({ ...L.dizinOf(kok), now: s.now });
  const company = (await side.api.post("/api/companies", { name: "İkiz" })).data.company.id; const p = L.islemler(side.api, company); await L.once(p, s, T, O); s.gun("2027-01-05"); const { job } = await L.takas(side.api, { company }); console.log("ikiz devri:", job.state);
  s.gun("2027-01-06"); const r = await L.sonra(p, side, company, T, O, { devirli: true }); console.log("red", JSON.stringify(r.red)); s.gun("2027-02-05"); await yaz("İKİZ", side, company, p, T, O); await side.server.app.close(); L.sil(kok); }
process.exit(0);
