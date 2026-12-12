// DAR KONTROL A (2.5.3) — P0 (d): aynı anda iki kilit değişimi + iade + kart tahsilatı + iade iptali (iki istemci); sonra işaret = güncel zincir mi, baştan kurma veri tabanını değiştiriyor mu,
// kapat-aç sonrası açılış kaç kart kurar. 10 tur (her turda farklı gün çifti). Kullanım: TZ=… node p0-ayni-anda.mjs <depo-kökü>
import { mkdtempSync, rmSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";

const REPO = process.argv[2];
const { CURRENT, bootVersion } = await import(pathToFileURL(path.join(REPO, "test/guvenilirlik/surumler.mjs")).href);
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const NOW = { time: "2027-03-15T10:00:00+03:00", fixed: true };
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const ok = async (label, p) => {
  const res = await p;
  if (!(res.status >= 200 && res.status < 300)) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
  return res.data;
};
const root = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "dka-p0ayni-"));
const dirs = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups") };
const ham = store => JSON.stringify({ items: store.all("SELECT plan_id, due_date, amount, seq FROM plan_items ORDER BY id"), plans: store.all("SELECT id, total FROM plans ORDER BY id"), inv: store.all("SELECT id, payment_json FROM invoices ORDER BY id") });
const sonuc = [];
try {
  let a = await bootVersion(CURRENT, { ...dirs, now: NOW, integrityScan: false });
  let api = await a.login();
  const api2 = await a.login();
  const cari = [];
  for (const n of [0, 1]) cari.push((await ok("cari", api.post("/api/workspace/accounts", { name: `DKA Aynı ${n}`, type: "customer", registeredOn: "2026-09-01" }))).id);
  const f = [];
  for (const [c, gun] of [[0, "2026-11-01"], [0, "2026-12-01"], [1, "2026-12-10"], [1, "2026-12-20"]]) {
    const x = await ok("taksitli", api.post("/api/workspace/invoices", { kind: "sale", accountId: cari[c], issueDate: gun, lines: [{ name: "H", qty: 6, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true }));
    f.push({ id: x.id, planId: x.planId || x.plan?.id, line: x.lines?.[0]?.id || (await ok("f", api.get(`/api/workspace/invoices/${x.id}`))).lines[0].id, cari: cari[c] });
    await ok("tahsilat", api.post(`/api/workspace/plans/${f.at(-1).planId}/entries`, { kind: "in", amount: "600", method: "cash", date: "2026-12-28", cashForce: true }));
  }
  await ok("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
  let gun = "2027-01-05";
  const rets = [];
  for (const x of f) {
    gun = gun < "2027-01-05" ? "2027-01-05" : gun;
    rets.push((await ok("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: x.cari, originalId: x.id, issueDate: gun, lines: [{ originLineId: x.line, qty: 1 }], payment: {}, force: true, cashForce: true }))).id);
  }
  const ciftler = [["2026-11-30", "2026-12-10"], ["", "2026-12-31"], ["2026-12-15", ""], ["2026-12-01", "2026-11-01"], ["2026-12-31", "2026-12-20"], ["2026-11-30", ""], ["2026-12-10", "2026-12-31"], ["", "2026-12-15"], ["2026-12-20", "2026-12-01"], ["2026-12-31", "2026-11-30"]];
  let k = 0;
  for (const [g1, g2] of ciftler) {
    k += 1;
    const d = `2027-02-${String(10 + k).padStart(2, "0")}`;
    const x = f[k % f.length];
    const istekler = await Promise.all([
      api.put("/api/admin/period-lock", { lockedUntil: g1, force: true }),
      api2.put("/api/admin/period-lock", { lockedUntil: g2, force: true }),
      api2.post("/api/workspace/invoices", { kind: "sale_return", accountId: x.cari, originalId: x.id, issueDate: d, lines: [{ originLineId: x.line, qty: 1 }], payment: {}, force: true, cashForce: true }),
      api.post(`/api/workspace/plans/${f[(k + 1) % f.length].planId}/entries`, { kind: "in", amount: "100", method: "cash", date: d, cashForce: true }),
    ]);
    const store = a.app.store;
    const kilit = store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value || "";
    const isaret = store.get("SELECT value FROM settings WHERE key = 'invoices.relockBond'")?.value || null;
    const once = ham(store);
    a.app.context.invoices.relockOwnCards(null, { full: true, note: "dk-a", logText: "dk-a" });
    const degisti = ham(store) !== once;
    sonuc.push({ tur: k, gunler: [g1, g2], durum: istekler.map(r => r.status), kilit, isaret, bastanDegistirdi: degisti });
  }
  await a.close();
  a = await bootVersion(CURRENT, { ...dirs, now: NOW, integrityScan: false });
  api = await a.login();
  sonuc.push({ acilis: a.app.context.ownCardRelock ? { rebuilt: a.app.context.ownCardRelock.rebuilt, mode: a.app.context.ownCardRelock.mode } : null });
  await a.close();
  console.log(JSON.stringify(sonuc, null, 1));
  console.log(`OZET tz=${process.env.TZ || ""} tur=${sonuc.length - 1} bastanDegistirdi=${sonuc.filter(r => r.bastanDegistirdi).length} acilis=${JSON.stringify(sonuc.at(-1).acilis)}`);
} finally {
  rmSync(root, { recursive: true, force: true });
}
