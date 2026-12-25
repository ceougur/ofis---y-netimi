// 2.5.2 D4a TUR 8 — İş 2: KDV MAHSUBU ÖN DENETİMİ (S-D4A2-1 = A — KULLANICI KARARI 03.12.2026 06:35 UTC, AYNEN: "ÖNERİNİ UYGULA"; d4a8-tasarim.md §(b)).
// KURAL (kararın (1)'i): K ve öncesinde dönemi kapanmış, KDV mahsubu yapılmamış her ay devri ön denetimde DURDURUR; Aralık tarihli ama dönemi K'den sonra (Ocak) olan belge durdurma
// nedeni DEĞİL. CÜMLE (kararın (2)'si, DEVİR NEDEN DURDU): ne oldu "<Ay Yıl> KDV mahsubu yapılmamış (Hesaplanan KDV <tutar>, İndirilecek KDV <tutar>)"; neden — devredilen yılın günleri
// yeni yıl dosyasında kapalı, mahsup sonradan yazılamaz, devreden KDV yeni yıla geçmez; ne yapmalı "Devirden önce KDV Mahsubu'ndan <Ay Yıl>'ı mahsup edin, sonra devri yeniden başlatın" (D4a TUR 9 — BM-D4A8-2: "KDV Mahsubu'ndan" → "Raporlar › Tüm Raporlar › KDV Özeti (Beyanname Hazırlığı) › KDV Mahsup Fişi Oluştur ile").
// KABUL (kararın (3)'ü; sayılar ana oturumun ölçüm senaryosundan — Aralık satış KDV 400 / alış KDV 800, Aralık tarihli Ocak dönemli alış KDV 60, Ocak satış KDV 140): mahsupsuzken DURUR;
// Aralık mahsubundan sonra devir sürer, devirli = devirsiz (KDV Özeti Ocak: önceki dönemden devreden 400,00 TL, sonraki döneme devreden 320,00 TL).
// Veri programın API'sinden (ders 17); saat sahte (ders 13); sayılar yanıt gövdesinden (ders 3). Beklenen tutarlar ELLE (belgelerin KDV'si %20).
// TABANDA BEKLENEN KIRMIZI: mahsupsuz Aralık'ta ön izleme DURDURUR boş (yalnız 'Önce Aralık Mahsubunu Yapın' uyarısı) — devir yapılabiliyor, devirli Ocak "Ödenecek KDV 80,00 TL".
import assert from "node:assert/strict";
import { kdvKaldir } from "./fixtures/kdv-azalt-255.mjs";
import { after, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { NOW, applyDry, previewOf } from "./fixtures/devir-d4b1-ortak.mjs";
import { restart, startTakas, waitJob } from "./fixtures/devir-d4b2-ortak.mjs";
import { iletiDenetimi } from "../server/lib/devir/iletiler.mjs";

const K = "2026-12-31";
const sides = [];
const track = side => (sides.push(side), side);
after(async () => {
  for (const side of sides) await side.server.close().catch(() => {});
});

/** Ana oturumun ölçüm senaryosu (scratchpad/d4a2-kdv/olc-kdv3.mjs ile aynı belgeler). */
async function world(api, { kasimMahsup = true, aralikMahsup = false, ekim = false } = {}) {
  const c = (await must("müşteri", api.post("/api/workspace/accounts", { name: "KDV Müşterisi", type: "customer" }))).id;
  const s = (await must("tedarikçi", api.post("/api/workspace/accounts", { name: "KDV Tedarikçisi", type: "supplier" }))).id;
  const inv = (kind, accountId, number, issueDate, price, extra = {}) => must(`${kind} ${number}`, api.post("/api/workspace/invoices", { kind, accountId, number, issueDate, lines: [{ name: "Hizmet", qty: 1, unitPrice: price, discountRate: 0, vatRate: 20 }], payment: { rest: "open" }, force: true, ...extra }));
  if (ekim) await inv("sale", c, "S-10", "2026-10-10", 500);
  await inv("sale", c, "S-11", "2026-11-10", 1000);
  const a11 = (await inv("purchase", s, "A-11", "2026-11-15", 500)).id;
  if (kasimMahsup) await must("Kasım mahsup", api.post("/api/workspace/tax/vat-offset", { month: "2026-11" }));
  await inv("sale", c, "S-12", "2026-12-05", 2000);
  await inv("purchase", s, "A-12", "2026-12-20", 300, { vatPeriod: "2027-01" });
  await inv("purchase", s, "A-12b", "2026-12-22", 4000);
  if (aralikMahsup) await must("Aralık mahsup", api.post("/api/workspace/tax/vat-offset", { month: "2026-12" }));
  await inv("sale", c, "S-01", "2027-01-03", 700);
  return { a11 };
}
const kdvItems = preview => preview.result.onDenetim.durdurur.filter(row => row.kod === "kdv-mahsup-yapilmamis");
async function ocakOzeti(api) {
  const rep = await must("KDV Özeti", api.get("/api/workspace/report-center/kdv-ozeti?from=2027-01-01&to=2027-12-31"));
  return rep.rows.filter(row => row[0] === "Ocak 2027" && /Devreden|Ödenecek/.test(row[1])).map(row => [row[1], row[5]]);
}

describe("D4a TUR 8 — İş 2: KDV mahsubu yapılmamış ay devri DURDURUR (S-D4A2-1 = A)", () => {
  it("mahsupsuz Aralık: ön izleme 'kdv-mahsup-yapilmamis' (cümle kararın (2)'si AYNEN, dört alan temiz); Ocak dönemli Aralık belgesi tutara girmez; kuru koşu ve takas 409 aynı nedenle", { timeout: 300_000 }, async () => {
    const side = track(await boot({ now: NOW }));
    await world(side.api);
    const preview = await previewOf(side.api, {});
    assert.equal(preview.state, "done");
    const items = kdvItems(preview);
    assert.equal(items.length, 1, preview.result.onDenetim.durdurur.map(row => row.kod).join(", "));
    const [item] = items;
    assert.equal(item.baslik, "KDV Mahsubu Yapılmamış Ay Var");
    // Hesaplanan 2.000 × %20 = 400,00; İndirilecek 4.000 × %20 = 800,00 (A-12'nin 60,00'ı Ocak döneminde — Aralık'a girmez).
    assert.equal(item.neOldu, "Aralık 2026 KDV mahsubu yapılmamış (Hesaplanan KDV 400,00 TL, İndirilecek KDV 800,00 TL).");
    assert.equal(item.neden, "Devredilen yılın günleri yeni yıl dosyasında kapalıdır; mahsup fişi devirden sonra yazılamaz ve devreden KDV yeni yıla geçmez, bu yüzden devir duruyor.");
    // 2.5.2 KTB (a) (S-D4A8-2 = C, S-D4A11-1 = A): eski cümle AYNEN, ardına 'Sırayla Mahsup Et' düğmesi (bugün 2027 → düğmenin yılı 2026 = devredilen yıl).
    assert.deepEqual(item.neYapmali, ["Devirden önce Raporlar › Tüm Raporlar › KDV Özeti (Beyanname Hazırlığı) › KDV Mahsup Fişi Oluştur ile Aralık 2026'yı mahsup edin, sonra devri yeniden başlatın.", "Ya da Raporlar › Tüm Raporlar › KDV Özeti (Beyanname Hazırlığı) › KDV Mahsup Fişi Oluştur penceresindeki Sırayla Mahsup Et düğmesiyle 2026 yılının mahsubu yapılmamış aylarını ilk aydan başlayarak tek seferde mahsup edin, sonra devri yeniden başlatın."]);
    assert.ok(item.nereye?.ekran, "gidilecek yer");
    assert.deepEqual(iletiDenetimi(item), []);
    assert.equal(preview.result.onDenetim.uyarir.some(row => row.kod === "aralik-mahsubu"), false, "aynı şey uyarı olarak ikinci kez söylenmez");
    assert.equal(preview.result.onDenetim.gecebilir, false);
    for (const url of ["/api/admin/devir/uygula-dene", "/api/admin/devir/uygula"]) {
      const res = await side.api.post(url, { company: "sirket-001", cutoff: K, option: "borc-alacak", previewId: preview.id });
      assert.equal(res.status, 409, url);
      assert.ok((res.data.ileti?.nedenler || []).some(row => row.kod === "kdv-mahsup-yapilmamis" && row.neOldu === item.neOldu), JSON.stringify(res.data).slice(0, 500));
    }
  });

  it("birden çok ay birlikte (Ekim ve Kasım mahsupsuz, Aralık mahsupsuz) tek maddede ay sırasıyla; yalnız Ocak dönemli Aralık belgesi olan ay durdurmaz", { timeout: 300_000 }, async () => {
    const side = track(await boot({ now: NOW }));
    await world(side.api, { kasimMahsup: false, ekim: true });
    const preview = await previewOf(side.api, {});
    const items = kdvItems(preview);
    assert.equal(items.length, 1);
    assert.equal(items[0].baslik, "KDV Mahsubu Yapılmamış Aylar Var");
    assert.equal(items[0].neOldu, "Ekim 2026 KDV mahsubu yapılmamış (Hesaplanan KDV 100,00 TL, İndirilecek KDV 0,00 TL); Kasım 2026 KDV mahsubu yapılmamış (Hesaplanan KDV 200,00 TL, İndirilecek KDV 100,00 TL); Aralık 2026 KDV mahsubu yapılmamış (Hesaplanan KDV 400,00 TL, İndirilecek KDV 800,00 TL).");
    assert.deepEqual(items[0].neYapmali, ["Devirden önce Raporlar › Tüm Raporlar › KDV Özeti (Beyanname Hazırlığı) › KDV Mahsup Fişi Oluştur ile Ekim 2026'yı, Kasım 2026'yı ve Aralık 2026'yı sırayla mahsup edin, sonra devri yeniden başlatın.", "Ya da Raporlar › Tüm Raporlar › KDV Özeti (Beyanname Hazırlığı) › KDV Mahsup Fişi Oluştur penceresindeki Sırayla Mahsup Et düğmesiyle 2026 yılının mahsubu yapılmamış aylarını ilk aydan başlayarak tek seferde mahsup edin, sonra devri yeniden başlatın."]);
    assert.deepEqual(iletiDenetimi(items[0]), []);

    // Yalnız "KDV İndirim Dönemi" Ocak olan Aralık belgesi: Aralık'ın kendi KDV'si yok → durdurmaz.
    const only = track(await boot({ now: NOW }));
    const s = (await must("tedarikçi", only.api.post("/api/workspace/accounts", { name: "Tek Tedarikçi", type: "supplier" }))).id;
    await must("A-12", only.api.post("/api/workspace/invoices", { kind: "purchase", accountId: s, number: "A-12", issueDate: "2026-12-20", vatPeriod: "2027-01", lines: [{ name: "Hizmet", qty: 1, unitPrice: 300, discountRate: 0, vatRate: 20 }], payment: { rest: "open" }, force: true }));
    const clean = await previewOf(only.api, {});
    assert.deepEqual(kdvItems(clean), [], clean.result.onDenetim.durdurur.map(row => `${row.kod}: ${row.neOldu}`).join(" | "));
  });

  it("ay Dönem Kilidi içinde ya da sonraki ay mahsup edilmişse önce o engelin adımı (KDV Mahsup Fişi o durumda mahsubu reddeder); yılın belirtme eki", async () => {
    // Dinamik içe aktarma: tabanda işlev yok → bu madde BEKLENEN nedenle ("işlev yok") kırmızı, dosyanın öbür maddeleri kendi nedenleriyle koşar.
    const { kdvMahsupsuzIletisi } = await import("../server/lib/devir/preflight.mjs");
    assert.equal(typeof kdvMahsupsuzIletisi, "function", "kdvMahsupsuzIletisi yok (taban)");
    const item = kdvMahsupsuzIletisi([
      { ay: "2026-12", hesaplananMinor: 40000, indirilecekMinor: 80000, kilitli: false, sonrakiMahsuplar: [] },
      { ay: "2026-10", hesaplananMinor: 10000, indirilecekMinor: 0, kilitli: true, sonrakiMahsuplar: ["2026-11"] },
    ]);
    assert.equal(item.neOldu, "Ekim 2026 KDV mahsubu yapılmamış (Hesaplanan KDV 100,00 TL, İndirilecek KDV 0,00 TL); Aralık 2026 KDV mahsubu yapılmamış (Hesaplanan KDV 400,00 TL, İndirilecek KDV 800,00 TL).");
    assert.deepEqual(item.neYapmali, [
      "Ekim 2026 Dönem Kilidi içinde; önce Yönetim › Sistem › Dönem Kilidi'nde Son Kapalı Gün (Dahil) alanına 30.09.2026 yazıp Kilitle'yi seçin (kilit geriye alınır).",
      "Sonraki ayın mahsubu yapılmış (Kasım 2026); önce bu mahsubu geri alın.",
      "Devirden önce Raporlar › Tüm Raporlar › KDV Özeti (Beyanname Hazırlığı) › KDV Mahsup Fişi Oluştur ile Ekim 2026'yı ve Aralık 2026'yı sırayla mahsup edin, sonra devri yeniden başlatın.",
    ]);
    assert.deepEqual(iletiDenetimi(item), []);
    const ek = ay => kdvMahsupsuzIletisi([{ ay, hesaplananMinor: 1, indirilecekMinor: 0, kilitli: false, sonrakiMahsuplar: [] }]).neYapmali[0].match(/Oluştur ile (.+?) mahsup/)[1];
    assert.deepEqual(["2025-12", "2027-12", "2029-12", "2030-12", "2040-12"].map(ek), ["Aralık 2025'i", "Aralık 2027'yi", "Aralık 2029'u", "Aralık 2030'u", "Aralık 2040'ı"]);
  });

  it("S4: Kasım mahsubundan SONRA Kasım alışı İptal Et (İndirilecek KDV'yi azaltan kayıt) → Aralık'ın İndirilecek KDV'si mahsup ekranındaki gibi 800,00 − 100,00 = 700,00", { timeout: 300_000 }, async () => {
    const side = track(await boot({ now: NOW }));
    const { a11 } = await world(side.api);
    // S-MMI-1 = A (2.5.5): azalış Düzenle ile (iptal belgenin ayını artık değiştirmez).
    await must("A-11 Düzenle (KDV'siz)", kdvKaldir(side.api, a11));
    const preview = await previewOf(side.api, {});
    const items = kdvItems(preview);
    assert.equal(items.length, 1, preview.result.onDenetim.durdurur.map(row => row.kod).join(", "));
    // Elle: Kasım mahsubunun saklı İndirilecek KDV'si 100,00; iptalden sonra Kasım 0,00 → azaltan fark −100,00 Aralık'a taşınır (S4 = A): 800,00 − 100,00 = 700,00.
    assert.equal(items[0].neOldu, "Aralık 2026 KDV mahsubu yapılmamış (Hesaplanan KDV 400,00 TL, İndirilecek KDV 700,00 TL).");
    // Aynı sayı programın KDV Mahsup Fişi ön izlemesinde (karşılaştırma — beklenen elle yukarıda).
    const screen = (await must("Aralık mahsup ön izlemesi", side.api.get("/api/workspace/tax/vat-offset?month=2026-12"))).preview;
    assert.deepEqual([screen.outMinor, screen.inMinor, screen.carriedInMinor], [40000, 70000, -10000], JSON.stringify(screen).slice(0, 300));
  });

  it("Aralık mahsubundan sonra devir sürer (kuru koşu + takas 'done'); devirli = devirsiz KDV Özeti Ocak (önceki dönemden devreden 400,00, sonraki döneme devreden 320,00)", { timeout: 600_000 }, async () => {
    const twin = track(await boot({ now: NOW }));
    await world(twin.api, { aralikMahsup: true });
    const devirsiz = await ocakOzeti(twin.api);
    assert.deepEqual(devirsiz, [["Önceki Dönemden Devreden KDV", "400,00 TL"], ["Sonraki Döneme Devreden KDV", "320,00 TL"]]);

    const side = track(await boot({ now: NOW }));
    await world(side.api, { aralikMahsup: true });
    const preview = await previewOf(side.api, {});
    assert.deepEqual(kdvItems(preview), []);
    assert.deepEqual(preview.result.onDenetim.durdurur.map(row => row.kod), []);
    const dry = await applyDry(side.api, {});
    assert.equal(dry.job.state, "done", JSON.stringify(dry.job.nedenler || []).slice(0, 400));
    const { started } = await startTakas(side.api);
    assert.equal(started.status, 200, JSON.stringify(started.data).slice(0, 400));
    const job = await waitJob(side.api, started.data.id);
    assert.equal(job.state, "done", JSON.stringify(job.nedenler || []).slice(0, 400));
    const devirli = track(await restart(side));
    assert.deepEqual(await ocakOzeti(devirli.api), devirsiz, "devirli = devirsiz");
  });
});
