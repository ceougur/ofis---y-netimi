// 2.5.8 Teklif ve Sipariş — yaşam: numara, durumlar, düzenleme, kalan, kapatma, silme, kopya; teklifsiz sipariş (S-258-52).
// "NASIL BOZULUR?" (testler bu listeden çıktı): 1) belge para / stok / defter kaydı yazar; 2) silinen belgenin numarası yeniden verilir ya da düzenlemede numara değişir; 3) süresi dolma bir gün erken / geç
// sayılır ya da okurken veri tabanına yazılır; 4) Düzenle satırları silip yeniden yazar, faturanın gösterdiği satır kaybolur; 5) iptal edilen / taslak / silinen fatura siparişten düşer; 6) faturalı satır
// siparişten çıkarılır ya da faturalananın altına indirilir; 7) iki kişi aynı belgeyi düzeltir, ikinci ilkini sessizce ezer; 8) çift tıklama iki belge açar; 9) carisiz ya da silinmiş cariyle sipariş
// açılır; 10) TL ile döviz toplanır; 11) hiçbir şey değişmeden kaydetmek kaydı değiştirir; 12) kopyada kaynak bağı ya da fatura bağı taşınır.
// ESKİ KODDA (5e0fc9d3e) KIRMIZI: /api/workspace/offers yok (404).
// DERS 59 — HANGİ YANLIŞ KOD GEÇERDİ? Kalanı taslaktan da düşen: 10 / 4 kesin / 3 taslakta 6 beklenir, 3 olmaz. Durumu miktar yerine fatura sayısından veren: iki faturada 4 + 6 = 10 olunca "Tamamlandı", 4 + 5'te
// "Kısmen Faturalandı". Süreyi "≥" ile karşılaştıran: son günde Bekliyor, ertesi gün Süresi Doldu ayrı sınanır.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { T, W, bekle, hata, kur, ozet } from "./fixtures/teklif-258.mjs";

let k;
const oku = async id => bekle(await k.admin.get(`${T}/${id}`));
const liste = async (query = "") => bekle(await k.admin.get(`${T}?${query}`));
/** Belgenin düzenleme formu gövdesi (ekranın göndereceği alanlar). */
const form = doc => ({
  updatedAt: doc.updatedAt, issueDate: doc.issueDate, validUntil: doc.validUntil, deliveryDate: doc.deliveryDate, paymentTerms: doc.paymentTerms, deliveryTerms: doc.deliveryTerms, note: doc.note, currency: doc.currency, rate: doc.rate,
  pricesIncludeVat: doc.pricesIncludeVat, discountRate: doc.discountRate, accountId: doc.accountId, party: doc.party,
  lines: doc.lines.map(({ id, itemId, code, name, description, unit, qty, unitPrice, discountRate, vatRate }) => ({ id, itemId, code, name, description, unit, qty, unitPrice, discountRate, vatRate })),
});
before(async () => {
  k = await kur();
});
after(() => k?.server.close());

