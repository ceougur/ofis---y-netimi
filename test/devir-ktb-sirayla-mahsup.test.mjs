// 2.5.2 DEVİR KOD TURU B — (a) 'SIRAYLA MAHSUP ET' DÜĞMESİ (S-D4A8-2 = C — kullanıcı 04.12.2026 05:56 UTC "önerilerini uygula", BM-SORU-4 (1); 'devredilen yıl' = S-D4A11-1 = A —
// kullanıcı 04.12.2026 17:15 UTC: GEÇEN YIL (bugünün yılı − 1); o yıl zaten devredildiyse düğme GÖRÜNMEZ). Görev metni docs/devir/2.5.2-DEVAM/ktb-istem.txt (a).
// KURAL: düğme geçen yılın KDV hareketi olup mahsubu yapılmamış aylarını ilk mahsupsuz aydan başlayarak sırayla, her ayı bugünkü TEK AY mahsubunun AYNI işleviyle mahsup eder (ikinci
// formül yok); önceki yılların mahsupsuz aylarına dokunmaz; yarıda engel olursa yapılanlar KALIR, ileti durduğu ayı ve nedenini söyler; aynı ay iki kez mahsup edilmez (iki kez basma / iki
// istek aynı anda — sunucuda denetim). Onay penceresinin sayıları (GET .../vat-offset/sequential) yazılacak fişlerle AYNI; 'Vazgeç' (yalnız GET) hiçbir şey yazmaz.
// Veri programın API'sinden (ders 17); saat sahte (ders 13 — bugün 05.01.2027); sayılar veri tabanından / yanıt gövdesinden (ders 3). Beklenen tutarlar ELLE (KDV %20).
//
// DERS 59 — hangi yanlış kod bu testi geçerdi?
//  · Eşdeğerlik verisi (Mart devreden yönde, Nisan devredeni kullanır, Haziran iadeli ve ödenecek yönde): aylar arası devredeni taşımayan kod Nisan'da 'kullanılan devreden 0, ödenecek
//    300,00' yazar (beklenen: kullanılan devreden 400,00, sonraki aya 100,00); sırayı karıştıran kod Haziran'ı devredensiz (ödenecek 500,00) yazar ya da sonraki ay engeline takılır;
//    iadeyi görmeyen kod Haziran'da İndirilecek 0,00 / ödenecek 500,00 (beklenen 100,00 / 400,00) yazar. Hepsi tek tek mahsupla bayt bayt eşitliği de bozar.
//  · Yıl seçimi verisi (bugün 2027; 2024, 2025, 2026'da mahsupsuz ay, devir yok): S-D4A11-1'in B seçeneği (son devirden sonraki ilk yıl) 2024'ü, C seçeneği (ekranda seçili ayın yılı;
//    test 2025 ayını seçer) 2025'i verir — ikisi de 'yıl 2026, yalnız 2026-05 mahsup edildi' beklentisini geçemez.
//  · Ortada engel: önceki ayları geri alan kod Mart'ı siler (beklenen: Mart KALIR); engeli yok sayan kod Nisan'ı yazar.
//  · İki kez basma / eşzamanlı iki istek: denetimsiz kod bir ayı iki kez yazar (beklenen: her ay 1 etkin fiş).
//  · Önceki yıl: Kasım 2025'e dokunan kod o aya fiş yazar (beklenen: yok).
// AYIRT EDEMEDİĞİ: S4 (mahsuptan sonra girilen azaltan kayıt) taşımasının sırayla mahsuptaki davranışı bu veride yok — tek ay işlevi aynen çağrıldığı için ayrı veri seçilmedi
// (eşdeğerlik testi aynı işlevi denetler).
//
// TABANDA BEKLENEN KIRMIZI: uç yok (GET / POST .../vat-offset/sequential 404), GET .../vat-offset yanıtında 'sirayla' alanı yok, ön denetimin 'ne yapmalı' adımında düğme yok.
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { trialBalances } from "./banka-210-hesap-ortak.mjs";
import { K, NOW, previewOf } from "./fixtures/devir-d4b1-ortak.mjs";
import { basicScenario } from "./fixtures/devir-d4b2-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";
import { createUser } from "./helpers.mjs";
import { iletiDenetimi } from "../server/lib/devir/iletiler.mjs";
import * as taxRoutes from "../server/routes/tax.mjs";

