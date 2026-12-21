// DAR KONTROL dk-msuxb — ortak yardımcı. AGAC: sınanan ağaç (varsayılan: bu depo). Aynı adım listesi ya çalışma yılında (kâhin) ya düzeltme oturumunda yürür.
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { pathToFileURL, fileURLToPath } from "node:url";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
export const AGAC = process.env.AGAC || path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
const imp = rel => import(pathToFileURL(path.join(AGAC, rel)).href);
export const F = await imp("test/fixtures/devir-d4b2-ortak.mjs");
export const Y = await imp("test/fixtures/d4c2-yenile-ortak.mjs");
export const G = await imp("test/fixtures/devir-d4c1-ortak.mjs");
export const A = await imp("server/lib/devir/archives.mjs");
export const { K, NOW, at, must, boot, takas, restart, ROOT } = F;
export const { oturum, yenileBaslat, bitir, read, acilislar } = Y;
export const servers = [];
export const kapat = async () => { for (const s of servers) await s.app.close().catch(() => {}); };
export async function ac(name, options = {}) {
  const side = await boot({ now: NOW, ...options });
  servers.push(side.server);
  side.company = name === "001" ? ROOT : (await must("002", side.api.post("/api/companies", { name }))).company.id;
  return side;
}
const ACIK = { cash: [], cheques: [], endorse: [], rest: "open" };
export const arsivOf = side => A.archiveFileOf(G.dataDirOf(side, side.company), K.slice(0, 4));
export const liveOf = side => G.liveOf(side, side.company);
/** Ortak veri: borç 700 (30.12), taksitsiz KDV'li satış faturası, alışı olmayan ürün (kart 100, 10 adet parasız giriş), alışlı ürün, kasa. */
export async function veri(side) {
  const { api, company } = side;
  const post = (l, u, b) => must(l, api.post(at(u, company), b));
  const ids = {};
  ids.cari = (await post("cari", "/api/workspace/accounts", { name: "Cari Bir", type: "customer" })).id;
  ids.cari2 = (await post("cari", "/api/workspace/accounts", { name: "Cari İki", type: "customer" })).id;
  await post("kasa", "/api/workspace/cash/opening", { amount: "5000", date: "2026-01-01" });
  ids.urun = (await post("ürün", "/api/workspace/stock", { name: "Kart Ürünü", unit: "Adet", minQty: "", unitPrice: "100", openingQty: "", openingCash: false, openingDate: "" })).id;
  await post("giriş", `/api/workspace/stock/${ids.urun}/moves`, { pay: "none", note: "sayım", kind: "in", qty: "10", date: "2026-06-01" });
  ids.urun2 = (await post("ürün2", "/api/workspace/stock", { name: "Alışlı Ürün", unit: "Adet", minQty: "", unitPrice: "", openingQty: "", openingCash: false, openingDate: "" })).id;
  await post("giriş2", `/api/workspace/stock/${ids.urun2}/moves`, { pay: "cash", note: "alış", kind: "in", qty: "5", unitPrice: "60", date: "2026-06-02", cashForce: true });
  const e = await post("borç", `/api/workspace/accounts/${ids.cari}/entries`, { kind: "debt", amount: "700", date: "2026-12-30", note: "Aralık" });
  ids.entry = e.entry?.id || e.entryId || e.id;
  await post("kasa gider", "/api/workspace/cash", { kind: "out", amount: "25", date: K, description: "K gideri" });
  await post("kasım gider", "/api/workspace/cash", { kind: "out", amount: "11", date: "2026-11-10", description: "Kasım gideri" });
  await post("fatura", "/api/workspace/invoices", { kind: "sale", accountId: ids.cari2, issueDate: "2026-12-10", lines: [{ name: "Hizmet", qty: 1, unitPrice: 600, discountRate: 0, vatRate: 0 }], payment: { ...ACIK, dueDate: "2027-01-10" }, force: true });
  await must("ilk kilit", api.put(at("/api/admin/period-lock", company), { lockedUntil: K }));
  return ids;
}
/** Adım: çalışma yılı (job yok) ya da oturum. Dönüş: yanıt (kilitte freeze). */
export async function adim(side, ids, job, [tur, ...a]) {
  const { api, company } = side;
  const u = p => (job ? oturum(p, company, job) : at(p, company));
  if (tur === "kilit") return must(`kilit ${a[0]}`, api.put(u("/api/admin/period-lock"), { lockedUntil: a[0] }));
  if (tur === "fiyat") return must(`fiyat ${a[0]}`, api.put(u(`/api/workspace/stock/${ids.urun}`), { unitPrice: String(a[0]) }));
  if (tur === "borc") return must(`borç ${a[0]}`, api.put(u(`/api/workspace/accounts/${ids.cari}/entries/${ids.entry}`), { kind: "debt", amount: String(a[0]), date: "2026-12-30", note: "Aralık" }));
  if (tur === "gider") return must(`gider ${a[1]}`, api.post(u("/api/workspace/cash"), { kind: "out", amount: String(a[0]), date: a[1], description: `gider ${a[1]}` }));
  if (tur === "fatura") return must(`fatura ${a[1]}`, api.post(u("/api/workspace/invoices"), { kind: "sale", accountId: ids.cari, issueDate: a[1], lines: [{ name: "Hizmet", qty: 1, unitPrice: a[0], discountRate: 0, vatRate: 0 }], payment: { ...ACIK, dueDate: "2027-02-20" }, force: true }));
  if (tur === "alis") return must(`alış ${a[2]}`, api.post(u(`/api/workspace/stock/${ids.urun}/moves`), { pay: "cash", note: "geç gelen alış", kind: "in", qty: String(a[0]), unitPrice: String(a[1]), date: a[2], cashForce: true }));
  throw new Error(tur);
}
const UUID = /[0-9a-f]{8}-[0-9a-f-]{27}/g;
const sade = v => JSON.parse(JSON.stringify(v, (k, x) => (/^(id|itemId|no|runId|accountId|instanceId|at|createdAt|checkedAt|ms|durationMs|time|startedAt|finishedAt)$/.test(k) ? undefined : typeof x === "string" ? x.replace(UUID, "#") : x)) ?? "null");
/** Raporlar: url(p) adres kurar (çalışma yılı / oturum / arşiv / yeni yıl). */
export async function raporlar(api, url, gunler = ["2026-11-30", "2026-12-29", "2026-12-30", K]) {
  const out = {};
  const al = async (ad, p) => { const r = await api.get(url(p)); out[ad] = r.status === 200 ? sade(r.data) : { status: r.status, hata: r.data?.error }; };
  for (const g of gunler) {
    await al(`bilanco ${g}`, `/api/workspace/financial-statements/balance-sheet?date=${g}`);
    await al(`stok ${g}`, `/api/workspace/financial-statements/stock-valuation?date=${g}`);
    await al(`mizan ${g}`, `/api/workspace/ledger?from=2026-01-01&to=${g}`);
  }
  await al("gelir", `/api/workspace/financial-statements/income-statement?from=2026-01-01&to=${K}`);
  const i = await api.get(url("/api/workspace/ledger/integrity"));
  out.mutabakat = { ok: i.data.ok, kirmizi: (i.data.failures || i.data.checks || []).filter(c => c.ok === false).map(c => `${c.name}: ${(c.sample || []).join("; ")}`) };
  return out;
}
export const donmus = file => ({
  satir: read(file, "SELECT date, account, sub, line_no, seq IS NULL AS sq, debit_minor, credit_minor, source, rule_version FROM ledger_snapshots WHERE date <= (SELECT through FROM ledger_snapshot_runs WHERE state='done' ORDER BY no DESC LIMIT 1) ORDER BY date, run, run_seq"),
  bayat: read(file, "SELECT COUNT(*) AS n FROM ledger_snapshots WHERE date > (SELECT through FROM ledger_snapshot_runs WHERE state='done' ORDER BY no DESC LIMIT 1)")[0].n,
  kosu: read(file, "SELECT no, kind, state, from_date, through, rule_version, state_lines, state_debit, state_credit, state_weight, line_count, entry_count FROM ledger_snapshot_runs ORDER BY no"),
  kart: read(file, "SELECT c.run, i.name, c.unit_price AS f FROM ledger_valuation_cards c JOIN stock_items i ON i.id = c.item_id JOIN ledger_snapshot_runs r ON r.no = c.run WHERE r.state='done' ORDER BY c.run, i.name"),
});
export function fark(a, b, yol = "", out = []) {
  if (out.length > 40) return out;
  if (a && b && typeof a === "object" && typeof b === "object") {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) fark(a[k], b[k], `${yol}/${k}`, out);
  } else if (a !== b) out.push(`${yol}: ${JSON.stringify(a)?.slice(0, 160)} ≠ ${JSON.stringify(b)?.slice(0, 160)}`);
  return out;
}
export const nedenMetni = job => (job.nedenler || []).map(n => n.metin || JSON.stringify(n)).join("\n---\n");