describe("teklif: hesap, numara, durum", () => {
  it("hesapla: cari istemez; iskonto + KDV faturanın sırasıyla; KDV dahil fiyatta matrah ayrılır", async () => {
    // 2.000,00 × %10 iskonto = 1.800,00; KDV %20 360,00. 100,00 × 3 KDV %10 → 300,00 + 30,00. Toplam 2.490,00.
    const a = bekle(await k.admin.post(`${T}/calc`, { kind: "offer", lines: [{ name: "A", qty: 4, unitPrice: 500, vatRate: 20, discountRate: 10 }, { qty: "3", unitPrice: "100,00", vatRate: 10 }] }));
    assert.deepEqual([a.totals.net, a.totals.vat, a.totals.payable, a.lines[0].discount], [2100, 390, 2490, 200]);
    assert.deepEqual(a.totals.byRate, [{ rate: 10, net: 300, vat: 30 }, { rate: 20, net: 1800, vat: 360 }]);
    // 120,00 KDV dahil %20 → matrah 100,00 + KDV 20,00.
    const b = bekle(await k.admin.post(`${T}/calc`, { kind: "offer", pricesIncludeVat: true, lines: [{ name: "A", qty: 1, unitPrice: 120, vatRate: 20 }] }));
    assert.deepEqual([b.totals.net, b.totals.vat, b.totals.payable], [100, 20, 120]);
    hata(await k.admin.post(`${T}/calc`, { lines: [{ name: "A", qty: 0, unitPrice: 1 }] }), 400, "offer-invalid", /1\. kalem: miktar sıfırdan büyük olmalı/);
  });
  it("numara: tür ve yıl başına sıra; silinen numara yeniden verilmez, düzenlemede değişmez", async () => {
    const bir = await k.teklif();
    const iki = await k.teklif({ issueDate: "2027-01-11" });
    const gecen = await k.teklif({ issueDate: "2026-12-30" });
    assert.deepEqual([bir.number, iki.number, gecen.number], ["TKF2027000001", "TKF2027000002", "TKF2026000001"]);
    bekle(await k.admin.del(`${T}/${iki.id}?updatedAt=${encodeURIComponent(iki.updatedAt)}`));
    assert.equal((await k.teklif()).number, "TKF2027000003");
    const tasinan = bekle(await k.admin.put(`${T}/${bir.id}`, { ...form(bir), issueDate: "2026-12-31" }));
    assert.deepEqual([tasinan.number, tasinan.issueDate], ["TKF2027000001", "2026-12-31"]);
    const cari = await k.cari("Numara Ltd");
    assert.equal((await k.siparis(cari.id)).number, "SIP2027000001");
  });
  it("süresi dolma okurken hesaplanır: son gün Bekliyor, ertesi gün Süresi Doldu; okumak veri tabanına yazmaz; tarih uzatılınca yeniden Bekliyor", async () => {
    const t = await k.teklif({ validUntil: "2027-01-12" });
    const bos = await k.teklif({ validUntil: "" });
    const satir = () => JSON.stringify(k.store.all("SELECT * FROM trade_docs ORDER BY rowid"));
    const once = satir();
    const gun = async day => {
      k.server.clock.set(`${day}T09:00:00`);
      return [(await oku(t.id)).state, (await oku(bos.id)).state, (await liste("state=expired")).items.some(row => row.id === t.id)];
    };
    assert.deepEqual(await gun("2027-01-12"), ["waiting", "waiting", false]);
    assert.deepEqual(await gun("2027-01-13"), ["expired", "waiting", true]);
    assert.equal(satir(), once);
    const uzun = bekle(await k.admin.put(`${T}/${t.id}`, { ...form(await oku(t.id)), validUntil: "2027-01-13" }));
    assert.deepEqual([uzun.state, uzun.stateLabel], ["waiting", "Bekliyor"]);
    k.server.clock.set("2027-01-10T09:00:00");
  });
  it("varsayılan geçerlilik 15 gün; ayar 0–365, 0 = süresiz", async () => {
    assert.equal((await k.teklif()).validUntil, "2027-01-25");
    hata(await k.admin.put(`${T}/settings`, { validDays: 366 }), 400, "offer-invalid", /0 ile 365/);
    bekle(await k.admin.put(`${T}/settings`, { validDays: 0 }));
    assert.equal((await k.teklif()).validUntil, "");
    bekle(await k.admin.put(`${T}/settings`, { validDays: 15 }));
  });
  it("reddet / geri al; reddedilen düzenlenmez ve kabul edilmez", async () => {
    const t = await k.teklif();
    const red = bekle(await k.admin.post(`${T}/${t.id}/reject`, { updatedAt: t.updatedAt }));
    assert.deepEqual([red.state, red.can.edit, red.can.reopen, red.can.accept], ["rejected", false, true, false]);
    hata(await k.admin.put(`${T}/${t.id}`, { ...form(red), note: "x" }), 409, "offer-rejected", /Önce Reddi Geri Al'a basın/);
    hata(await k.admin.post(`${T}/${t.id}/accept`, { updatedAt: red.updatedAt }), 409, "offer-rejected");
    assert.equal(bekle(await k.admin.post(`${T}/${t.id}/reopen`, { updatedAt: red.updatedAt })).state, "waiting");
    hata(await k.admin.post(`${T}/${t.id}/reopen`, {}), 409, "offer-state");
  });
});

describe("kaydet ve düzenle", () => {
  it("dokunmadan kaydet: hiçbir satır, sürüm ve iz değişmez", async () => {
    const cari = await k.cari("Dokunma AŞ", { phone: "0532 111 22 33" });
    const urun = await k.urun("Menteşe", { unit: "Kutu" });
    for (const doc of [
      await k.teklif({ party: { name: "Elle Yazılan", contact: "Ayşe Hanım", taxNo: "" }, currency: "USD", rate: 41.2345, discountRate: 5, paymentTerms: "Peşin", deliveryTerms: "15 gün", note: "a\nb", lines: [{ itemId: urun.id, qty: 2.125, unitPrice: 3.3333, vatRate: 10, discountRate: 2.5, description: "Sarı" }] }),
      await k.siparis(cari.id, { deliveryDate: "2027-02-01" }),
    ]) {
      const oku2 = () => JSON.stringify([k.store.all("SELECT * FROM trade_docs ORDER BY rowid"), k.store.all("SELECT * FROM trade_doc_lines ORDER BY rowid"), k.store.get("SELECT COUNT(*) AS n FROM audit_events")]);
      const once = oku2();
      bekle(await k.admin.put(`${T}/${doc.id}`, form(doc)));
      assert.equal(oku2(), once, doc.number);
    }
  });
  it("satır kimliği durur: miktar ve sıra değişir, araya satır girer, biri çıkar", async () => {
    const t = await k.teklif({ lines: [{ name: "A", qty: 1, unitPrice: 10, vatRate: 20 }, { name: "B", qty: 2, unitPrice: 20, vatRate: 20 }, { name: "C", qty: 3, unitPrice: 30, vatRate: 20 }] });
    const [a, b, c] = form(t).lines;
    const yeni = bekle(await k.admin.put(`${T}/${t.id}`, { ...form(t), lines: [{ ...c, qty: 5 }, { name: "D", qty: 1, unitPrice: 1, vatRate: 20 }, a] }));
    assert.deepEqual(yeni.lines.map(line => [line.name, line.qty, line.seq]), [["C", 5, 1], ["D", 1, 2], ["A", 1, 3]]);
    assert.deepEqual([yeni.lines[0].id, yeni.lines[2].id], [c.id, a.id]);
    assert.ok(!yeni.lines.some(line => line.id === b.id));
    // 150 + 1 + 10 = 161,00; KDV 32,20 (30,00 + 0,20 + 2,00).
    assert.deepEqual([yeni.totals.net, yeni.totals.vat, yeni.totals.payable], [161, 32.2, 193.2]);
    assert.deepEqual((await liste(`q=${t.number}`)).items.map(row => row.payable), [193.2]);
  });
  it("iki kişi aynı belge: ikinci 409 alır, ilkinin yazdığı kalır; aynı kaydın yeniden gönderimi 409 değildir", async () => {
    const t = await k.teklif();
    const ilk = { ...form(t), note: "birinci" };
    const yazilan = bekle(await k.admin.put(`${T}/${t.id}`, ilk));
    assert.notEqual(yazilan.updatedAt, t.updatedAt);
    hata(await k.admin.put(`${T}/${t.id}`, { ...form(t), note: "ikinci" }), 409, "offer-stale", /siz bakarken değişti/);
    bekle(await k.admin.put(`${T}/${t.id}`, ilk));
    assert.equal((await oku(t.id)).note, "birinci");
    hata(await k.admin.del(`${T}/${t.id}?updatedAt=${encodeURIComponent(t.updatedAt)}`), 409, "offer-stale");
  });
  it("çift tıklama: aynı istek numarası tek belge; form değişmişse yeni belge açılmaz; belge silindiyse 409", async () => {
    const body = { kind: "offer", requestId: "form-258-a-0123456789abcdef", party: { name: "Çift" }, lines: [{ name: "Kapı", qty: 1, unitPrice: 1, vatRate: 20 }] };
    const say = () => k.store.get("SELECT COUNT(*) AS n FROM trade_docs").n;
    const once = say();
    const [bir, iki] = await Promise.all([k.admin.post(T, body), k.admin.post(T, body)]);
    assert.equal(bekle(bir).id, bekle(iki).id);
    assert.equal(say(), once + 1);
    hata(await k.admin.post(T, { ...body, note: "değişti" }), 409, "request-id-reused");
    bekle(await k.admin.del(`${T}/${bekle(bir).id}`));
    hata(await k.admin.post(T, body), 409, "request-id-gone", /sonradan silindi/);
  });
  it("geçersiz gövde hiçbir şey yazmaz; cümle alanı ve satırı söyler", async () => {
    const say = () => k.store.get("SELECT COUNT(*) AS n FROM trade_docs").n;
    const once = say();
    const satir = { name: "Kapı", qty: 1, unitPrice: 1, vatRate: 20 };
    const dene = async (extra, metin) => hata(await k.admin.post(T, { kind: "offer", party: { name: "X" }, lines: [satir], ...extra }), 400, "offer-invalid", metin);
    await dene({ party: { name: "" } }, /adını yazın/);
    await dene({ party: { name: "X", taxNo: "1234567891" } }, /VKN\) geçersiz/);
    await dene({ lines: [] }, /En az bir kalem/);
    await dene({ lines: [satir, { ...satir, vatRate: 18 }] }, /2\. kalem: KDV oranı/);
    await dene({ lines: [satir, { ...satir, qty: "-1" }] }, /2\. kalem: miktar/);
    await dene({ issueDate: "2027-02-30" }, /geçerli bir tarih değil/);
    await dene({ validUntil: "2027-01-09" }, /./);
    await dene({ accountId: "yok" }, /Seçilen cari bulunamadı/);
    await dene({ kind: "fatura" }, /teklif ya da sipariş/);
    assert.equal(say(), once);
  });
  it("boşaltılan belge tarihi bugün sayılmaz: yeni belge açılmaz, kayıtlı teklifin tarihi ve geçerliliği durur", async () => {
    const say = () => k.store.get("SELECT COUNT(*) AS n FROM trade_docs").n;
    const t = await k.teklif({ issueDate: "2027-01-02", validUntil: "2027-01-20" });
    const once = say();
    for (const issueDate of ["", null, "2027-02-30"]) {
      hata(await k.admin.post(T, { kind: "offer", party: { name: "Tarihsiz" }, issueDate, lines: [{ name: "Kapı", qty: 1, unitPrice: 1, vatRate: 20 }] }), 400, "offer-invalid", /Teklif tarihi geçerli bir tarih değil/);
      hata(await k.admin.put(`${T}/${t.id}`, { ...form(t), issueDate }), 400, "offer-invalid", /Teklif tarihi geçerli bir tarih değil/);
    }
    assert.equal(say(), once);
    // Gövdede hiç olmayan tarih: yenide bugün, düzenlemede kayıtlı tarih.
    const { issueDate: atilan, ...tarihsiz } = form(t);
    const sonra = bekle(await k.admin.put(`${T}/${t.id}`, { ...tarihsiz, note: "not" }));
    assert.deepEqual([atilan, sonra.issueDate, sonra.validUntil, sonra.note], ["2027-01-02", "2027-01-02", "2027-01-20", "not"]);
    assert.equal(bekle(await k.admin.post(T, { kind: "offer", party: { name: "Bugün" }, lines: [{ name: "Kapı", qty: 1, unitPrice: 1, vatRate: 20 }] })).issueDate, "2027-01-10");
  });
});

