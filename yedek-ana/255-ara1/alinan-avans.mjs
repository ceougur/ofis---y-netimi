// Diğer türlü cariden önce para ALINMIŞ (Tahsilat), sonra Gider Ödemesi: programın yaptığı (iki yol) ve ekran satırı. KOK=<ağaç>
import path from "node:path"; import { pathToFileURL } from "node:url"; import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os";
const R = process.env.KOK; const { startTestServer, loginAdmin, removeTestDir } = await import(pathToFileURL(path.join(R, "test/helpers.mjs")).href);
const root = mkdtempSync(path.join(tmpdir(), "alinan-")); const srv = await startTestServer({ dataDir: path.join(root, "d"), backupDir: path.join(root, "b"), now: { time: "2026-12-10T12:00:00", fixed: true } });
const un = r => (r.data && typeof r.data === "object" && "ok" in r.data ? (r.data.ok ? r.data.data : r.data) : r.data);
try {
  const c = await loginAdmin(srv); const g = async u => { const r = await c.get(u); return un(r); }; const p = async (u, b) => { const r = await c.post(u, b); return { s: r.status, d: un(r) }; };
  const tip = await g("/api/workspace/accounts/expense-candidates"); const maas = tip.types.find(x => /Maaş/.test(x.label)).code;
  await p("/api/workspace/cash/opening", { amount: "100000", date: "2026-01-01" });
  const ac = async (ad, type) => (await p("/api/workspace/accounts", { name: ad, type, registeredOn: "2026-01-01", similarOk: true })).d.id;
  const e = async (id, b) => p(`/api/workspace/accounts/${id}/entries`, { method: "cash", cashForce: true, similarOk: true, ...b });
  const kart = async id => { const k = await g(`/api/workspace/accounts/${id}`); return { bakiye: k.account?.balance ?? k.balance, satir: (k.entries || []).map(x => `${x.date.slice(5)} ${x.kind} ${x.amount} ${x.source || "elle"} ${x.note || ""}`).reverse() }; };
  const defter = async () => { const l = await g("/api/workspace/ledger?from=2026-01-01&to=2026-12-31"); return Object.fromEntries((l.trial?.accounts || []).filter(a => /^(336|770|320)/.test(a.code)).map(a => [a.code, a.balance])); };
  for (const [ad, once] of [["Ortak A (Tahsilat 50.000 → Gider Ödemesi 20.000)", "in"], ["Ortak B (Alacak Yaz 3.000 → Gider Ödemesi 12.000)", "credit"]]) {
    const id = await ac(ad, "other"); const o = await defter();
    const t = await e(id, { kind: once, amount: once === "in" ? "50000" : "3000", date: "2026-11-01", note: once === "in" ? "Ortağın verdiği para" : "Eylül kirası" });
    const r = await e(id, { kind: "out", amount: once === "in" ? "20000" : "12000", date: "2026-11-05", note: "Maaş", expense: true, expenseCode: maas });
    const s = await defter(); console.log(ad, t.s, r.s, "yazılan", JSON.stringify(r.d.expenseWritten), JSON.stringify(await kart(id)), "defter farkı", Object.fromEntries(Object.keys(s).map(k => [k, Math.round(((s[k] || 0) - (o[k] || 0)) * 100) / 100])));
  }
  { // işaretsiz ödeme + sonradan Karşılığını Yaz
    const id = await ac("Ortak C (Tahsilat 50.000 → işaretsiz ödeme 20.000 → Karşılığını Yaz)", "other"); await e(id, { kind: "in", amount: "50000", date: "2026-11-01" }); const r = await e(id, { kind: "out", amount: "20000", date: "2026-11-05" });
    const a = await g("/api/workspace/accounts/expense-candidates"); console.log("C adayda mı:", (a.items || []).some(x => x.entryId === r.d.entryId), JSON.stringify((a.items || []).map(x => [x.accountName || x.account, x.amount])));
  }
  const v = await g("/api/workspace/due?direction=out&from=2026-01-01&to=2027-12-31").catch(() => null); console.log("Vade Takip ödenecek:", JSON.stringify((v?.items || v?.rows || []).slice(0, 5)).slice(0, 400));
} finally { await srv.close(); removeTestDir(root); }
