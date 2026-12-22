// (a) Motorun "satis" dalı stok satışıyla açılan kartın gününü D0 (çizelgenin ilk günü) yazar → heldCoverCandidate'te fatura günü ≤ kart günü hiç tutmaz. Program böyle bir kartı sınıfa alabilir mi?
import { mkdtempSync, rmSync } from "node:fs"; import path from "node:path"; import { tmpdir } from "node:os"; import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const kok = path.resolve(process.argv[2] || ".");
const { CURRENT, bootVersion } = await import(pathToFileURL(`${kok}/test/guvenilirlik/surumler.mjs`).href);
const { heldCoverCandidate, k8Left } = await import(pathToFileURL(`${kok}/test/mutabakat/motor.mjs`).href);
const root = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "sk-"));
const a = await bootVersion(CURRENT, { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), now: "2027-02-15T07:00:00+03:00", integrityScan: false });
const api = await a.login(); const store = a.app.context.store;
const ok = async (n, pr) => { const r = await pr; if (r.status > 299) throw new Error(`${n}: ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`); await new Promise(x => setTimeout(x, 8)); return r.data?.data ?? r.data; };
try {
  const urun = (await ok("ürün", api.post("/api/workspace/stock", { name: "Ürün", unit: "Adet", unitPrice: "10", salePrice: "500" }))).id;
  const is = [];
  // [ad, fatura vadesi, tahsilat günü, tahsilat tutarı, satış kartı tutarı, satış vadesi]
  const kur = [["S1 fatura 900 (12.01, vade 06.2027); 12.05 kart seçmeden 1.000, aynı gün stok satışı 1.000 taksitli", "2027-06-01", "2026-12-05", 1000, 1000], ["S2 aynısı, vadesiz fatura", "", "2026-12-05", 1000, 1000], ["S3 tahsilat 1.100", "2027-06-01", "2026-12-05", 1100, 1000], ["S4 tahsilat yok, satış 1.000", "2027-06-01", "", 0, 1000], ["S5 fatura da 12.05 (vade 06.2027), tahsilat 1.000 12.05, satış 1.000", "2027-06-01", "2026-12-05", 1000, 1000, "2026-12-05"], ["S6 elle Alacak 1.000 (12.05)", "2027-06-01", "2026-12-05", 1000, 1000, "2026-12-01", "credit"], ["S7 fatura 12.05 + elle Alacak 1.000 12.05", "2027-06-01", "2026-12-05", 1000, 1000, "2026-12-05", "credit"], ["S8 fatura 12.05, tahsilat satıştan SONRA değil önce 1.500, satış 1.500", "2027-06-01", "2026-12-05", 1500, 1500, "2026-12-05"]];
  kur.sort((x, y) => ((x[5] || "2026-12-01") < (y[5] || "2026-12-01") ? -1 : 1));
  let n = 0;
  for (const [ad, vade, tg, t, s, fg = "2026-12-01", tur = "in"] of kur) {
    const C = (await ok("cari", api.post("/api/workspace/accounts", { name: ad.slice(0, 2), type: "customer", registeredOn: "2026-09-01" }))).id;
    const f0 = await ok("fatura", api.post("/api/workspace/invoices", { kind: "sale", accountId: C, issueDate: fg, lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", ...(vade ? { dueDate: vade } : {}) }, force: true, cashForce: true }));
    const f = await ok("f", api.get(`/api/workspace/invoices/${f0.id}`));
    if (t) await ok("in", api.post(`/api/workspace/accounts/${C}/entries`, { kind: tur, amount: String(t), method: "bank", date: tg, similarOk: true }));
    await ok("satış", api.post(`/api/workspace/stock/${urun}/moves`, { kind: "out", qty: "1", unitPrice: String(s), pay: "account", method: "cash", accountId: C, date: "2026-12-05", force: true, installments: { count: 2, firstDue: "2027-03-01" } }));
    const K = (await ok("c", api.get(`/api/workspace/accounts/${C}`))).plans[0].id;
    is.push({ fg, ad, C, f, K, s, n: n += 1 });
  }
  await ok("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
  for (const x of is) {
    const once = (await ok("p", api.get(`/api/workspace/plans/${x.K}`))).totals;
    const r = await ok("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: x.C, originalId: x.f.id, issueDate: "2027-01-20", lines: [{ originLineId: x.f.lines[0].id, qty: 1 }], payment: {}, force: true, cashForce: true }));
    const t = (await ok("p", api.get(`/api/workspace/plans/${x.K}`))).totals;
    const j = JSON.parse(store.get("SELECT payment_json AS j FROM invoices WHERE id = ?", r.id).j);
    const cari = (await ok("c", api.get(`/api/workspace/accounts/${x.C}`))).totals.balance;
    const inv = [{ id: x.f.id, kind: "sale", status: "issued", accountId: x.C, planId: "", rest: 90000, date: x.fg, planSeqAt: 0 }, { id: r.id, kind: "sale_return", status: "issued", accountId: x.C, originalId: x.f.id, lockKept: true, planSeqAt: 1, tryPayable: 30000, cashRows: [] }];
    const p = g => ({ accountId: x.C, covers: true, total: Math.round(t.total * 100), paid: 0, order: 1, registeredOn: g });
    const own = k8Left(p("2026-10-18"), inv);
    const orta = (t.collectLeft + own / 100) / 2;
    const res = await api.post(`/api/workspace/plans/${x.K}/entries`, { kind: "in", amount: orta.toFixed(2), method: "bank", date: "2027-02-15", similarOk: true });
    console.log(`${x.ad}\n   iade öncesi görünen ${once.queueRemaining}; iade 300 sonrası toplam ${t.total} kendi ${t.ownRemaining} görünen ${t.queueRemaining} SINIR ${t.collectLeft} · bakiye ${cari} · keptCovers ${JSON.stringify(j.keptCovers)} coverCuts ${JSON.stringify(j.coverCuts)}\n   motor (kart günü D0): aday ${heldCoverCandidate(p("2026-10-18"), inv)}, sınır ${own / 100}; kartın gerçek günüyle aday ${heldCoverCandidate(p("2026-12-05"), inv)} | ${orta} TL → motor ${orta * 100 > own ? "plan-overpay" : "kabul"} bekler, program ${res.status} ${res.data?.code || res.code || ""} ${orta * 100 <= own === res.status < 300 ? "" : " <<< YALANCI KIRMIZI"}`);
  }
} finally { await a.close(); rmSync(root, { recursive: true, force: true }); }
process.exit(0);
