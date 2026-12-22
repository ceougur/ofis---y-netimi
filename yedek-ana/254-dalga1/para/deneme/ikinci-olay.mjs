// Ana oturum, 22.12.2026 — dk-motor P1'in yeniden üretimi ve genişliği: kilit varken F1'e iade (kart K1 sınıfta) → İKİNCİ OLAY → kilit kalkar. Beklenen: aynı adımlar kilitsiz (N) cari. node ikinci-olay.mjs <kök>
import { mkdtempSync, rmSync } from "node:fs"; import path from "node:path"; import { tmpdir } from "node:os"; import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const kok = path.resolve(process.argv[2] || ".");
const { CURRENT, bootVersion } = await import(pathToFileURL(`${kok}/test/guvenilirlik/surumler.mjs`).href);
const W = "/api/workspace", OPEN = { cash: [], cheques: [], endorse: [], rest: "open" };
const root = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "io-"));
const a = await bootVersion(CURRENT, { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), now: "2027-02-15T07:00:00+03:00", integrityScan: false });
const api = await a.login();
const ok = async (n, pr) => { const r = await pr; if (r.status > 299) throw new Error(`${n}: ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`); await new Promise(x => setTimeout(x, 8)); return r.data?.data ?? r.data; };
const fatura = async (C, g, adet = 3, lines = null) => { const f = await ok("fatura", api.post(`${W}/invoices`, { kind: "sale", accountId: C, issueDate: g, lines: lines || [{ name: "Hizmet", qty: adet, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: OPEN, force: true, cashForce: true })); return ok("f", api.get(`${W}/invoices/${f.id}`)); };
const iade = (C, f, g, qty = 1) => ok("iade", api.post(`${W}/invoices`, { kind: "sale_return", accountId: C, originalId: f.id, issueDate: g, lines: [{ originLineId: f.lines[0].id, qty }], payment: {}, force: true, cashForce: true }));
const kilit = d => ok(`kilit ${d || "yok"}`, api.put("/api/admin/period-lock", { lockedUntil: d, force: true }));
const urun = (await ok("ürün", api.post(`${W}/stock`, { name: "Mal", unit: "Adet", minQty: "", unitPrice: "100", openingQty: "100", openingCash: false, openingDate: "2026-09-01" }))).id;
const OLAY = {
  "ikinci olay yok": null,
  "aynı faturaya ikinci iade 300": o => iade(o.C, o.f1, "2027-01-25"),
  "Ocak faturasının iadesi 300 (kartsız, kilitsiz)": o => iade(o.C, o.fj, "2027-01-25"),
  "Ocak faturasının iptali 900": o => ok("iptal", api.post(`${W}/invoices/${o.fj.id}/cancel`, { reason: "vazgeçti", force: true, cashForce: true, stockForce: true })),
  "faturasız stok iadesi 100": o => ok("stok iadesi", api.post(`${W}/stock/${urun}/moves`, { pay: "account", accountId: o.C, note: "iade", kind: "in", isReturn: true, qty: "1", unitPrice: "100", date: "2027-01-25", force: true, cashForce: true })),
  "Alacak Yaz 100": o => ok("alacak", api.post(`${W}/accounts/${o.C}/entries`, { kind: "credit", amount: "100", date: "2027-01-25", note: "indirim" })),
  "karttan tahsilat 100": o => ok("tahsilat", api.post(`${W}/plans/${o.k1}/entries`, { kind: "in", amount: "100", method: "cash", date: "2027-01-25", cashForce: true, similarOk: true })),
};
const oku = async o => { const t = (await ok("p", api.get(`${W}/plans/${o.k1}`))).totals, c = (await ok("c", api.get(`${W}/accounts/${o.C}`))).totals; return { Toplam: t.total, Kalan: t.queueRemaining ?? t.remaining, sinir: t.collectLeft ?? t.ownRemaining, bakiye: c.balance, gecikmis: c.overdueDebt }; };
const s = x => `Toplam ${x.Toplam} · Kalan ${x.Kalan} · sınır ${x.sinir} · bakiye ${x.bakiye} · gecikmiş ${x.gecikmis}`;
try {
  const kisi = {};
  for (const ad of Object.keys(OLAY)) for (const tip of ["N", "Y"]) { const o = (kisi[`${ad}|${tip}`] = {}); o.C = (await ok("cari", api.post(`${W}/accounts`, { name: `${ad} ${tip}`, type: "customer", registeredOn: "2026-09-01" }))).id; o.f1 = await fatura(o.C, "2026-12-01"); const k = await ok("kart", api.post(`${W}/plans`, { name: "K", registeredOn: "2026-12-02", total: "900", accountId: o.C, mode: "auto", count: "3", firstDue: "2027-02-01", coversBalance: true })); o.k1 = k.id ?? k.plan?.id; o.fj = await fatura(o.C, "2027-01-10"); }
  const adimlar = async tip => { for (const [ad, f] of Object.entries(OLAY)) { const o = kisi[`${ad}|${tip}`]; await iade(o.C, o.f1, "2027-01-25"); if (f) { try { await f(o); } catch (e) { o.hata = e.message; } } o.once = await oku(o); } };
  await adimlar("N"); await kilit("2026-12-31"); await adimlar("Y"); await kilit("");
  for (const ad of Object.keys(OLAY)) { const n = kisi[`${ad}|N`], y = kisi[`${ad}|Y`]; const son = await oku(y), dogru = await oku(n); console.log(`${JSON.stringify(son) === JSON.stringify(dogru) ? "AYNI  " : "FARKLI"} ${ad}${n.hata || y.hata ? `  HATA ${n.hata || y.hata}` : ""}\n     kilitli: ${s(y.once)}\n     kilit kalkınca: ${s(son)}\n     hiç kilitsiz: ${s(dogru)}`); }
} finally { await a.close(); rmSync(root, { recursive: true, force: true }); }
process.exit(0);
