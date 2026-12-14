// DAR KONTROL P345b — madde 1 kenarları (1-a, 1-b; NE ARA (a), (c)). Kullanım: ROOT=<kod ağacı> TZ=<tz> node p1-taksit-kenar.mjs
// Aynı veri (programın API'sinden) devirsiz dosyada (Dönem Kilidi K) ve programın kendi takaslı devriyle (devirliKur) kurulur; çıktı: Alacak Yaşlandırma satırları,
// cari kartı bakiye / gecikmiş, Nakit Akış (gecikmiş + aralık) carinin satırları, Mizan 120 / 128 / 129, devrin şüpheli parçaları (veri tabanı), Devir Raporu şüpheli satırları.
// Rapor günü 05.01.2027 (sahte saat — test/fixtures/devir-d4b1-ortak.mjs NOW).
import path from "node:path";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const ROOT = process.env.ROOT;
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
await imp("test/fixtures/surec-saati-sabah.mjs");
const { boot, must } = await imp("test/banka-210-ortak.mjs");
const { K, NOW } = await imp("test/fixtures/devir-d4b1-ortak.mjs");
const { devirliKur } = await imp("test/fixtures/devir-d4a-yeni-yil.mjs");
const { hesapMizani } = await imp("test/fixtures/devir-d4a9-ortak.mjs");
const { removeTestDir } = await imp("test/helpers.mjs");

