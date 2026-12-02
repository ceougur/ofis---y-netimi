// 2.5.2 D4b TUR 1 — testlerin ortak senaryosu ve yardımcıları (docs/devir/2.5.2-DEVAM/d4b1-tasarim.md). Veri programın KENDİ API'sinden (ders 17); sayılar veri tabanından / yanıt
// gövdesinden (ders 3). Kuru koşu (kopyada üret → doğrula) programın uçlarıyla başlatılır, bitişi yanıt gövdesinden beklenir; iki çalışma dosyası salt okunur açılarak sayılır.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { boot, must } from "../banka-210-ortak.mjs";

export const K = "2026-12-31";
export const NOW = { time: "2027-01-05T10:00:00+03:00", fixed: true };

/** Canlı dosyanın bayt bayt özeti (ana dosya + -wal). */
export function liveSha(file) {
  const part = name => (existsSync(name) ? createHash("sha256").update(readFileSync(name)).digest("hex") : "");
  const wal = part(`${file}-wal`);
  return wal ? `${part(file)}:${wal}` : part(file);
}
export const dbPathOf = side => side.server.app.config.dbPath;

/** Ön izleme (programın API'si; iş bitene kadar). Dönüş: iş (sonuç dahil). */
export async function previewOf(api, { company = "sirket-001", cutoff = K, option = "borc-alacak" } = {}) {
  const started = await must("ön izleme", api.post("/api/admin/devir/preview", { company, cutoff, option }));
  for (let i = 0; i < 2400; i += 1) {
    const job = (await api.get(`/api/admin/devir/preview/${started.id}`)).data;
    if (job.state !== "running") return job;
    await new Promise(resolve => setTimeout(resolve, 25));
  }
  throw new Error("ön izleme süresi doldu");
}
/** Kuru koşu başlatır (yanıt döner — 200 ya da red). */
export const startApply = (api, body) => api.post("/api/admin/devir/uygula-dene", { company: "sirket-001", cutoff: K, option: "borc-alacak", ...body });
/** Kuru koşunun bitişini bekler; dönüş: iş. */
export async function waitApply(api, id) {
  for (let i = 0; i < 12000; i += 1) {
    const job = (await api.get(`/api/admin/devir/uygula-dene/${id}`)).data;
    if (job.state !== "running") return job;
    await new Promise(resolve => setTimeout(resolve, 25));
  }
  throw new Error("kuru koşu süresi doldu");
}
/** Ön izleme + kuru koşu (bitene kadar). */
export async function applyDry(api, options = {}) {
  const preview = await previewOf(api, options);
  assert.equal(preview.state, "done", `ön izleme: ${JSON.stringify(preview.error || {}).slice(0, 400)}`);
  const started = await startApply(api, { previewId: preview.id, ...(options.option ? { option: options.option } : {}), ...(options.company ? { company: options.company } : {}) });
  assert.equal(started.status, 200, `kuru koşu: ${started.status} ${JSON.stringify(started.data).slice(0, 600)}`);
  return { preview, job: await waitApply(api, started.data.id) };
}
/** Salt okunur sorgu (çalışma dosyası). */
export function readDb(file, fn) {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const plain = row => (row ? { ...row } : row);
    return fn({ get: (sql, ...args) => plain(db.prepare(sql).get(...args)), all: (sql, ...args) => db.prepare(sql).all(...args).map(plain) });
  } finally {
    db.close();
  }
}

/**
 * Ortak senaryo (D4a tur 1 modül testinin verisi + uzmanın ilk kabul testi + sınır günleri): cariler (Borç Yaz, tahsilat, ödeme), kasa açılışı, banka hesabı, çek / senet (alınan × portföy,
 * ciro, karşılıksız, tahsil; verilen × ödenecek, ödenmiş), stok (iki ürün, K sonrası giriş), taksit kartı, Aralık faturası + kısmi tahsilat, K günü ve K+1 günü satırları (aynı gün iki satır).
 */
