// dk-p2c: dk-p2 ortak.mjs (8a7212582) AYNEN kopyası.
// dk-p2 ortak yardımcıları: KOD kökü (KOK ortam değişkeni) programın kendi test yardımcılarıyla açılır — gerçek program, API'den veri.
import { pathToFileURL } from "node:url";
import path from "node:path";
export const KOK = process.env.KOK;
if (!KOK) throw new Error("KOK yok");
const imp = rel => import(pathToFileURL(path.join(KOK, rel)).href);
await imp("test/fixtures/surec-saati-sabah.mjs");
export const { boot, must } = await imp("test/banka-210-ortak.mjs");
export const { devirliKur } = await imp("test/fixtures/devir-d4a-yeni-yil.mjs");
export const ENV = { HUKUK_LICENSE_URL: "http://127.0.0.1:9" };
export const K = "2026-12-31";
let seq = 0;
export const pay = { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2027-03-31" };
export const inv = (api, kind, accountId, issueDate, price, name, vatRate = 20, extra = {}) =>
  must(`${kind} ${issueDate}`, api.post("/api/workspace/invoices", { kind, accountId, number: kind.startsWith("purchase") ? `A-${issueDate}-${(seq += 1)}` : undefined, issueDate, lines: [{ name, qty: 1, unitPrice: price, discountRate: 0, vatRate }], payment: pay, force: true, ...extra }));
export const iade = async (side, kind, original, accountId, issueDate) => {
  const lines = side.store.all("SELECT id FROM invoice_lines WHERE invoice_id = ? ORDER BY rowid", original.id);
  return must(`${kind} ${issueDate}`, side.api.post("/api/workspace/invoices", { kind, accountId, originalId: original.id, number: kind.startsWith("purchase") ? `I-${issueDate}-${(seq += 1)}` : undefined, issueDate, lines: lines.map(l => ({ originLineId: l.id, qty: 1 })), payment: pay, force: true }));
};
export const cancel = (api, id) => must(`iptal ${id}`, api.del(`/api/workspace/invoices/${id}?reason=hata&force=1&cashForce=1`));
export const offsetRaw = (api, month) => api.post("/api/workspace/tax/vat-offset", { month });
export const offset = async (api, month) => (await must(`mahsup ${month}`, offsetRaw(api, month))).offset;
export const previewMonth = async (api, month) => must(`ön izleme ${month}`, api.get(`/api/workspace/tax/vat-offset?month=${month}`));
export const offsets = async api => (await must("mahsup listesi", api.get("/api/workspace/tax/vat-offset"))).offsets || [];
export const active = async api => (await offsets(api)).filter(r => r.status === "active");
export const listView = async api => (await active(api)).map(r => [r.month, r.outMinor, r.inMinor, r.payableMinor, r.carryOutMinor, r.stale ? "DEGISTI" : "etkin"]);
export const reverse = async (api, month) => {
  const t = (await active(api)).find(i => i.month === month);
  if (!t) throw new Error(`${month} etkin mahsubu yok`);
  return must(`${month} Geri Al`, api.post(`/api/workspace/tax/vat-offset/${t.id}/reverse`, {}));
};
export async function preview(api, cutoff = K) {
  const s = await api.post("/api/admin/devir/preview", { company: "sirket-001", cutoff, option: "borc-alacak" });
  if (s.status !== 200) return { state: "start-" + s.status, data: s.data };
  for (let i = 0; i < 2400; i += 1) {
    const job = (await api.get(`/api/admin/devir/preview/${s.data.id}`)).data;
    if (job.state !== "running") return { state: job.state, durdurur: job.result?.onDenetim?.durdurur || [], uyarir: job.result?.onDenetim?.uyarir || [], job };
    await new Promise(r => setTimeout(r, 50));
  }
  throw new Error("ön izleme bitmedi");
}
export const kdvRows = list => list.filter(r => /kdv/.test(r.kod)).map(r => ({ kod: r.kod, ayrinti: (r.ayrinti || []).map(a => a.ay), yeniden: r.yenidenMahsupAylari, neOldu: r.neOldu, neden: r.neden, neYapmali: r.neYapmali }));
export const mizan = async (api, from = "2027-01-01", to = "2027-02-28") => {
  const trial = (await must("mizan", api.get(`/api/workspace/ledger?from=${from}&to=${to}`))).trial?.accounts || [];
  const bal = code => Math.round((Number(trial.find(r => String(r.code) === code)?.balance) || 0) * 100);
  return { m191: bal("191"), m190: bal("190"), m360: bal("360"), m391: bal("391") };
};
export const vatOpen = store => { try { return store.all("SELECT account, period, minor FROM vat_openings WHERE devir_run <> '' AND minor <> 0 ORDER BY account, period").map(r => [r.account, r.period, r.minor]); } catch (e) { return "okunamadı: " + e.message; } };
export const ozet = async (api, from, to) => {
  const d = await must("KDV Özeti", api.get(`/api/workspace/report-center/kdv-ozeti?from=${from}&to=${to}`));
  const g = d.headers.indexOf("Belge Türü"), k = d.headers.indexOf("KDV");
  const S = Object.fromEntries(d.summary);
  const pick = ["Önceki Dönemden Devreden KDV", "Ödenecek KDV", "Sonraki Döneme Devreden KDV"].map(n => S[n]);
  const notes = d.rows.filter(r => !["Satış", "Serbest Meslek Makbuzu", "Satıştan İade", "Alış", "Alıştan İade"].includes(r[g])).map(r => [r[0], r[g], r[k]]);
  return { devreden_odenecek_sonraki: pick, notes, mahsupNotu: S["Mahsuptan Sonra Değişen Ay"] || null, zincir: S["Zincirle Uyuşmayan Mahsup Fişi"] || null };
};
export const sides = [];
export async function kapat() { for (const s of sides.reverse()) await s.server?.close?.().catch?.(() => {}); }
export const out = (label, value) => console.log(`${label}: ${JSON.stringify(value)}`);