const TAX = "/api/workspace/tax";
const INV = "/api/workspace/invoices";
const SEQ = `${TAX}/vat-offset/sequential`;
const sides = [];
const track = side => (sides.push(side), side);
after(async () => {
  for (const side of sides) await side.server.close().catch(() => {});
});

const offsetRows = side => side.store.all("SELECT month, date, out_minor AS o, in_minor AS i, carry_in_minor AS ci, carry_out_minor AS co, payable_minor AS p, status FROM vat_offsets ORDER BY month, created_at, rowid").map(row => ({ ...row }));
const fig = row => ({ month: row.month, o: row.outMinor, i: row.inMinor, ci: row.carryInMinor, co: row.carryOutMinor, p: row.payableMinor });
const dbFig = row => ({ month: row.month, o: row.o, i: row.i, ci: row.ci, co: row.co, p: row.p });

async function parties(api) {
  const c = (await must("müşteri", api.post("/api/workspace/accounts", { name: "Sıra Müşterisi", type: "customer" }))).id;
  const s = (await must("tedarikçi", api.post("/api/workspace/accounts", { name: "Sıra Tedarikçisi", type: "supplier" }))).id;
  return { c, s };
}
const invoice = (api, kind, accountId, number, issueDate, price) => must(`${kind} ${number}`, api.post(INV, { kind, accountId, number, issueDate, lines: [{ name: "Hizmet", qty: 1, unitPrice: price, discountRate: 0, vatRate: 20 }], payment: { rest: "open" }, force: true }));

/** Eşdeğerlik verisi: Kasım 2025 (önceki yıl) + 2026'da üç mahsupsuz ay (Mart devreden, Nisan devredenli, Haziran iadeli); aralik: Aralık 2026 satışı. */
async function world(api, { aralik = false } = {}) {
  const { c, s } = await parties(api);
  await invoice(api, "sale", c, "S-2511", "2025-11-10", 500); // 391 100,00 (önceki yıl — dokunulmaz)
  await invoice(api, "sale", c, "S-03", "2026-03-10", 1000); // 391 200,00
  await invoice(api, "purchase", s, "A-03", "2026-03-15", 3000); // 191 600,00 → Mart sonraki aya devreden 400,00
  await invoice(api, "sale", c, "S-04", "2026-04-10", 2000); // 391 400,00
  await invoice(api, "purchase", s, "A-04", "2026-04-15", 500); // 191 100,00 → Nisan 400 − 100 − 400 = −100 → devreden 100,00
  await invoice(api, "sale", c, "S-06a", "2026-06-05", 2500); // 391 500,00
  const sale = await invoice(api, "sale", c, "S-06b", "2026-06-08", 500); // 391 100,00
  const detail = await must("S-06b", api.get(`${INV}/${sale.id}`));
  const line = (detail.invoice || detail).lines[0];
  await must("S-06b iadesi", api.post(INV, { kind: "sale_return", accountId: c, originalId: sale.id, issueDate: "2026-06-20", lines: [{ originLineId: line.id, qty: 1 }], payment: { rest: "open" }, force: true })); // iade KDV'si 191 100,00 (indirilecek)
  // Haziran: 391 600,00, 191 100,00 (satıştan iadenin KDV'si indirilecek KDV'dir); devreden 100 kullanılır → 600 − 100 − 100 = ödenecek 400,00.
  if (aralik) await invoice(api, "sale", c, "S-12", "2026-12-10", 250); // 391 50,00
  return { c, s };
}
const EXPECTED = [
  { month: "2026-03", o: 20000, i: 60000, ci: 0, co: 40000, p: 0 },
  { month: "2026-04", o: 40000, i: 10000, ci: 40000, co: 10000, p: 0 },
  { month: "2026-06", o: 60000, i: 10000, ci: 10000, co: 0, p: 40000 },
];
async function kdvOzeti(api) {
  const rep = await must("KDV Özeti", api.get("/api/workspace/report-center/kdv-ozeti?from=2026-01-01&to=2026-12-31"));
  return { rows: rep.rows, summary: rep.summary, footers: rep.footers };
}

