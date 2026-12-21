// DAR KONTROL P1 — BULGU 1 (Gecikmiş Borç): KS41-3 = A'nın kartta bıraktığı, yalnız BAĞSIZ parayla ödenmiş taksit vadesi geçince carinin Gecikmiş Borç'unda görünüyor mu?
// Kullanım: TZ=UTC node gecikmis.mjs <ağaç>   (ağaç: c030d1351 / t253-p1e-taban / t253-p1e kopyası)
// G1: kilit hiç yok — F 01.12 900 (3 × 300: 01.02/01.03/01.04.2027), 10.12 kart SEÇİLMEDEN 300, 10.01 tam iade; okuma 05.04.2027 (bütün vadeler geçmiş).
// G2: aynı veri, okuma 02.02.2027 (yalnız 01.02 geçmiş).
// G3: kilit 31.12 → iade 10.01 → kilit kaldırılır (A2) — okuma 02.02.2027.
// G4: G1'in kart tahsilatlı eşi (10.12 karttan 300) — okuma 05.04.2027 (karşılaştırma).
import { mkdtempSync, rmSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const tree = path.resolve(process.argv[2]);
const { CURRENT, bootVersion } = await import(pathToFileURL(path.join(tree, "test/guvenilirlik/surumler.mjs")).href);
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const must = async (label, p) => { const r = await p; if (!(r.status >= 200 && r.status < 300)) throw new Error(`${label}: ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`); return r.data; };
const bekle = () => new Promise(resolve => setTimeout(resolve, 15));
const out = { tree };
async function cell(name, now, { lock = false, unlock = false, card = false }) {
  const root = mkdtempSync(path.join(process.env.TMPDIR || "/tmp", "dkp1g-"));
  const a = await bootVersion(CURRENT, { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), now: { time: now, fixed: false }, integrityScan: false });
  try {
    const api = await a.login();
    const store = a.app.store;
    const C = (await must("cari", api.post("/api/workspace/accounts", { name: `G ${name}`, type: "customer", registeredOn: "2026-09-01" }))).id;
    const f = await must("F", api.post("/api/workspace/invoices", { kind: "sale", accountId: C, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true }));
    const P = f.planId || f.plan?.id;
    const line = f.lines?.[0]?.id || (await must("F", api.get(`/api/workspace/invoices/${f.id}`))).lines[0].id;
    if (card) await must("kart tahsilatı", api.post(`/api/workspace/plans/${P}/entries`, { kind: "in", amount: "300", method: "cash", date: "2026-12-10", cashForce: true }));
    else await must("cari tahsilatı", api.post(`/api/workspace/accounts/${C}/entries`, { kind: "in", amount: "300", date: "2026-12-10", method: "cash", cashForce: true, similarOk: true }));
    if (lock) { await bekle(); await must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true })); await bekle(); }
    const R = (await must("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: C, originalId: f.id, issueDate: "2027-01-10", lines: [{ originLineId: line, qty: 3 }], payment: {}, force: true, cashForce: true }))).id;
    if (unlock) { await bekle(); await must("kilit kaldır", api.put("/api/admin/period-lock", { lockedUntil: "", force: true })); await bekle(); }
    const acc = (await api.get(`/api/workspace/accounts/${C}`)).data || {};
    const list = ((await api.get(`/api/workspace/accounts?q=${encodeURIComponent(`G ${name}`)}`)).data || {});
    const rows = list.accounts || list.rows || list.items || [];
    const row = rows.find(x => x.id === C) || {};
    const plan = (await api.get(`/api/workspace/plans/${P}`)).data || {};
    const planList = ((await api.get("/api/workspace/plans?status=all")).data?.plans || []).find(p => p.id === P) || {};
    const yas = (await api.get(`/api/workspace/report-center/alacak-yaslandirma?from=&to=`)).data || {};
    const gec = (await api.get(`/api/workspace/report-center/geciken-taksitler?from=&to=`)).data || {};
    const rowOf = rep => (rep.rows || []).filter(r => JSON.stringify(r).includes(`G ${name}`)).map(r => (Array.isArray(r) ? r.join(" · ") : JSON.stringify(r)).slice(0, 300));
    out[name] = {
      cariKarti: { bakiye: acc.totals?.balance, gecikmisEskiAnlam: acc.totals?.overdue, gecikenAdet: acc.totals?.overdueCount, ekranGecikmisBorc: acc.totals?.overdueDebt, ekranGecikenAdet: acc.totals?.overdueDebtCount, kartNext: (acc.plans || []).map(p => p.next) },
      whatsapp: await (async () => {
        await must("telefon", api.put(`/api/workspace/accounts/${C}`, { ...(acc.account || acc), phone: "05321234567" }));
        const w = await api.post("/api/workspace/whatsapp/targets", { ids: [C], kind: "statement", preset: "thisYear" });
        const r = (w.data?.recipients || [])[0] || {};
        return { status: w.status, overdue: r.overdue, next: r.next, balance: r.balance, metinGecikmisSatiri: String(r.statement || "").split(/\r?\n/).filter(x => /ecik|Vade|vade/.test(x)) };
      })(),
      cariListesi: { bakiye: row.totals?.balance ?? row.balance, gecikmis: row.totals?.overdue ?? row.overdue },
      kartPenceresi: { toplam: plan.totals?.total, odenen: plan.totals?.paid, kalan: plan.totals?.remaining, gecikmis: plan.totals?.overdue, gecikenAdet: plan.totals?.overdueCount, taksit: (plan.items || []).map(i => `${i.dueDate}:${i.amount}/${i.paid ?? "-"}/ap${i.accountPaid ?? 0}/kalan${i.remaining ?? "-"}`).join(" ") },
      kartListesi: { gecikmis: planList.totals?.overdue, kalan: planList.totals?.remaining, odenen: planList.totals?.paid },
      iadeAcik: (await api.get(`/api/workspace/invoices/${R}`)).data?.open,
      alacakYaslandirma: rowOf(yas),
      gecikenTaksitler: rowOf(gec),
      dbKartToplam: store.get("SELECT total FROM plans WHERE id = ?", P)?.total,
    };
  } catch (e) {
    out[name] = { HATA: String(e.stack || e).slice(0, 600) };
  } finally {
    await a.close();
    rmSync(root, { recursive: true, force: true });
  }
}
await cell("G1-kilitsiz-bagsiz-0504", "2027-04-05T10:00:00+03:00", {});
await cell("G2-kilitsiz-bagsiz-0202", "2027-02-02T10:00:00+03:00", {});
await cell("G3-kilitkalk-bagsiz-0202", "2027-02-02T10:00:00+03:00", { lock: true, unlock: true });
await cell("G4-kilitsiz-kart-0504", "2027-04-05T10:00:00+03:00", { card: true });
process.stdout.write(JSON.stringify(out, null, 1));
