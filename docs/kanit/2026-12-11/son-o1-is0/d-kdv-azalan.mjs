// dk-son (d): KDV olgusu (S-DKD2-2 = A) — testin denemediği AZALAN İndirilecek: Aralık mahsubundan SONRA Aralık alış faturası silinir (İndirilecek 60 → 0; S4: azalan İ 'Güncel Değil' sayılmaz,
// sonraki mahsuba düşer). Ön denetim ne der; devir yapılırsa yeni yılda Ocak mahsubu (satış 200 + 40) ve 191 / 391 / 360 bakiyeleri devirsiz eşle (aynı veri + Dönem Kilidi 31.12) aynı mı.
// Ek kollar: 'kurus' — mahsuptan sonra 28.12 satış 0,05 TL (+0,01 KDV) → durdurur mu.
import path from "node:path";
import { pathToFileURL } from "node:url";
const R = process.env.ROOT_KOD || process.cwd();
const imp = rel => import(pathToFileURL(path.join(R, rel)).href);
await imp("test/fixtures/surec-saati-sabah.mjs");
const { boot, must } = await imp("test/banka-210-ortak.mjs");
const { K } = await imp("test/fixtures/devir-d4b1-ortak.mjs");
const { devirliKur } = await imp("test/fixtures/devir-d4a-yeni-yil.mjs");
const NOW = { time: "2027-01-05T10:00:00+03:00", fixed: true };
const sides = [];
const inv = (api, kind, accountId, issueDate, price, name) =>
  must(`${kind} ${issueDate}`, api.post("/api/workspace/invoices", { kind, accountId, number: kind === "purchase" ? `A-${issueDate}-${price}` : undefined, issueDate, lines: [{ name, qty: 1, unitPrice: price, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2027-03-31" }, force: true }));
async function previewOf(api) {
  const started = await api.post("/api/admin/devir/preview", { company: "sirket-001", cutoff: K, option: "borc-alacak" });
  for (let i = 0; i < 2400; i += 1) {
    const job = (await api.get(`/api/admin/devir/preview/${started.data.id}`)).data;
    if (job.state !== "running") return { state: job.state, durdurur: (job.result?.onDenetim?.durdurur || []).map(r => ({ kod: r.kod, neOldu: r.neOldu, ayrinti: r.ayrinti })), uyarir: (job.result?.onDenetim?.uyarir || []).map(r => r.kod) };
    await new Promise(r => setTimeout(r, 50));
  }
  return { state: "bitmedi" };
}
async function kur(kip) {
  const side = await boot({ now: NOW, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
  sides.push(side);
  const api = side.api;
  const m = await must("m", api.post("/api/workspace/accounts", { name: "KDV Müşterisi", type: "customer" }));
  const t = await must("t", api.post("/api/workspace/accounts", { name: "KDV Tedarikçisi", type: "supplier" }));
  await inv(api, "sale", m.id, "2026-11-10", 1000, "Kasım");
  await must("Kasım", api.post("/api/workspace/tax/vat-offset", { month: "2026-11" }));
  await inv(api, "sale", m.id, "2026-12-10", 500, "Aralık");
  const alis = await inv(api, "purchase", t.id, "2026-12-11", 300, "Aralık alış");
  const off = await must("Aralık", api.post("/api/workspace/tax/vat-offset", { month: "2026-12" }));
  let sonra = null;
  if (kip === "azalan") sonra = await api.del(`/api/workspace/invoices/${alis.id}?reason=hata&force=1&cashForce=1`);
  if (kip === "kurus") sonra = await api.post("/api/workspace/invoices", { kind: "sale", accountId: m.id, issueDate: "2026-12-28", lines: [{ name: "Kuruş", qty: 1, unitPrice: 0.05, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2027-03-31" }, force: true });
  return { side, m, t, aralik: { out: off.outMinor ?? off.offset?.outMinor, in: off.inMinor ?? off.offset?.inMinor }, sonra: sonra ? [sonra.status, JSON.stringify(sonra.data).slice(0, 160)] : null };
}
async function yeniYil(api, m, side) {
  side.server.clock.set("2027-02-05T10:00:00+03:00");
  await inv(api, "sale", m.id, "2027-01-03", 200, "Ocak");
  const r = await api.post("/api/workspace/tax/vat-offset", { month: "2027-01" });
  const list = await api.get("/api/workspace/tax/vat-offset?month=2027-01");
  return { ocak: [r.status, JSON.stringify(r.data).slice(0, 600)], liste: JSON.stringify((list.data?.offsets || []).map(o => [o.month, o.status, o.stale, o.outMinor, o.inMinor, o.carryInMinor, o.payableMinor])).slice(0, 800) };
}
async function mizan(api) {
  const r = await api.get("/api/workspace/ledger?from=2027-01-01&to=2027-02-28");
  const rows = r.data?.trial?.accounts || [];
  return rows.filter(x => ["191", "391", "360", "190"].includes(String(x.code))).map(x => [x.code, x.opening, x.debit, x.credit, x.balance]);
}
const out = { tz: process.env.TZ || "" };
try {
  for (const kip of ["azalan", "kurus"]) {
    const a = await kur(kip);
    out[`${kip}:aralik`] = a.aralik; out[`${kip}:sonra`] = a.sonra;
    out[`${kip}:onizleme`] = await previewOf(a.side.api);
    if (kip !== "azalan") continue;
    // devirsiz eş
    const e = await kur(kip);
    await must("kilit", e.side.api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
    out[`${kip}:devirsiz`] = { ...(await yeniYil(e.side.api, e.m, e.side)), mizan: await mizan(e.side.api) };
    try {
      const d = await devirliKur(a.side, { K, now: NOW });
      sides.push(d);
      out[`${kip}:vat_openings`] = d.store.all("SELECT account, period, minor FROM vat_openings WHERE devir_run <> ''").map(r => [r.account, r.period, r.minor]);
      out[`${kip}:devirli`] = { ...(await yeniYil(d.api, a.m, d)), mizan: await mizan(d.api) };
    } catch (err) {
      out[`${kip}:devirli`] = { hata: String(err?.message || err).slice(0, 800) };
    }
  }
} catch (e) {
  out.hata = String(e?.stack || e).slice(0, 1500);
} finally {
  for (const s of sides.reverse()) await s.server?.close?.().catch?.(() => {});
}
console.log(JSON.stringify(out, null, 1));