describe("KTB (a) — 'Sırayla Mahsup Et' (S-D4A8-2 = C, S-D4A11-1 = A)", () => {
  it("üç mahsupsuz ay (devredenli, iadeli) sırayla; onay sayıları = yazılan fişler; KDV Özeti, 191 / 391 / 190 / 360 ve fişler tek tek mahsupla bayt bayt aynı; önceki yıl dokunulmadı; ikinci basış fiş yazmaz", { timeout: 300_000 }, async () => {
    const one = track(await boot({ now: NOW }));
    const seq = track(await boot({ now: NOW }));
    await world(one.api);
    await world(seq.api);

    // Pencere: düğmenin yılı ve ayları (geçen yıl = 2026); ekranda 2026 ayı seçiliyken etkin.
    const view = await must("pencere", seq.api.get(`${TAX}/vat-offset?month=2026-12`));
    assert.ok(view.sirayla, "yanıtta 'sirayla' yok (taban)");
    assert.deepEqual({ gorunur: view.sirayla.gorunur, yil: view.sirayla.yil, aylar: view.sirayla.aylar, pasifNeden: view.sirayla.pasifNeden }, { gorunur: true, yil: "2026", aylar: ["2026-03", "2026-04", "2026-06"], pasifNeden: "" });

    // Onay penceresinin sayıları (Vazgeç: yalnız okuma — fiş yazılmaz).
    const plan = await seq.api.get(`${SEQ}?year=2026`);
    assert.equal(plan.status, 200, `onay planı: ${plan.status} ${JSON.stringify(plan.data).slice(0, 300)}`);
    assert.deepEqual(plan.data.aylar.map(fig), EXPECTED.map(row => ({ ...row })));
    assert.deepEqual(plan.data.aylar.map(row => row.label), ["Mart 2026", "Nisan 2026", "Haziran 2026"]);
    assert.equal(plan.data.durdu, null);
    assert.equal(offsetRows(seq).length, 0, "onay penceresi (Vazgeç) hiçbir şey yazmaz");

    // Tek tek mahsup (bugünkü uç) ↔ düğme.
    for (const month of ["2026-03", "2026-04", "2026-06"]) await must(`tek ${month}`, one.api.post(`${TAX}/vat-offset`, { month }));
    const done = await must("Sırayla Mahsup Et", seq.api.post(SEQ, { year: "2026" }));
    assert.deepEqual(done.yapilan.map(fig), EXPECTED);
    assert.equal(done.durdu, null);
    assert.deepEqual(offsetRows(seq).map(dbFig), EXPECTED, "elle beklenen");
    assert.deepEqual(offsetRows(seq), offsetRows(one), "fişler tek tek mahsupla bayt bayt aynı");
    assert.deepEqual(offsetRows(seq).map(dbFig), plan.data.aylar.map(fig), "onay penceresinin sayıları = yazılan");
    assert.equal(offsetRows(seq).some(row => row.month.startsWith("2025")), false, "Kasım 2025'e dokunulmadı");
    assert.deepEqual(await kdvOzeti(seq.api), await kdvOzeti(one.api), "KDV Özeti 2026 aynı");
    const [tbSeq, tbOne] = [await trialBalances(seq.api, "?to=2026-12-31"), await trialBalances(one.api, "?to=2026-12-31")];
    for (const code of ["191", "391", "190", "360"]) assert.equal(tbSeq[code] ?? 0, tbOne[code] ?? 0, `${code} bakiyesi`);
    assert.deepEqual(tbSeq, tbOne, "Hesap Mizanı aynı");
    assert.equal(Math.abs(tbSeq["360"] ?? 0), 400, "360 ödenecek 400,00 (Haziran)");

    // İkinci basış: yeni fiş YOK.
    const again = await must("ikinci basış", seq.api.post(SEQ, { year: "2026" }));
    assert.deepEqual(again.yapilan, []);
    assert.equal(offsetRows(seq).length, 3);
    const after = await must("pencere sonra", seq.api.get(`${TAX}/vat-offset?month=2026-12`));
    assert.deepEqual(after.sirayla.aylar, []);
    assert.equal(after.sirayla.pasifNeden, "2026 yılında mahsubu yapılmamış KDV'li ay yok.");

    // Düğmeden sonra devir ön denetimi mahsupsuz ay için DURMAZ (önceki yıl yalnız uyarır).
    const preview = await previewOf(seq.api, {});
    assert.equal(preview.state, "done");
    assert.deepEqual(preview.result.onDenetim.durdurur.filter(row => row.kod === "kdv-mahsup-yapilmamis"), []);
    assert.ok(preview.result.onDenetim.uyarir.some(row => row.kod === "onceki-yil-kdv-mahsubu"), "Kasım 2025 uyarısı sürer");
  });

  it("ortada engel (başka kullanıcı Aralık'ı mahsup etti): Mart KALIR, Nisan'da durur, ileti ayı ve bugünkü engel cümlesini söyler; Haziran yazılmaz", { timeout: 300_000 }, async () => {
    assert.ok(taxRoutes.__testSiraylaHook, "kanca yok (taban)");
    const side = track(await boot({ now: NOW }));
    await world(side.api, { aralik: true });
    taxRoutes.__testSiraylaHook.fn = async ({ month }) => {
      if (month === "2026-03") await must("başka kullanıcı Aralık", side.api.post(`${TAX}/vat-offset`, { month: "2026-12" }));
    };
    try {
      const res = await must("Sırayla Mahsup Et", side.api.post(SEQ, { year: "2026" }));
      assert.deepEqual(res.yapilan.map(row => row.month), ["2026-03"]);
      assert.equal(res.durdu?.month, "2026-04");
      assert.equal(res.durdu.neden, "Sonraki ay(lar) mahsup edilmiş (Aralık 2026); önceki aya mahsup yapılamaz. Önce sonraki mahsupları (en yeniden başlayarak) geri alın.");
      assert.equal(res.durdu.ileti, "Nisan 2026 ayında durdu: Sonraki ay(lar) mahsup edilmiş (Aralık 2026); önceki aya mahsup yapılamaz. Önce sonraki mahsupları (en yeniden başlayarak) geri alın.");
    } finally {
      taxRoutes.__testSiraylaHook.fn = null;
    }
    assert.deepEqual(offsetRows(side).filter(row => row.status === "active").map(row => row.month), ["2026-03", "2026-12"], "Mart kaldı, Nisan / Haziran yazılmadı");
  });

  it("eşzamanlı iki istek: her ay TEK fiş (toplam 3); onay sayıları yine tek tek mahsupla aynı", { timeout: 300_000 }, async () => {
    const side = track(await boot({ now: NOW }));
    await world(side.api);
    const [a, b] = await Promise.all([side.api.post(SEQ, { year: "2026" }), side.api.post(SEQ, { year: "2026" })]);
    assert.equal(a.status, 200, JSON.stringify(a.data).slice(0, 300));
    assert.equal(b.status, 200, JSON.stringify(b.data).slice(0, 300));
    assert.equal(a.data.yapilan.length + b.data.yapilan.length, 3, "iki istek birlikte üç ay");
    assert.deepEqual(offsetRows(side).map(dbFig), EXPECTED, "her ay bir kez");
    // Öbür isteğin yazdığı ay ATLANIR (sessiz) — 'durdu' iletisi çıkmaz (mutasyon a2: işlem içi etkin fiş denetimi kalkarsa tek ay ön izlemesinin engeli isteği yarıda 'durdu' ile keser).
    assert.equal(a.data.durdu, null, `a durdu: ${JSON.stringify(a.data.durdu)}`);
    assert.equal(b.data.durdu, null, `b durdu: ${JSON.stringify(b.data.durdu)}`);
    assert.ok(a.data.atlanan.length + b.data.atlanan.length >= 1, `atlanan: ${JSON.stringify([a.data.atlanan, b.data.atlanan])}`);
  });

  it("yıl seçimi (iki yıldan uzun devir yapılmamış dosya): düğme 2026'yı mahsup eder (B: 2024, C: seçili ayın yılı 2025 olurdu); ekranda başka yıl seçiliyken pasif ve nedeni yazılı; başka yıl istenirse 409", { timeout: 300_000 }, async () => {
    const side = track(await boot({ now: NOW }));
    const { c } = await parties(side.api);
    await invoice(side.api, "sale", c, "S-2405", "2024-05-10", 100);
    await invoice(side.api, "sale", c, "S-2505", "2025-05-10", 200);
    await invoice(side.api, "sale", c, "S-2605", "2026-05-10", 300);
    const view = await must("pencere 2025 seçili", side.api.get(`${TAX}/vat-offset?month=2025-05`));
    assert.ok(view.sirayla, "yanıtta 'sirayla' yok (taban)");
    assert.equal(view.sirayla.yil, "2026");
    assert.deepEqual(view.sirayla.aylar, ["2026-05"]);
    assert.equal(view.sirayla.pasifNeden, "Sırayla Mahsup Et yalnız geçen yılın (2026) mahsubu yapılmamış aylarını mahsup eder; ekranda 2025 yılının ayı seçili. 2026 yılından bir ay seçin.");
    const wrong = await side.api.post(SEQ, { year: "2025" });
    assert.equal(wrong.status, 409);
    assert.equal(wrong.code, "vat-sequence-year");
    assert.equal(offsetRows(side).length, 0);
    const done = await must("Sırayla Mahsup Et", side.api.post(SEQ, { year: "2026" }));
    assert.deepEqual(done.yapilan.map(row => row.month), ["2026-05"]);
    assert.deepEqual(offsetRows(side).map(row => row.month), ["2026-05"], "2024 ve 2025 aylarına dokunulmadı");
  });

  it("geçen yıl devredilmişse düğme GÖRÜNMEZ, uç 409; yetkisiz kullanıcı (personel) uçtan 403", { timeout: 300_000 }, async () => {
    const source = track(await boot({ now: NOW }));
    await basicScenario(source.api);
    const side = track(await devirliKur(source, { K, now: NOW }));
    const view = await must("pencere", side.api.get(`${TAX}/vat-offset?month=2026-12`));
    assert.ok(view.sirayla, "yanıtta 'sirayla' yok (taban)");
    assert.equal(view.sirayla.gorunur, false);
    const res = await side.api.post(SEQ, { year: "2026" });
    assert.equal(res.status, 409);
    assert.equal(res.code, "vat-sequence-closed");

    const fresh = track(await boot({ now: NOW }));
    await world(fresh.api);
    const staff = await createUser(fresh.server, fresh.api.client, { username: "ktb-personel", role: "personel" });
    const denied = await staff.post(SEQ, { year: "2026" });
    assert.equal(denied.status, 403);
    const deniedPlan = await staff.get(`${SEQ}?year=2026`);
    assert.equal(deniedPlan.status, 403);
    assert.equal(offsetRows(fresh).length, 0);
  });

  it("ön denetimin mahsupsuz ay iletisi: eski 'ne yapmalı' cümlesi AYNEN + düğme adıyla ve ekran yoluyla (yalnız düğmenin yılı devredilen yılsa)", { timeout: 300_000 }, async () => {
    const side = track(await boot({ now: NOW }));
    await world(side.api);
    const preview = await previewOf(side.api, {});
    const [item] = preview.result.onDenetim.durdurur.filter(row => row.kod === "kdv-mahsup-yapilmamis");
    assert.ok(item, preview.result.onDenetim.durdurur.map(row => row.kod).join(", "));
    assert.deepEqual(item.neYapmali, [
      "Devirden önce Raporlar › Tüm Raporlar › KDV Özeti (Beyanname Hazırlığı) › KDV Mahsup Fişi Oluştur ile Mart 2026'yı, Nisan 2026'yı ve Haziran 2026'yı sırayla mahsup edin, sonra devri yeniden başlatın.",
      "Ya da Raporlar › Tüm Raporlar › KDV Özeti (Beyanname Hazırlığı) › KDV Mahsup Fişi Oluştur penceresindeki Sırayla Mahsup Et düğmesiyle 2026 yılının mahsubu yapılmamış aylarını ilk aydan başlayarak tek seferde mahsup edin, sonra devri yeniden başlatın.",
    ]);
    assert.deepEqual(iletiDenetimi(item), []);
    // Düğmenin yılı devredilen yıl değilse (bugün 2028, devredilen 2026): adım yazılmaz (düğme 2027'yi mahsup ederdi).
    const { kdvMahsupsuzIletisi } = await import("../server/lib/devir/preflight.mjs");
    const rows = [{ ay: "2026-12", hesaplananMinor: 100, indirilecekMinor: 0, kilitli: false, sonrakiMahsuplar: [] }];
    assert.equal(kdvMahsupsuzIletisi(rows, { today: "2028-01-05" }).neYapmali.length, 1);
    assert.equal(kdvMahsupsuzIletisi(rows, { today: "2027-01-05" }).neYapmali.length, 2);
  });
});
