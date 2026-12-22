import { mkdtempSync, rmSync } from "node:fs"; import path from "node:path"; import { tmpdir } from "node:os"; import { pathToFileURL } from "node:url";
const { CURRENT, bootVersion } = await import(pathToFileURL(path.join(process.env.FARK_AGAC, "test", "guvenilirlik", "surumler.mjs")).href);
const W = p => `/api/workspace/${p}`, kok = mkdtempSync(path.join(tmpdir(), "kapat-")), saat = { gun: "2026-12-01", n: 0 };
const s = await bootVersion(CURRENT, { dataDir: path.join(kok, "d"), backupDir: path.join(kok, "b"), now: () => new Date(Date.parse(`${saat.gun}T09:00:00+03:00`) + (saat.n += 7)), integrityScan: false });
try {
  const api = await s.login(); const d = r => { if (!(r.status >= 200 && r.status < 300)) throw new Error(`${r.status} ${JSON.stringify(r.data).slice(0, 300)}`); return r.data?.data ?? r.data; };
  const C = d(await api.post(W("accounts"), { name: "Kapat", type: "customer" })).id;
  const f = d(await api.post(W("invoices"), { kind: "sale", accountId: C, issueDate: "2026-12-01", lines: [{ name: "Mal", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "installments", installments: { count: 3, firstDue: "2027-02-01", everyMonths: 1 } } }));
  const o = d(await api.get(W(`invoices/${f.id}`))); saat.gun = "2027-01-10";
  d(await api.post(W("invoices"), { kind: "sale_return", accountId: C, issueDate: "2027-01-10", originalId: f.id, lines: [{ originLineId: o.lines[0].id, name: "Mal", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { rest: "open" } }));
  const oku = async ne => { const a = d(await api.get(W(`accounts/${C}`))), p = d(await api.get(W(`plans/${a.plans[0].id}`))); console.log(`${ne}: bakiye ${a.totals.balance} gecikmiş ${a.totals.overdueDebt} · kart ${p.totals.total} / ${p.totals.paid} / ${p.totals.remaining} · durum ${p.status ?? p.plan?.status}`); return a.plans[0].id; };
  const id = await oku("iade sonrası"); const r = await api.patch ? await api.patch(W(`plans/${id}`), { status: "closed", closeRemaining: 0 }) : await api.put(W(`plans/${id}`), { status: "closed", closeRemaining: 0 });
  console.log("kapat:", r.status, String(r.data?.error || "").slice(0, 200)); await oku("kapatınca");
} finally { await s.close(); rmSync(kok, { recursive: true, force: true }); }
