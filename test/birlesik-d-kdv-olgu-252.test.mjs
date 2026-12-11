// 2.5.2 BİRLEŞİK DÜZELTME TURU — D (1) KDV OLGUSU: S-DKD2-2 = A (KULLANICI 10.12.2026 03:46 UTC, AYNEN: "devam et, ajanları kaldığı yerden devam ettir. soruların için önerilerini uygula."
// — BM-SORU-21): "devredilen yılın mahsuptan SONRA değişmiş ayı da devri DURDURUR (S-D4A8-2'nin uzantısı); ileti dört alanlı". S-D4A8-2 = B: önceki yılların aynı durumdaki ayı UYARIR.
// BM-KTA2-R (2): olgu plan-reader.mjs'te üretilir (KTA-2'nin öneri yaması — docs/kanit/2026-12-10/kta2-b/plan-reader-kdv.diff); ön denetimin tüketicisi + iletisi KTA-2'de yazıldı.
// UÇTAN UCA (programın kendi API'si; sahte saat NOW 05.01.2027 — ders 13): Kasım satış 1.000 + 200 KDV ve mahsup; Aralık satış 500 + 100, alış 300 + 60 ve mahsup; SONRA:
//   bayat    — 28.12 satış 100 + 20 (Hesaplanan 100 → 120): Ön İzleme DURDURUR 'kdv-mahsup-sonrasi-degisti'; takaslı devir başlamaz (ön denetim); Geri Al + yeniden mahsup → devir TAMAM.
//   alisiade — 28.12 Aralık alışının 1 adet iadesi (KDV'si 391'e: Hesaplanan 100 → 160): DURDURUR.
//   onceki   — 2025-12 satış 100 + 20 ve mahsup, sonra 20.12.2025 satış 50 + 10: UYARIR 'onceki-yil-kdv-mahsup-sonrasi', devir TAMAM.
//   temiz    — geç kayıt yok: ne durdurma ne uyarı, devir TAMAM.
// Ders 59 — hangi yanlış kod bu testi geçerdi?
//   "olgu üretilmez" (taban) → bayat / alisiade durdurmaz (kırmızı); "önceki yıl da durdurur" → onceki durdurur (kırmızı); "yalnız Hesaplanan arttıysa" → alisiade'nin 160'ı ayırt eder
//   (ikisi de arttı — AYIRT EDİLEMEZ; azalan Hesaplanan birim testte: kta2-kdv-mahsup-sonrasi-252); "ay tablosu K sonrası ayı da alır" → temiz dosyada Ocak satırı yok (yeni yıl ayları
//   K'den sonra — AYIRT EDİLEMEZ bu veride, birim testte); "mahsup yeniden yapılınca da durdurur" → yeniden mahsup kolu kırmızı; "ileti tutarı yanlış" → '(20,00 TL arttı)' / '(60,00 TL arttı)'.
import "./fixtures/surec-saati-sabah.mjs";
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { K } from "./fixtures/devir-d4b1-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";

const NOW = { time: "2027-01-05T10:00:00+03:00", fixed: true };
const sides = [];
after(async () => {
  for (const side of sides.reverse()) await side.server.close?.().catch?.(() => {});
});

