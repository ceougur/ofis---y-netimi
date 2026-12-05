// 2.5.2 D4c TUR 3 — 001'in Devri Yenile'si test yardımcıları (docs/devir/2.5.2-DEVAM/d4c3-tasarim.md §a). Senaryo d4c2-yenile-ortak'ınkiyle AYNI (ders 59 — her beklenen sayı yanlış
// yolların her birinde FARKLI): Aralık borcu 700 → oturumda 900, KDV'li açık fatura 1.000 + 200 (Ocak'ta 400 bağlı tahsilat), oturumda yeni Aralık faturası 500 + 100, Aralık stok çıkışı 1 Adet.
// 001'de takas ve Yenile yeniden başlatmada uygulanır: her iki tarafın canlısı yeniden başlatmadan SONRA okunur. Kâhin: aynı düzeltmeler devirden ÖNCE girilmiş 001'in programın KENDİ devriyle
// ürettiği açılışlar (kod kopyalanmaz).
import assert from "node:assert/strict";
import { ROOT, boot, must, restart, takas } from "./devir-d4b2-ortak.mjs";
import { YIL, yenileBekle, yenileVerisi } from "./d4c2-yenile-ortak.mjs";

/** Adres + şirket (001 sorgusuz). */
export const atq = (url, company = ROOT) => (company === ROOT ? url : `${url}${url.includes("?") ? "&" : "?"}hofCompany=${company}`);
/** Oturum adresi: 001'de de soru işaretiyle başlar (d4c2 yardımcısı 002+ içindir). */
export const oturumOf = (url, company, job) => {
  const base = atq(url, company);
  return `${base}${base.includes("?") ? "&" : "?"}hofArchive=${YIL}&yenile=${job.id}`;
};
/** Aralık düzeltmeleri (d4c2 duzeltmeler'in AYNISI; 001 adresiyle). */
export async function duzeltmeler001(api, company, ids, job) {
  const url = u => (job ? oturumOf(u, company, job) : atq(u, company));
  if (job) await must("Aralık mahsubunu geri al", api.post(url(`/api/workspace/tax/vat-offset/${ids.mahsup}/reverse`), {}));
  if (job) await must("borç düzelt", api.put(url(`/api/workspace/accounts/${ids.c2}/entries/${ids.debt}`), { kind: "debt", amount: "900", date: "2026-12-10", note: "Aralık hizmeti" }));
  await must("yeni Aralık faturası", api.post(url("/api/workspace/invoices"), { kind: "sale", accountId: ids.c3, issueDate: "2026-12-20", lines: [{ name: "Ek Hizmet", qty: 1, unitPrice: 500, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2027-02-20" }, force: true }));
  await must("Aralık stok çıkışı", api.post(url(`/api/workspace/stock/${ids.u}/moves`), { pay: "none", note: "Aralık çıkışı", kind: "out", qty: "1", date: "2026-12-15" }));
  if (job) await must("Aralık mahsubu yeniden", api.post(url("/api/workspace/tax/vat-offset"), { month: "2026-12" }));
}

/** 001'de veri + takaslı devir + yeniden başlatma. corrected: düzeltmeler devirden ÖNCE (kâhin). Dönüş: { side, ids, devirJob }. */
export async function rootWithDevir({ now, corrected = false, track = side => side } = {}) {
  const first = track(await boot(now ? { now } : {}));
  // Kâhin (corrected): d4c2'nin kâhiniyle AYNI yol (borç 900 ile girilir, düzeltmeler mahsuptan önce).
  const ids = await yenileVerisi(first.api, ROOT, { corrected });
  const done = await takas(first.api, { company: ROOT });
  assert.equal(done.job.state, "done", JSON.stringify(done.job.nedenler || []).slice(0, 600));
  const side = track(await restart(first, now ? { now } : {}));
  assert.equal(side.server.app.stagedRestore?.ok, true, side.server.app.stagedRestore?.error);
  return { side, ids, devirJob: done.job };
}
/** Bitir + işin bitişi (001: done + yeniden başlatma). */
export async function bitir001(api, job) {
  const started = await api.post(`/api/admin/devir/yenile/${job.id}/bitir`, {});
  assert.equal(started.status, 200, `bitir: ${started.status} ${JSON.stringify(started.data).slice(0, 400)}`);
  return yenileBekle(api, job.id);
}
/** Arşiv satırının Yenile durumu (GET /api/admin/devir/archives). */
export async function renewStatus(api, company = ROOT, year = YIL) {
  const data = await must("arşivler", api.get("/api/admin/devir/archives"));
  return { row: (data.archives || []).find(item => item.companyId === company && String(item.year) === String(year)) || null, sonYenile: data.sonYenile ?? null };
}
