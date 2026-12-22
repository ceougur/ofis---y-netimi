// Ana oturum, 22.12.2026 — P1'in OLAĞAN hâli var mı: carinin BÜTÜN borcu tek Mevcut Borç kartında (900); kilit 31.12; F1'e iade 300; Ocak'ta 300'lük satış ve onun iadesi / iptali; sonra kilit İLERİ alınır (31.01 — aylık kapanış) ya da kalkar.
// Beklenen: aynı adımlar hiç kilitsiz caride. node tek-kart-olagan.mjs <kök>
import { mkdtempSync, rmSync } from "node:fs"; import path from "node:path"; import { tmpdir } from "node:os"; import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const kok = path.resolve(process.argv[2] || ".");
const { CURRENT, bootVersion } = await import(pathToFileURL(`${kok}/test/guvenilirlik/surumler.mjs`).href);
const W = "/api/workspace", OPEN = { cash: [], cheques: [], endorse: [], rest: "open" };
const root = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "to-"));
const a = await bootVersion(CURRENT, { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), now: "2027-02-15T07:00:00+03:00", integrityScan: false });
const api = await a.login();
const ok = async (n, pr) => { const r = await pr; if (r.status > 299) throw new Error(`${n}: ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`); await new Promise(x => setTimeout(x, 8)); return r.data?.data ?? r.data; };
const fatura = async (C, g, qty) => { const f = await ok("fatura", api.post(`${W}/invoices`, { kind: "sale", accountId: C, issueDate: g, lines: [{ name: "Hizmet", qty, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: OPEN, force: true, cashForce: true })); return ok("f", api.get(`${W}/invoices/${f.id}`)); };
const iade = (C, f, qty) => ok("iade", api.post(`${W}/invoices`, { kind: "sale_return", accountId: C, originalId: f.id, issueDate: "2027-01-25", lines: [{ originLineId: f.lines[0].id, qty }], payment: {}, force: true, cashForce: true }));
const kilit = d => ok(`kilit ${d || "yok"}`, api.put("/api/admin/period-lock", { lockedUntil: d, force: true }));
const OLAY = {
  "ikinci olay yok": null,
  "Ocak satışı 300 + iadesi 300": o => iade(o.C, o.fj, 1),
  "Ocak satışı 300 + iptali": o => ok("iptal", api.post(`${W}/invoices/${o.fj.id}/cancel`, { reason: "vazgeçti", force: true, cashForce: true, stockForce: true })),
  "Ocak satışı 300 + tahsilatı 300 (bağsız) + iadesi 300": async o => { await ok("tahsilat", api.post(`${W}/accounts/${o.C}/entries`, { kind: "in", amount: "300", method: "bank", date: "2027-01-25", cashForce: true, similarOk: true })); await iade(o.C, o.fj, 1); },
};
const oku = async o => { const p = await ok("p", api.get(`${W}/plans/${o.k1}`)); const t = p.totals, c = (await ok("c", api.get(`${W}/accounts/${o.C}`))).totals; return `Toplam ${t.total} · Kalan ${t.queueRemaining ?? t.remaining} · sınır ${t.collectLeft ?? t.ownRemaining} · bakiye ${c.balance} · gecikmiş ${c.overdueDebt}`; };
try {
  const kisi = {}; const HAL = ["N", "ILERI", "KALK"];
  for (const ad of Object.keys(OLAY)) for (const tip of HAL) { const o = (kisi[`${ad}|${tip}`] = {}); o.C = (await ok("cari", api.post(`${W}/accounts`, { name: `${ad} ${tip}`, type: "customer", registeredOn: "2026-09-01" }))).id; o.f1 = await fatura(o.C, "2026-12-01", 3); const k = await ok("kart", api.post(`${W}/plans`, { name: "K", registeredOn: "2026-12-02", total: "900", accountId: o.C, mode: "auto", count: "3", firstDue: "2027-02-01", coversBalance: true })); o.k1 = k.id ?? k.plan?.id; }
  const adimlar = async tip => { for (const [ad, f] of Object.entries(OLAY)) { const o = kisi[`${ad}|${tip}`]; if (f) o.fj = await fatura(o.C, "2027-01-20", 1); } for (const [ad, f] of Object.entries(OLAY)) { const o = kisi[`${ad}|${tip}`]; await iade(o.C, o.f1, 1); if (f) await f(o); o.once = await oku(o); } };
  // satış ve iade serileri tarih sırası ister: önce bütün Ocak satışları (20.01), sonra bütün iadeler (25.01)
  await adimlar("N"); await kilit("2026-12-31"); for (const tip of ["ILERI", "KALK"]) await adimlar(tip);
  await kilit("2027-01-31"); for (const ad of Object.keys(OLAY)) kisi[`${ad}|ILERI`].son = await oku(kisi[`${ad}|ILERI`]);
  const oku3 = async g => { for (const ad of Object.keys(OLAY)) kisi[`${ad}|KALK`][g] = await oku(kisi[`${ad}|KALK`]); };
  await kilit("2026-11-30"); await oku3("geri"); await kilit("2026-12-31"); await oku3("geriKon"); await kilit(""); await oku3("son"); await kilit("2026-12-31"); await oku3("yeniden"); await kilit("2027-01-31"); await oku3("ileri");
  for (const ad of Object.keys(OLAY)) { const n = await oku(kisi[`${ad}|N`]); console.log(`${ad}\n     hiç kilitsiz        : ${n}\n     kilitli (31.12)     : ${kisi[`${ad}|ILERI`].once}\n     kilit 31.01'e alındı: ${kisi[`${ad}|ILERI`].son}${kisi[`${ad}|ILERI`].son === n ? "" : "  ← FARKLI"}\n     kilit 30.11'e geri   : ${kisi[`${ad}|KALK`].geri}\n     sonra yeniden 31.12 : ${kisi[`${ad}|KALK`].geriKon}\n     kilit kalktı        : ${kisi[`${ad}|KALK`].son}\n     sonra yeniden 31.12 : ${kisi[`${ad}|KALK`].yeniden}\n     sonra 31.01         : ${kisi[`${ad}|KALK`].ileri}`); }
} finally { await a.close(); rmSync(root, { recursive: true, force: true }); }
process.exit(0);
