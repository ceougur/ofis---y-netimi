// dk-d2 (d) ek: devredilen yılın mahsuplu ama mahsuptan SONRA değişmiş ayı ("bayat") devri durdurur mu; yeni yılda 'önceki yıl mahsupsuz' diye mi görünür?
// Veri: Kasım 2026 satış 1.000 + 200 KDV, Kasım mahsubu; Aralık 2026 satış 500 + 100 KDV, alış 300 + 60 KDV, Aralık mahsubu; SONRA 28.12.2026 satış 100 + 20 KDV (Aralık bayat).
// KIP=bayat (yukarıdaki) | KIP=mahsupsuz (Aralık mahsubu hiç yok — denetim: durmalı).
import path from "node:path";
import { pathToFileURL } from "node:url";
const ROOT = process.env.ROOT;
const KIP = process.env.KIP || "bayat";
const imp = p => import(pathToFileURL(path.join(ROOT, p)).href);
const { boot, must } = await imp("test/banka-210-ortak.mjs");
const { K } = await imp("test/fixtures/devir-d4b1-ortak.mjs");
const { devirliKur, planOf } = await imp("test/fixtures/devir-d4a-yeni-yil.mjs");
const out = { ROOT, KIP, TZ: process.env.TZ || "" };
const sides = [];
const inv = (api, kind, accountId, issueDate, price, name) => must(`${kind} ${issueDate}`, api.post("/api/workspace/invoices", { kind, accountId, number: kind === "purchase" ? `A-${issueDate}` : undefined, issueDate, lines: [{ name, qty: 1, unitPrice: price, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2027-03-31" }, force: true }));
try {
  const side = await boot({ now: { time: "2027-01-05T10:00:00+03:00", fixed: true } });
  sides.push(side);
  const api = side.api;
  const m = await must("müşteri", api.post("/api/workspace/accounts", { name: "KDV Müşterisi", type: "customer" }));
  const t = await must("tedarikçi", api.post("/api/workspace/accounts", { name: "KDV Tedarikçisi", type: "supplier" }));
  await inv(api, "sale", m.id, "2026-11-10", 1000, "Kasım");
  out.kasimMahsup = (await api.post("/api/workspace/tax/vat-offset", { month: "2026-11" })).status;
  await inv(api, "sale", m.id, "2026-12-10", 500, "Aralık");
  await inv(api, "purchase", t.id, "2026-12-11", 300, "Aralık alış");
  if (KIP === "bayat") {
    out.aralikMahsup = (await api.post("/api/workspace/tax/vat-offset", { month: "2026-12" })).status;
    const late = await api.post("/api/workspace/invoices", { kind: "sale", accountId: m.id, issueDate: "2026-12-28", lines: [{ name: "Geç", qty: 1, unitPrice: 100, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2027-03-31" }, force: true });
    out.gecFatura = { status: late.status, hata: late.error || late.code || "" };
  }
  const list = await must("mahsup listesi", api.get("/api/workspace/tax/vat-offset?month=2026-12"));
  out.aralikOnIzleme = { allowed: list.preview?.allowed, blocks: list.preview?.blocks, out: list.preview?.outMinor, in: list.preview?.inMinor, durum: (list.offsets || []).map(o => `${o.month}:${o.status}:${o.state || o.durum || ""}:${o.outMinor}`) };
  // Programın ön izlemesi (ön denetim nedenleri)
  try {
    await planOf(api, { cutoff: K });
    out.onIzleme = "done";
  } catch (error) {
    out.onIzleme = String(error.message).slice(0, 600);
  }
  try {
    const d = await devirliKur(side, { K, now: { time: "2027-01-05T10:00:00+03:00", fixed: true } });
    sides.push(d);
    out.devir = "done";
    const g = await must("yeni yıl mahsup", d.api.get("/api/workspace/tax/vat-offset?month=2027-01"));
    out.yeniYil = { oncekiYilMahsupsuz: g.oncekiYilMahsupsuz, preview: { allowed: g.preview?.allowed, blocks: g.preview?.blocks, out: g.preview?.outMinor, in: g.preview?.inMinor, carryIn: g.preview?.carryInMinor } };
    out.yeniYilMahsuplar = (g.offsets || []).map(o => `${o.month}:${o.status}:${o.stale ? "bayat" : ""}`);
    const dec = (g.offsets || []).find(o => o.month === "2026-12" && o.status === "active");
    if (dec) {
      const r = await d.api.post(`/api/workspace/tax/vat-offset/${dec.id}/reverse`, {});
      out.aralikGeriAl = { status: r.status, ileti: r.error || r.data?.error || r.data?.message || "" };
    }
    out.vatOpenings = d.store.all("SELECT account, period, minor FROM vat_openings WHERE devir_run <> '' ORDER BY account, period");
  } catch (error) {
    out.devir = String(error.message).slice(0, 1500);
  }
} catch (error) {
  out.hata = String(error?.stack || error).slice(0, 1500);
} finally {
  for (const s of sides.reverse()) await s.server.close?.().catch?.(() => {});
}
console.log(JSON.stringify(out, null, 1));
process.exit(0);
