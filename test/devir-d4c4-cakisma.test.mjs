// 2.5.2 D4c TUR 4 — İş 7 (BM-D5T3-1 (4) AYNEN): Devri Yenile'nin çakışma iletisinin 'Ne Oldu' cümlesi kalemin CARİ ADINI ve faturanın BELGE NUMARASINI içerir; `cakisma[]` satırında
// `cariAd`, `belgeNo` alanları da (istemci değişmez). Ders: kişi adı tek başına ayırt etmez — AYNI ADLI iki cari, belge no ile ayrışır.
// Veri: iki 'Aynı Adlı Cari', her birinin Aralık faturası (iki fatura 1.200,00 / 1.200,00 — numarayı program verir) ve faturasına bağlı Ocak tahsilatı (1.000,00); oturumda YALNIZ FTR-B'ye unutulan Aralık tahsilatı
// (600,00) → FTR-B'nin kalemi 600,00 < bağlı 1.000,00 → TEK çakışma, FTR-B.
// DERS 59 — hangi yanlış kod bu testi geçerdi? Alansız eski cümle (taban): belge no / ad satırı kırmızı. Belge numarasını öbür kalemden (ilk kalemden / sıradan) alan kod: A'nın numarasını yazar — kırmızı.
// Yalnız adı yazan kod: belge no satırı kırmızı. Ayırt edemediği: yok (iki cari aynı ad, aynı tutar; yalnız belge no ayırır).
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { removeTestDir } from "./helpers.mjs";
import { NOW, at, boot, must, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { bitir, oturum, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { iletiDenetimi } from "../server/lib/devir/iletiler.mjs";

const roots = [];
const servers = [];
after(async () => {
  for (const server of servers) await server.app.close().catch(() => {});
  for (const dir of new Set(roots)) removeTestDir(dir);
});
const AD = "Aynı Adlı Cari";

describe("D4c TUR 4 — İş 7: çakışma iletisinde cari adı ve belge no", () => {
  it("aynı adlı iki cari: çakışma yalnız FTR-B'de; satırda cariAd / belgeNo, cümlede 'Aynı Adlı Cari, FTR-B numaralı belge'", { timeout: 600_000 }, async () => {
    const side = await boot({ now: NOW });
    roots.push(side.server.root);
    servers.push(side.server);
    const company = (await must("002", side.api.post("/api/companies", { name: "Çakışma Şirketi" }))).company.id;
    const post = (label, url, body) => must(label, side.api.post(at(url, company), body));
    const ids = {};
    for (const harf of ["A", "B"]) {
      ids[`c${harf}`] = (await post(`cari ${harf}`, "/api/workspace/accounts", { name: AD, type: "customer" })).id;
      const created = await post(`fatura ${harf}`, "/api/workspace/invoices", { kind: "sale", accountId: ids[`c${harf}`], issueDate: "2026-12-12", lines: [{ name: "Hizmet", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2027-01-31" }, force: true });
      ids[`inv${harf}`] = created.id;
      // Belge numarasını program verir (FIS…); iki faturanın numarası farklı, cari adı aynı.
      ids[`no${harf}`] = created.number || created.invoice?.number || (await must(`fatura ${harf} no`, side.api.get(at(`/api/workspace/invoices/${created.id}`, company)))).invoice?.number;
      assert.ok(ids[`no${harf}`], JSON.stringify(created).slice(0, 300));
    }
    assert.notEqual(ids.noA, ids.noB);
    await post("Aralık mahsubu", "/api/workspace/tax/vat-offset", { month: "2026-12" });
    for (const harf of ["A", "B"]) await post(`Ocak tahsilatı ${harf}`, `/api/workspace/accounts/${ids[`c${harf}`]}/entries`, { kind: "in", amount: "1000", date: "2027-01-03", note: "Ocak tahsilatı", method: "cash", cashForce: true, invoiceId: ids[`inv${harf}`] });
    const done = await takas(side.api, { company });
    assert.equal(done.job.state, "done", JSON.stringify(done.job.nedenler || []).slice(0, 400));
    const job = await yenileBaslat(side.api, company);
    await must("Aralık tahsilatı B (oturumda)", side.api.post(oturum(`/api/workspace/accounts/${ids.cB}/entries`, company, job), { kind: "in", amount: "600", date: "2026-12-20", note: "Unutulan Aralık tahsilatı", method: "cash", cashForce: true, invoiceId: ids.invB }));
    const result = await bitir(side.api, job);
    // son-mm1 (S-MS-1 = A): takas başlamadan duran Bitir oturumu AÇIK bırakır; çakışma listesi ve ileti aynı.
    assert.equal(result.state, "oturum", JSON.stringify(result).slice(0, 400));
    assert.equal(result.nedenler[0].kod, "yenile:cakisma", JSON.stringify(result.nedenler).slice(0, 600));
    assert.equal(result.cakisma.length, 1, JSON.stringify(result.cakisma).slice(0, 600));
    assert.equal(result.cakisma[0].cariAd, AD);
    assert.equal(result.cakisma[0].belgeNo, ids.noB);
    assert.equal(result.cakisma[0].cari, ids.cB);
    assert.equal(result.nedenler[0].neOldu, `Düzeltme, yeni yılda ona bağlı kayıt bulunan 1 devir kalemini bağlı tutarın altına indiriyor ya da kaldırıyor: ${AD}, ${ids.noB} numaralı belge — 03.01.2027 tarihli tahsilat 1.000,00 TL, düzeltilen kalem 600,00 TL (önceki 1.200,00 TL).`);
    assert.ok(!result.nedenler[0].metin.includes(ids.noA), "öbür carinin belgesi iletide yok");
    assert.deepEqual(iletiDenetimi(result.nedenler[0]), []);
    const vazgec = await side.api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {});
    assert.equal(vazgec.status, 200, JSON.stringify(vazgec.data).slice(0, 300));
  });
});
