// dk-msux ortak yardımcılar. DEPO=<kod kopyası> (yoksa bu ağaç). Program API'si; sahte saat; lisans servisi kapalı.
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
export const ROOT = process.env.DEPO ? path.resolve(process.env.DEPO) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "..");
export const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
const h = await imp("test/helpers.mjs");
const d = await imp("test/fixtures/devir-d4b2-ortak.mjs");
const c1 = await imp("test/fixtures/devir-d4c1-ortak.mjs");
const y = await imp("test/fixtures/d4c2-yenile-ortak.mjs");
const arc = await imp("server/lib/devir/archives.mjs");
export const { K, NOW, at, boot, takas, restart } = d;  export const { previewOf } = await imp("test/fixtures/devir-d4b1-ortak.mjs");
export const { dataDirOf, liveOf, must } = c1;
export const { acilislar, bitir, oturum, read, yenileBaslat, yenileBekle } = y;
export const { archiveFileOf } = arc;
export const kurus = v => Math.round((Number(v) || 0) * 100);
export const lockOf = file => read(file, "SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")[0]?.value || "";
const servers = new Set();
export async function ac(name, opt = {}) {
  const side = await boot({ now: NOW, ...opt });
  servers.add(side.server);
  side.company = opt.root001 ? "sirket-001" : (await must("002", side.api.post("/api/companies", { name }))).company.id;
  return side;
}
export const kapat = async () => { for (const s of servers) { await s.app.close().catch(() => {}); h.removeTestDir(s.root); } };
export const PAY = { cash: [], cheques: [], endorse: [], rest: "open" };
export const L = (price, qty = 1, vat = 0, name = "Mal") => [{ name, qty, unitPrice: price, discountRate: 0, vatRate: vat }];
/** Adres üretici: job verilirse düzeltme oturumu. */
export const istemci = (side, job = null) => {
  const u = p => (job ? `${p}${p.includes("?") ? "&" : "?"}hofCompany=${side.company}&hofArchive=2026&yenile=${job.id}` : at(p, side.company));
  const wrap = m => (label, p, body) => must(label, side.api[m](u(p), body));
  return { u, post: wrap("post"), put: wrap("put"), get: wrap("get"), kilit: (gun, extra = {}) => must(`kilit ${gun}`, side.api.put(u("/api/admin/period-lock"), { lockedUntil: gun, ...extra })), ham: side.api };
};
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;
const norm = v => JSON.parse(JSON.stringify(v).replace(UUID, "#").replace(/devir-(\d{4})-\d{8}T?\d*-?[0-9a-z]+/gi, "devir-$1-#"));
/** Yeni yılın tam karşılaştırılabilir hâli: açılışlar, cariler, kartlar ve Rapor Merkezi'nin BÜTÜN raporları (2027 ve tarih süzgeci boş). */
export async function hal(side, { raporlar = true } = {}) {
  const c = istemci(side);
  const out = { acilis: acilislar(liveOf(side, side.company)) };
  const list = await c.get("cari listesi", "/api/workspace/accounts?limit=200");
  const rows = list.items || list.accounts || list.rows || [];
  out.cariler = rows.map(r => [r.name, kurus(r.balance), kurus(r.planRemaining), kurus(r.planOwnRemaining)]).sort();
  out.kartlar = {}; out.secenek = {}; out.kilit = lockOf(liveOf(side, side.company));
  for (const r of rows) {
    const card = await c.get("cari kartı", `/api/workspace/accounts/${r.id}`);
    for (const p of card.plans || []) {
      const w = await c.get("kart", `/api/workspace/plans/${p.id}`);
      const pl = w.plan || w;
      out.kartlar[`${r.name}/${p.name}`] = { t: w.totals || pl.totals, i: (pl.items || pl.installments || w.items || []).map(x => [x.dueDate || x.due_date, kurus(x.amount), kurus(x.paid), kurus(x.remaining), x.state || x.status || ""]) };
    }
    for (const side2 of ["sale", "purchase"]) {
      const s = await c.get("seçenek", `/api/workspace/invoices?pay=open&account=${r.id}&side=${side2}&limit=50`);
      out.secenek[`${r.name}/${side2}`] = [...(s.devirKalemleri || []).map(x => [x.number, kurus(x.remaining)]), ...(s.items || s.invoices || []).map(x => [x.number || x.issueDate, kurus(x.open ?? x.remaining)])];
    }
  }
  if (raporlar) {
    out.rapor = {};
    const cat = await c.get("raporlar", "/api/workspace/report-center");
    // İşlem geçmişi doğal olarak farklı (devir yolu); satır sırası rastgele kimlikle değişir → satırlar sıralanır; BNK / Fiş numarası normalleşir.
    const sir = rows => (rows || []).map(r => JSON.stringify(r).replace(/BNK-\d{4}-\d+/g, "BNK").replace(UUID, "#")).sort();
    for (const rep of cat.reports) {
      if (rep.id === "islem-gecmisi") continue;
      const qs = new URLSearchParams({ from: "2027-01-01", to: "2027-01-05" });
      if (rep.accountRequired) { out.rapor[rep.id] = {}; for (const r of rows) { qs.set("account", r.id); const x = await side.api.get(c.u(`/api/workspace/report-center/${rep.id}?${qs}`)); out.rapor[rep.id][r.name] = [x.status, sir(x.data?.rows), x.data?.summary]; } continue; }
      const x = await side.api.get(c.u(`/api/workspace/report-center/${rep.id}?${qs}`));
      out.rapor[rep.id] = [x.status, sir(x.data?.rows), x.data?.summary];
    }
  }
  return norm(out);
}
/** Derin fark listesi (yol: a ↔ b). */
export function fark(a, b, yol = "", out = []) {
  if (out.length > 60) return out;
  if (a && b && typeof a === "object" && typeof b === "object") { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) fark(a[k], b[k], `${yol}/${k}`, out); return out; }
  if (a !== b) out.push(`${yol}: ${JSON.stringify(a)?.slice(0, 160)} <> ${JSON.stringify(b)?.slice(0, 160)}`);
  return out;
}
export const devret = async side => { const done = await takas(side.api, { company: side.company }); if (done.job.state !== "done") throw new Error("DEVİR DURDU: " + (done.job.nedenler || []).map(n => n.metin).join("\n").slice(0, 1500)); return done; };
export const nedenler = job => (job.nedenler || []).map(n => ({ kod: n.kod, baslik: n.baslik, neOldu: n.neOldu, neYapmali: n.neYapmali, nereye: n.nereye }));
