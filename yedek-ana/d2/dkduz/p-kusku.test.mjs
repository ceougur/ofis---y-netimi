// dk-duz (2.5.2 son aday TEK dar kontrol) — (p) BAŞ MİMAR KUŞKUSU: O-1'in 'karşılanmamış azalış' ölçüsü K'den SONRAKİ ayın mahsubundaki artı farkı
// (o ayın kendi mahsubundan sonra girilen geç alış) 'azalış orada düşüldü' sayıyor mu? GERÇEK programda (001, programın API'si) zorla üretim.
// Veri (elle hesap — beklenen sayılar programın kodundan TÜRETİLMEDİ):
//   Kasım 2026 satış 1.000 + 200, Kasım mahsubu (ödenecek 200). Aralık satış 500 + 100, alış 300 + 60, Aralık mahsubu (ödenecek 40).
//   Ocak 2027 satış 200 + 40 (03.01), Ocak mahsubu (ödenecek 40). SONRA: Aralık alışı iptal (İ −60) VE Ocak'a geç alış (20.01) 400 + 80 (İ +X) — ikisi de Ocak mahsubundan sonra.
//   DEVİRSİZ (S4): Ocak 'Mahsuptan Sonra Değişti' → Geri Al + yeniden: Ocak İ = 80 − 60 (Aralık azalışı S4 ile) = 20 → ödenecek 40 − 20 = 20; 191 = 0; 360 = −(200 + 40 + 20) = −260.
//   DEVİRLİ, devir durmazsa: Aralık azalışı (−60) yeni yılda hiçbir mahsupta düşülmez → beklenen fark: Ocak ödenecek 0 (devreden 40), 191 −60, 360 −240.
// Kip X: geç alış KDV'si (X ≥ 60 kuşku: durmaz; X < 60: durur ama ileti 60 − X der).
import "../../../../test/fixtures/surec-saati-sabah.mjs";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { after, describe, it } from "node:test";
import { boot, must } from "../../../../test/banka-210-ortak.mjs";
import { K } from "../../../../test/fixtures/devir-d4b1-ortak.mjs";
import { devirliKur } from "../../../../test/fixtures/devir-d4a-yeni-yil.mjs";
import { removeTestDir } from "../../../../test/helpers.mjs";

