// 2.5.2 D4a TUR 10 — İş 4: KDV MAHSUBU DURDURMASININ YIL KAPSAMI (S-D4A8-2 = B — KULLANICI KARARI 04.12.2026 05:56 UTC, BM-SORU-4 (1), AYNEN: "önerilerini uygula").
// KURAL: devredilen yılın (K'nin yılı) KDV hareketi olup mahsubu yapılmamış her ayı devri ön denetimde DURDURUR (S-D4A2-1 = A'nın cümlesi AYNEN); ÖNCEKİ yılların mahsupsuz ayları devri
// DURDURMAZ — ön izleme UYARIR ('Önceki Yıl KDV Mahsubu Yapılmamış') ve 191 / 391 / 190 / 360 bakiyeleri dönem boyutlu açılışla devreder. BİLİNEN FARK (kullanıcı kabul etti): yeni yılın
// KDV Özeti'nde 'Önceki Dönemden Devreden' devirsizden farklı olabilir — hesap bakiyeleri aynı.
// Beklenen tutarlar ELLE (belgelerin KDV'si %20): Kasım 2025 satış 1.000 → Hesaplanan 200,00; Aralık 2026 satış 2.000 → 400,00; Aralık 2026 alış 4.000 → İndirilecek 800,00.
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { boot, integrityOk, must } from "./banka-210-ortak.mjs";
import { K, NOW, previewOf } from "./fixtures/devir-d4b1-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";
import { hesapMizani } from "./fixtures/devir-d4a9-ortak.mjs";
import { iletiDenetimi } from "../server/lib/devir/iletiler.mjs";
// Dinamik içe aktarma: tabanda (oncekiYilKdvIletisi yok) dosya yüklenir, API bölümleri DAVRANIŞ nedeniyle kırmızı görünür (ders 38).
const preflight = await import("../server/lib/devir/preflight.mjs");
const { kdvMahsupsuzIletisi, oncekiYilKdvIletisi } = preflight;

const sides = [];
const track = side => (sides.push(side), side);
after(async () => {
  for (const side of sides) await side.server.close().catch(() => {});
});

async function world(api, { eski = true, aralik = true, aralikMahsup = false }) {
  const c = (await must("müşteri", api.post("/api/workspace/accounts", { name: "KDV Müşterisi", type: "customer" }))).id;
  const s = (await must("tedarikçi", api.post("/api/workspace/accounts", { name: "KDV Tedarikçisi", type: "supplier" }))).id;
  const inv = (kind, accountId, number, issueDate, price) => must(`${kind} ${number}`, api.post("/api/workspace/invoices", { kind, accountId, number, issueDate, lines: [{ name: "Hizmet", qty: 1, unitPrice: price, discountRate: 0, vatRate: 20 }], payment: { rest: "open" }, force: true }));
  if (eski) await inv("sale", c, "S-2511", "2025-11-10", 1000);
  if (aralik) {
    await inv("sale", c, "S-2612", "2026-12-05", 2000);
    await inv("purchase", s, "A-2612", "2026-12-20", 4000);
    if (aralikMahsup) await must("Aralık mahsup", api.post("/api/workspace/tax/vat-offset", { month: "2026-12" }));
  }
}
const kodlar = rows => rows.map(row => row.kod);
const vatAccounts = rows => Object.fromEntries(["191", "391", "190", "360"].map(code => [code, rows[code]?.balance ?? 0]));