export async function scenario({ now = NOW, lock = "" } = {}) {
  const side = await boot({ now });
  const api = side.api;
  const ids = {};
  ids.a = (await must("müşteri", api.post("/api/workspace/accounts", { name: "Evrak Müşterisi", type: "customer" }))).id;
  ids.b = (await must("tedarikçi", api.post("/api/workspace/accounts", { name: "Evrak Tedarikçisi", type: "supplier" }))).id;
  ids.u = (await must("uzman carisi", api.post("/api/workspace/accounts", { name: "Uzman Müşterisi", type: "customer" }))).id;
  await must("kasa açılışı", api.post("/api/workspace/cash/opening", { amount: "50000", date: "2026-01-01" }));
  const cheque = (label, body) => must(label, api.post("/api/workspace/cheques", { instrument: "cheque", bank: "Test Bankası", issueDate: "2026-10-01", dueDate: "2027-02-15", ...body }));
  const act = (label, id, body) => must(label, api.post(`/api/workspace/cheques/${id}/actions`, body));
  ids.portfoy = (await cheque("alınan portföy", { direction: "in", serialNo: "P-1", accountId: ids.a, amount: "1000" })).id;
  ids.ciro = (await cheque("alınan ciro", { direction: "in", serialNo: "C-1", accountId: ids.a, amount: "2000" })).id;
  await act("ciro", ids.ciro, { action: "endorse", date: "2026-11-10", accountId: ids.b });
  ids.karsiliksiz = (await cheque("alınan karşılıksız", { direction: "in", serialNo: "K-1", accountId: ids.a, amount: "3000" })).id;
  await act("karşılıksız", ids.karsiliksiz, { action: "bounce", date: "2026-11-12" });
  ids.tahsil = (await cheque("alınan tahsil edilmiş (kapalı)", { direction: "in", serialNo: "T-1", accountId: ids.a, amount: "400" })).id;
  await act("tahsil", ids.tahsil, { action: "collect", date: "2026-11-15", method: "cash" });
  ids.verilen = (await cheque("verilen ödenecek", { direction: "out", serialNo: "V-1", accountId: ids.b, amount: "500" })).id;
  ids.odenen = (await cheque("verilen ödenmiş (kapalı)", { direction: "out", serialNo: "O-1", accountId: ids.b, amount: "600" })).id;
  await act("öde", ids.odenen, { action: "pay", date: "2026-11-20", method: "cash" });
  ids.senet = (await must("alınan senet portföy", api.post("/api/workspace/cheques", { instrument: "note", direction: "in", serialNo: "S-1", accountId: ids.a, amount: "700", issueDate: "2026-10-02", dueDate: "2027-03-01" }))).id;
  // K'de portföyde, K'den sonra (Ocak) tahsil edilen çek — arşivde portföy, yeni yılda devir + tahsil olayı.
  ids.ocakTahsil = (await cheque("alınan, Ocak'ta tahsil", { direction: "in", serialNo: "J-1", accountId: ids.a, amount: "800" })).id;
  await act("Ocak tahsil", ids.ocakTahsil, { action: "collect", date: "2027-01-03", method: "cash" });
  const item = name => must(name, api.post("/api/workspace/stock", { name, unit: "Adet", minQty: "", unitPrice: "", openingQty: "", openingCash: false, openingDate: "" }));
  ids.u1 = (await item("Devir Ürünü Bir")).id;
  ids.u2 = (await item("Devir Ürünü İki")).id;
  const move = (label, id, body) => must(label, api.post(`/api/workspace/stock/${id}/moves`, { pay: "none", note: label, ...body }));
  await move("U1 giriş", ids.u1, { kind: "in", qty: "10", unitPrice: "100", date: "2026-06-01" });
  await move("U1 çıkış", ids.u1, { kind: "out", qty: "3", date: "2026-07-01" });
  await move("U2 giriş", ids.u2, { kind: "in", qty: "5", unitPrice: "50", date: "2026-06-01" });
  await move("U2 çıkış", ids.u2, { kind: "out", qty: "5", date: "2026-07-02" });
  await move("U1 Ocak", ids.u1, { kind: "in", qty: "2", unitPrice: "120", date: "2027-01-03" });
  const plan = await must("kart", api.post("/api/workspace/plans", { accountId: ids.a, name: "Evrak Müşterisi", total: "1.200", mode: "auto", count: 3, firstDue: "2026-12-01", registeredOn: "2026-11-01" }));
  ids.plan = plan.id;
  await must("kart tahsilatı", api.post(`/api/workspace/plans/${plan.id}/entries`, { kind: "in", amount: "400", date: "2026-12-10", method: "cash" }));
  // Sınır günleri (ders 31): K günü iki satır, K+1 günü iki satır (aynı gün; yazım sırası korunmalı).
  await must("K günü Borç Yaz 1", api.post(`/api/workspace/accounts/${ids.a}/entries`, { kind: "debt", amount: "111", date: K, note: "K günü bir" }));
  await must("K günü Borç Yaz 2", api.post(`/api/workspace/accounts/${ids.a}/entries`, { kind: "debt", amount: "222", date: K, note: "K günü iki" }));
  await must("K+1 Borç Yaz 1", api.post(`/api/workspace/accounts/${ids.a}/entries`, { kind: "debt", amount: "333", date: "2027-01-01", note: "K+1 bir" }));
  await must("K+1 tahsilat", api.post(`/api/workspace/accounts/${ids.a}/entries`, { kind: "in", amount: "44", date: "2027-01-01", note: "K+1 iki", method: "cash", cashForce: true }));
  // Uzmanın ilk kabul testi (Aralık 10.000 borç, 4.000 tahsil; 2 Ocak 1.000 tahsilat).
  await must("uzman Aralık borç", api.post(`/api/workspace/accounts/${ids.u}/entries`, { kind: "debt", amount: "10000", date: "2026-12-05", note: "Aralık satışı" }));
  await must("uzman Aralık tahsilat", api.post(`/api/workspace/accounts/${ids.u}/entries`, { kind: "in", amount: "4000", date: "2026-12-20", note: "Aralık tahsilatı", method: "cash", cashForce: true }));
  await must("uzman 2 Ocak tahsilat", api.post(`/api/workspace/accounts/${ids.u}/entries`, { kind: "in", amount: "1000", date: "2027-01-02", note: "Ocak tahsilatı", method: "cash", cashForce: true }));
  await must("kasa Ocak", api.post("/api/workspace/cash", { kind: "out", amount: "75", date: "2027-01-04", description: "Ocak gideri" }));
  if (lock) await must("kilit", api.put("/api/admin/period-lock", { lockedUntil: lock }));
  return { side, api, ids };
}
