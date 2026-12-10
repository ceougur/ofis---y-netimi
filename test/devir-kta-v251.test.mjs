// 2.5.2 KTA-HAZIR — İş 9 + KS36-2, v2.5.1'in GERÇEK verisinde (BM-KTA-1 (c); BM-K4A-2 — kullanıcı 03.12.2026: "BİZ ŞUAN 2.5.1 SÜRÜMÜNÜ KULLANIYORUZ", 04.12.2026: "2.5.1 son sürüm").
// Fikstür test/fixtures/kta-v251 — v2.5.1'in KENDİ koduyla, kendi API'siyle üretildi (üretici uret.mjs.txt; elle kayıt yok): 'Sıfır Bakiyeli Cari' (Kasım 100 borç + 100 tahsilat),
// 'Sıfır Bakiyeli Tedarikçi' (70 + 70), 'Hiç Hareketsiz Cari', 'Bakiyeli Cari' (300), 'Hem Müşteri Hem Tedarikçi' (10.12.2026 satış 1.200 açık), Aralık KDV mahsubu.
// Bu turun koduyla açılır (göç zinciri 54 → son), programın KENDİ devri (kuru koşu + takaslı devir + yeniden açılış); aynı fikstürden açılan DEVİRSİZ dosya (Dönem Kilidi K) kâhin.
// TABANDA BEKLENEN KIRMIZI (t252-d2b): devirli dosyada alış açık 600 (Mahsup yok sayılır); Z / T tür değişikliği 200.
// DERS 59: devirsizde ret kodu period-locked ↔ devirlide devir-account-type (iki ayrı yol); bakiyeli cari 300 (satır alır, işaret almaz) ↔ sıfır bakiyeli (işaret alır); hareketsiz 200;
//   alış 600 → 0 (taban 600) — her yanlış yolda ayrı sayı.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { applyDry, K, NOW } from "./fixtures/devir-d4b1-ortak.mjs";
import { restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DIR = path.join(HERE, "fixtures", "kta-v251");
const OLD = JSON.parse(readFileSync(path.join(DIR, "v251.json"), "utf8"));
const ENV = { HUKUK_LICENSE_URL: "http://127.0.0.1:9" };
const ID = OLD.kimlikler;
const roots = [];
const sides = [];
after(async () => {
  for (const side of sides) await side.server.app.close().catch(() => {});
  for (const root of roots) removeTestDir(root);
});
async function open() {
  const root = mkdtempSync(path.join(tmpdir(), "kta-v251-"));
  roots.push(root);
  const dataDir = path.join(root, "data");
  mkdirSync(dataDir, { recursive: true });
  writeFileSync(path.join(dataDir, "destekofis.sqlite"), gunzipSync(readFileSync(path.join(DIR, "destekofis.sqlite.gz"))));
  const side = await boot({ dataDir, backupDir: path.join(root, "backups"), now: NOW, env: ENV });
  sides.push(side);
  return side;
}
const OTHER = { customer: "supplier", supplier: "customer" };
async function tur(side, id) {
  const acc = side.server.app.store.get("SELECT name, type FROM accounts WHERE id = ?", id);
  const r = await side.api.put(`/api/workspace/accounts/${id}`, { name: acc.name, type: OTHER[acc.type] });
  return [r.status, r.data?.code || "", side.server.app.store.get("SELECT type FROM accounts WHERE id = ?", id).type === acc.type];
}
async function mahsup(side) {
  const pa = (await must("alış", side.api.post("/api/workspace/invoices", { kind: "purchase", number: "A-PA", accountId: ID.X, issueDate: "2027-01-05", lines: [{ name: "Malzeme", qty: 1, unitPrice: 500, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }))).id;
  const cand = await must("adaylar", side.api.get(`/api/workspace/invoices/${pa}/offsets`));
  const counter = cand.invoices.find(row => row.id === ID.sale) ? { counterType: "invoice", counterId: ID.sale } : { counterType: "entry", counterId: cand.entries.find(row => row.id === `devir-2026-kalem-inv:${ID.sale}`)?.id };
  const r = await side.api.post(`/api/workspace/invoices/${pa}/offsets`, { ...counter, amount: "600", date: "2027-01-05" });
  const d = await must("alış sonra", side.api.get(`/api/workspace/invoices/${pa}`));
  const inv = d.invoice || d;
  const bakiye = (await must("Cari Listesi", side.api.get("/api/workspace/accounts?status=all"))).accounts.find(row => row.id === ID.X)?.balance;
  return { kayit: [r.status, counter.counterType], alis: [inv.open, inv.paid], bakiye };
}

describe("KTA-HAZIR — v2.5.1'in gerçek verisinde İş 9 (Mahsup Et devir kalemi) ve KS36-2 (sıfır bakiyeli carinin türü)", () => {
  let devirsiz;
  let devirli;
  before(async () => {
    assert.equal(OLD.kod, "v2.5.1");
    assert.equal(OLD.mutabakat, true);
    devirsiz = await open();
    await must("Dönem Kilidi K", devirsiz.api.put("/api/admin/period-lock", { lockedUntil: K, force: true }));
    const side = await open();
    const dry = await applyDry(side.api);
    assert.equal(dry.job.state, "done", JSON.stringify(dry.job.nedenler || dry.job.error || {}).slice(0, 800));
    const done = await takas(side.api);
    assert.equal(done.job.state, "done", JSON.stringify(done.job.nedenler || done.job.error || {}).slice(0, 800));
    devirli = await restart({ server: side.server, api: side.api }, { now: NOW });
    sides.push(devirli);
  });

  it("KS36-2: devirsiz period-locked (AYNEN); devirli Z / T 409 devir-account-type; B 409 (açılış bakiyesi); H 200 — işaret {Z, T}", async () => {
    const out = { devirsiz: {}, devirli: {} };
    for (const [ad, side] of [["devirsiz", devirsiz], ["devirli", devirli]]) for (const key of ["Z", "T", "B", "H"]) out[ad][key] = await tur(side, ID[key]);
    const isaret = devirli.server.app.store.all("SELECT src_id AS id FROM archive_refs WHERE src_table = 'accounts' AND field = 'type' ORDER BY src_id").map(row => Object.keys(ID).find(key => ID[key] === row.id)).sort();
    console.log(`KTA-V251-KS362 ${JSON.stringify({ tz: process.env.TZ || "", out, isaret })}`);
    for (const key of ["Z", "T", "B"]) assert.deepEqual(out.devirsiz[key], [409, "period-locked", true], `devirsiz ${key}`);
    for (const key of ["Z", "T", "B"]) assert.deepEqual(out.devirli[key], [409, "devir-account-type", true], `devirli ${key}`);
    assert.deepEqual(out.devirsiz.H, [200, "", false]);
    assert.deepEqual(out.devirli.H, [200, "", false]);
    assert.deepEqual(isaret, ["T", "Z"]);
  });

  it("İş 9: yeni yılın alışı (600) ≤K satışın devir kalemiyle Mahsup → alış 0 / 600; bakiye 600 — devirli = devirsiz", async () => {
    const r = { devirsiz: await mahsup(devirsiz), devirli: await mahsup(devirli) };
    console.log(`KTA-V251-IS9 ${JSON.stringify({ tz: process.env.TZ || "", r })}`);
    assert.deepEqual(r.devirsiz, { kayit: [200, "invoice"], alis: [0, 600], bakiye: 600 });
    assert.deepEqual(r.devirli, { kayit: [200, "entry"], alis: [0, 600], bakiye: 600 });
  });
});
