// 2.5.2 D4a TUR 7 — İş 1 (d) ve (b) / (e)'nin ön izleme tarafı (d4a7-tasarim.md §1d, §1b): devri durduran nedenin ÖN İZLEMEDE görünmesi (DEVİR NEDEN DURDU — kullanıcı 27.11 11:39:
// "devri durduran HER neden kullanıcıya açık Türkçe cümleyle"; nedenin yalnız devri başlatınca ortaya çıkması kullanıcıyı Ön İzleme'de "Devir Yapılabilir" diye yanıltıyordu).
//   (d) K'den sonra ters kaydedilmiş ≤K fiş (BM-D4B1 (1)): tabanda olgu yalnız devir BAŞLATILIRKEN (routes/devir.mjs) okunuyordu — ön izleme DURDURUR boş, kuru koşu / takas 409.
//   (b) / (e) bankaya geçmemiş POS tahsilatı (108.NN; açılışı bu sürümde yazılmıyor — BAŞ MİMAR KARARI GEREKİYOR, rapor): tabanda ön izleme DURDURUR boş, kuru koşu "Devir Denetimi
//       Tutmadı" (108.01 farkı — nedenin gerçeği değil), takas başlatma 409 pos-bekleyen. Bu turda ön izleme aynı nedeni (pos-bekleyen) DURDURUR olarak söyler; kuru koşu ve takas onu verir.
//   KTA-X (S-D4A11-2 = A — kullanıcı 04.12.2026 17:14 UTC): bankaya geçmemiş POS tahsilatı artık DEVRİ DURDURMAZ (yeni yılda K+1 brüt açılış + ≤K komisyonunun ters satırı) — (b) / (e) senaryosu
//   bilerek güncellendi: ön izleme DURDURUR boş, plan POS'u newYear.pos'ta (brüt / komisyon / net), kuru koşu başlar (200) ve 'done' (kalıcı kabul: test/devir-kta-x-pos.test.mjs).
// Veri programın API'sinden (ders 17); saat sahte (ders 13); yanıt kodu + gövde + veri tabanı (ders 3).
// TABANDA BEKLENEN KIRMIZI: iki senaryoda da ön izlemenin DURDURUR listesi boş.
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { NOW, previewOf, startApply, waitApply } from "./fixtures/devir-d4b1-ortak.mjs";
import { dataDigest } from "./fixtures/devir-d4b2-ortak.mjs";
import { iletiDenetimi } from "../server/lib/devir/iletiler.mjs";

const K = "2026-12-31";
const sides = [];
const track = side => (sides.push(side), side);
after(async () => {
  for (const side of sides) await side.server.close().catch(() => {});
});
const cleanFields = (row, label) => {
  assert.ok(row.neOldu && row.neden && row.neYapmali?.length && row.nereye?.ekran, `${label}: dört alan`);
  assert.deepEqual(iletiDenetimi(row), [], `${label}: yasak kalıp / boş alan`);
};