describe("teklifsiz sipariş ve kalan", () => {
  it("cari zorunlu: carisiz ve silinmiş cariyle reddedilir", async () => {
    hata(await k.admin.post(T, { kind: "order", party: { name: "Elle" }, lines: [{ name: "Kapı", qty: 1, unitPrice: 1 }] }), 400, "order-account-required", /carisini seçin/);
    const cari = await k.cari("Silinecek Ltd");
    bekle(await k.admin.del(`${W}/accounts/${cari.id}`));
    hata(await k.admin.post(T, { kind: "order", accountId: cari.id, lines: [{ name: "Kapı", qty: 1, unitPrice: 1 }] }), 400, "order-account-required", /silinmiş olabilir/);
  });
  it("tekliften doğan ile teklifsiz sipariş aynı: kalan, durum, kapatma, silme engeli (taslak ve iptal sayılmaz)", async () => {
    const cari = await k.cari("Kalan Ltd");
    const t = await k.teklif({ accountId: cari.id });
    const dogan = bekle(await k.admin.post(`${T}/${t.id}/accept`, { updatedAt: t.updatedAt })).order;
    const izler = [];
    for (const siparis of [dogan, await k.siparis(cari.id)]) {
      const iz = [];
      const line = siparis.lines[0].id;
      const bak = async ad => {
        const doc = await oku(siparis.id);
        const { invoiced, draft, remaining, over } = doc.lines[0];
        iz.push([ad, doc.stateLabel, invoiced, draft, remaining, over, doc.can.close, doc.can.delete, doc.can.invoice]);
        return doc;
      };
      await bak("boş");
      await k.fatura(cari.id, line, 4);
      const taslak = await k.fatura(cari.id, line, 3, { issue: false });
      let doc = await bak("4 kesin 3 taslak");
      hata(await k.admin.del(`${T}/${siparis.id}`), 409, "order-invoiced", /faturası olan sipariş silinmez/);
      // Faturalananın altına inilmez, satır çıkarılmaz, cari değişmez; miktar artar.
      hata(await k.admin.put(`${T}/${siparis.id}`, { ...form(doc), lines: [{ ...form(doc).lines[0], qty: 3 }] }), 409, "order-invoiced", /4 Adet faturalandı; sipariş miktarı bundan az olamaz/);
      hata(await k.admin.put(`${T}/${siparis.id}`, { ...form(doc), lines: [{ name: "Yeni", qty: 1, unitPrice: 1, vatRate: 20 }] }), 409, "order-invoiced", /satır siparişten çıkarılamaz/);
      const baska = await k.cari(`Başka ${siparis.number}`);
      hata(await k.admin.put(`${T}/${siparis.id}`, { ...form(doc), accountId: baska.id }), 409, "order-invoiced", /carisi değiştirilemez/);
      const son = await k.fatura(cari.id, line, 6);
      await bak("10 kesin");
      hata(await k.admin.post(`${T}/${siparis.id}/close`, {}), 409, "offer-state", /tamamı faturalandı/);
      bekle(await k.admin.post(`${W}/invoices/${son.id}/cancel`, {}));
      doc = await bak("6 iptal");
      bekle(await k.admin.post(`${T}/${siparis.id}/close`, { updatedAt: doc.updatedAt }));
      doc = await bak("kapalı");
      hata(await k.admin.put(`${T}/${siparis.id}`, { ...form(doc), note: "x" }), 409, "order-closed", /Yeniden Aç/);
      bekle(await k.admin.post(`${T}/${siparis.id}/open`, { updatedAt: doc.updatedAt }));
      bekle(await k.admin.del(`${W}/invoices/${taslak.id}`));
      doc = await bak("yeniden açık, taslak silindi");
      doc = bekle(await k.admin.put(`${T}/${siparis.id}`, { ...form(doc), lines: [{ ...form(doc).lines[0], qty: 12 }] }));
      await bak("12'ye çıktı");
      izler.push(iz);
    }
    assert.deepEqual(izler[0], [
      ["boş", "Açık", 0, 0, 10, 0, true, true, true],
      ["4 kesin 3 taslak", "Kısmen Faturalandı", 4, 3, 6, 0, true, false, true],
      ["10 kesin", "Tamamlandı", 10, 3, 0, 0, false, false, false],
      ["6 iptal", "Kısmen Faturalandı", 4, 3, 6, 0, true, false, true],
      ["kapalı", "Kapatıldı", 4, 3, 6, 0, false, false, false],
      ["yeniden açık, taslak silindi", "Kısmen Faturalandı", 4, 0, 6, 0, true, false, true],
      ["12'ye çıktı", "Kısmen Faturalandı", 4, 0, 8, 0, true, false, true],
    ]);
    assert.deepEqual(izler[1], izler[0]);
  });
  it("faturasız kapatılan İptal Edildi; siparişi silinen teklif Siparişi Yok olur ve yeniden kabul edilir", async () => {
    const cari = await k.cari("Yetim Ltd");
    const t = await k.teklif({ accountId: cari.id });
    const { order } = bekle(await k.admin.post(`${T}/${t.id}/accept`, { updatedAt: t.updatedAt }));
    hata(await k.admin.del(`${T}/${t.id}`), 409, "offer-accepted", /önce siparişi silin/);
    assert.equal(bekle(await k.admin.post(`${T}/${order.id}/close`, {})).stateLabel, "İptal Edildi");
    const silinen = bekle(await k.admin.del(`${T}/${order.id}`));
    assert.deepEqual(silinen.offer, { id: t.id, number: t.number });
    const yetim = await oku(t.id);
    assert.deepEqual([yetim.stateLabel, yetim.can.accept, yetim.can.edit, yetim.can.reject], ["Kabul Edildi, Siparişi Yok", true, true, true]);
    const yeniden = bekle(await k.admin.post(`${T}/${t.id}/accept`, { updatedAt: yetim.updatedAt }));
    assert.notEqual(yeniden.order.number, order.number);
  });
  it("kopyala: kaynak ve fatura bağı taşınmaz, bugünün tarihi, aynı geçerlilik süresi; kopyalamak yazmaz", async () => {
    const cari = await k.cari("Kopya Ltd");
    const t = await k.teklif({ accountId: cari.id, issueDate: "2027-01-01", validUntil: "2027-01-08", currency: "USD", rate: 40, note: "n" });
    const { order } = bekle(await k.admin.post(`${T}/${t.id}/accept`, { updatedAt: t.updatedAt, expiredOk: true }));
    const once = k.store.get("SELECT COUNT(*) AS n FROM trade_docs").n;
    const kopya = bekle(await k.admin.get(`${T}/${t.id}/copy`));
    assert.deepEqual([kopya.issueDate, kopya.validUntil, kopya.currency, kopya.lines[0].id, kopya.lines[0].qty], ["2027-01-10", "2027-01-17", "USD", "", 10]);
    const yeni = bekle(await k.admin.post(T, bekle(await k.admin.get(`${T}/${order.id}/copy`))));
    assert.deepEqual([yeni.kind, yeni.source, yeni.lines[0].sourceLineId, yeni.lines[0].remaining, yeni.totals.payable], ["order", null, "", 10, 18000]);
    assert.equal(k.store.get("SELECT COUNT(*) AS n FROM trade_docs").n, once + 1);
  });
});

