// dk-son (c) K × D: devirli dosyada (devir kilidi) yeni yılda ARŞİVDEKİ faturaya iade ↔ devirsiz eş (aynı veri + Dönem Kilidi 31.12, iade Ocak'ta).
// Ayırt edici veri (ders 59): M'nin F1 satışı 01.11 1.200 açık vade 30.11 (gecikmiş), F2 satışı 10.12 1.200 açık vade 31.03.2027 (vadesi gelmemiş).
// 05.01.2027'de F2'ye 600'lük iade. 'İade kendi faturasını kapatır' → gecikmiş 1.200; 'bağsız gibi en eski borca' → gecikmiş 600.
// Ek (b): devirsiz eşte aynı iade TASLAK → Kes yoluyla da yazılır (ayrı dosya); payment_json.lockAwareReturn okunur.
// Koşu: ROOT_KOD=<kod kökü> node <bu dosya> ; çıktı tek JSON satırları.
import path from "node:path";
import { pathToFileURL } from "node:url";
const R = process.env.ROOT_KOD || process.cwd();
const imp = rel => import(pathToFileURL(path.join(R, rel)).href);
await imp("test/fixtures/surec-saati-sabah.mjs");
const { NOW, boot, must, restart, takas } = await imp("test/fixtures/devir-d4b2-ortak.mjs");
const { removeTestDir } = await imp("test/helpers.mjs");
const tracked = [];
const NOW2 = NOW; // 2027-01-05
async function veri(api) {
  await must("kasa", api.post("/api/workspace/cash/opening", { amount: "5000", date: "2026-01-01" }));
  const M = (await must("M", api.post("/api/workspace/accounts", { name: "Ayırt Müşteri", type: "customer" }))).id;
  const sat = async (date, due) => must("satış", api.post("/api/workspace/invoices", { kind: "sale", accountId: M, issueDate: date, lines: [{ name: "Mal", qty: 2, unitPrice: 500, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: due }, force: true }));
  const f1 = await sat("2026-11-01", "2026-11-30");
  const f2 = await sat("2026-12-10", "2027-03-31");
  const det = await must("det", api.get(`/api/workspace/invoices/${f2.id}`));
  await must("KDV Kasım", api.post("/api/workspace/tax/vat-offset", { month: "2026-11" }));
  await must("KDV Aralık", api.post("/api/workspace/tax/vat-offset", { month: "2026-12" }));
  return { M, f1: f1.id, f2: f2.id, f2Line: det.lines[0].id };
}
async function iade(api, ids, { draft = false } = {}) {
  const list = await must("iade arama", api.get(`/api/workspace/invoices/returnable?side=sale&account=${ids.M}`));
  const hit = list.invoices.find(row => row.id === ids.f2 || row.id === `arsiv:2026:${ids.f2}`);
  const body = { kind: "sale_return", originalId: hit.id, issueDate: "2027-01-05", lines: [{ originLineId: ids.f2Line, qty: 1 }], payment: {}, force: true };
  if (draft) {
    const d = await must("taslak", api.post("/api/workspace/invoices", { ...body, status: "draft" }));
    const r = await must("kes", api.post(`/api/workspace/invoices/${d.id}/issue`, {}));
    return { hit: hit.id, id: r.id || d.id };
  }
  const r = await must("iade", api.post("/api/workspace/invoices", body));
  return { hit: hit.id, id: r.id };
}
async function oku(side, ids, retId) {
  const api = side.api;
  const af = await must("AF", api.get("/api/workspace/report-center/acik-faturalar"));
  const ay = await must("AY", api.get("/api/workspace/report-center/alacak-yaslandirma"));
  const card = await must("kart", api.get(`/api/workspace/accounts/${ids.M}`));
  const ov = await must("ov", api.get("/api/workspace/overview"));
  const integ = await must("integ", api.get("/api/workspace/ledger/integrity"));
  const mark = side.server.app.store.get("SELECT payment_json FROM invoices WHERE id = ?", retId)?.payment_json || "";
  return {
    af: af.rows.map(r => [r[0], r[2], r[5], r[6], r[8]].join(" | ")).sort(),
    ozet: af.summary,
    ay: ay.rows.map(r => r.join(" | ")),
    kart: [card.totals?.balance ?? card.balance, card.totals?.overdueDebt],
    genel: [ov.invoices?.openSale, ov.invoices?.overdueSale],
    mutabakatKirmizi: (integ.checks || []).filter(c => c.ok === false).map(c => c.code),
    lockAwareReturn: (() => { try { return JSON.parse(mark).lockAwareReturn ?? null; } catch { return "okunamadı"; } })(),
  };
}
const out = { tz: process.env.TZ || "", root: R };
try {
  for (const draft of [false, true]) {
    const s = await boot({ now: NOW2 }); tracked.push(s);
    const ids = await veri(s.api);
    await must("kilit", s.api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
    const r = await iade(s.api, ids, { draft });
    out[draft ? "devirsizTaslak" : "devirsiz"] = { hit: r.hit, ...(await oku(s, ids, r.id)) };
  }
  for (const kullaniciKilidi of [false, true]) {
    const first = await boot({ now: NOW2 }); tracked.push(first);
    const ids = await veri(first.api);
    if (kullaniciKilidi) await must("kilit", first.api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
    const { job } = await takas(first.api, { option: "borc-alacak" });
    if (job.state !== "done") { out[`devirli${kullaniciKilidi ? "Kilitli" : ""}`] = { job: JSON.stringify(job).slice(0, 600) }; continue; }
    const s = await restart(first, { now: NOW2 }); tracked.push(s);
    const r = await iade(s.api, ids);
    out[kullaniciKilidi ? "devirliKullaniciKilidi" : "devirli"] = { hit: r.hit, ...(await oku(s, ids, r.id)) };
  }
} catch (e) {
  out.hata = String(e?.stack || e).slice(0, 1500);
} finally {
  for (const s of tracked) await s.server.app.close().catch(() => {});
  for (const s of tracked) if (s.server.root) removeTestDir(s.server.root);
}
console.log(JSON.stringify(out, null, 1));
