// 2.5.7 K1 — Destek Dosyası (S-257-2 = A): Excel, üç sayfa; müşteri adı, telefon, adres, vergi / kimlik no, IBAN, not ve açıklama YOK. Bilinen değerlerle kayıt açılır, düzenlenir, silinir, hata
// verdirilir; dosyanın bütün XML parçalarında aranır.
// ESKİ KODDA (v2.5.6) KIRMIZI: /api/admin/audit/support.xlsx yok (404).
// DERS 59 — HANGİ YANLIŞ KOD GEÇERDİ? Yükü bütün aktaran: ad / not. Adı eleyip silinen kartın başlığını ya da hata iletisini unutan: silinen kart ve adı ileten hata. Kimliği olduğu gibi yazan:
// tablo kaydının anahtarı (dosya no) ve giriş denemesine yazılan metin. Aralığı uygulamayan: 90 günden eski iz.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { zipParts } from "./fixtures/xlsx-oku.mjs";
import { loginAdmin, startTestServer } from "./helpers.mjs";

// Eski kodda dosya yoktur: içe aktarma bütün dosyayı değil yalnız saf sınamaları düşürsün.
const { SUPPORT_DAYS, safeDocumentNo, technicalText } = await import("../server/lib/support-file.mjs").catch(() => ({}));
const W = "/api/workspace";
const must = async (ad, promise) => {
  const response = await promise;
  assert.equal(response.status, 200, `${ad}: ${JSON.stringify(response.data)?.slice(0, 400)}`);
  return response.data.data;
};
// Dosyada geçmemesi gerekenler: ad, telefon (yazıldığı ve yalnız rakam), adres, vergi no, IBAN, not, açıklama, dosya / sekme / sütun adı, giriş denemesi.
const YASAK = ["Zümrüt", "Karaağaçlı", "Kehribar", "Lacivert", "0500 111 22 33", "05001112233", "5001112233", "05321234567", "Menekşe", "10000000146", "1234567890", "TR330006100519786457841326", "Özelnot", "Açıklamametni", "Nedenmetni", "Müşterilistesi", "Gizlisekme", "Gizlisütun", "GİRİŞDENEMESİ", "Keşideciadı", "ÇEK-ZÜMRÜT", "Ürünadı", "sozlesmeadi", "AYŞE", "9005001112233", "ALİ-"];