describe("kalan: fatura tarafının okuyacağı işlev ve rastgele diziler", () => {
  it("düzenlenen faturanın kendi miktarı sayılmaz; aynı kalemi iki satırda taşıyan fatura toplanır; iade kalanı açmaz; olmayan satır haritada yok", async () => {
    const cari = await k.cari("İşlev Ltd");
    const s = await k.siparis(cari.id);
    const line = s.lines[0].id;
    const bir = await k.fatura(cari.id, line, 4);
    await k.fatura(cari.id, line, 0.5, { lines: [{ name: "Kapı", qty: 0.125, unitPrice: 1, vatRate: 20 }, { name: "Kapı", qty: 0.375, unitPrice: 1, vatRate: 20 }] });
    const satiri = k.store.get("SELECT id FROM invoice_lines WHERE invoice_id = ?", bir.id).id;
    const iade = bekle(await k.admin.post(`${W}/invoices`, { kind: "sale_return", profile: "KAGIT", accountId: cari.id, issueDate: "2027-01-10", status: "issued", originalId: bir.id, lines: [{ originLineId: satiri, name: "Kapı", qty: 1, unit: "Adet", unitPrice: 1500, vatRate: 20 }] }));
    // Bağ iadeye de taşınmış olsa sayılmaz.
    k.store.run("UPDATE invoice_lines SET order_line_id = ? WHERE invoice_id = ?", line, iade.id);
    const { createOrderRemaining } = await import("../server/lib/order-remaining.mjs");
    const { orderRemaining } = createOrderRemaining({ store: k.store });
    const al = (...args) => orderRemaining([line, "yok"], ...args).lines;
    assert.deepEqual([...al().values()], [{ orderId: s.id, qty: 10, invoiced: 4.5, draft: 0, remaining: 5.5, over: 0 }]);
    assert.equal(al({ exceptInvoiceId: bir.id }).get(line).remaining, 9.5);
    assert.equal(al().has("yok"), false);
    bekle(await k.admin.del(`${T}/${(await k.siparis(cari.id)).id}`));
  });
  for (const tohum of [258, 2027])
    it(`rastgele dizi, tohum ${tohum}: 160 işlemde kalan, durum ve Siparişte bağımsız sayımla aynı; Mutabakat Testi geçer`, async () => {
      const own = await kur();
      let x = tohum;
      const rast = n => (x = (x * 48271) % 2147483647) % n;
      try {
        const cari = await own.cari("Dizi Ltd");
        const urun = await own.urun("Dizi Ürünü");
        // Bağımsız sayım: sipariş → miktar, kapalı mı, faturaları. Beklenen her adımda baştan toplanır (birler ondalıksız).
        const model = [];
        let red = 0;
        for (let i = 0; i < 160; i += 1) {
          const m = model.length ? model[rast(model.length)] : null;
          const kesin = own2 => own2.f.filter(row => row.d === "issued").reduce((sum, row) => sum + row.q, 0);
          const is = m ? rast(8) : 0;
          const url = m && `${T}/${m.id}`;
          let beklenen = true;
          let yanit = null;
          if (is === 0) {
            const q = 1 + rast(20);
            const s = await own.siparis(cari.id, { lines: [{ itemId: urun.id, name: "Kapı", qty: q, unitPrice: 10, vatRate: 20 }] });
            model.push({ id: s.id, line: s.lines[0].id, q, kapali: false, f: [] });
          } else if (is <= 2) {
            const q = 1 + rast(9);
            const issue = is === 1;
            const made = await own.fatura(cari.id, m.line, q, { issue });
            m.f.push({ id: made.id, q, d: issue ? "issued" : "draft" });
          } else if (is === 3) {
            const f = m.f.find(row => row.d === "issued");
            if (f) {
              bekle(await own.admin.post(`${W}/invoices/${f.id}/cancel`, {}));
              f.d = "cancelled";
            }
          } else if (is === 4) {
            const f = m.f.find(row => row.d === "draft");
            if (f) {
              bekle(await own.admin.del(`${W}/invoices/${f.id}`));
              m.f.splice(m.f.indexOf(f), 1);
            }
          } else if (is === 5) {
            beklenen = !m.kapali && kesin(m) < m.q;
            yanit = await own.admin.post(`${url}/close`, {});
            if (beklenen) m.kapali = true;
          } else if (is === 6) {
            beklenen = m.kapali;
            yanit = await own.admin.post(`${url}/open`, {});
            if (beklenen) m.kapali = false;
          } else {
            const q = 1 + rast(20);
            beklenen = !m.kapali && q >= kesin(m);
            yanit = await own.admin.put(url, { lines: [{ id: m.line, itemId: urun.id, name: "Kapı", qty: q, unitPrice: 10, vatRate: 20 }] });
            if (beklenen) m.q = q;
          }
          if (yanit) assert.equal(yanit.status, beklenen ? 200 : 409, `adım ${i}, iş ${is}: ${JSON.stringify(yanit.data).slice(0, 300)}`);
          if (yanit && !beklenen) red += 1;
          if (i % 8 && i !== 159) continue;
          let sipariste = 0;
          for (const o of model) {
            const n = kesin(o);
            const kalan = Math.max(0, o.q - n);
            const durum = o.kapali ? (n ? "closed" : "cancelled") : n >= o.q ? "done" : n ? "partial" : "open";
            if (!o.kapali) sipariste += kalan;
            const doc = bekle(await own.admin.get(`${T}/${o.id}`));
            assert.deepEqual([doc.lines[0].id, doc.lines[0].qty, doc.lines[0].invoiced, doc.lines[0].remaining, doc.lines[0].over, doc.state], [o.line, o.q, n, kalan, Math.max(0, n - o.q), durum], `adım ${i}`);
          }
          assert.equal(bekle(await own.admin.get(`${W}/stock`)).items[0].ordered, sipariste || undefined, `adım ${i}`);
        }
        assert.ok(red >= 3 && model.length >= 5, `dizi ret de üretmeli: ${red} ret, ${model.length} sipariş`);
        assert.equal(bekle(await own.admin.get(`${W}/ledger/integrity`)).ok, true);
      } finally {
        await own.server.close();
      }
    });
});

