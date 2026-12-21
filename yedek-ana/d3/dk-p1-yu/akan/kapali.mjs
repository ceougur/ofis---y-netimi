// DAR KONTROL P1 — yorum (3) kapalı kart (KS41-5 = A, KS42-3 = A): kapalı karttaki VAR OLAN tahsilatın büyütülmesi / küçültülmesi / silinmesi / Silinenler'den geri yüklenmesi.
// Kullanım: TZ=UTC node kapali.mjs <ağaç>
import { mkdtempSync, rmSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const tree = path.resolve(process.argv[2]);
const { CURRENT, bootVersion } = await import(pathToFileURL(path.join(tree, "test/guvenilirlik/surumler.mjs")).href);
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const must = async (label, p) => { const r = await p; if (!(r.status >= 200 && r.status < 300)) throw new Error(`${label}: ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`); return r.data; };
const out = { tree };
const root = mkdtempSync(path.join(process.env.TMPDIR || "/tmp", "dkp1k-"));
const a = await bootVersion(CURRENT, { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), now: { time: "2027-02-02T10:00:00+03:00", fixed: false }, integrityScan: false });
const s = r => `${r.status} ${r.data?.code || ""} ${String(r.data?.error || "").slice(0, 160)}`;
try {
  const api = await a.login();
  const store = a.app.store;
  const C = (await must("cari", api.post("/api/workspace/accounts", { name: "K Kapali", type: "customer", registeredOn: "2026-09-01" }))).id;
  const f = await must("F", api.post("/api/workspace/invoices", { kind: "sale", accountId: C, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true }));
  const P = f.planId || f.plan?.id;
  await must("kart tahsilatı 1", api.post(`/api/workspace/plans/${P}/entries`, { kind: "in", amount: "300", method: "cash", date: "2026-12-10", cashForce: true }));
  await must("kart tahsilatı 2", api.post(`/api/workspace/plans/${P}/entries`, { kind: "in", amount: "100", method: "cash", date: "2026-12-12", cashForce: true }));
  const [E1, E2] = store.all("SELECT id FROM plan_entries WHERE plan_id = ? AND kind = 'in' ORDER BY rowid", P).map(r => r.id);
  const plan = (await api.get(`/api/workspace/plans/${P}`)).data;
  const k = await api.put(`/api/workspace/plans/${P}`, { ...(plan.plan || plan), status: "closed" });
  out.kapat = s(k);
  out.kartOnce = { status: store.get("SELECT status FROM plans WHERE id = ?", P)?.status, kayitlar: store.all("SELECT amount FROM plan_entries WHERE plan_id = ?", P).map(r => r.amount) };
  const up = await api.put(`/api/workspace/plans/${P}/entries/${E1}`, { kind: "in", amount: "500", method: "cash", date: "2026-12-10", cashForce: true });
  out.buyut300to500 = `${s(up)} DB=${store.get("SELECT amount FROM plan_entries WHERE id = ?", E1)?.amount}`;
  const dn = await api.put(`/api/workspace/plans/${P}/entries/${E2}`, { kind: "in", amount: "50", method: "cash", date: "2026-12-12", cashForce: true });
  out.kucult100to50 = `${s(dn)} DB=${store.get("SELECT amount FROM plan_entries WHERE id = ?", E2)?.amount}`;
  const del = await api.del(`/api/workspace/plans/${P}/entries/${E2}`);
  out.sil = `${s(del)} satir=${store.get("SELECT COUNT(*) AS n FROM plan_entries WHERE id = ?", E2)?.n}`;
  const trash = (await api.get("/api/admin/trash")).data || {};
  const items = Array.isArray(trash) ? trash : trash.items || trash.rows || Object.values(trash).flat().filter(x => x && typeof x === "object");
  const it = items.find(x => JSON.stringify(x).includes(E2));
  out.copte = it ? (it.id || "") : "bulunamadı";
  if (it) {
    const rs = await api.post("/api/admin/trash/restore", { id: it.id });
    out.geriYukle = `${s(rs)} satir=${store.get("SELECT COUNT(*) AS n FROM plan_entries WHERE id = ?", E2)?.n}`;
  }
  const t = (await api.get(`/api/workspace/plans/${P}`)).data?.totals || {};
  out.kartSon = { status: store.get("SELECT status FROM plans WHERE id = ?", P)?.status, toplam: t.total, odenen: t.paid, kalan: t.remaining, kayitlar: store.all("SELECT amount FROM plan_entries WHERE plan_id = ?", P).map(r => r.amount), bakiye: (await api.get(`/api/workspace/accounts/${C}`)).data?.totals?.balance };
} catch (e) {
  out.HATA = String(e.stack || e).slice(0, 600);
} finally {
  await a.close();
  rmSync(root, { recursive: true, force: true });
}
process.stdout.write(JSON.stringify(out, null, 1));