describe("2.5.7 K1 — Destek Dosyası", () => {
  let server;
  let admin;
  let fatura;
  let cari;
  const indir = async (aralik = "") => {
    const dosya = await admin.raw("GET", `/api/admin/audit/support.xlsx${aralik}`);
    assert.equal(dosya.status, 200);
    assert.match(dosya.headers.get("content-disposition"), /DestekOfis-Destek-Dosyasi/);
    const parts = zipParts(dosya.buffer);
    const sayfalar = [...parts].filter(([name]) => /worksheets\/sheet\d+\.xml$/.test(name)).map(([, xml]) => xml);
    return { metin: [...parts].map(([name, xml]) => `${name}\n${xml}`).join("\n"), adlar: [...parts.get("xl/workbook.xml").matchAll(/<sheet name="([^"]+)"/g)].map(found => found[1]), sayfalar };
  };
  before(async () => {
    server = await startTestServer({ now: { time: "2026-12-26T14:32:00", fixed: true }, log: { info() {}, warn() {}, error() {}, debug() {} } });
    admin = await loginAdmin(server);
    const store = server.app.store;
    const kart = { name: "Zümrüt Karaağaçlı Ltd", type: "customer", phone: "0500 111 22 33", address: "Menekşe Sokak 5", taxNo: "1234567890", iban: "TR330006100519786457841326", note: "Özelnot bir" };
    cari = (await must("cari", admin.post(`${W}/accounts`, kart))).id;
    const silinen = (await must("silinen cari", admin.post(`${W}/accounts`, { ...kart, name: "Kehribar Lacivert", taxNo: "10000000146", iban: "" }))).id;
    await must("düzenle", admin.put(`${W}/accounts/${cari}`, { ...kart, address: "Menekşe Caddesi 7", phone: "05321234567" }));
    const govde = tutar => ({ kind: "sale", accountId: cari, issueDate: "2026-12-20", pricesIncludeVat: true, note: "Özelnot iki", lines: [{ name: "Ürünadı", qty: 1, unitPrice: tutar, vatRate: 0 }], payment: { rest: "open" }, force: true, similarOk: true });
    fatura = await must("fatura", admin.post(`${W}/invoices`, govde(1234.5)));
    const adliNo = await must("ad yazılmış belge no", admin.post(`${W}/cheques`, { direction: "in", instrument: "cheque", amount: "1.500", issueDate: "2026-12-10", dueDate: "2027-02-10", drawer: "Keşideciadı Bir", serialNo: "ÇEK-ZÜMRÜT", bank: "Örnek Banka", accountId: cari, note: "Özelnot" }));
    // Biçimi numaraya benzeyen elle yazılmış numaralar: çekte ad ve ülke koduyla telefon, alış faturasında ad.
    for (const [serialNo, amount] of [["AYŞE-101", "100"], ["9005001112233", "101"]]) {
      const cek = await must("çek", admin.post(`${W}/cheques`, { direction: "in", instrument: "cheque", amount, issueDate: "2026-12-10", dueDate: "2027-02-10", drawer: "Keşideciadı", serialNo, bank: "Örnek Banka", accountId: cari }));
      await must("çek sil", admin.del(`${W}/cheques/${cek.id}`));
    }
    const alis = await must("alış", admin.post(`${W}/invoices`, { ...govde(5), kind: "purchase", number: "ALİ-0500", paperNo: "ALİ-0500" }));
    assert.equal(alis.number, "ALİ-0500");
    await must("kasa", admin.post(`${W}/cash`, { kind: "in", amount: "88", date: "2026-12-23", description: "Açıklamametni Zümrüt 0500 111 22 33" }));
    await must("ürün", admin.post(`${W}/stock`, { name: "Ürünadı Bir", unit: "adet" }));
    const kartId = (await must("taksit kartı", admin.post(`${W}/plans`, { name: "Kehribar Lacivert", phone: "05321234567", total: "900", registeredOn: "2026-12-01", note: "Özelnot üç" }))).id;
    const staged = await must("tablo", admin.post(`${W}/dataset/stage`, { kind: "excel", fileName: "Müşterilistesi.xlsx", sheets: [{ name: "Gizlisekme", matrix: [["Dosya No", "Müşteri", "Gizlisütun", "Telefon"], ["Kehribar/1", "Zümrüt Karaağaçlı", "x", "0500 111 22 33"], ["2", "Lacivert", "y", ""]] }] }));
    await must("yükle", admin.post(`${W}/dataset/commit`, { stageId: staged.stageId, mode: "replace" }));
    await must("sütun gizle", admin.post(`${W}/columns/hide`, { tab: "Gizlisekme", column: "Gizlisütun" }));
    const [satir] = store.all("SELECT case_key AS k FROM dataset_rows");
    await must("telefon", admin.post(`${W}/cases/${encodeURIComponent(satir.k)}/phones`, { phone: "05321234567", label: "Zümrüt" }));
    await must("not", admin.post(`${W}/cases/${encodeURIComponent(satir.k)}/notes`, { note: "Özelnot dört Zümrüt" }));
    await must("tablo kaydı sil", admin.post(`${W}/deleted`, { caseKey: satir.k }));
    // Silinenler: kart, fatura, çek, taksit kartı (başlıkta ad).
    await must("cari sil", admin.del(`${W}/accounts/${silinen}`));
    await must("çek sil", admin.del(`${W}/cheques/${adliNo.id}`));
    await must("kart sil", admin.del(`${W}/plans/${kartId}`));
    await must("fatura sil", admin.del(`${W}/invoices/${fatura.id}?reason=${encodeURIComponent("Nedenmetni Zümrüt")}`));
    // Reddedilen silme ve iletisinde ad geçen program hatası.
    await must("borç", admin.post(`${W}/accounts/${cari}/entries`, { kind: "debt", amount: "50", date: "2026-12-10", note: "Özelnot beş" }));
    assert.equal((await admin.del(`${W}/accounts/${cari}`)).status, 409);
    const run = store.run;
    store.run = (sql, ...args) => {
      if (/INTO cash_entries/.test(sql)) throw new Error("Zümrüt Karaağaçlı 0500 111 22 33 için satır yazılamadı");
      return run(sql, ...args);
    };
    try {
      assert.equal((await admin.post(`${W}/cash`, { kind: "in", amount: "1", date: "2026-12-23", description: "Açıklamametni" })).status, 500);
    } finally {
      store.run = run;
    }
    // Kullanıcı adı kutusuna yazılan metin (parola ya da ad olabilir).
    await server.client().post("/api/auth/login", { username: "GİRİŞDENEMESİ Zümrüt", password: "x" });
    // Ön koşul: bu değerler geçmişte ya da Hata Kaydı'nda gerçekten duruyor (yoksa sınama boşa geçer).
    const ham = JSON.stringify([store.all("SELECT * FROM audit_events"), store.all("SELECT * FROM error_log")]);
    for (const deger of ["Zümrüt", "Kehribar", "0500 111 22 33", "Nedenmetni", "Müşterilistesi", "Gizlisekme", "Gizlisütun", "ÇEK-ZÜMRÜT", "AYŞE-101", "9005001112233", "ALİ-0500"]) assert.ok(ham.includes(deger), `ön koşul: ${deger}`);
    store.db.prepare("INSERT INTO audit_events (id, type, entity_id, actor_id, actor_name, payload_json, created_at) VALUES ('event-eski', 'stock.item.deleted', 'eski-kayit', 'u', 'Eski Kişi', '{\"amount\":777.77}', '2026-08-01T10:00:00.000Z')").run();
  });
  after(() => server.close());

  it("üç sayfa; hesap, zaman, bilgisayar, işlem, belge no, tutar, kayıt numarası var", async () => {
    const { adlar, sayfalar, metin } = await indir();
    assert.deepEqual(adlar, ["Program Bilgisi", "İşlem Geçmişi", "Hata Kaydı"]);
    for (const deger of [fatura.number, fatura.id, cari, "<v>1234.5</v>", "Faturayı sildi", "<v>46382.6", "127.0.0.1"]) assert.ok(sayfalar[1].includes(deger) || metin.includes(deger), deger);
    for (const deger of ["Reddedilen Silme", "Program Hatası", "POST /api/workspace/cash", "DELETE /api/workspace/accounts/:id"]) assert.ok(metin.includes(deger), deger);
    for (const deger of ["Program Sürümü", "Veri Sürümü", "Lisans Durumu", "Tarih Aralığı"]) assert.ok(metin.includes(deger), deger);
  });

  it("müşteri adı, telefon, adres, vergi no, IBAN, not, açıklama hiçbir XML parçasında yok (silinen kart, hata iletisi, giriş denemesi dahil)", async () => {
    const { metin } = await indir();
    const kucuk = metin.toLocaleLowerCase("tr-TR");
    assert.deepEqual(YASAK.filter(deger => kucuk.includes(deger.toLocaleLowerCase("tr-TR"))), []);
  });

  it("tarih aralığı: ekrandaki aralık uygulanır; son 90 gün eski izi dışarıda bırakır", async () => {
    assert.equal(SUPPORT_DAYS, 90);
    assert.ok((await indir()).metin.includes("<v>777.77</v>"));
    const dar = await indir("?from=2026-09-27&to=2026-12-26");
    assert.ok(!dar.metin.includes("<v>777.77</v>") && dar.metin.includes("27.09.2026 – 26.12.2026"));
    const bos = await indir("?from=2025-01-01&to=2025-01-02");
    assert.ok(!bos.metin.includes("Program Hatası") && !bos.metin.includes("Faturayı sildi"));
  });

  it("indirme geçmişe yazılır; dosya hiçbir yere gönderilmez (kaynakta ağ çağrısı yok)", async () => {
    const [iz] = server.app.store.all("SELECT payload_json AS p FROM audit_events WHERE type = 'audit.support.exported'");
    assert.ok(JSON.parse(iz.p).count > 10);
    const { readFileSync } = await import("node:fs");
    const kaynak = readFileSync(new URL("../server/lib/support-file.mjs", import.meta.url), "utf8");
    assert.ok(!/fetch\(|node:https?|node:net/.test(kaynak));
  });

  it("belge no: programın kendi numarası olduğu gibi; elle yazılanda harf ve uzun rakam gizlenir; ileti yalnız teknik biçimdeyse yazılır", () => {
    const own = { series: new Set(["SAT"]), event: new Set(["BNK"]) };
    for (const no of ["SAT2026000000012", "BNK-2026-000123", "2026/15", "1204", ""]) assert.equal(safeDocumentNo(no, own), no);
    // Kendi serisi olmayan, biçimi numaraya benzeyen ad / telefon / kimlik no / doğum günü.
    const elle = { "A-1204": "•••-1204", "ALİ-123": "•••-123", "AYŞE.2026": "•••.2026", AYŞE101: "•••101", "KAYA2024/7": "•••2024/7", ZÜMRÜT: "•••", "=1+1": "•••1•••1" };
    for (const [no, beklenen] of Object.entries(elle)) assert.equal(safeDocumentNo(no, own), beklenen, no);
    for (const no of ["ABC2026000000012", "0500 111 22 33", "05001112233", "9005001112233", "0500-111-22", "1112233", "TC1000000014600", "12/05/1980", "1234567890", "TR330006100519786457841326"]) assert.equal(safeDocumentNo(no, own), "•••", no);
    assert.deepEqual(["UNIQUE constraint failed: accounts.name", "database is locked", "Zümrüt için hata", "no such column: Zümrüt"].map(technicalText), ["UNIQUE constraint failed: accounts.name", "database is locked", "", ""]);
  });
});