describe("liste", () => {
  it("süzgeçler, sayfa, Türkçe arama; para birimleri ayrı toplanır; toplam = satırlar", async () => {
    const own = await kur();
    try {
      const ekle = (name, extra) => own.admin.post(T, { kind: "offer", party: { name }, lines: [{ name: "Vida", qty: 1, unitPrice: 100, vatRate: 20 }], ...extra }).then(bekle);
      await ekle("IĞDIR İnşaat", { issueDate: "2027-01-02", validUntil: "2027-01-05" });
      await ekle("Çınar", { issueDate: "2027-01-05" });
      await ekle("Çınar", { issueDate: "2027-01-08", currency: "USD", rate: 40 });
      const red = await ekle("Demir", { issueDate: "2027-01-09" });
      bekle(await own.admin.post(`${T}/${red.id}/reject`, {}));
      const al = async query => bekle(await own.admin.get(`${T}?${query}`));
      const hepsi = await al("");
      assert.deepEqual(hepsi.items.map(row => [row.issueDate, row.state]), [["2027-01-09", "rejected"], ["2027-01-08", "waiting"], ["2027-01-05", "waiting"], ["2027-01-02", "expired"]]);
      assert.deepEqual(hepsi.counts, { all: 4, waiting: 2, expired: 1, accepted: 0, orphan: 0, rejected: 1 });
      assert.deepEqual(hepsi.totals.byCurrency, [{ currency: "TRY", count: 3, net: 300, vat: 60, payable: 360 }, { currency: "USD", count: 1, net: 100, vat: 20, payable: 120 }]);
      assert.deepEqual((await al(`q=${encodeURIComponent("ığdır")}`)).items.map(row => row.partyName), ["IĞDIR İnşaat"]);
      assert.equal((await al("q=vida")).total, 4);
      const bekleyen = await al("state=waiting");
      assert.deepEqual([bekleyen.total, bekleyen.counts.all, bekleyen.totals.byCurrency.length], [2, 4, 2]);
      assert.deepEqual((await al("from=2027-01-05&to=2027-01-08")).items.map(row => row.issueDate), ["2027-01-08", "2027-01-05"]);
      const sayfa = await al("limit=3&offset=3");
      assert.deepEqual([sayfa.items.length, sayfa.total, sayfa.hasMore, sayfa.totals.count], [1, 4, false, 4]);
      assert.deepEqual((await al("sort=party")).items.map(row => row.partyName), ["Çınar", "Çınar", "Demir", "IĞDIR İnşaat"]);
      assert.deepEqual([(await al("kind=order")).total, (await al("from=2030-01-01")).totals], [0, { count: 0, byCurrency: [] }]);
    } finally {
      await own.server.close();
    }
  });
});