describe("D4a TUR 7 — İş 1 (d): K'den sonra ters kaydedilmiş ≤K fiş ön izlemede DURDURUR", () => {
  it("ön izleme 'ters-kayit-k-sonrasi' maddesini dört alanla verir (tabanda DURDURUR boş); kuru koşu ve takas 409, ilk neden aynı; Aralık içinde ters kaydedilen fiş durdurmaz", async () => {
    const side = track(await boot({ now: NOW }));
    const api = side.api;
    await api.post("/api/workspace/bank/setup/dismiss", {});
    const user = side.server.app.store.get("SELECT * FROM users WHERE username = 'admin'");
    const post = (date, key) => side.server.app.ledger.vouchers.post(user, { type: "manual", date, description: `Fiş ${key}`, requestKey: `d4a7-fis-${key}-0001`, lines: [{ account: "770", debit: 10000 }, { account: "500", credit: 10000 }] });
    const reverse = (id, date, key) => must("ters kayıt", api.post(`/api/admin/ledger/vouchers/${id}/reverse`, { requestId: `d4a7-ters-kaydi-${key}-000001`, date }));
    const inside = post("2026-12-10", "ic");
    await reverse(inside.id, "2026-12-20", "ic");
    const clean = await previewOf(api, {});
    assert.equal(clean.state, "done");
    assert.deepEqual(clean.result.onDenetim.durdurur.map(row => row.kod), [], "yalnız Aralık içinde ters kayıt: durdurmaz");
    const late = post("2026-12-15", "gec");
    await reverse(late.id, "2027-01-03", "gec");
    const preview = await previewOf(api, {});
    assert.equal(preview.state, "done");
    const items = preview.result.onDenetim.durdurur;
    assert.deepEqual(items.map(row => row.kod), ["ters-kayit-k-sonrasi"]);
    cleanFields(items[0], "ters-kayit-k-sonrasi");
    assert.match(items[0].neOldu, /^31\.12\.2026 ve öncesi tarihli 1 fiş 31\.12\.2026 tarihinden sonra ters kaydedilmiş: Fiş 2026-000003 \(15\.12\.2026\) 03\.01\.2027 tarihinde Fiş 2027-000001 ile\.$/);
    assert.equal(preview.result.onDenetim.gecebilir, false);
    const live = side.server.app.config.dbPath;
    const before = dataDigest(live);
    for (const url of ["/api/admin/devir/uygula-dene", "/api/admin/devir/uygula"]) {
      const res = await api.post(url, { company: "sirket-001", cutoff: K, option: "borc-alacak", previewId: preview.id });
      assert.equal(res.status, 409, url);
      assert.equal(res.data.ileti?.nedenler?.[0]?.kod, "ters-kayit-k-sonrasi", JSON.stringify(res.data).slice(0, 400));
      assert.equal(res.data.ileti.nedenler[0].neOldu, items[0].neOldu, "ön izlemedeki cümle AYNEN");
    }
    assert.equal(dataDigest(live), before, "canlı aynen");
  });
});

describe("D4a TUR 7 — İş 1 (b) / (e) → KTA-X: bankaya geçmemiş POS tahsilatı devri DURDURMAZ (S-D4A11-2 = A)", () => {
  it("30.12'de POS satışı (valör 2 iş günü → 04.01.2027): ön izleme DURDURUR boş, planın 108.NN satırı 780,00 TL = newYear.pos neti (brüt 800, komisyon 20); kuru koşu 'done'", async () => {
    const side = track(await boot({ now: NOW }));
    const api = side.api;
    await api.post("/api/workspace/bank/setup/dismiss", {});
    side.server.clock.set("2026-11-01T10:00:00+03:00");
    const z = (await must("Z", api.post("/api/workspace/bank/accounts", { bankName: "Ziraat Bankası", name: "Ziraat Vadesiz", kind: "demand", currency: "TRY", usePos: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } }))).id;
    await must("P", api.post("/api/workspace/bank/pos", { name: "Mağaza POS", bankAccountId: z, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays: 2, installmentPayout: "monthly", provisionDays: 0, refundCommission: "none", validFrom: "2026-01-01", rates: [{ installments: 1, rate: "2,5" }] }));
    const pos = side.server.app.store.get("SELECT id, gl_sub AS sub FROM pos_terminals WHERE name = 'Mağaza POS'");
    const m = (await must("M", api.post("/api/workspace/accounts", { name: "POS Müşterisi", type: "customer" }))).id;
    await must("borç", api.post(`/api/workspace/accounts/${m}/entries`, { kind: "debt", amount: "2000", date: "2026-11-01", note: "Hizmet", similarOk: true }));
    side.server.clock.set("2026-12-30T10:00:00+03:00");
    await must("POS 1", api.post(`/api/workspace/accounts/${m}/entries`, { kind: "in", amount: "400", date: "2026-12-01", note: "POS", method: "card", posId: pos.id, posInstallments: 1, similarOk: true }));
    await must("POS 2", api.post(`/api/workspace/accounts/${m}/entries`, { kind: "in", amount: "800", date: "2026-12-30", note: "POS", method: "card", posId: pos.id, posInstallments: 1, similarOk: true }));
    side.server.clock.set(NOW.time);
    const preview = await previewOf(api, {});
    assert.equal(preview.state, "done");
    const bankRow = preview.result.plan.newYear.banka.find(row => row.posTerminali === pos.id);
    assert.deepEqual([bankRow?.alt, bankRow?.minor], [pos.sub, 78000], "planın 108.NN satırı (K bakiyesi; komisyon satış gününde)");
    assert.deepEqual(preview.result.onDenetim.durdurur.map(row => row.kod), []);
    assert.deepEqual(preview.result.plan.newYear.pos?.posBazinda?.[pos.id], { brutMinor: 80000, komisyonMinor: 2000, netMinor: 78000, adet: 1 });
    assert.deepEqual(preview.result.plan.newYear.pos?.desteklenmeyen, []);
    const started = await startApply(api, { previewId: preview.id });
    assert.equal(started.status, 200, JSON.stringify(started.data).slice(0, 400));
    const job = await waitApply(api, started.data.id);
    assert.equal(job.state, "done", JSON.stringify(job.nedenler || []).slice(0, 600));
  });
});

