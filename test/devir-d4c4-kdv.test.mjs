// 2.5.2 D4c TUR 4 — İş 6 (D5 TUR 2 §15 'D4a TUR 14'E' 1. ve 3. maddeler; S-D4A8-2 = B + C — KULLANICI 04.12.2026 05:56 UTC, BM-SORU-4 (1), AYNEN: "önerilerini uygula").
// (a) KDV Mahsup Fişi yanıtı (ve KDV Özeti'nin okuduğu görünüm — routes/tax.mjs vatView) 'önceki yıllarda mahsupsuz ay' durumunu KOŞULLU döner: { var, aylar }. Devirli dosyada devirden önce
//     mahsubu yapılmamış ÖNCEKİ yıl ayı (Kasım 2025) varsa var = true, aylar = ['2025-11']; böyle ay yoksa ve devirsiz dosyada var = false (yalnız yeni alan).
// (b) Devredilmiş yılın ayı (≤ devir tabanı) için KDV Mahsup Fişi sunucuda açık Türkçe iletiyle REDDEDİLİR (409 + gövde + veri tabanında fiş YOK); ön izleme izin vermez (pencerede düğme
//     pasif, neden görünür). Devirsiz dosyada kilit cümlesi AYNEN.
// Beklenen tutarlar / aylar ELLE: Kasım 2025 satış 1.000 (KDV %20 → 200,00), Aralık 2026 satış 2.000 + alış 4.000 (Aralık mahsup edildi).
// DERS 59 — hangi yanlış kod bu testi geçerdi? Alanı koşulsuz 'var: true' döndüren kod: devirsiz ve 'eski ay yok' satırları kırmızı. Ay listesini devirsiz dosyanın mahsupsuz aylarından
// (Ana Defter'deki her mahsupsuz ay) okuyan kod: devirsiz satır (Kasım 2025 orada da mahsupsuz) kırmızı. Arşiv dönemini kilit cümlesiyle reddeden kod (taban): ileti satırı kırmızı.
// Reddetmeyip fiş yazan kod: 409 + fiş sayısı satırı kırmızı. Ayırt edemediği: yok.
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { K, NOW } from "./fixtures/devir-d4b1-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";

const sides = [];
const track = side => (sides.push(side), side);
after(async () => {
  for (const side of sides) await side.server.close().catch(() => {});
});