describe("para, stok, defter ve banka", () => {
  it("bütün uçlar çağrılır: para tablolarının her satırı aynı kalır (tek istisna kabulde açılan cari); Mutabakat Testi geçer", async () => {
    const cari = await k.cari("Kanıt Ltd");
    const urun = await k.urun("Kanıt Ürünü", { unitPrice: 5, salePrice: 9 });
    const once = ozet(k.store);
    const cariler = () => k.store.all("SELECT * FROM accounts ORDER BY rowid");
    const eski = cariler();
    const t = await k.teklif({ party: { name: "Bambaşka Yeni Müşteri" }, lines: [{ itemId: urun.id, qty: 7, unitPrice: 9, vatRate: 20 }] });
    const cagri = [
      ["get", ""], ["get", "/meta"], ["get", "/items?q=kan"], ["get", "/liste.pdf"], ["get", "/liste.xlsx"], ["post", "/calc", { lines: [{ name: "a", qty: 1, unitPrice: 1 }] }], ["put", "/settings", { validDays: 20 }],
      ["get", `/${t.id}`], ["get", `/${t.id}/copy`], ["get", `/${t.id}/belge.pdf`], ["get", `/${t.id}/belge.xlsx`], ["put", `/${t.id}`, { note: "yeni" }], ["post", `/${t.id}/reject`, {}], ["post", `/${t.id}/reopen`, {}],
    ];
    for (const [method, url, body] of cagri) assert.equal((await k.admin[method](`${T}${url}`, body)).status, 200, `${method} ${url}`);
    const { order } = bekle(await k.admin.post(`${T}/${t.id}/accept`, {}));
    const direkt = await k.siparis(cari.id);
    for (const [method, url, body] of [["put", `/${order.id}`, { note: "s" }], ["post", `/${order.id}/close`, {}], ["post", `/${order.id}/open`, {}], ["get", `/${order.id}/belge.pdf`], ["del", `/${direkt.id}`]]) assert.equal((await k.admin[method](`${T}${url}`, body)).status, 200, `${method} ${url}`);
    assert.deepEqual(ozet(k.store), once);
    const yeni = cariler();
    assert.deepEqual(yeni.slice(0, eski.length), eski);
    assert.deepEqual(yeni.slice(eski.length).map(row => [row.name, row.type]), [["Bambaşka Yeni Müşteri", "customer"]]);
    const mutabakat = bekle(await k.admin.get(`${W}/ledger/integrity`));
    assert.equal(mutabakat.ok, true, JSON.stringify(mutabakat).slice(0, 400));
  });
});