describe("D4a TUR 10 — İş 4: S-D4A8-2 = B — yalnız devredilen yılın mahsupsuz ayları durdurur", () => {
  it("yalnız ÖNCEKİ yılda mahsupsuz ay (Kasım 2025): devir durmaz, uyarı AYNEN; devir 'done'; 191 / 391 / 190 / 360 devirli = devirsiz", { timeout: 600_000 }, async t => {
    const side = track(await boot({ now: NOW }));
    await world(side.api, { eski: true, aralik: true, aralikMahsup: true });
    const preview = await previewOf(side.api, {});
    assert.equal(preview.state, "done");
    const { durdurur, uyarir } = preview.result.onDenetim;
    t.diagnostic(`DURDURUR ${JSON.stringify(kodlar(durdurur))} UYARIR ${JSON.stringify(uyarir.filter(row => /kdv/.test(row.kod)))}`);
    assert.ok(!kodlar(durdurur).includes("kdv-mahsup-yapilmamis"), kodlar(durdurur).join(", "));
    const [warn] = uyarir.filter(row => row.kod === "onceki-yil-kdv-mahsubu");
    assert.ok(warn, kodlar(uyarir).join(", "));
    assert.equal(warn.baslik, "Önceki Yıl KDV Mahsubu Yapılmamış");
    assert.equal(warn.neOldu, "2025 yılında KDV mahsubu yapılmamış 1 ay var — 2025: 1 ay (Hesaplanan KDV 200,00 TL, İndirilecek KDV 0,00 TL). Aylar: Kasım 2025 (Hesaplanan KDV 200,00 TL, İndirilecek KDV 0,00 TL).");
    assert.deepEqual(iletiDenetimi(warn), []);
    const devirli = track(await devirliKur(side, { K, now: NOW }));
    const a = await hesapMizani(devirli.api, "2027-01-01", "2027-12-31");
    const b = await hesapMizani(side.api, "2027-01-01", "2027-12-31");
    t.diagnostic(`KDV HESAPLARI devirli ${JSON.stringify(vatAccounts(a.rows))} devirsiz ${JSON.stringify(vatAccounts(b.rows))}`);
    assert.deepEqual(vatAccounts(a.rows), vatAccounts(b.rows));
    // Kasım 2025'in mahsupsuz Hesaplanan KDV'si (200,00) 391'de yeni yıla devreder (devir durmadı, bakiye kaybolmadı).
    assert.equal(Math.abs(vatAccounts(a.rows)["391"]), 200);
    await integrityOk(devirli.api, "devirli");
  });

  it("yalnız DEVREDİLEN yılda mahsupsuz ay (Aralık 2026): durur (cümle S-D4A2-1 = A AYNEN), önceki yıl uyarısı yok", { timeout: 300_000 }, async () => {
    const side = track(await boot({ now: NOW }));
    await world(side.api, { eski: false, aralik: true });
    const preview = await previewOf(side.api, {});
    const items = preview.result.onDenetim.durdurur.filter(row => row.kod === "kdv-mahsup-yapilmamis");
    assert.equal(items.length, 1);
    assert.equal(items[0].neOldu, "Aralık 2026 KDV mahsubu yapılmamış (Hesaplanan KDV 400,00 TL, İndirilecek KDV 800,00 TL).");
    assert.equal(preview.result.onDenetim.uyarir.filter(row => row.kod === "onceki-yil-kdv-mahsubu").length, 0);
  });

  it("İKİSİNDE (Kasım 2025 + Aralık 2026): durur yalnız Aralık 2026 ile; Kasım 2025 uyarıda listelenir", { timeout: 300_000 }, async () => {
    const side = track(await boot({ now: NOW }));
    await world(side.api, { eski: true, aralik: true });
    const preview = await previewOf(side.api, {});
    const items = preview.result.onDenetim.durdurur.filter(row => row.kod === "kdv-mahsup-yapilmamis");
    assert.equal(items.length, 1);
    assert.deepEqual(items[0].ayrinti.map(row => row.ay), ["2026-12"]);
    const warn = preview.result.onDenetim.uyarir.filter(row => row.kod === "onceki-yil-kdv-mahsubu");
    assert.equal(warn.length, 1);
    assert.deepEqual(warn[0].ayrinti.map(row => row.ay), ["2025-11"]);
  });

  it("49 ay (Aralık 2022 – Aralık 2026) bölünmesi: 12 ay (2026) durdurur, 37 ay (2022–2025) uyarır; uzun listede kısaltma ve tam liste", () => {
    const months = [];
    for (let y = 2022; y <= 2026; y += 1) for (let m = 1; m <= 12; m += 1) if (y > 2022 || m === 12) months.push({ ay: `${y}-${String(m).padStart(2, "0")}`, hesaplananMinor: 10000, indirilecekMinor: 0, kilitli: false, sonrakiMahsuplar: [] });
    assert.equal(months.length, 49);
    const stop = kdvMahsupsuzIletisi(months.filter(row => row.ay.startsWith("2026")));
    const warn = oncekiYilKdvIletisi(months.filter(row => !row.ay.startsWith("2026")));
    assert.equal(stop.ayrinti.length, 12);
    assert.equal(warn.ayrinti.length, 37);
    assert.equal(warn.neOldu.split("ve 34 ay daha").length, 2);
    assert.equal(warn.tamListe.split("; ").length, 37);
    assert.ok(warn.neOldu.startsWith("2022, 2023, 2024 ve 2025 yıllarında KDV mahsubu yapılmamış 37 ay var — 2022: 1 ay (Hesaplanan KDV 100,00 TL, İndirilecek KDV 0,00 TL); 2023: 12 ay (Hesaplanan KDV 1.200,00 TL"), warn.neOldu);
    assert.deepEqual(iletiDenetimi(warn), []);
    assert.deepEqual(iletiDenetimi(stop), []);
  });
});