async function world(api, { eski = true, mahsup = true } = {}) {
  const c = (await must("müşteri", api.post("/api/workspace/accounts", { name: "KDV Müşterisi", type: "customer" }))).id;
  const s = (await must("tedarikçi", api.post("/api/workspace/accounts", { name: "KDV Tedarikçisi", type: "supplier" }))).id;
  const inv = (kind, accountId, number, issueDate, price) => must(`${kind} ${number}`, api.post("/api/workspace/invoices", { kind, accountId, number, issueDate, lines: [{ name: "Hizmet", qty: 1, unitPrice: price, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }));
  if (eski) await inv("sale", c, "S-2511", "2025-11-10", 1000);
  await inv("sale", c, "S-2612", "2026-12-05", 2000);
  await inv("purchase", s, "A-2612", "2026-12-20", 4000);
  if (mahsup) await must("Aralık mahsup", api.post("/api/workspace/tax/vat-offset", { month: "2026-12" }));
}
const offsets = side => Number(side.server.app.store.get("SELECT COUNT(*) AS n FROM vat_offsets").n);
const ARSIV = "Aralık 2026 devredilmiş yılda (2026 yılı 31.12.2026 kesim günüyle devredildi; o yılın hareketleri arşivde); mahsup fişi bu dosyada yazılamaz. Geçen yılın mahsubunu düzeltmek için Yönetim › Yıl Sonu Devri'nde Devri Yenile'yi kullanın.";

describe("D4c TUR 4 — İş 6: KDV — önceki yıl mahsupsuz ay koşulu ve arşiv döneminde mahsup reddi", () => {
  it("(a) devirli + Kasım 2025 mahsupsuz → var / ['2025-11']; aynı veri devirsiz → var yok; (b) devirli Aralık 2026 → 409 devrin cümlesi, fiş yazılmaz", { timeout: 600_000 }, async () => {
    const side = track(await boot({ now: NOW }));
    await world(side.api, { eski: true });
    const devirsiz = await must("devirsiz KDV Mahsup", side.api.get("/api/workspace/tax/vat-offset"));
    assert.deepEqual(devirsiz.oncekiYilMahsupsuz, { var: false, aylar: [] }, "devirsiz dosyada koşul yok (Kasım 2025 mahsupsuz olsa da)");
    const devirli = track(await devirliKur(side, { K, now: NOW }));
    const view = await must("devirli KDV Mahsup", devirli.api.get("/api/workspace/tax/vat-offset?month=2026-12"));
    assert.deepEqual(view.oncekiYilMahsupsuz, { var: true, aylar: ["2025-11"] });
    // (b) ön izleme: izin yok, neden devrin cümlesi (pencerede düğme pasif + görünür neden — hof-tax.js blocks).
    assert.equal(view.preview.allowed, false);
    assert.equal(view.preview.blocks[0], ARSIV);
    const before = offsets(devirli);
    const refused = await devirli.api.post("/api/workspace/tax/vat-offset", { month: "2026-12" });
    assert.equal(refused.status, 409, JSON.stringify(refused.data).slice(0, 300));
    assert.equal(refused.data.error || refused.data.message, ARSIV, JSON.stringify(refused.data).slice(0, 400));
    assert.equal(offsets(devirli), before, "veri tabanında yeni mahsup fişi YOK");
    // Kasım 2025 (önceki yıl, tabanın gerisi) de aynı nedenle.
    const nov = await devirli.api.post("/api/workspace/tax/vat-offset", { month: "2025-11" });
    assert.equal(nov.status, 409);
    assert.match(nov.data.error || nov.data.message, /^Kasım 2025 devredilmiş yılda \(2026 yılı 31\.12\.2026 kesim günüyle devredildi/);
    assert.equal(offsets(devirli), before);
    // GÖZLEM 3 (D5 TUR 2): arşivi açık görünümde (salt okunur arşiv) aynı istek — yazılmaz; ön izleme de izin vermez.
    const archView = await devirli.api.get("/api/workspace/tax/vat-offset?month=2026-12&hofArchive=2026");
    const arch = await devirli.api.post("/api/workspace/tax/vat-offset?hofArchive=2026", { month: "2026-12" });
    console.log(`ARSIV-GORUNUMU ${JSON.stringify({ onIzleme: archView.status, izin: archView.data?.preview?.allowed, neden: archView.data?.preview?.blocks || archView.data?.error, yazma: arch.status, ileti: arch.data?.error || arch.data?.message })}`);
    assert.ok(arch.status >= 400, `arşiv görünümünde mahsup yazılmamalı: ${arch.status}`);
    assert.equal(offsets(devirli), before);
  });

  it("(a) devirli, önceki yılda mahsupsuz ay YOK → var yok (koşulsuz gösterilmez)", { timeout: 600_000 }, async () => {
    const side = track(await boot({ now: NOW }));
    await world(side.api, { eski: false });
    const devirli = track(await devirliKur(side, { K, now: NOW }));
    const view = await must("devirli KDV Mahsup", devirli.api.get("/api/workspace/tax/vat-offset"));
    assert.deepEqual(view.oncekiYilMahsupsuz, { var: false, aylar: [] });
  });

  it("devirsiz dosyada kilitli ay: kilit cümlesi AYNEN (devrin cümlesi değil)", { timeout: 300_000 }, async () => {
    const side = track(await boot({ now: NOW }));
    await world(side.api, { eski: false, mahsup: false });
    await must("kilit", side.api.put("/api/admin/period-lock", { lockedUntil: "2026-11-30" }));
    const refused = await side.api.post("/api/workspace/tax/vat-offset", { month: "2026-11" });
    assert.equal(refused.status, 409);
    assert.match(refused.data.error || refused.data.message, /^Kasım 2026 kapanmış dönemde \(30\.11\.2026 ve öncesi\); mahsup fişi yazılamaz\./);
  });
});