const inv = (api, kind, accountId, issueDate, price, name) =>
  must(`${kind} ${issueDate}`, api.post("/api/workspace/invoices", { kind, accountId, number: kind === "purchase" ? `A-${issueDate}` : undefined, issueDate, lines: [{ name, qty: 1, unitPrice: price, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2027-03-31" }, force: true }));

async function previewOf(api, option = "borc-alacak") {
  const started = await api.post("/api/admin/devir/preview", { company: "sirket-001", cutoff: K, option });
  assert.equal(started.status, 200, `ön izleme başlamadı: ${JSON.stringify(started.data).slice(0, 400)}`);
  for (let i = 0; i < 2400; i += 1) {
    const job = (await api.get(`/api/admin/devir/preview/${started.data.id}`)).data;
    if (job.state !== "running") return { state: job.state, durdurur: job.result?.onDenetim?.durdurur || [], uyarir: job.result?.onDenetim?.uyarir || [] };
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  throw new Error("ön izleme bitmedi");
}

async function kur(kip) {
  const side = await boot({ now: NOW });
  sides.push(side);
  const api = side.api;
  const m = await must("müşteri", api.post("/api/workspace/accounts", { name: "KDV Müşterisi", type: "customer" }));
  const t = await must("tedarikçi", api.post("/api/workspace/accounts", { name: "KDV Tedarikçisi", type: "supplier" }));
  if (kip === "onceki") {
    await inv(api, "sale", m.id, "2025-12-10", 100, "2025 Aralık");
    await must("2025-12 mahsubu", api.post("/api/workspace/tax/vat-offset", { month: "2025-12" }));
    await inv(api, "sale", m.id, "2025-12-20", 50, "2025 Aralık geç");
  }
  await inv(api, "sale", m.id, "2026-11-10", 1000, "Kasım");
  await must("Kasım mahsubu", api.post("/api/workspace/tax/vat-offset", { month: "2026-11" }));
  await inv(api, "sale", m.id, "2026-12-10", 500, "Aralık");
  const alis = await inv(api, "purchase", t.id, "2026-12-11", 300, "Aralık alış");
  await must("Aralık mahsubu", api.post("/api/workspace/tax/vat-offset", { month: "2026-12" }));
  if (kip === "bayat") await inv(api, "sale", m.id, "2026-12-28", 100, "Geç");
  if (kip === "alisiade") {
    const line = alis.lines?.[0]?.id || (await must("alış", api.get(`/api/workspace/invoices/${alis.id}`))).lines[0].id;
    await must("alıştan iade", api.post("/api/workspace/invoices", { kind: "purchase_return", accountId: t.id, originalId: alis.id, issueDate: "2026-12-28", lines: [{ originLineId: line, qty: 1 }], payment: {}, force: true }));
  }
  return side;
}

const kodlar = list => list.map(row => row.kod).sort();

describe("Birleşik D (1) — mahsuptan sonra değişmiş KDV ayı devri durdurur (S-DKD2-2 = A; olgu plan-reader'da)", () => {
  it("bayat (Aralık mahsubundan sonra 28.12 satış 100 + 20): iki seçenekte DURDURUR, ileti dört alanlı; Geri Al + yeniden mahsup → durdurma kalkar, devir TAMAM", async () => {
    const side = await kur("bayat");
    for (const option of ["borc-alacak", "sadece-bakiye"]) {
      const view = await previewOf(side.api, option);
      assert.ok(kodlar(view.durdurur).includes("kdv-mahsup-sonrasi-degisti"), `${option}: durdurur ${JSON.stringify(kodlar(view.durdurur))}`);
      const row = view.durdurur.find(item => item.kod === "kdv-mahsup-sonrasi-degisti");
      assert.equal(row.baslik, "Mahsuptan Sonra Değişen KDV Ayı Var");
      assert.match(row.neOldu, /^Aralık 2026 KDV mahsubundan sonra bu aya KDV'li kayıt girildi ya da değişti: Hesaplanan KDV 100,00 TL iken 120,00 TL oldu \(20,00 TL arttı\)/);
      assert.match(row.neden, /mahsuptan sonraki fark yeni yıla geçerse hiçbir mahsupla kapanamaz, bu yüzden devir duruyor/);
      assert.ok(Array.isArray(row.neYapmali) && row.neYapmali.some(step => /Geri Al/.test(step)) && row.neYapmali.some(step => /yeniden mahsup edin/.test(step)), JSON.stringify(row.neYapmali));
      assert.ok(row.nereye, "nereye boş");
      assert.deepEqual(row.ayrinti.map(item => [item.ay, item.eskiHesaplananMinor, item.hesaplananMinor]), [["2026-12", 10000, 12000]]);
      assert.equal(kodlar(view.uyarir).includes("onceki-yil-kdv-mahsup-sonrasi"), false);
    }
    // Kuru koşu ön denetimde 409 'on-denetim' ile reddedilir (devir başlamaz, yedek alınmaz).
    await assert.rejects(devirliKur(side, { K, now: NOW }), /"code":"on-denetim"/, "bayat dosyada devir yapılmamalı");
    const list = await must("mahsup listesi", side.api.get("/api/workspace/tax/vat-offset?month=2026-12"));
    const aralik = (list.offsets || []).find(row => row.month === "2026-12" && row.status === "active");
    assert.ok(aralik?.stale, `Aralık 'Mahsuptan Sonra Değişti' olmalı: ${JSON.stringify(list.offsets)}`);
    await must("Aralık Geri Al", side.api.post(`/api/workspace/tax/vat-offset/${aralik.id}/reverse`, {}));
    await must("Aralık yeniden mahsup", side.api.post("/api/workspace/tax/vat-offset", { month: "2026-12" }));
    const again = await previewOf(side.api);
    assert.deepEqual(kodlar(again.durdurur).filter(kod => /kdv/.test(kod)), [], `yeniden mahsuptan sonra KDV durdurması kalmamalı: ${JSON.stringify(kodlar(again.durdurur))}`);
    const devirli = await devirliKur(side, { K, now: NOW });
    sides.push(devirli);
    const left = devirli.store.all("SELECT account, period, minor FROM vat_openings WHERE devir_run <> '' AND period = '2026-12'");
    assert.deepEqual(left, [], `Aralık dönemli KDV açılışı kalmamalı: ${JSON.stringify(left)}`);
  });

  it("alisiade (mahsuptan sonra Aralık alışının iadesi; KDV'si 391'e): DURDURUR — Hesaplanan 100 → 160", async () => {
    const side = await kur("alisiade");
    const view = await previewOf(side.api);
    const row = view.durdurur.find(item => item.kod === "kdv-mahsup-sonrasi-degisti");
    assert.ok(row, `durdurur ${JSON.stringify(kodlar(view.durdurur))}`);
    assert.match(row.neOldu, /Hesaplanan KDV 100,00 TL iken 160,00 TL oldu \(60,00 TL arttı\)/);
  });

  it("onceki (2025-12 mahsuptan sonra değişti): durdurmaz, UYARIR; devir TAMAM", async () => {
    const side = await kur("onceki");
    const view = await previewOf(side.api);
    assert.deepEqual(kodlar(view.durdurur).filter(kod => /kdv/.test(kod)), []);
    const warn = view.uyarir.find(item => item.kod === "onceki-yil-kdv-mahsup-sonrasi");
    assert.ok(warn, `uyarır ${JSON.stringify(kodlar(view.uyarir))}`);
    assert.match(warn.neOldu, /^Aralık 2025 KDV mahsubundan sonra/);
    const devirli = await devirliKur(side, { K, now: NOW });
    sides.push(devirli);
    assert.ok(devirli.run, "devir koşu kimliği yok");
  });

  it("temiz (geç kayıt yok): ne durdurma ne uyarı; devir TAMAM", async () => {
    const side = await kur("temiz");
    const view = await previewOf(side.api);
    assert.deepEqual(kodlar(view.durdurur).filter(kod => /kdv/.test(kod)), []);
    assert.deepEqual(kodlar(view.uyarir).filter(kod => /kdv-mahsup-sonrasi/.test(kod)), []);
    const devirli = await devirliKur(side, { K, now: NOW });
    sides.push(devirli);
    assert.ok(devirli.run);
  });
});