// İş 1 (b) — tanımı bulunamayan banka alt hesabındaki bakiye (102.00 / 108.00 dışı; açılışı yazılamaz — TUR 5 2a yalnız .00'ı taşır) ön izlemede de DURDURUR, cümle devri başlatan uçtakiyle aynı
// yardımcıdan ("bu yüzden devir duruyor"). Programın kendi API'siyle bu durum kurulamıyor (alt hesabın tanımı silinmiş eski veri) → ön denetim planın banka satırlarıyla doğrudan çağrılır.
// Ayrıca: yalnız 102.00 / 108.00 atanmamış bakiyesi DURDURMAZ (TUR 5: K+1 açılışıyla taşınır). TABANDA BEKLENEN KIRMIZI: DURDURUR listesinde 'atanmamis-banka' yok.
describe("D4a TUR 7 — İş 1 (b): tanımı bulunamayan banka alt hesabındaki bakiye ön izlemede DURDURUR", () => {
  it("309.04 alt hesabında bakiye → 'atanmamis-banka' dört alanla ('bu yüzden devir duruyor'); yalnız 102.00 / 108.00 → durdurmaz", async () => {
    const { devirPreflight } = await import("../server/lib/devir/preflight.mjs");
    const bankRow = (hesap, alt, minor) => ({ kimlik: `devir-2026-banka-${alt}`, hesap, alt, ad: alt.endsWith(".00") ? "Hesabı Atanmamış Eski Hareketler" : "", bankaHesabi: "", posTerminali: "", tur: "", tarih: "2027-01-01", minor, atanmamis: true });
    const planOf = rows => ({ meta: { K }, newYear: { banka: rows }, sorunlar: [], degismezler: [] });
    const stops = rows => devirPreflight({ K }, planOf(rows), { today: "2027-01-10" }).durdurur;
    const got = stops([bankRow("102", "102.00", 70000), bankRow("309", "309.04", -125050)]).filter(row => row.kod === "atanmamis-banka");
    assert.equal(got.length, 1, "atanmamis-banka maddesi");
    cleanFields(got[0], "atanmamis-banka");
    assert.match(got[0].neOldu, /tanımı bulunamayan bir banka alt hesabında bakiye var: 309\.04 alacak yönünde 1\.250,50 TL/);
    assert.doesNotMatch(got[0].neOldu, /102\.00/);
    assert.match(got[0].neden, /bu yüzden devir duruyor/);
    assert.deepEqual(stops([bankRow("102", "102.00", 70000), bankRow("108", "108.00", -2500)]).filter(row => row.kod === "atanmamis-banka"), []);
  });
});
