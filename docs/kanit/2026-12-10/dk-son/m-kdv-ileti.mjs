// dk-son (m): DEVİR NEDEN DURDU — mahsuptan sonra değişen KDV ayının iletisi (dört alan) KİLİTLİ ayda ve sonraki ayı mahsup edilmiş ayda; ekrandaki adımlar uygulanınca durdurma kalkıyor mu.
// Veri: Kasım satış 1.000 + 200 ve mahsup; Aralık satış 500 + 100 ve mahsup; SONRA 15.11 alış 100 + 20 (İndirilecek artar) (Kasım değişti, Aralık mahsubu sonra) ve Dönem Kilidi 31.12.
import path from "node:path";
import { pathToFileURL } from "node:url";
const R = process.env.ROOT_KOD || process.cwd();
const imp = rel => import(pathToFileURL(path.join(R, rel)).href);
await imp("test/fixtures/surec-saati-sabah.mjs");
const { boot, must } = await imp("test/banka-210-ortak.mjs");
const { K } = await imp("test/fixtures/devir-d4b1-ortak.mjs");
const NOW = { time: "2027-01-05T10:00:00+03:00", fixed: true };
const inv = (api, accountId, issueDate, price) => must(`sale ${issueDate}`, api.post("/api/workspace/invoices", { kind: "sale", accountId, issueDate, lines: [{ name: "Mal", qty: 1, unitPrice: price, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2027-03-31" }, force: true }));
async function previewOf(api) {
  const started = await api.post("/api/admin/devir/preview", { company: "sirket-001", cutoff: K, option: "borc-alacak" });
  for (let i = 0; i < 2400; i += 1) {
    const job = (await api.get(`/api/admin/devir/preview/${started.data.id}`)).data;
    if (job.state !== "running") return (job.result?.onDenetim?.durdurur || []).filter(r => /kdv/.test(r.kod)).map(r => ({ kod: r.kod, baslik: r.baslik, neOldu: r.neOldu, neden: r.neden, neYapmali: r.neYapmali, nereye: r.nereye }));
    await new Promise(r => setTimeout(r, 50));
  }
  return "bitmedi";
}
const out = { tz: process.env.TZ || "" };
const side = await boot({ now: NOW, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
try {
  const api = side.api;
  const m = await must("m", api.post("/api/workspace/accounts", { name: "İleti Müşterisi", type: "customer" }));
  await inv(api, m.id, "2026-11-10", 1000);
  await must("Kasım", api.post("/api/workspace/tax/vat-offset", { month: "2026-11" }));
  await inv(api, m.id, "2026-12-10", 500);
  await must("Aralık", api.post("/api/workspace/tax/vat-offset", { month: "2026-12" }));
  const t = await must("t", api.post("/api/workspace/accounts", { name: "İleti Tedarikçisi", type: "supplier" }));
  await must("alış 15.11", api.post("/api/workspace/invoices", { kind: "purchase", accountId: t.id, number: "GEC-1", issueDate: "2026-11-15", lines: [{ name: "Gider", qty: 1, unitPrice: 100, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2027-03-31" }, force: true }));
  await must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
  out.ileti = await previewOf(api);
  // Adımları ekrandaki sırayla uygula: kilit 31.10 → Aralık Geri Al → Kasım Geri Al → Kasım mahsup → Aralık mahsup.
  const adim = [];
  adim.push(["kilit 31.10", (await api.put("/api/admin/period-lock", { lockedUntil: "2026-10-31", force: true })).status]);
  const list = async month => ((await api.get(`/api/workspace/tax/vat-offset?month=${month}`)).data?.offsets || []).find(o => o.month === month && o.status === "active");
  for (const month of ["2026-12", "2026-11"]) { const o = await list(month); adim.push([`${month} Geri Al`, (await api.post(`/api/workspace/tax/vat-offset/${o?.id}/reverse`, {})).status]); }
  adim.push(["2026-11 mahsup", (await api.post("/api/workspace/tax/vat-offset", { month: "2026-11" })).status]);
  out.yalnizYazilanAdimlarSonrasi = await previewOf(api); // iletinin yazdığı adımlar burada biter (Aralık'ın yeniden mahsubu iletide yok)
  adim.push(["2026-12 mahsup", (await api.post("/api/workspace/tax/vat-offset", { month: "2026-12" })).status]);
  out.adimlar = adim;
  out.sonra = await previewOf(api);
} catch (e) {
  out.hata = String(e?.stack || e).slice(0, 1500);
} finally {
  await side.server.close?.().catch?.(() => {});
}
console.log(JSON.stringify(out, null, 1));
