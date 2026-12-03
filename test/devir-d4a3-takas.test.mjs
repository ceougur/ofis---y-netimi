// 2.5.2 D4a TUR 3 — İş 8 (BM-D4A2-1 (6); d4a2 rapor §16): takas şartının 'bekleyen' sınıfı ÖLÇÜM KANCASI OLMADAN. Ortak senaryo (açık kalem + evrak + kart + stok —
// test/fixtures/devir-d4b1-ortak.mjs) ve KDV'li şirket (test/devir-d4a2-defter.test.mjs'in KDV senaryosunun AYNISI: Kasım / Aralık mahsuplu, Ocak'ta ≤K faturanın iadesi) TAKASLI
// devirde GEÇER (önce: 'bekleyen' sınıfında mutabakat-yeni-yil / devirli-devirsiz-bekleyen kırmızısıyla Devir Denetimi Tutmadı). Kancasız: routes/devir.mjs __devirUygulamaTest
// HİÇ dokunulmaz. Sayılar yanıttan / veri tabanından (ders 3); saat sahte (NOW = 05.01.2027; ders 13).
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { NOW, scenario } from "./fixtures/devir-d4b1-ortak.mjs";
import { YEAR, devirYearsOf, restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";

const reds = job => (job.sonuc?.degismezler || []).filter(row => !row.ok).map(row => [row.kod, JSON.stringify(row.ayrinti || {}).slice(0, 300)]);

describe("D4a TUR 3 — İş 8: ölçüm kancası OLMADAN takaslı devir geçer (açık kalemli / evraklı / kartlı ve KDV'li şirket)", () => {
  const sides = [];
  after(async () => {
    for (const side of sides.reverse()) await side.server.close().catch(() => {});
  });

  it("ortak senaryo (açık kalem + evrak + kart + stok): BÜTÜN değişmezler yeşil, takas 'done', devir yılı 2026 kayıtlı", async () => {
    const ctx = await scenario({});
    sides.push(ctx.side);
    const { job } = await takas(ctx.api);
    assert.deepEqual(reds(job), [], "kırmızı değişmez yok ('bekleyen' sınıfı dahil)");
    assert.equal(job.state, "done", JSON.stringify(job.nedenler || job.error || {}).slice(0, 600));
    // 001 kök şirket: takas yeniden başlatmada (geri-yukleme.json hazırlığı) — açılıştan sonra canlı dosya yeni yıl, devir yılı kayıtlı.
    const next = await restart(ctx.side);
    sides.push(next);
    assert.equal(next.server.app.stagedRestore?.ok, true, next.server.app.stagedRestore?.error);
    assert.deepEqual(devirYearsOf(next.server.app.config.dbPath).map(item => [item.year, item.runId]), [[YEAR, job.runId]]);
  });

  it("KDV'li şirket (Kasım / Aralık mahsuplu, Ocak'ta ≤K faturanın iadesi): BÜTÜN değişmezler yeşil, takas 'done'", async () => {
    const side = await boot({ now: NOW });
    sides.push(side);
    const api = side.api;
    const c = (await must("müşteri", api.post("/api/workspace/accounts", { name: "KDV Müşterisi", type: "customer" }))).id;
    const s = (await must("tedarikçi", api.post("/api/workspace/accounts", { name: "KDV Tedarikçisi", type: "supplier" }))).id;
    const inv = (kind, accountId, number, issueDate, price, extra = {}) => must(`${kind} ${number}`, api.post("/api/workspace/invoices", { kind, accountId, number, issueDate, lines: [{ name: "Hizmet", qty: 1, unitPrice: price, discountRate: 0, vatRate: 20 }], payment: { rest: "open" }, force: true, ...extra }));
    const paid = await inv("sale", c, "S-10", "2026-11-09", 100, { payment: { cash: [{ amount: 120, method: "cash" }], cheques: [], endorse: [], rest: "open" } });
    await inv("sale", c, "S-11", "2026-11-10", 1000);
    await inv("purchase", s, "A-11", "2026-11-15", 500);
    await must("Kasım mahsup", api.post("/api/workspace/tax/vat-offset", { month: "2026-11" }));
    await inv("sale", c, "S-12", "2026-12-05", 2000);
    await inv("purchase", s, "A-12b", "2026-12-22", 4000);
    await must("Aralık mahsup", api.post("/api/workspace/tax/vat-offset", { month: "2026-12" }));
    await inv("sale", c, "S-01", "2027-01-03", 700);
    await must("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: c, originalId: paid.id, issueDate: "2027-01-04", lines: [{ originLineId: paid.lines[0].id, qty: 1 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }));
    const { job } = await takas(api);
    assert.deepEqual(reds(job), [], "kırmızı değişmez yok ('bekleyen' sınıfı dahil)");
    assert.equal(job.state, "done", JSON.stringify(job.nedenler || job.error || {}).slice(0, 600));
    const next = await restart(side);
    sides.push(next);
    assert.deepEqual(devirYearsOf(next.server.app.config.dbPath).map(item => [item.year, item.runId]), [[YEAR, job.runId]]);
  });
});
