// UD #4586 sınıfı — 2.5.1 (gerçek kod, etiket v2.5.1) ↔ 2.5.2 son aday: kilitten SONRA yazılan, kilitli dönemdeki taksitli faturaya bağlı iade
// faturanın açığını AŞINCA kart ve fatura açığı. Geçici ölçüm betiği (depoya GİRMEZ). Çalıştırma: aday ağacında (cwd), TZ ayrı ayrı.
//   node surum-karsilastir.mjs <aday ağacı>
// Kurgu kilit 4b-3 testinden (F 01.12.2026 900 = 3 × 300, kart taksitleri 01.02 / 01.03 / 01.04.2027; kilit 31.12; iade 10.01.2027; bugün 15.01.2027).
import { mkdtempSync, rmSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const ROOT = path.resolve(process.argv[2] || ".");
const { CURRENT, bootVersion } = await import(pathToFileURL(path.join(ROOT, "test/guvenilirlik/surumler.mjs")).href);
const NOW = { time: "2027-01-15T10:00:00+03:00", fixed: true };
const kurus = v => Math.round((Number(v) || 0) * 100);
const okOf = async (label, promise) => {
  const res = await promise;
  if (!(res.status >= 200 && res.status < 300)) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
  return res.data;
};
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };

// tahsil: kart tahsilatları (kilitli dönemde, 10.12); iadeAdet: iadenin adedi (1 adet = 300); diger: başka açık fatura (eski borç) tutarı (0 = yok).
async function kur(api, { tahsil = [], iadeAdet = 3, diger = 0 }) {
  const ids = {};
  ids.C = (await okOf("cari", api.post("/api/workspace/accounts", { name: "Kart İade Kilit Aşan", type: "customer", registeredOn: "2026-10-01" }))).id;
  if (diger) ids.D = (await okOf("eski borç", api.post("/api/workspace/invoices", {
    kind: "sale", accountId: ids.C, issueDate: "2026-11-01", lines: [{ name: "Eski Hizmet", qty: 1, unitPrice: diger, discountRate: 0, vatRate: 0 }],
    payment: { ...pay, rest: "open" }, force: true, cashForce: true,
  }))).id;
  const f = await okOf("taksitli fatura", api.post("/api/workspace/invoices", {
    kind: "sale", accountId: ids.C, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }],
    payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true,
  }));
  ids.F = f.id;
  ids.P = f.planId || f.plan?.id;
  ids.line = f.lines?.[0]?.id || (await okOf("fatura", api.get(`/api/workspace/invoices/${ids.F}`))).lines[0].id;
  for (const amount of tahsil) await okOf("kart tahsilatı", api.post(`/api/workspace/plans/${ids.P}/entries`, { kind: "in", amount: String(amount), method: "cash", date: "2026-12-10", cashForce: true }));
  await okOf("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
  ids.R = (await okOf("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: ids.C, originalId: ids.F, issueDate: "2027-01-10", lines: [{ originLineId: ids.line, qty: iadeAdet }], payment: {}, force: true }))).id;
  return ids;
}
async function oku(api, store, ids) {
  const plan = await okOf("kart", api.get(`/api/workspace/plans/${ids.P}`));
  const totals = plan.totals || plan.plan?.totals || {};
  const items = (plan.items || plan.plan?.items || []).map(it => `${it.dueDate}:${kurus(it.amount) / 100}/${kurus(it.paid ?? it.paidAmount ?? 0) / 100}`);
  const inv = await okOf("fatura", api.get(`/api/workspace/invoices/${ids.F}`));
  const other = ids.D ? await okOf("eski borç", api.get(`/api/workspace/invoices/${ids.D}`)) : null;
  const acc = (await okOf("cari", api.get(`/api/workspace/accounts/${ids.C}`))).totals;
  return {
    kartDb: kurus(store.get("SELECT total FROM plans WHERE id = ?", ids.P)?.total) / 100,
    kart: `${kurus(totals.total) / 100} / ödenen ${kurus(totals.paid) / 100} / kalan ${kurus(totals.remaining) / 100}`,
    taksitler: items.join(" "),
    faturaAcik: kurus("ownOpen" in inv ? inv.ownOpen : inv.open) / 100,
    faturaKapatanlar: (inv.closers || []).map(c => `${c.date}:${c.amount}:${c.label}`).join(" | "),
    eskiBorcAcik: other ? kurus("ownOpen" in other ? other.ownOpen : other.open) / 100 : "-",
    bakiye: kurus(acc.balance) / 100,
    gecikmis: kurus(acc.overdueDebt) / 100,
    isaret: store.get("SELECT json_extract(payment_json, '$.lockAwareReturn') AS v FROM invoices WHERE id = ?", ids.R)?.v ?? null,
  };
}
const KURGULAR = [
  ["B: açık 600, iade 900 (artan 300 < kapatılan 600)", { tahsil: [300], iadeAdet: 3 }],
  ["B2: açık 600, iade 900, eski açık borç 1.000 var", { tahsil: [300], iadeAdet: 3, diger: 1000 }],
  ["A: tamamen ödenmiş (900), iade 300", { tahsil: [300, 300, 300], iadeAdet: 1 }],
  ["K: açık 600, iade 300 (açığın içinde — kural çalışıyor olmalı)", { tahsil: [300], iadeAdet: 1 }],
];
for (const version of ["v2.5.1", CURRENT]) {
  for (const [ad, kurgu] of KURGULAR) {
    const root = mkdtempSync(path.join(tmpdir(), "ud4586-sk-"));
    try {
      const server = await bootVersion(version, { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), now: NOW, integrityScan: false });
      try {
        const api = await server.login();
        const ids = await kur(api, kurgu);
        console.log(JSON.stringify({ surum: version === CURRENT ? "2.5.2-aday" : version, kurgu: ad, ...(await oku(api, server.app.store, ids)) }));
      } finally {
        await server.close();
      }
    } catch (err) {
      console.log(JSON.stringify({ surum: version, kurgu: ad, HATA: String(err?.message || err).slice(0, 400) }));
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  }
}
