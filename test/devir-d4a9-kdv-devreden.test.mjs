// 2.5.2 D4a TUR 9 — İş 5 (TUR 8 §18'in KÜÇÜK SENARYOSU; DOĞRULANMADI'dan): Ekim'e kadar mahsuplu; Kasım / Aralık'ta kendi KDV hareketi YOK ama Ekim'den devreden KDV var (mahsupsuz —
// bugünkü kural durdurmuyor: ayın kendi Hesaplanan / İndirilecek KDV'si yok) → devir → devirli Ocak KDV Özeti = devirsiz mi (iki TZ)? Eşitse bu dosya o eşitliği KİLİTLER.
// Belgeler (ELLE, ders 5): Ekim satış 1.000 + %20 (Hesaplanan 200), Ekim alış 4.000 + %20 (İndirilecek 800) → Ekim mahsubu: sonraki döneme devreden 600,00; Kasım / Aralık belge yok;
// Ocak 2027 satış 700 + %20 (Hesaplanan 140). Beklenen Ocak: Önceki Dönemden Devreden 600,00, Sonraki Döneme Devreden 460,00 (600 − 140) — iki dosyada aynı.
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { NOW, applyDry, previewOf } from "./fixtures/devir-d4b1-ortak.mjs";
import { restart, startTakas, waitJob } from "./fixtures/devir-d4b2-ortak.mjs";

const sides = [];
const track = side => (sides.push(side), side);
after(async () => {
  for (const side of sides) await side.server.close().catch(() => {});
});

async function world(api) {
  const c = (await must("müşteri", api.post("/api/workspace/accounts", { name: "KDV Müşterisi", type: "customer" }))).id;
  const s = (await must("tedarikçi", api.post("/api/workspace/accounts", { name: "KDV Tedarikçisi", type: "supplier" }))).id;
  const inv = (kind, accountId, number, issueDate, price) => must(`${kind} ${number}`, api.post("/api/workspace/invoices", { kind, accountId, number, issueDate, lines: [{ name: "Hizmet", qty: 1, unitPrice: price, discountRate: 0, vatRate: 20 }], payment: { rest: "open" }, force: true }));
  await inv("sale", c, "S-10", "2026-10-10", 1000);
  await inv("purchase", s, "A-10", "2026-10-15", 4000);
  await must("Ekim mahsup", api.post("/api/workspace/tax/vat-offset", { month: "2026-10" }));
  await inv("sale", c, "S-01", "2027-01-03", 700);
}
async function ozet(api) {
  const rep = await must("KDV Özeti", api.get("/api/workspace/report-center/kdv-ozeti?from=2026-10-01&to=2027-12-31"));
  return rep.rows.filter(row => /Devreden|Ödenecek/.test(row[1])).map(row => [row[0], row[1], row[5]]);
}
const ocak = rows => rows.filter(row => row[0] === "Ocak 2027").map(row => [row[1], row[2]]);

describe("D4a TUR 9 — İş 5: yalnız devreden KDV'li mahsupsuz Kasım / Aralık → devirli Ocak KDV Özeti = devirsiz", () => {
  it("ön izleme durdurmuyor; kuru koşu + takas 'done'; Ocak 2027: Önceki Dönemden Devreden 600,00, Sonraki Döneme Devreden 460,00 (devirli = devirsiz)", { timeout: 600_000 }, async t => {
    const twin = track(await boot({ now: NOW }));
    await world(twin.api);
    const devirsizRows = await ozet(twin.api);
    t.diagnostic(`DEVIRSIZ ${JSON.stringify(devirsizRows)}`);

    const side = track(await boot({ now: NOW }));
    await world(side.api);
    const preview = await previewOf(side.api, {});
    t.diagnostic(`ONIZLEME durdurur ${JSON.stringify(preview.result.onDenetim.durdurur.map(row => row.kod))} uyarir ${JSON.stringify(preview.result.onDenetim.uyarir.map(row => row.kod))}`);
    assert.deepEqual(preview.result.onDenetim.durdurur.map(row => row.kod), []);
    const dry = await applyDry(side.api, {});
    assert.equal(dry.job.state, "done", JSON.stringify(dry.job.nedenler || []).slice(0, 400));
    const { started } = await startTakas(side.api);
    assert.equal(started.status, 200, JSON.stringify(started.data).slice(0, 400));
    const job = await waitJob(side.api, started.data.id);
    assert.equal(job.state, "done", JSON.stringify(job.nedenler || []).slice(0, 400));
    const devirli = track(await restart(side));
    const devirliRows = await ozet(devirli.api);
    t.diagnostic(`DEVIRLI ${JSON.stringify(devirliRows)}`);
    assert.deepEqual(ocak(devirsizRows), [["Önceki Dönemden Devreden KDV", "600,00 TL"], ["Sonraki Döneme Devreden KDV", "460,00 TL"]]);
    assert.deepEqual(ocak(devirliRows), ocak(devirsizRows), "devirli = devirsiz (Ocak 2027)");
  });
});
