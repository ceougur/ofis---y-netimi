// Ana oturum, 22.12.2026 — dk-motor P2: faturanın KENDİ kartı tamamı tahsil edilmiş → iade 300 → karttan geri ödeme (300 / 600) → sınır; kilitli ↔ hiç kilitsiz, iki sürümde. node p2-kendi-kart.mjs <kök>
import { mkdtempSync, rmSync } from "node:fs"; import path from "node:path"; import { tmpdir } from "node:os"; import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const kok = path.resolve(process.argv[2] || ".");
const { CURRENT, bootVersion } = await import(pathToFileURL(`${kok}/test/guvenilirlik/surumler.mjs`).href);
const W = "/api/workspace"; const root = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "p2-"));
const a = await bootVersion(CURRENT, { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), now: "2027-02-15T07:00:00+03:00", integrityScan: false });
const api = await a.login();
const ham = async pr => { const r = await pr; await new Promise(x => setTimeout(x, 8)); return r; };
const ok = async (n, pr) => { const r = await ham(pr); if (r.status > 299) throw new Error(`${n}: ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`); return r.data?.data ?? r.data; };
const kilit = d => ok("kilit", api.put("/api/admin/period-lock", { lockedUntil: d, force: true }));
try {
  const O = [];
  for (const tip of ["N", "Y"]) for (const geri of [0, 300, 600]) {
    const C = (await ok("cari", api.post(`${W}/accounts`, { name: `${tip} ${geri}`, type: "customer", registeredOn: "2026-09-01" }))).id;
    const f = await ok("fatura", api.post(`${W}/invoices`, { kind: "sale", accountId: C, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true }));
    const fd = await ok("f", api.get(`${W}/invoices/${f.id}`)); const K = f.planId || f.plan?.id || fd.planId;
    await ok("tahsilat", api.post(`${W}/plans/${K}/entries`, { kind: "in", amount: "900", method: "bank", date: "2026-12-10", similarOk: true, cashForce: true, negativeOk: true })); O.push({ tip, geri, C, f, fd, K });
  }
  const adim = async o => {
    await ok("iade", api.post(`${W}/invoices`, { kind: "sale_return", accountId: o.C, originalId: o.f.id, issueDate: "2027-01-20", lines: [{ originLineId: o.fd.lines[0].id, qty: 1 }], payment: {}, force: true, cashForce: true }));
    if (o.geri) await ok("geri ödeme", api.post(`${W}/plans/${o.K}/entries`, { kind: "out", amount: String(o.geri), method: "bank", date: "2027-01-25", similarOk: true, cashForce: true, negativeOk: true }));
    const t = (await ok("p", api.get(`${W}/plans/${o.K}`))).totals, b = (await ok("c", api.get(`${W}/accounts/${o.C}`))).totals.balance;
    const r = o.geri === 600 ? await ham(api.post(`${W}/plans/${o.K}/entries`, { kind: "in", amount: "500", method: "bank", date: "2027-02-01", similarOk: true, cashForce: true, negativeOk: true })) : null;
    console.log(`${o.tip === "N" ? "kilitsiz" : "kilitli "} geri ödeme ${o.geri}: Toplam ${t.total} · ödenen ${t.ownPaid} · Kalan ${t.queueRemaining} · sınır ${t.collectLeft ?? t.ownRemaining} · bakiye ${b}${r ? ` · 500 tahsilat → ${r.status} ${r.data?.code || ""}` : ""}`);
  };
  for (const o of O.filter(x => x.tip === "N")) await adim(o);
  await kilit("2026-12-31"); for (const o of O.filter(x => x.tip === "Y")) await adim(o);
} finally { await a.close(); rmSync(root, { recursive: true, force: true }); }
process.exit(0);
