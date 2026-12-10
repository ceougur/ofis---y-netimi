// dk-s7 (e): S-KTAH-2 = A ("devredilmiş yılda hareketi olan cari silinmez — devirli = devirsiz") — PARA TUTARI OLMAYAN ≤K hareketle (iptal edilmiş fatura; tutarsız / ödemesiz stok
// hareketi yok burada) ve para hareketiyle (kapanmış fatura + tahsilat) iki cari. Silme yanıtı (durum + gövde) ve veri tabanı (deleted_at) devirli ↔ devirsiz (K kilitli eş).
// Fikstür: test/fixtures/ktaiade-v251 (v2.5.1'in gerçek verisi) + bu betiğin API'den eklediği iki cari (devirden ÖNCE, 2026 tarihli).
// Koşu: ROOT=<kod kökü> TZ=<dilim> node e-cari-silme.mjs
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { gunzipSync } from "node:zlib";
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const ROOT = process.env.ROOT;
const imp = p => import(pathToFileURL(path.join(ROOT, p)).href);
const { boot, must } = await imp("test/banka-210-ortak.mjs");
const { applyDry, K, NOW } = await imp("test/fixtures/devir-d4b1-ortak.mjs");
const { restart, takas } = await imp("test/fixtures/devir-d4b2-ortak.mjs");
const { removeTestDir } = await imp("test/helpers.mjs");
const DIR = process.env.FIX || path.join(ROOT, "test/fixtures/ktaiade-v251");
const roots = [];
const sides = [];
async function open() {
  const root = mkdtempSync(path.join(process.env.TMPDIR || "/root/destek-ortam/dk-s7/tmp", "e-"));
  roots.push(root);
  const dataDir = path.join(root, "data");
  mkdirSync(dataDir, { recursive: true });
  writeFileSync(path.join(dataDir, "destekofis.sqlite"), gunzipSync(readFileSync(path.join(DIR, "destekofis.sqlite.gz"))));
  const side = await boot({ dataDir, backupDir: path.join(root, "backups"), now: NOW, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
  sides.push(side);
  return side;
}
// Devirden önce iki cari: Q (yalnız 20.12.2026 tarihli, sonra İPTAL edilen satış faturası — para hareketi yok), R (20.12 fatura 120 + 21.12 nakit tahsilat 120 — K bakiyesi 0).
async function kur(s) {
  const cari = async name => (await must(name, s.api.post("/api/workspace/accounts", { name, type: "customer", registeredOn: "2026-12-01" }))).id;
  const Q = await cari("Q İptal Faturalı");
  const R = await cari("R Kapanmış");
  const fatura = async (accountId, label) => must(label, s.api.post("/api/workspace/invoices", { kind: "sale", accountId, issueDate: "2026-12-20", dueDate: "2026-12-20", lines: [{ name: "Hizmet", qty: 1, unitPrice: 100, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }));
  const fq = await fatura(Q, "Q fatura");
  const iptal = await s.api.post(`/api/workspace/invoices/${fq.id}/cancel`, { reason: "yanlış kesildi" });
  await fatura(R, "R fatura");
  const tah = await s.api.post(`/api/workspace/accounts/${R}/entries`, { kind: "in", amount: "120", date: "2026-12-21", method: "cash", similarOk: true, cashForce: true });
  return { Q, R, iptal: iptal.status, tahsilat: tah.status };
}
const out = { tz: process.env.TZ || "" };
try {
  const devirsiz = await open();
  out.devirsizKur = await kur(devirsiz);
  await must("Dönem Kilidi K", devirsiz.api.put("/api/admin/period-lock", { lockedUntil: K, force: true }));
  const side = await open();
  out.devirliKur = await kur(side);
  const dry = await applyDry(side.api);
  out.kuru = dry.job.state;
  out.takas = (await takas(side.api)).job.state;
  const devirli = await restart({ server: side.server, api: side.api }, { now: NOW });
  sides.push(devirli);
  for (const [ad, s, ids] of [["devirsiz", devirsiz, out.devirsizKur], ["devirli", devirli, out.devirliKur]]) {
    const r = (out[ad] = {});
    for (const key of ["Q", "R"]) {
      const id = ids[key];
      const tur = await s.api.put(`/api/workspace/accounts/${id}`, { name: key === "Q" ? "Q İptal Faturalı" : "R Kapanmış", type: "supplier" });
      const sil = await s.api.del(`/api/workspace/accounts/${id}`);
      const db = s.server.app.store.get("SELECT deleted_at AS deletedAt, type FROM accounts WHERE id = ?", id);
      r[key] = { turDegistir: `${tur.status} ${tur.status === 200 ? "" : String(tur.data?.error || JSON.stringify(tur.data)).slice(0, 220)}`, sil: sil.status, kod: sil.code || "", ileti: String(sil.error || "").slice(0, 400), dbSilindi: Boolean(db?.deletedAt), dbTur: db?.type };
    }
  }
} catch (error) {
  out.hata = String(error?.stack || error).slice(0, 800);
} finally {
  for (const s of sides) await s.server.app.close().catch(() => {});
  for (const r of roots) removeTestDir(r);
}
console.log(JSON.stringify(out, null, 1));
