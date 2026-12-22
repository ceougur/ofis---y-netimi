// 2.5.3 P2c — 2.5.2 ile devredilmiş yeni yıl dosyasında açılış artığının sınırı (Y-1) + devir iletisi netliği.
// Kararlar (docs/devir/2.5.3-IS-LISTESI.md D): S-P2-ESKI-B = A (BM-253-SORU-6 — 2.5.2'nin devirden önce yaptığı Ocak mahsubunun taşıması geçerli sayılır; 'Mahsuptan Sonra Değişti'
// görünmez; Geri Al + yeniden mahsupta artık yine Ocak'a taşınır) ve S-D4A8-2 = B (önceki yılların mahsupsuz ayı açılışla devreder, 191 bakiyesi aynı — yeni yılda mahsup edilmez).
// Beklenen sayılar görev metninin KABUL TABLOSU'ndan (ana oturumun elle hesabı — kararlardan; programın kodundan TÜRETİLMEDİ). Veri v2.5.2'nin GERÇEK koduyla (test/fixtures/p2c-v252/uret.mjs.txt;
// V0 = P2b'nin fikstürü test/fixtures/p2b-v252 — aynı üreticinin V0 kipiyle aynı veri): S-KDVB-1 yolu (Kasım 2026 satış 1.000 + 200, mahsup 200; Aralık satış 500 + 100, alış A1 300 + 60,
// mahsup 40; Ocak 2027 satış 200 + 40; A1 iptal; Ocak mahsubu İ −60 / ödenecek 100) + 2.5.2'nin kendi devri (05.02.2027, K 31.12.2026).
//   V1: + 05.12.2025 alış 50 + KDV 10, 2025'te mahsup yok (açılış 191 @ 2025-12 +10, @ 2026-12 −60). V2: aynı alış 400 + KDV 80 (@ 2025-12 +80).
//   V3: 2.5.2'nin YIL AŞAN S4 çiftleri — 191 @ 2024-12 −10 / 2025-01 +10 (ikisi önceki yıllarda) ve @ 2025-12 −5 / 2026-01 +5 (devredilen yıla geçen) + @ 2026-12 −60.
//   V4: V0 + 04.01.2027 alış 100 + KDV 20 Ocak mahsubundan ÖNCE (Ocak fişi İ −40, ödenecek 80); yeni kodda bu alış iptal edilir (Ocak mahsubundan SONRA azalış — S4).
// DERS 59 — hangi yanlış kod bu testi geçerdi?
//   (a) yılın BÜTÜN hücrelerini netleştiren (P2b tabanı): V1 artık −50 → Ocak 'Mahsuptan Sonra Değişti', yeniden mahsup 90; V2 −0 → 40 → kırmızı (V0, V3, V4 bu yolu AYIRT ETMEZ).
//   (b) yalnız devredilen yılın (2026) hücreleri: V3 +5 − 60 = −55 → Ocak değişti / 95 → kırmızı (V1, V2 ayırt etmez).
//   (b2) önceki yılların bütün ARTI hücrelerini atan (eşleştirmesiz): V3 −10 −5 +5 −60 = −70 → yeniden mahsup 100 ama sonraki ay(lar)a 10 taşınır / Şubat ön izlemesi → kırmızı (saf testte
//        ayrıca beklenen [] ↔ artık).
//   (c) fişin saklı taşıması (fişteki İ − ayın bugünkü İ'si, açılışın eksi hücreleriyle sınırlı — dar kontrolün önerisi): V4'te Ocak alışı iptal edilince −40 + 0 = −40 → Ocak fişi artığın
//       tamamını düşmüş sayılır, Ocak'ın 20 TL azalışı Şubat'a TAŞINMAZ (Şubat İ 0, ödenecek 40; beklenen İ −20, ödenecek 20) → kırmızı.
//   (d) okuyuculardan birinde eski toplam (ör. yalnız devir ön denetiminde): V1 ikinci devir (K 31.12.2027) 'kdv-mahsup-sonrasi-degisti' ile durur → kırmızı; yalnız KDV Özeti'nde: Ocak
//       Geri Al'dan sonraki 'Önceki Dönem İndirilecek KDV Azalışı (Aralık 2026)' 50,00 (Ödenecek yine 100 — sayı fişten / ön izlemeden) → kırmızı; yalnız ön izlemede: İ −50 / 90 → kırmızı.
//   (e) artığı hiç saymayan (P2 tabanı): V0 Ocak değişti / 40 → kırmızı.
//   AYIRT EDİLEMEYEN: mizan 360 bütün kiplerde aynı yanlış yolu söylemez (yalnız yeniden mahsuptan sonra ayrışır — ayrıca okunur).
import "./fixtures/surec-saati-sabah.mjs";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { after, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";
import { vatOpeningResidue } from "../server/lib/vat-carry.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ENV = { HUKUK_LICENSE_URL: "http://127.0.0.1:9" };
const SUBAT = { time: "2027-02-10T10:00:00+03:00", fixed: true };
const sides = [];
const roots = [];
after(async () => {
  for (const side of sides.reverse()) await side.server.close?.().catch?.(() => {});
  for (const root of roots) removeTestDir(root);
});

const FIXTURES = {
  V0: [path.join(HERE, "fixtures", "p2b-v252", "sonrasi.sqlite.gz"), path.join(HERE, "fixtures", "p2b-v252", "v252b.json")],
  V1: [path.join(HERE, "fixtures", "p2c-v252", "V1-sonrasi.sqlite.gz"), path.join(HERE, "fixtures", "p2c-v252", "v252-V1.json")],
  V2: [path.join(HERE, "fixtures", "p2c-v252", "V2-sonrasi.sqlite.gz"), path.join(HERE, "fixtures", "p2c-v252", "v252-V2.json")],
  V3: [path.join(HERE, "fixtures", "p2c-v252", "V3-sonrasi.sqlite.gz"), path.join(HERE, "fixtures", "p2c-v252", "v252-V3.json")],
  V4: [path.join(HERE, "fixtures", "p2c-v252", "V4-sonrasi.sqlite.gz"), path.join(HERE, "fixtures", "p2c-v252", "v252-V4.json")],
};
/** 2.5.2'nin ürettiği yeni yıl dosyasını kopyalayıp açar (ön koşul: üretim kaydının 191 / 360 açılışı). */
async function ac(kip, now = SUBAT) {
  const [gz, json] = FIXTURES[kip];
  const facts = JSON.parse(readFileSync(json, "utf8"));
  assert.equal(facts.kod, "v2.5.2", `${kip}: fikstür v2.5.2'nin gerçek koduyla üretilmeli`);
  const root = mkdtempSync(path.join(tmpdir(), `p2c-${kip}-`));
  roots.push(root);
  const dataDir = path.join(root, "data");
  mkdirSync(dataDir, { recursive: true });
  writeFileSync(path.join(dataDir, "destekofis.sqlite"), gunzipSync(readFileSync(gz)));
  const side = await boot({ dataDir, backupDir: path.join(root, "backups"), now, env: ENV });
  sides.push(side);
  return { api: side.api, store: side.store, facts };
}
const offsetsOf = async api => (await must("mahsup listesi", api.get("/api/workspace/tax/vat-offset"))).offsets || [];
const activeOffsets = async api => (await offsetsOf(api)).filter(row => row.status === "active");
const reverse = async (api, month) => {
  const target = (await activeOffsets(api)).find(item => item.month === month);
  assert.ok(target, `${month} etkin mahsubu yok`);
  await must(`${month} Geri Al`, api.post(`/api/workspace/tax/vat-offset/${target.id}/reverse`, {}));
};
const offset = async (api, month) => (await must(`mahsup ${month}`, api.post("/api/workspace/tax/vat-offset", { month }))).offset;
const previewOf = async (api, month) => (await must(`ön izleme ${month}`, api.get(`/api/workspace/tax/vat-offset?month=${month}`))).preview;
const mizan = async (api, from = "2027-01-01", to = "2027-02-28") => {
  const trial = (await must("mizan", api.get(`/api/workspace/ledger?from=${from}&to=${to}`))).trial?.accounts || [];
  const bal = code => Math.round((Number(trial.find(row => String(row.code) === code)?.balance) || 0) * 100);
  return { m191: bal("191"), m360: bal("360") };
};
const ozetOf = async (api, from, to) => Object.fromEntries((await must("KDV Özeti", api.get(`/api/workspace/report-center/kdv-ozeti?from=${from}&to=${to}`))).summary);
const ozetOdenecek = async (api, from, to) => (await ozetOf(api, from, to))["Ödenecek KDV"];
async function devirOnIzleme(api, cutoff) {
  const started = await api.post("/api/admin/devir/preview", { company: "sirket-001", cutoff, option: "borc-alacak" });
  assert.equal(started.status, 200, `ön izleme başlamadı: ${JSON.stringify(started.data).slice(0, 400)}`);
  for (let i = 0; i < 2400; i += 1) {
    const job = (await api.get(`/api/admin/devir/preview/${started.data.id}`)).data;
    if (job.state !== "running") return { state: job.state, durdurur: job.result?.onDenetim?.durdurur || [], uyarir: job.result?.onDenetim?.uyarir || [] };
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  throw new Error("ön izleme bitmedi");
}

// KABUL TABLOSU: Ocak 2027 listede Etkin; KDV Özeti Ocak Ödenecek 100,00; Geri Al → ön izleme İ −60 / ödenecek 100; yeniden mahsup 100; mizan 360 ve 191 (önceki yılın bilinen farkı yerinde).
const KABUL = {
  V0: { acilis191: [["2026-12", -6000]], m191: 0, m360: -34000 },
  V1: { acilis191: [["2025-12", 1000], ["2026-12", -6000]], m191: 1000, m360: -34000 },
  V2: { acilis191: [["2025-12", 8000], ["2026-12", -6000]], m191: 8000, m360: -34000 },
  V3: { acilis191: [["2024-12", -1000], ["2025-01", 1000], ["2025-12", -500], ["2026-01", 500], ["2026-12", -6000]], m191: 0, m360: -42000 },
};

describe("P2c — 2.5.2 ile devredilmiş dosya: açılış artığı yalnız 2.5.2'nin taşıdığı tutar (S-P2-ESKI-B = A, S-D4A8-2 = B) — KABUL TABLOSU", () => {
  for (const [kip, want] of Object.entries(KABUL)) {
    it(`${kip}: Ocak 2027 Etkin, KDV Özeti Ödenecek 100,00; Geri Al → ön izleme İ −60 / 100; yeniden mahsup 100; mizan 191 ${want.m191 / 100} / 360 ${want.m360 / 100} (önce = sonra)`, async () => {
      const { api, facts } = await ac(kip);
      assert.deepEqual(facts.kdvAcilislari.filter(row => row[0] === "191").map(row => [row[1], row[2]]), want.acilis191, "ön koşul: 2.5.2 devrinin 191 açılışı");
      const ocak = (await activeOffsets(api)).find(row => row.month === "2027-01");
      assert.deepEqual([ocak.outMinor, ocak.inMinor, ocak.payableMinor, ocak.stale], [4000, -6000, 10000, false], "Ocak 2027 (2.5.2'nin yazdığı) 'Mahsuptan Sonra Değişti' DEĞİL");
      assert.equal(await ozetOdenecek(api, "2027-01-01", "2027-01-31"), "100,00 TL", "KDV Özeti Ocak 2027 Ödenecek KDV");
      assert.deepEqual(await mizan(api), { m191: want.m191, m360: want.m360 }, "mizan önce");
      await reverse(api, "2027-01");
      const zincir = await ozetOf(api, "2027-01-01", "2027-01-31");
      assert.deepEqual([zincir["Önceki Dönem İndirilecek KDV Azalışı (Aralık 2026)"], zincir["Ödenecek KDV"]], ["60,00 TL", "100,00 TL"], "KDV Özeti Ocak 2027 (Geri Al'dan sonra — mahsupsuz ay, zincir)");
      const view = await previewOf(api, "2027-01");
      assert.deepEqual([view.outMinor, view.inMinor, view.carriedInMinor, view.payableMinor, view.allowed], [4000, -6000, -6000, 10000, true], "Geri Al → ön izleme: artık yine Ocak'a taşınır");
      const again = await offset(api, "2027-01");
      assert.deepEqual([again.outMinor, again.inMinor, again.payableMinor], [4000, -6000, 10000], "yeniden mahsup 100");
      assert.deepEqual((await activeOffsets(api)).filter(row => row.stale).map(row => row.month), []);
      assert.deepEqual(await mizan(api), { m191: want.m191, m360: want.m360 }, "mizan sonra: önceki yılın mahsupsuz 191'i yerinde (S-D4A8-2 = B)");
      // Şubat'a taşınan artık yok (artığın tamamı Ocak'ta düşüldü — fazlası da eksiği de yok).
      assert.equal((await previewOf(api, "2027-02")).carriedInMinor, 0, "Şubat 2027'ye taşınan azalış yok");
    });
  }

  it("V1 ikinci devir (bugün 05.02.2028, K 31.12.2027; Ocak 2027 mahsubuna DOKUNULMADAN): KDV mahsubu yüzünden DURMAZ", async () => {
    const { api } = await ac("V1", { time: "2028-02-05T10:00:00+03:00", fixed: true });
    const view = await devirOnIzleme(api, "2027-12-31");
    assert.deepEqual(view.durdurur.filter(row => /kdv/.test(row.kod)).map(row => [row.kod, row.neOldu]), [], "KDV nedeniyle durdurmaz");
    assert.deepEqual((await activeOffsets(api)).filter(row => row.stale).map(row => row.month), []);
  });

  it("V4: Ocak mahsubundan SONRA Ocak alışı iptal (20 azalış) → Ocak Etkin (değişmedi sayılmaz), azalış Şubat'ın mahsubunda düşülür (S4): Şubat İ −20, ödenecek 20", async () => {
    const { api, store, facts } = await ac("V4");
    assert.deepEqual(facts.mahsuplar, [["2027-01", 4000, -4000, 8000, "active"]], "ön koşul: 2.5.2 Ocak fişi İ −40 (20 − 60), ödenecek 80");
    const alis = store.get("SELECT id FROM invoices WHERE kind = 'purchase' AND issue_date = '2027-01-04' AND status = 'issued'");
    assert.ok(alis, "Ocak alışı bulunamadı");
    await must("Ocak alışı iptal", api.del(`/api/workspace/invoices/${alis.id}?reason=hata&force=1&cashForce=1`));
    const ocak = (await activeOffsets(api)).find(row => row.month === "2027-01");
    assert.deepEqual([ocak.inMinor, ocak.payableMinor, ocak.stale], [-4000, 8000, false], "Ocak: azalış uyarı değil");
    const subat = await previewOf(api, "2027-02");
    assert.deepEqual([subat.carriedInMinor, subat.inMinor], [-2000, -2000], "Ocak'ın 20 TL azalışı Şubat'a taşınır (fişin saklı taşıması ölçü alınsaydı 0)");
  });
});

describe("P2c — saf: açılış artığının ölçüsü (vatOpeningResidue) kenar durumları", () => {
  const open = (period, minor, date = "2027-01-01") => ({ id: `voucher-open:devir-vat:devir-2026-x:${period}`, date, lines: [{ account: "191", debit: Math.max(0, minor), credit: Math.max(0, -minor) }] });
  it("yıl içi S4 çifti (2026-10 −20 / 2026-12 +20): artık yok — bugünkü gibi", () => {
    assert.deepEqual(vatOpeningResidue([open("2026-10", -2000), open("2026-12", 2000)]), []);
  });
  it("yıl aşan S4 çifti (2025-12 −X / 2026-01 +X) tek başına: artık yok; artıkla birlikte: yalnız artık (−60)", () => {
    assert.deepEqual(vatOpeningResidue([open("2025-12", -700), open("2026-01", 700)]), []);
    assert.deepEqual(vatOpeningResidue([open("2025-12", -700), open("2026-01", 700), open("2026-12", -6000)]), [{ year: 2027, month: "2026-12", minor: -6000 }]);
  });
  it("iki önceki yıl (2024 ve 2025) mahsupsuz alış hücreleri (artı): artığı yemez", () => {
    assert.deepEqual(vatOpeningResidue([open("2024-06", 1500), open("2025-12", 1000), open("2026-12", -6000)]), [{ year: 2027, month: "2026-12", minor: -6000 }]);
  });
  it("önceki yılın mahsupsuz ayı, önceki yılın S4 çiftinden SONRA (çift önce kapanır, mahsupsuz artı sayılmaz)", () => {
    assert.deepEqual(vatOpeningResidue([open("2025-03", -500), open("2025-04", 500), open("2025-06", 3000), open("2026-12", -6000)]), [{ year: 2027, month: "2026-12", minor: -6000 }]);
  });
  // 2.5.3 P2d: beklenti DEĞİŞTİ — önceki yıl eksisi tek başına değil, eşlemeden sonra NET EKSİ kalan eski yıl BLOĞU olarak okunur (önceki mahsupsuz artıyla netleşir: 'artı önce, eksi sonra'
  // artık doğurmaz — test/devir-p2d-kdv-acilis-253.test.mjs C1 / E1). Net eksi blok da artığa girmez: S-P2D-1 = A (kullanıcı 13.12.2026; önce −10 artığa giriyordu).
  it("önceki yıl bloğu NET EKSİ (tek eksi hücre, önce de sonra da karşılayan artı yok): artığa girmez, 191'de yerinde kalır (S-P2D-1 = A)", () => {
    assert.deepEqual(vatOpeningResidue([open("2025-12", -1000)]), []);
  });
  it("devredilen yılda karşılanmamış artı (2.5.2'de mahsuptan sonra artmış ay) önceki gibi nete girer", () => {
    assert.deepEqual(vatOpeningResidue([open("2026-11", 1000), open("2026-12", -6000)]), [{ year: 2027, month: "2026-12", minor: -5000 }]);
  });
  it("31.12 / 01.01 sınırı: dönemi açılış ayı (2027-01) olan hücre artık değil; açılış 01.01.2027'de, dönem 31.12.2026'nın ayı", () => {
    assert.deepEqual(vatOpeningResidue([open("2027-01", -3000)]), []);
    assert.deepEqual(vatOpeningResidue([open("2026-12", -3000, "2027-01-01")]), [{ year: 2027, month: "2026-12", minor: -3000 }]);
  });
});

// MADDE 2 — İKİNCİ DEVİRİN CÜMLESİ / 'kayıt girildi' yalnız kayıt girildiyse (DEVİR NEDEN DURDU). Madde 1'den sonra V1'in ikinci devri durmaz (yukarıda). İndirilecek KDV'nin bu aya kayıt
// girilmeden ARTTIĞI ret hâlâ mümkün: önceki ayın mahsuptan sonraki azalışı (iptal edilen Ekim alışı) Kasım mahsubunca düşülmüşken alış Ekim'e YENİDEN girilir → Ekim değişmemiş görünür,
// Kasım'ın taşıması kalkar, Kasım'ın İ'si −20'den 0'a ÇIKAR — Kasım'a kayıt girilmedi. Beklenen cümle iki yolu da söyler; eksi tutar 'eksi 20,00 TL' (P2b kodunda '-20,00 TL' ve 'bu aya
// KDV'li kayıt girildi' → kırmızı). Adımlar (Kasım Geri Al → yeniden mahsup) izlenince Kasım ödenecek 200 (H 200, İ 0), ikinci ön izleme temiz.
const RESTART = "Yıl Sonu Devri'ne dönüp Ön Denetim adımında Yeniden Denetle'ye basın.";
describe("P2c — madde 2: İndirilecek KDV bu aya kayıt girilmeden arttığında ileti gerçeği söyler", () => {
  it("Ekim alışı Ekim mahsubundan sonra iptal → Kasım mahsubu −20 taşır → alış Ekim'e yeniden girilir: ret Kasım 2026, 'bu aya ya da aynı yılın önceki aylarına', 'eksi 20,00 TL iken 0,00 TL'", async () => {
    const side = await boot({ now: { time: "2026-10-10T10:00:00+03:00", fixed: true }, env: ENV });
    sides.push(side);
    const api = side.api;
    const at = day => side.server.clock.set(`${day}T10:00:00+03:00`);
    const pay = { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2027-03-31" };
    let n = 0;
    const inv = async (kind, accountId, issueDate, price, name) => (await must(name, api.post("/api/workspace/invoices", { kind, accountId, number: kind === "purchase" ? `A-${(n += 1)}` : undefined, issueDate, lines: [{ name, qty: 1, unitPrice: price, discountRate: 0, vatRate: 20 }], payment: pay, force: true }))).id;
    const M = (await must("m", api.post("/api/workspace/accounts", { name: "Müşteri", type: "customer" }))).id;
    const T = (await must("t", api.post("/api/workspace/accounts", { name: "Tedarikçi", type: "supplier" }))).id;
    await inv("sale", M, "2026-10-10", 400, "Ekim satış");
    at("2026-10-11");
    const alis = await inv("purchase", T, "2026-10-11", 100, "Ekim alış");
    at("2026-11-01");
    assert.equal((await offset(api, "2026-10")).payableMinor, 6000);
    at("2026-11-02");
    await must("Ekim alışı iptal", api.del(`/api/workspace/invoices/${alis}?reason=hata&force=1&cashForce=1`));
    at("2026-11-10");
    await inv("sale", M, "2026-11-10", 1000, "Kasım satış");
    at("2026-12-01");
    const kasim = await offset(api, "2026-11");
    assert.deepEqual([kasim.inMinor, kasim.payableMinor], [-2000, 22000], "ön koşul: Kasım Ekim'in 20 TL azalışını düştü");
    at("2026-12-02");
    await inv("purchase", T, "2026-10-11", 100, "Ekim alış (yeniden girildi)");
    at("2027-02-05");
    const stale = (await activeOffsets(api)).filter(row => row.stale).map(row => row.month);
    assert.deepEqual(stale, ["2026-11"], "Kasım 'Mahsuptan Sonra Değişti' (Ekim değil)");
    const view = await devirOnIzleme(api, "2026-12-31");
    const kdv = view.durdurur.filter(row => /kdv/.test(row.kod));
    assert.deepEqual(kdv.map(row => [row.kod, row.ayrinti.map(item => item.ay)]), [["kdv-mahsup-sonrasi-degisti", ["2026-11"]]]);
    assert.equal(kdv[0].neOldu, "Kasım 2026 KDV mahsubundan sonra bu aya ya da aynı yılın önceki aylarına KDV'li kayıt girildi ya da değişti (bu ayın İndirilecek KDV'si önceki ayların mahsubundan sonra girilen azalışları da içerir): İndirilecek KDV eksi 20,00 TL iken 0,00 TL oldu (20,00 TL arttı).");
    assert.deepEqual(kdv[0].neYapmali, ["Raporlar › Tüm Raporlar › KDV Özeti (Beyanname Hazırlığı) › KDV Mahsup Fişi Oluştur penceresinin mahsup listesinde Kasım 2026 satırında Geri Al'ı seçin.", "Kasım 2026'yı yeniden mahsup edin.", RESTART]);
    await reverse(api, "2026-11");
    const again = await offset(api, "2026-11");
    assert.deepEqual([again.outMinor, again.inMinor, again.payableMinor], [20000, 0, 20000], "Kasım yeniden: 200");
    assert.deepEqual((await devirOnIzleme(api, "2026-12-31")).durdurur.filter(row => /kdv/.test(row.kod)), [], "adımlardan sonra KDV nedeni kalmaz");
  });
});

// MADDE 3 — DÜŞÜK-3 (DEVİR NEDEN DURDU) + girdi §5'in DEĞİŞMEYEN cümleleri (bekçi). Satırlar ön denetimin (kdvMahsupSonrasiAylar) ürettiği biçimde; cümleler gerçek programın
// çıktısından (dk-p2, girdi §5 AYNEN) — değişen ikisi önce → sonra raporda.
describe("P2c — madde 3: iletinin yıl sayısı ve Aralık dışı azalışın nedeni; değişmeyen cümleler (girdi §5)", () => {
  const row = extra => ({ eskiHesaplananMinor: 0, hesaplananMinor: 0, kilitli: false, sonrakiMahsuplar: [], azalis: true, ...extra });
  it("K−1 artığı (Aralık 2026 mahsuplu): Neden yıl sayısıyla — '2025 yılının … yalnız Aralık 2026 mahsubu …'", async () => {
    const pf = await import("../server/lib/devir/preflight.mjs");
    const ileti = pf.kdvMahsupSonrasiIletisi([row({ ay: "2025-12", eskiIndirilecekMinor: 1000, indirilecekMinor: 0, yenidenMahsup: ["2026-12"], oncekiYil: true, tutarMinor: 1000 })]);
    assert.equal(ileti.neden, "2025 yılının mahsubundan sonra girilen azalışı yalnız Aralık 2026 mahsubu ayrı satırla düşer. Devredilen yılın ayları yeni yıl dosyasında kapalıdır; mahsuptan sonraki fark yeni yıla geçerse hiçbir mahsupla kapanamaz, bu yüzden devir duruyor.");
  });
  it("K−1 artığı, Aralık 2026 hareketsiz ve mahsupsuz (girdi §5 aralikyok): neOldu ve adımlar AYNEN; Neden yıl sayısıyla", async () => {
    const pf = await import("../server/lib/devir/preflight.mjs");
    const ileti = pf.kdvMahsupSonrasiIletisi([row({ ay: "2025-12", eskiIndirilecekMinor: 1000, indirilecekMinor: 0, yenidenMahsup: [], aralikYok: "2026-12", oncekiYil: true, tutarMinor: 1000 })]);
    assert.equal(ileti.neOldu, "Aralık 2025 KDV mahsubundan sonra bu aya İndirilecek KDV'yi azaltan kayıt girildi ya da değişti (ör. alış faturası silindi ya da iptal edildi): İndirilecek KDV 10,00 TL iken 0,00 TL oldu (10,00 TL azaldı); Aralık 2026 mahsubu yapılmadığı için düşülmedi.");
    assert.match(ileti.neden, /^2025 yılının mahsubundan sonra girilen azalışı yalnız Aralık 2026 mahsubu ayrı satırla düşer\. /);
    assert.deepEqual(ileti.neYapmali, ["Aralık 2026'yı mahsup edin (Aralık 2026 ayında KDV hareketi olmasa da mahsup yapılabilir).", RESTART]);
  });
  it("kendi yıl, Aralık DIŞI azalış (girdi §5 ekim): neOldu nedeni söyler ('… mahsubu bu kayıttan önce yapıldığı için düşülmedi, yeniden mahsupta düşülür'); Neden ve adımlar AYNEN", async () => {
    const pf = await import("../server/lib/devir/preflight.mjs");
    const ileti = pf.kdvMahsupSonrasiIletisi([row({ ay: "2026-10", eskiHesaplananMinor: 8000, hesaplananMinor: 8000, eskiIndirilecekMinor: 2000, indirilecekMinor: 0, yenidenMahsup: ["2026-12"], tutarMinor: 2000 })]);
    assert.equal(ileti.neOldu, "Ekim 2026 KDV mahsubundan sonra bu aya İndirilecek KDV'yi azaltan kayıt girildi ya da değişti (ör. alış faturası silindi ya da iptal edildi): İndirilecek KDV 20,00 TL iken 0,00 TL oldu (20,00 TL azaldı); Aralık 2026 mahsubu bu kayıttan önce yapıldığı için düşülmedi, yeniden mahsupta düşülür.");
    assert.equal(ileti.neden, "İndirilecek KDV'yi azaltan fark yalnız aynı yılın sonraki mahsubunda düşülür, yeni yılın mahsubuna geçmez. Devredilen yılın ayları yeni yıl dosyasında kapalıdır; mahsuptan sonraki fark yeni yıla geçerse hiçbir mahsupla kapanamaz, bu yüzden devir duruyor.");
    assert.deepEqual(ileti.neYapmali, ["Raporlar › Tüm Raporlar › KDV Özeti (Beyanname Hazırlığı) › KDV Mahsup Fişi Oluştur penceresinin mahsup listesinde Aralık 2026 satırında Geri Al'ı seçin.", "Aralık 2026'yı yeniden mahsup edin.", RESTART]);
  });
  it("iki ayda azalış + sonraki ay mahsuplu (girdi §5 s5): adımlar AYNEN; kilitli Aralık (girdi §5 kilit): kilit adımı AYNEN", async () => {
    const pf = await import("../server/lib/devir/preflight.mjs");
    const s5 = pf.kdvMahsupSonrasiIletisi([
      row({ ay: "2026-10", eskiIndirilecekMinor: 2000, indirilecekMinor: 0, yenidenMahsup: ["2026-12"], sonrakiMahsuplar: ["2026-11", "2026-12", "2027-01"], tutarMinor: 2000 }),
      row({ ay: "2026-12", eskiIndirilecekMinor: 6000, indirilecekMinor: 0, yenidenMahsup: ["2026-12"], sonrakiMahsuplar: ["2027-01"], tutarMinor: 6000 }),
    ]);
    assert.deepEqual(s5.neYapmali, [
      "Sonraki ayın mahsubu yapılmış (Ocak 2027); Geri Al yalnız en son mahsupta açıktır, önce bu mahsubu geri alın.",
      "Raporlar › Tüm Raporlar › KDV Özeti (Beyanname Hazırlığı) › KDV Mahsup Fişi Oluştur penceresinin mahsup listesinde Aralık 2026 satırında Geri Al'ı seçin.",
      "Aralık 2026'yı ve Ocak 2027'yi en eskiden başlayarak sırayla yeniden mahsup edin.",
      RESTART,
    ]);
    const kilit = pf.kdvMahsupSonrasiIletisi([row({ ay: "2026-10", eskiIndirilecekMinor: 2000, indirilecekMinor: 0, yenidenMahsup: ["2026-12"], kilitli: true, tutarMinor: 2000 })]);
    assert.equal(kilit.neYapmali[0], "Aralık 2026 Dönem Kilidi içinde; önce Yönetim › Sistem › Dönem Kilidi'nde Son Kapalı Gün (Dahil) alanına 30.11.2026 yazıp Kilitle'yi seçin (kilit geriye alınır).");
  });
  it("yalnız Hesaplanan KDV değiştiyse cümle bugünkü gibi 'bu aya KDV'li kayıt girildi ya da değişti'; artı tutar eksi yazılmaz", async () => {
    const pf = await import("../server/lib/devir/preflight.mjs");
    const ileti = pf.kdvMahsupSonrasiIletisi([{ ay: "2026-12", eskiHesaplananMinor: 10000, hesaplananMinor: 12000, eskiIndirilecekMinor: 0, indirilecekMinor: 0, kilitli: false, sonrakiMahsuplar: [], yenidenMahsup: ["2026-12"] }]);
    assert.equal(ileti.neOldu, "Aralık 2026 KDV mahsubundan sonra bu aya KDV'li kayıt girildi ya da değişti: Hesaplanan KDV 100,00 TL iken 120,00 TL oldu (20,00 TL arttı).");
  });
});
