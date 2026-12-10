// dk-s7 (b): KTA-2 / S-KC37-1 = B — kilitli dönemde faturaya BAĞLI POS tahsilatının kilitten sonraki iadesi (DEVİRSİZ dosya). Uçlar:
//   K1 iade kilit + 1 günü (01.01.2027); K2 iade KİLİT GÜNÜ (31.12.2026) kilit konduktan SONRA yazılmaya çalışılır; K3 iki iade (02.01 + 03.01);
//   K4 kilitsiz dönem tahsilatı (10.01.2027) + iade 12.01 (S-SUR-1 = B AYNEN beklenir); K5 kısmi iade kilitten ÖNCE yazılır (29.12 → kilitsiz yazılmış);
//   sonra Kilidi Kaldır → oku → Yeniden Kilitle 31.12 → oku. Aynı betik eski (t252-s7-oncesi) ve yeni (t252-s7-d) kodla; fark = KTA-2'nin istediği mi?
// Koşu: ROOT=<kod kökü> TZ=<dilim> node b-pos-iade-kilit.mjs > çıktı.json
import { mkdirSync, mkdtempSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const ROOT = process.env.ROOT;
const imp = p => import(pathToFileURL(path.join(ROOT, p)).href);
const { boot, must } = await imp("test/banka-210-ortak.mjs");
const { removeTestDir } = await imp("test/helpers.mjs");
const root = mkdtempSync(path.join(process.env.TMPDIR || "/root/destek-ortam/dk-s7/tmp", "bp-"));
const dataDir = path.join(root, "data");
mkdirSync(dataDir, { recursive: true });
const s = await boot({ dataDir, backupDir: path.join(root, "backups"), now: { time: "2027-01-20T10:00:00+03:00", fixed: true }, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
const api = s.api;
const out = { tz: process.env.TZ || "", adim: {} };
const kaydet = async (ad, pr) => { const r = await pr; out.adim[ad] = `${r.status}${r.status === 200 ? "" : " " + String(r.data?.code || "") + " " + String(r.data?.error || JSON.stringify(r.data)).slice(0, 300)}`; return r; };
try {
  const b = await must("banka", api.post("/api/workspace/bank/accounts", { bankName: "Ziraat Bankası", name: "POS Bankası", kind: "demand", currency: "TRY", opening: { date: "2026-11-01", amount: "0,00", confirmed: true } }));
  const bid = b.id || b.account?.id;
  await must("usePos", api.put(`/api/workspace/bank/accounts/${bid}`, { usePos: true }));
  const p = await must("pos", api.post("/api/workspace/bank/pos", { name: "POS", bankAccountId: bid, providerKind: "bank", tax: "bsmv_incl", valorRule: "calendar", valorDays: 1, installmentPayout: "monthly", refundCommission: "none", provisionDays: 0, validFrom: "2026-10-31", rates: [{ installments: 1, rate: "2", valorDays: 1 }] }));
  const posId = p.id || p.pos?.id;
  const ids = {};
  const cari = async k => (ids[k] = { acc: (await must(k, api.post("/api/workspace/accounts", { name: `${k} POS İadeli`, type: "customer", registeredOn: "2026-11-01" }))).id });
  const fatura = async (k, gun) => (ids[k].inv = (await must(`${k} fatura`, api.post("/api/workspace/invoices", { kind: "sale", accountId: ids[k].acc, issueDate: gun, dueDate: gun, lines: [{ name: "Hizmet", qty: 1, unitPrice: 800, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }))).id);
  const tahsil = async (k, gun) => {
    await must(`${k} POS tahsilat`, api.post(`/api/workspace/accounts/${ids[k].acc}/entries`, { kind: "in", amount: "800", date: gun, method: "card", posId, installments: 1, cashForce: true, similarOk: true, note: `${k}-tah`, invoiceId: ids[k].inv }));
    const g = await must("cari", api.get(`/api/workspace/accounts/${ids[k].acc}`));
    const e = (g.entries || []).find(x => x.note === `${k}-tah`);
    const satis = await must("satışlar", api.get(`/api/workspace/bank/pos/sales?row=${encodeURIComponent(`account_entries:${e.id}`)}`));
    ids[k].sale = (satis.sales || []).find(x => x.kind === "sale")?.id;
  };
  const iade = (k, tutar, gun, ad) => kaydet(ad, api.post(`/api/workspace/bank/pos/sales/${ids[k].sale}/refund`, { amount: tutar, date: gun, note: ad }));
  const kilit = (gun, ad) => kaydet(ad, api.put("/api/admin/period-lock", { lockedUntil: gun, force: true }));
  for (const k of ["K1", "K2", "K3", "K5"]) { await cari(k); await fatura(k, "2026-12-30"); await tahsil(k, "2026-12-30"); }
  await iade("K5", "100", "2026-12-30", "K5 iade kilitten önce (30.12)");
  await kilit("2026-12-31", "kilit 31.12");
  await iade("K1", "200", "2027-01-01", "K1 iade kilit+1 (01.01)");
  await iade("K2", "200", "2026-12-31", "K2 iade kilit günü (31.12)");
  await iade("K3", "100", "2027-01-02", "K3 iade 1 (02.01)");
  await iade("K3", "150", "2027-01-03", "K3 iade 2 (03.01)");
  await iade("K5", "100", "2027-01-04", "K5 iade 2 kilitten sonra (04.01)");
  await cari("K4"); await fatura("K4", "2027-01-10"); await tahsil("K4", "2027-01-10");
  await iade("K4", "200", "2027-01-12", "K4 iade kilitsiz dönem (12.01)");
  const oku = async () => {
    const r = {};
    for (const [k, v] of Object.entries(ids)) {
      const g = await must("cari", api.get(`/api/workspace/accounts/${v.acc}`));
      const inv = await must("fatura", api.get(`/api/workspace/invoices/${v.inv}`));
      const pick = o => Object.fromEntries(Object.entries(o || {}).filter(([x, y]) => y === null || typeof y !== "object"));
      r[k] = {
        totals: pick(g.totals),
        entries: (g.entries || []).map(e => [e.kind, e.amountMinor ?? e.amount, e.date, e.dueDate ?? "", e.note ?? "", e.invoiceId ? "fatura" : ""].join(" | ")),
        fatura: Object.fromEntries(Object.entries(pick(inv)).filter(([x]) => /open|remain|paid|status|kalan|acik|balance|due/i.test(x))),
      };
    }
    const integ = await must("Mutabakat", api.get("/api/workspace/ledger/integrity"));
    r.mutabakat = { ok: integ.ok, bozuk: (integ.checks || []).filter(c => c.ok === false).map(c => c.id || c.key || c.name) };
    const acik = await api.get("/api/workspace/reports/acik-faturalar?from=2000-01-01&to=2099-12-31");
    r.acikFaturalarDurum = acik.status;
    return r;
  };
  out.kilitli = await oku();
  await kilit("", "Kilidi Kaldır");
  out.kilitsiz = await oku();
  await kilit("2026-12-31", "Yeniden Kilitle 31.12");
  out.yenidenKilitli = await oku();
} catch (e) {
  out.hata = String(e?.stack || e).slice(0, 2000);
} finally {
  await s.server.close?.();
  try { removeTestDir(root); } catch {}
}
process.stdout.write(JSON.stringify(out, null, 1) + "\n");
process.exit(0);
