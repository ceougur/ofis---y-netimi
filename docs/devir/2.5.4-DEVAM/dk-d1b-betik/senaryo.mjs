// Elle senaryolar: V sürümüyle devir → ROOT koduyla aç → kullanıcı değişikliği → (oturumda düzeltme) → Yenile ×2 → Geri Al
import { mkdtempSync, writeFileSync } from "node:fs"; import path from "node:path"; import { tmpdir } from "node:os";
import { boot, saat, surucu, devirYap, d4c1, d4c2, surum, kr } from "./ortak.mjs";
const V = process.env.V, SEC = (process.env.SEC || "").split(",").filter(Boolean), sonuc = {};
const T = { tip: "taksit", n: 3, ilk: "2027-02-01" }, A = { tip: "acik", vade: "2027-01-20" };
const AV = { tip: "acik", vade: "2027-02-10" };
const temel = (ode, iadeQ, ek = [], f1ode = T) => [["2026-12-01", "cari"], ["2026-12-01", "fatura", { ad: "f1", qty: 3, fiyat: 300, ode: f1ode }], ["2026-12-10", "kayit", { kind: "in", tutar: ode }], ["2026-12-11", "fatura", { ad: "f2", qty: 4, fiyat: 250, ode: A }], ...(iadeQ ? [["2027-01-03", "iade", { ad: "r1", f: "f1", qty: iadeQ }]] : []), ...ek];
const bagli = (f, tutar, g = "2027-01-04") => [g, "kayit", { ad: "t1", kind: "in", tutar, f, note: "bagli" }];
const kalem = c => f => `devir-2026-kalem-inv:${c.f[f].id}`;
export const SEN = {
  // P 600 (≤K, bağsız): eskide f1'e gider; yenide f1 iadeye ayrılınca artanı f2'ye — f2'nin kalemi küçülür; f2'ye bağlı 1.000 tahsilat
  "Y1 devirden önce f2'ye bağlı 1000": { s: temel(300, 2, [bagli("f2", 1000)]) },
  "Y2 devirden sonra f2 kalemine bağlı 1000": { s: temel(300, 2), sonra: async (c, { d, sa }) => { c.f.f2.kalem = kalem(c)("f2"); c.log.push(await d.uygula(c, { t: "kayit", ad: "t1", kind: "in", tutar: 1000, f: "f2" }, "2027-01-06")); } },
  "Y3 bağı f1'den f2'ye taşır": { s: temel(300, 1, [bagli("f1", 200)], AV), sonra: async (c, { api, w }) => c.log.push(`tasi ${(await api.put(w(`accounts/${c.C}/entries/${c.e.t1}`), { kind: "in", amount: "200", method: "cash", note: "bagli", date: "2027-01-04", similarOk: true, cashForce: true, invoiceId: kalem(c)("f2") })).status}`) },
  "Y12 f1'e bağlı tahsilat, bağı kaldırır": { s: temel(300, 1, [bagli("f1", 200)], AV), sonra: async (c, { api, w }) => c.log.push(`kaldir ${(await api.put(w(`accounts/${c.C}/entries/${c.e.t1}`), { kind: "in", amount: "200", method: "cash", note: "bagli", date: "2027-01-04", similarOk: true, cashForce: true, invoiceId: "" })).status}`) },
  "Y13 f1'e bağlı 300 + bağsız 600 (K'de f1 kapanık → açık kalem)": { s: temel(900, 1, [bagli("f1", 300)], AV) },
  "Y14 taksitli f1 K'de tam ödenmiş, iade 1": { s: temel(900, 1) },
  "Y15 açık f1 K'de tam ödenmiş, iade 3 (yalnız iade bağı)": { s: temel(900, 3, [], AV) },
  "Y4 bağlı tahsilatı siler": { s: temel(300, 1, [bagli("f1", 200)], AV), sonra: async (c, { api, w }) => c.log.push(`sil ${(await api.del(w(`accounts/${c.C}/entries/${c.e.t1}`))).status}`) },
  "Y5 Mahsup Et (Ocak alışı ↔ f2 kalemi) devirden sonra": { s: temel(300, 2), sonra: async (c, { api, w, d }) => { c.log.push(await d.uygula(c, { t: "fatura", ad: "a1", kind: "purchase", qty: 1, fiyat: 400, ode: { tip: "acik" } }, "2027-01-06")); c.log.push(`mahsup ${JSON.stringify((await api.post(w(`invoices/${c.f.a1.id}/offsets`), { counterType: "invoice", counterId: kalem(c)("f2"), amount: "400", date: "2027-01-06" }))).slice(0, 160)}`); } },
  "Z1 f1 900 ödendi, iade 1; devirden SONRA f2 kalemine 1000 bağlı": { s: temel(900, 1), sonra: async (c, { d }) => { c.f.f2.kalem = kalem(c)("f2"); c.log.push(await d.uygula(c, { t: "kayit", ad: "t1", kind: "in", tutar: 1000, f: "f2", note: "bagli" }, "2027-01-06")); } },
  "Z2 aynı, f2'ye 1000 devirden ÖNCE bağlı": { s: temel(900, 1, [bagli("f2", 1000)]) },
  "Z3 aynı, devirden sonra Ocak alışı 1000 ↔ f2 kalemi Mahsup Et": { s: temel(900, 1), sonra: async (c, { api, w, d }) => { c.log.push(await d.uygula(c, { t: "fatura", ad: "a1", kind: "purchase", qty: 1, fiyat: 1000, ode: { tip: "acik" } }, "2027-01-06")); const m = await api.post(w(`invoices/${c.f.a1.id}/offsets`), { counterType: "entry", counterId: kalem(c)("f2"), amount: "1000", date: "2027-01-06" }); c.log.push(`mahsup ${m.status} ${m.error || ""}`); } },
  "Z4 V1 + Mahsup Et 400 (f2 kalemi)": { s: temel(300, 2), sonra: async (c, { api, w, d }) => { c.log.push(await d.uygula(c, { t: "fatura", ad: "a1", kind: "purchase", qty: 1, fiyat: 400, ode: { tip: "acik" } }, "2027-01-06")); const m = await api.post(w(`invoices/${c.f.a1.id}/offsets`), { counterType: "entry", counterId: kalem(c)("f2"), amount: "400", date: "2027-01-06" }); c.log.push(`mahsup ${m.status} ${m.error || ""}`); } },
  "Z5 f1 1200 ödendi; f2'ye 700 sonra bağlı": { s: temel(900, 1), sonra: async (c, { d }) => { c.f.f2.kalem = kalem(c)("f2"); c.log.push(await d.uygula(c, { t: "kayit", ad: "t1", kind: "in", tutar: 700, f: "f2", note: "bagli" }, "2027-01-06")); } },
  "Y6 oturumda ≤K tahsilat 300→600": { s: [...temel(300, 2)].map(x => (x[1] === "kayit" ? ["2026-12-10", "kayit", { ad: "t0", kind: "in", tutar: 300, note: "p" }] : x)), oturum: async (c, { api, o }) => c.log.push(`oturum tahsilat ${(await api.put(o(`accounts/${c.C}/entries/${c.e.t0}`), { kind: "in", amount: "600", method: "cash", note: "p", date: "2026-12-10", similarOk: true, cashForce: true })).status}`) },
  "Y7 oturumda yeni ≤K fatura + ≤K iade": { s: temel(300, 1), oturum: async (c, { api, o }) => { const b = { cash: [], cheques: [], endorse: [], rest: "open" }; const l = { name: "Hizmet", unitPrice: 300, discountRate: 0, vatRate: 0 }; c.log.push(`oturum fatura ${(await api.post(o("invoices"), { kind: "sale", accountId: c.C, issueDate: "2026-12-20", lines: [{ ...l, qty: 1 }], payment: b, force: true })).status}`); const r = await api.post(o("invoices"), { kind: "sale_return", accountId: c.C, originalId: c.f.f1.id, issueDate: "2026-12-21", lines: [{ ...l, qty: 1, originLineId: c.f.f1.line }], payment: b, force: true, cashForce: true }); c.log.push(`oturum iade ${r.status} ${r.error || ""}`); } },
  "Y8 devirden sonra Ocak iadesi iptal": { s: temel(300, 2), sonra: async (c, { d }) => c.log.push(await d.uygula(c, { t: "iptal", ad: "r1" }, "2027-01-06")) },
  "Y9 devirden sonra Ocak iadesi düzenlenir 2→1": { s: temel(300, 2), sonra: async (c, { d }) => c.log.push(await d.uygula(c, { t: "iadeDuzenle", ad: "r1", qty: 1 }, "2027-01-06")) },
  "Y10 K'de kapanmış f1'e bağlı Ocak tahsilatı": { s: temel(900, 1, [bagli("f1", 100)], AV) },
  "Y11 kart bağsız iade + Mevcut Borç": { s: temel(300, 2, [["2026-12-20", "kart", { tutar: 500, ilk: "2027-02-01" }]]).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)) },
};
const oz = o => ({ bakiye: o.bakiye / 100, gecikmis: `${o.gb / 100}/${o.ga / 100}`, kart: o.kart, acik: o.acik.map(r => Object.values(r).map(x => (typeof x === "object" && x ? x.value ?? x.text ?? "" : x)).join("|")).sort() });
for (const [ad, sen] of Object.entries(SEN)) {
  if (SEC.length && !SEC.some(x => ad.startsWith(`${x} `))) continue;
  const kos = async devret => {
    const kok = mkdtempSync(path.join(tmpdir(), "dk-sen-")), dizin = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "b") }; const c = { ad: "Cari", f: {}, r: {}, log: [], oku: {}, y: [] };
    const s1 = saat("2026-01-02"); let company; const eski = await surum.bootVersion(V, { ...dizin, now: s1.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
    try { const api = await eski.login(); company = (await api.post("/api/companies", { name: "DK" })).data.company.id; const d = surucu(api, company); for (const [g, t, x] of sen.s) { s1.gun(g); c.log.push(await d.uygula(c, { t, ...x }, g)); } s1.gun("2027-01-05"); const r = await devirYap(api, company); c.y.push(`devir ${r.dur || "tamam"}`); } finally { await eski.close(); }
    const sa = saat("2027-01-06"), side = await boot({ ...dizin, now: sa.now });
    try {
      const d = surucu(side.api, company), api = side.api, bag = () => d4c2.read(d4c1.liveOf(side, company), "SELECT note, amount, invoice_id AS bag FROM account_entries WHERE account_id = ? AND devir_run = '' ORDER BY date, note", c.C).filter(x => x.note === "bagli").map(x => x.bag.replace(/^(.*kalem-inv:).*$/, (m, p) => (m === kalem(c)("f1") ? "KALEM f1" : m === kalem(c)("f2") ? "KALEM f2" : p)) || "''");
      const bagIade = () => d4c2.read(d4c1.liveOf(side, company), "SELECT original_id AS o, status FROM invoices WHERE account_id = ? AND kind = 'sale_return'", c.C).map(x => `${x.status}:${x.o ? "kalem" : "''"}`).join();
      if (sen.sonra) await sen.sonra(c, { api, d, w: d.w, sa });
      const oku = async k => { for (const g of ["2027-02-05", "2027-05-05"]) { sa.gun(g); c.oku[`${k} ${g}`] = { ...oz(await d.oku(c)), bag: bag().join(), iadeBag: bagIade() }; } sa.gun("2027-01-10"); };
      await oku("once");
      for (const no of [1, 2]) { sa.gun("2027-01-10"); try { const j = await d4c2.yenileBaslat(api, company); if (no === 1 && sen.oturum) await sen.oturum(c, { api, o: u => d4c2.oturum(`/api/workspace/${u}`, company, j) }); const son = await d4c2.bitir(api, j); c.y.push(`Yenile ${no}: ${son.state}${son.state === "done" ? "" : ` ${JSON.stringify(son.nedenler || son).slice(0, 1400)}`} mutabakat ${await d.mutabakat()}`); } catch (e) { c.y.push(`Yenile ${no}: HATA ${e.message.slice(0, 900)}`); } await oku(`Y${no}`); }
      sa.gun("2027-01-11"); try { const g = await d4c1.geriAl(api, { company, code: side.server.app.companies.get(company).code || "002" }); c.y.push(`Geri Al: ${g.job.state} mutabakat ${await d.mutabakat()}`); await oku("geri"); } catch (e) { c.y.push(`Geri Al: HATA ${e.message.slice(0, 500)}`); }
    } finally { await side.server.app.close(); }
    return c;
  };
  try { const c = await kos(true); sonuc[ad] = { y: c.y, log: c.log, oku: c.oku }; console.log(`\n### ${ad}\n${c.log.join("\n")}\n${c.y.join("\n")}`); for (const [k, v] of Object.entries(c.oku)) console.log(k, JSON.stringify(v)); } catch (e) { console.log(`\n### ${ad} BETİK HATASI ${e.stack.slice(0, 600)}`); }
}
writeFileSync(process.env.OUT, JSON.stringify(sonuc));
