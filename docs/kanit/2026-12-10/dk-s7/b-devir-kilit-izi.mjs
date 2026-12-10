// dk-s7 (b)/(d): devirli dosyada Dönem Kilidi K'nin DENETİM İZİ (audit_events ledger.period.locked) var mı? Alış iadesinin 'yazıldığı andaki kilit' (returnBondGate → lockAtOf(lockHistory))
// yalnız bu izden okunur; satış iadesinin işareti (lockAwareReturn) güncel kilit + iz (bondLockOf). Fikstür: test/fixtures/ktaiade-v251 (v2.5.1'in gerçek verisi).
// Koşu: ROOT=<kod kökü> TZ=<dilim> node b-devir-kilit-izi.mjs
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
const { lockAtOf, lockHistory, bondLockOf } = await imp("server/lib/obligation-queue.mjs");
const DIR = path.join(ROOT, "test/fixtures/ktaiade-v251");
const OLD = JSON.parse(readFileSync(path.join(DIR, "v251.json"), "utf8"));
const ID = OLD.kimlikler;
const roots = [];
const sides = [];
async function open() {
  const root = mkdtempSync(path.join(process.env.TMPDIR || "/root/destek-ortam/dk-s7/tmp", "b-"));
  roots.push(root);
  const dataDir = path.join(root, "data");
  mkdirSync(dataDir, { recursive: true });
  writeFileSync(path.join(dataDir, "destekofis.sqlite"), gunzipSync(readFileSync(path.join(DIR, "destekofis.sqlite.gz"))));
  const side = await boot({ dataDir, backupDir: path.join(root, "backups"), now: NOW, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
  sides.push(side);
  return side;
}
const izOf = side => {
  const store = side.server.app.store;
  const rows = store.all("SELECT type, payload_json AS payload, created_at AS at FROM audit_events WHERE entity_id = 'period' AND type IN ('ledger.period.locked', 'ledger.period.unlocked') ORDER BY rowid");
  const lock = store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value || "";
  const at = lockAtOf(lockHistory(rows));
  const now = new Date().toISOString();
  return { kilitAyari: lock, izSatiri: rows.length, izDegerleri: rows.map(r => JSON.parse(r.payload || "{}").lockedUntil ?? ""), alisIadesiYazimKilidi_simdi: at("9999-12-31T00:00:00Z"), satisBagKilidi_iadeGunu: bondLockOf({ lockAt: at, lockNow: lock })("2027-01-04") };
};
const out = {};
try {
  const devirsiz = await open();
  await must("Dönem Kilidi K", devirsiz.api.put("/api/admin/period-lock", { lockedUntil: K, force: true }));
  out.devirsiz = izOf(devirsiz);
  const side = await open();
  const dry = await applyDry(side.api);
  out.kuru = dry.job.state;
  const done = await takas(side.api);
  out.takas = done.job.state;
  const devirli = await restart({ server: side.server, api: side.api }, { now: NOW });
  sides.push(devirli);
  out.devirli = izOf(devirli);
  // iki iade yaz, işaret / iz oku
  for (const [ad, s] of [["devirsiz", devirsiz], ["devirli", devirli]]) {
    const pick = async (sd, account, raw) => (await must("arama", s.api.get(`/api/workspace/invoices/returnable?side=${sd}&account=${account}`))).invoices.find(row => row.id === raw || row.id === `arsiv:2026:${raw}`);
    const h1 = await pick("sale", ID.X, ID.inv1);
    const hp = await pick("purchase", ID.S, ID.P1);
    const yaz = async (kind, hit, line) => {
      const res = await s.api.post("/api/workspace/invoices", { kind, originalId: hit.id, issueDate: "2027-01-04", lines: [{ originLineId: line, qty: 1 }], payment: {}, force: true });
      return res.status === 200 ? res.data.id : `HATA ${res.status} ${JSON.stringify(res.data).slice(0, 200)}`;
    };
    const rx = await yaz("sale_return", h1, ID.inv1Line);
    const rp = await yaz("purchase_return", hp, ID.P1Line);
    const row = id => s.server.app.store.get("SELECT kind, issued_at AS issuedAt, json_extract(payment_json, '$.lockAwareReturn') AS mark FROM invoices WHERE id = ?", id);
    out[`${ad}Iade`] = { satis: row(rx), alis: row(rp) };
  }
} catch (error) {
  out.hata = String(error?.stack || error).slice(0, 800);
} finally {
  for (const s of sides) await s.server.app.close().catch(() => {});
  for (const r of roots) removeTestDir(r);
}
console.log(JSON.stringify(out, null, 1));