const open = { cash: [], cheques: [], endorse: [], rest: "open" };
const hizmet = (unitPrice, qty = 1) => [{ name: "Hizmet", qty, unitPrice, discountRate: 0, vatRate: 0 }];
const ADLAR = {
  A: "A Kısmi Ödemeli Taksit",
  B: "B Gelecek Vadeli Taksit",
  C: "C Kısmi Şüpheli Gelecek Taksit",
  D: "D Kart Fatura Borç Yaz",
  E: "E Gelecek Taksit ve Sonraki Borç Yaz",
  F: "F Taksit Sonra Borç Yaz Geçmiş",
};
async function veri(api) {
  const ids = {};
  await must("kasa", api.post("/api/workspace/cash/opening", { amount: "10000", date: "2026-01-01" }));
  for (const [k, ad] of Object.entries(ADLAR)) ids[k] = (await must(ad, api.post("/api/workspace/accounts", { name: ad, type: "customer", registeredOn: "2026-01-01" }))).id;
  const plan = async (label, body) => {
    const r = await must(label, api.post("/api/workspace/plans", body));
    return r.id || r.plan?.id;
  };
  const manual = async (label, accountId, registeredOn, total, items) => {
    const id = await plan(label, { accountId, name: label, total: String(total), mode: "manual", registeredOn });
    for (const [dueDate, amount] of items) await must(`${label} taksit`, api.post(`/api/workspace/plans/${id}/items`, { dueDate, amount: String(amount) }));
    return id;
  };
  // A: kart 3.000 (01.09; 20.09 / 20.10 / 20.11), taksit tahsilatı 500 (25.09), şüpheli 2.000 (10.12) — kısmen ödenmiş taksit.
  ids.Akart = await plan("A kart", { accountId: ids.A, name: "A kart", total: "3000", mode: "auto", count: 3, firstDue: "2026-09-20", registeredOn: "2026-09-01" });
  await must("A tahsilat", api.post(`/api/workspace/plans/${ids.Akart}/entries`, { kind: "in", amount: "500", date: "2026-09-25", method: "cash", cashForce: true }));
  // B: kart 2.000 (01.10; 20.11.2026 / 20.01.2027), şüpheli 2.000 — biri K'den SONRA vadeli (1-b).
  ids.Bkart = await manual("B kart", ids.B, "2026-10-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]);
  // C: kart 2.000 (01.10; 20.11.2026 / 20.01.2027), şüpheli 1.000 — pay yalnız 20.11'de; kartta açık şüphesiz 20.01.2027 (aynı vadeli parça ↔ taksit sırası).
  ids.Ckart = await manual("C kart", ids.C, "2026-10-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]);
  // D: kart 2.000 (01.06; 10.07 / 25.11), satış 1.000 (01.09, vade 20.10), Borç Yaz 500 (15.10), şüpheli 2.000.
  ids.Dkart = await manual("D kart", ids.D, "2026-06-01", 2000, [["2026-07-10", 1000], ["2026-11-25", 1000]]);
  await must("D satış", api.post("/api/workspace/invoices", { payment: { ...open, dueDate: "2026-10-20" }, force: true, cashForce: true, kind: "sale", accountId: ids.D, issueDate: "2026-09-01", lines: hizmet(1000) }));
  await must("D Borç Yaz", api.post(`/api/workspace/accounts/${ids.D}/entries`, { kind: "debt", amount: "500", date: "2026-10-15", note: "Borç Dekontu", similarOk: true }));
  // E: kart 1.000 (01.10; tek taksit 20.01.2027), şüpheli 1.000 (10.12), Borç Yaz 700 (20.12 — şüpheliden sonra).
  ids.Ekart = await manual("E kart", ids.E, "2026-10-01", 1000, [["2027-01-20", 1000]]);
  // F (denetim): kart 1.000 (01.08; tek taksit 20.11.2026), şüpheli 1.000 (10.12), Borç Yaz 700 (12.12 — şüpheliden sonra, taksit vadesinden sonra).
  ids.Fkart = await manual("F kart", ids.F, "2026-08-01", 1000, [["2026-11-20", 1000]]);
  await must("F Borç Yaz", api.post(`/api/workspace/accounts/${ids.F}/entries`, { kind: "debt", amount: "700", date: "2026-12-12", note: "Borç Dekontu", similarOk: true }));
  for (const [k, tutar] of [["A", 2000], ["B", 2000], ["C", 1000], ["D", 2000], ["E", 1000], ["F", 1000]]) await must(`${k} şüpheli`, api.post(`/api/workspace/accounts/${ids[k]}/doubtful`, { amount: String(tutar), date: "2026-12-10", reason: "lawsuit", note: "Dava" }));
  await must("E Borç Yaz", api.post(`/api/workspace/accounts/${ids.E}/entries`, { kind: "debt", amount: "700", date: "2026-12-20", note: "Borç Dekontu", similarOk: true }));
  return ids;
}
const name = Object.fromEntries(Object.entries(ADLAR).map(([k, v]) => [v, k]));
async function oku(side, ids, store) {
  const ay = await must("Alacak Yaşlandırma", side.api.get("/api/workspace/report-center/alacak-yaslandirma"));
  const yas = {};
  for (const row of ay.rows) if (name[row[0]]) yas[name[row[0]]] = row.slice(1).join(" | ");
  const kart = {};
  for (const k of Object.keys(ADLAR)) {
    const c = await must("kart", side.api.get(`/api/workspace/accounts/${ids[k]}`));
    kart[k] = `bakiye ${c.totals?.balance ?? c.balance} gecikmiş ${c.totals?.overdueDebt}`;
  }
  const na = await must("Nakit Akış", side.api.get("/api/workspace/overview/nakit-akisi?from=2027-01-05&to=2027-06-30&overdue=1"));
  const nakit = {};
  const flowsOf = list => (list || []).map(r => `${name[r.party] || r.party} ${r.date} ${r.direction} ${r.amount} ${r.source || ""} ${r.label || ""}`);
  nakit.rows = flowsOf(na.rows).sort();
  nakit.overdue = flowsOf(na.overdue?.items || na.overdue?.rows || na.overdue).sort();
  const miz = (await hesapMizani(side.api, "2027-01-01", "2027-12-31")).rows;
  const mizan = Object.fromEntries(["120", "128", "129"].map(code => [code, miz[code]?.balance ?? null]));
  const parca = {};
  if (store) for (const k of Object.keys(ADLAR)) parca[k] = store.all("SELECT id, amount, due_date AS vade FROM account_entries WHERE id LIKE 'devir-%-supheli-%' AND account_id = ? ORDER BY id", ids[k]).map(r => `${r.id.replace(/^devir-\d{4}-supheli-[^:]+/, "")} ${r.amount} ${r.vade}`);
  // Kullanıcının gördüğü taksit ekranları: Geciken Taksitler, Taksit Kartları (Geciken), Vade Takip / takvim kalemleri (dues).
  const gt = await must("Geciken Taksitler", side.api.get("/api/workspace/report-center/geciken-taksitler"));
  const geciken = gt.rows.filter(r => r.join(" ").match(/\b[A-F] kart\b/)).map(r => r.join(" | ")).sort();
  const tk = await must("Taksit Kartları", side.api.get("/api/workspace/report-center/taksit-kartlari"));
  const kartlar = tk.rows.filter(r => r.join(" ").match(/\b[A-F] kart\b/)).map(r => r.slice(1).join(" | ")).sort();
  const du = await must("Takvim", side.api.get("/api/workspace/dues"));
  const all = [...(du.items || []), ...(du.overdue || []), ...(du.rows || [])];
  const takvim = all.filter(i => JSON.stringify(i).match(/[A-F] (kart|Kısmi|Gelecek|Kart)/)).map(i => `${i.party || i.name || ""} ${i.date || i.dueDate || ""} ${i.amount ?? ""} ${i.type || i.kind || i.source || ""} ${i.label || i.title || ""}`).sort();
  return { yas, kart, nakit, mizan, parca, ozet: ay.summary.map(r => r.join(" ")).join("; "), geciken, kartlar, takvim, duKeys: Object.keys(du).join(",") };
}
const tracked = [];
try {
  const devirsiz = await boot({ now: NOW, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
  tracked.push(devirsiz);
  const ids = await veri(devirsiz.api);
  const devirli = await devirliKur(devirsiz, { K, now: NOW });
  tracked.push(devirli);
  await must("Dönem Kilidi K", devirsiz.api.put("/api/admin/period-lock", { lockedUntil: K, force: true }));
  const a = await oku(devirsiz, ids, null);
  const b = await oku(devirli, ids, devirli.store);
  const rapor = await must("Devir Raporu", devirli.api.get("/api/admin/devir/rapor?company=sirket-001&year=2026"));
  const rows = (rapor.rapor?.rows || rapor.rapor?.satirlar || []).filter(r => r.join(" ").includes("Şüpheli Alacak")).map(r => r.slice(1, 3).join(" | "));
  console.log(`# ROOT ${ROOT} TZ ${process.env.TZ}`);
  console.log("## Yaşlandırma başlıkları: Vade Gecikme | VG | 1–30 | 31–60 | 61–90 | 90+ | Faturasız | Şüpheli | Toplam Gecikmiş | Toplam");
  for (const k of Object.keys(ADLAR)) {
    console.log(`${k} DEVİRSİZ yaş: ${a.yas[k]}`);
    console.log(`${k} DEVİRLİ  yaş: ${b.yas[k]}   ${a.yas[k] === b.yas[k] ? "AYNI" : "FARKLI"}`);
    console.log(`${k} kart devirsiz: ${a.kart[k]} / devirli: ${b.kart[k]} ${a.kart[k] === b.kart[k] ? "AYNI" : "FARKLI"}`);
    console.log(`${k} parçalar: ${JSON.stringify(b.parca[k])}`);
  }
  console.log(`özet devirsiz: ${a.ozet}`);
  console.log(`özet devirli : ${b.ozet} ${a.ozet === b.ozet ? "AYNI" : "FARKLI"}`);
  console.log(`mizan devirsiz ${JSON.stringify(a.mizan)} devirli ${JSON.stringify(b.mizan)}`);
  console.log(`Nakit Akış devirsiz: ${JSON.stringify(a.nakit)}`);
  console.log(`Nakit Akış devirli : ${JSON.stringify(b.nakit)} ${JSON.stringify(a.nakit) === JSON.stringify(b.nakit) ? "AYNI" : "FARKLI"}`);
  console.log(`Devir Raporu şüpheli: ${JSON.stringify(rows)}`);
  for (const key of ["geciken", "kartlar", "takvim"]) {
    console.log(`${key} devirsiz: ${JSON.stringify(a[key])}`);
    console.log(`${key} devirli : ${JSON.stringify(b[key])} ${JSON.stringify(a[key]) === JSON.stringify(b[key]) ? "AYNI" : "FARKLI"}`);
  }
  console.log(`dues anahtarları: ${a.duKeys}`);
  // Taksit kartı ekranı (A kart): taksit başına kalan / şüpheli.
  for (const [label, side] of [["devirsiz", devirsiz], ["devirli", devirli]]) {
    const d = await must("A kart", side.api.get(`/api/workspace/plans/${ids.Akart}`));
    const items = d.items || d.plan?.items || [];
    console.log(`A kart ekranı ${label}: ` + items.map(i => `${i.seq ?? ""} ${i.dueDate} tutar ${i.amount} kalan ${i.remaining ?? i.left ?? ""} şüpheli ${i.doubtful ?? ""} durum ${i.state ?? i.status ?? ""}`).join(" || "));
  }
  // K'den SONRA iki dosyaya AYNI işlem: A carisine bağsız tahsilat 300 (03.01.2027) + C kartına taksit tahsilatı 400 (04.01.2027).
  for (const side of [devirsiz, devirli]) {
    await must("A bağsız tahsilat", side.api.post(`/api/workspace/accounts/${ids.A}/entries`, { kind: "in", amount: "300", date: "2027-01-03", method: "cash", cashForce: true }));
    await must("C taksit tahsilatı", side.api.post(`/api/workspace/plans/${ids.Ckart}/entries`, { kind: "in", amount: "400", date: "2027-01-04", method: "cash", cashForce: true }));
  }
  const a2 = await oku(devirsiz, ids, null);
  const b2 = await oku(devirli, ids, devirli.store);
  console.log("## K SONRASI (A bağsız 300, C taksit 400)");
  for (const k of ["A", "C"]) {
    console.log(`${k} DEVİRSİZ yaş: ${a2.yas[k]}`);
    console.log(`${k} DEVİRLİ  yaş: ${b2.yas[k]}   ${a2.yas[k] === b2.yas[k] ? "AYNI" : "FARKLI"}`);
    console.log(`${k} kart devirsiz: ${a2.kart[k]} / devirli: ${b2.kart[k]} ${a2.kart[k] === b2.kart[k] ? "AYNI" : "FARKLI"}`);
  }
  for (const key of ["nakit", "geciken", "kartlar", "takvim"]) {
    console.log(`${key} devirsiz: ${JSON.stringify(a2[key])}`);
    console.log(`${key} devirli : ${JSON.stringify(b2[key])} ${JSON.stringify(a2[key]) === JSON.stringify(b2[key]) ? "AYNI" : "FARKLI"}`);
  }
  console.log(`özet devirsiz: ${a2.ozet}`);
  console.log(`özet devirli : ${b2.ozet} ${a2.ozet === b2.ozet ? "AYNI" : "FARKLI"}`);
  // İÇ GÖRÜNÜM (yalnız tanı): devirli dosyada carinin tek borç sırası — hangi kaleme şüpheli pay düştü (item.doubtful), açık kalan.
  if (process.env.SONDA) {
    const { createObligationInput } = await imp("server/lib/obligation-input.mjs");
    const { buildObligations } = await imp("server/lib/obligation-queue.mjs");
    for (const [label, side] of [["devirsiz", devirsiz], ["devirli", devirli]]) {
      const input = createObligationInput({ store: side.server.app.store });
      for (const k of process.env.SONDA.split(",")) {
        const ob = buildObligations(input.accountInput(ids[k], "2027-01-05"));
        console.log(`SONDA ${label} ${k}: ` + ob.items.filter(i => i.remaining > 0 || i.doubtful > 0).map(i => `${i.key.slice(0, 60)} vade ${i.vade} tarih ${i.date} kalan ${i.remaining} şüpheli ${i.doubtful}`).join(" || "));
      }
    }
  }
} finally {
  for (const side of tracked) {
    await (side.server.app?.close?.() ?? side.server.close?.())?.catch?.(() => {});
    if (side.root) removeTestDir(side.root);
    else if (side.server.root) removeTestDir(side.server.root);
  }
}