const SUBAT = { time: "2027-02-05T10:00:00+03:00", fixed: true };
const ENV = { HUKUK_LICENSE_URL: "http://127.0.0.1:9" };
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), `p-kusku-${process.env.ETIKET || "x"}-${(process.env.TZ || "yerel").replace(/\//g, "-")}.json`);
const sides = [];
const roots = [];
const sonuc = {};
after(async () => {
  writeFileSync(OUT, JSON.stringify(sonuc, null, 1));
  for (const side of sides.reverse()) await side.server.close?.().catch?.(() => {});
  for (const root of roots) removeTestDir(root);
});
let seq = 0;
const inv = (api, kind, accountId, issueDate, price, name) =>
  must(`${kind} ${issueDate}`, api.post("/api/workspace/invoices", { kind, accountId, number: kind === "purchase" ? `A-${issueDate}-${(seq += 1)}` : undefined, issueDate, lines: [{ name, qty: 1, unitPrice: price, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2027-03-31" }, force: true }));
const cancel = (api, id) => must(`iptal ${id}`, api.del(`/api/workspace/invoices/${id}?reason=hata&force=1&cashForce=1`));
const offset = async (api, month) => (await must(`mahsup ${month}`, api.post("/api/workspace/tax/vat-offset", { month }))).offset;
const offsets = async api => (await must("mahsup listesi", api.get("/api/workspace/tax/vat-offset"))).offsets || [];
async function previewOf(api) {
  const started = await api.post("/api/admin/devir/preview", { company: "sirket-001", cutoff: K, option: "borc-alacak" });
  assert.equal(started.status, 200, JSON.stringify(started.data).slice(0, 400));
  for (let i = 0; i < 2400; i += 1) {
    const job = (await api.get(`/api/admin/devir/preview/${started.data.id}`)).data;
    if (job.state !== "running") return { durdurur: job.result?.onDenetim?.durdurur || [], uyarir: job.result?.onDenetim?.uyarir || [] };
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  throw new Error("ön izleme bitmedi");
}
async function kur(gecAlisKdvsiz) {
  const side = await boot({ now: SUBAT, env: ENV });
  sides.push(side);
  const api = side.api;
  const m = await must("müşteri", api.post("/api/workspace/accounts", { name: "KDV Müşterisi", type: "customer" }));
  const t = await must("tedarikçi", api.post("/api/workspace/accounts", { name: "KDV Tedarikçisi", type: "supplier" }));
  await inv(api, "sale", m.id, "2026-11-10", 1000, "Kasım");
  await offset(api, "2026-11");
  await inv(api, "sale", m.id, "2026-12-10", 500, "Aralık");
  const alis = (await inv(api, "purchase", t.id, "2026-12-11", 300, "Aralık alış")).id;
  await offset(api, "2026-12");
  await inv(api, "sale", m.id, "2027-01-03", 200, "Ocak");
  await offset(api, "2027-01");
  await cancel(api, alis);
  await inv(api, "purchase", t.id, "2027-01-20", gecAlisKdvsiz, "Ocak geç alış");
  return { side, m, t };
}
async function yeniYil(side) {
  const list = await offsets(side.api);
  const ocak = list.find(row => row.month === "2027-01" && row.status === "active");
  const r = { ocakOnce: { odenecek: ocak?.payableMinor, stale: ocak?.stale, inMinor: ocak?.inMinor ?? ocak?.inputMinor } };
  await must("Ocak Geri Al", side.api.post(`/api/workspace/tax/vat-offset/${ocak.id}/reverse`, {}));
  const yeni = await offset(side.api, "2027-01");
  r.ocakYeni = { odenecek: yeni.payableMinor, devreden: yeni.carryMinor ?? yeni.carriedMinor ?? null, ham: Object.fromEntries(Object.entries(yeni).filter(([k]) => /Minor$/.test(k))) };
  const trial = (await must("mizan", side.api.get("/api/workspace/ledger?from=2027-01-01&to=2027-02-28"))).trial?.accounts || [];
  const bal = code => Math.round((Number(trial.find(row => String(row.code) === code)?.balance) || 0) * 100);
  r.m191 = bal("191");
  r.m190 = bal("190");
  r.m360 = bal("360");
  return r;
}
for (const X of [400, 100]) {
  describe(`(p) geç Ocak alışı KDV ${X / 5} (Aralık azalışı 60)`, () => {
    it("devirli: ön izleme + devir + Ocak yeniden mahsup", async () => {
      const { side } = await kur(X);
      const view = await previewOf(side.api);
      const kdv = view.durdurur.filter(row => /kdv/.test(row.kod)).map(row => ({ kod: row.kod, neOldu: row.neOldu, neYapmali: row.neYapmali }));
      sonuc[`X${X}`] = { durdurur: view.durdurur.map(row => row.kod), uyarir: view.uyarir.map(row => row.kod), kdv };
      if (view.durdurur.length) return;
      const d = await devirliKur(side, { K, now: SUBAT });
      sides.push(d);
      roots.push(d.root);
      sonuc[`X${X}`].kdvAcilis = d.store.all("SELECT account, period, minor FROM vat_openings WHERE devir_run <> '' AND minor <> 0 ORDER BY account, period");
      sonuc[`X${X}`].devirli = await yeniYil(d);
    });
    it("devirsiz eş (Dönem Kilidi 31.12)", async () => {
      const { side } = await kur(X);
      await must("Dönem Kilidi 31.12", side.api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
      sonuc[`X${X}`] = { ...(sonuc[`X${X}`] || {}), devirsiz: await yeniYil(side) };
    });
  });
}
