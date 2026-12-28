// 2.5.7 P5 — İptal Et kesin reddedilecekse düğmenin yanında yazar; yazılan yol çalışır.
//   B9   Kilitli aydaki fatura: pencere "ters kayıt yazılır" deyip sonra reddediyordu.
//   B10  Geçen yılın mahsuplu belgesinde Ocak da mahsup edildiyse cümle iki ayı, geri alma sırasıyla söyler.
//   C2   Kasım mahsuplu, Aralık mahsupsuz, Ocak mahsuplu: iptal Aralık'a yazılıyor, Aralık'a artık mahsup yapılamadığı için KDV'nin 200'ü 391'de (alışta 191'de) kalıyordu (S-255-1 = A'nın eksiği).
//        Yazılan iki yol da sonuna kadar yürütülür, kalan 0. Devredilmiş dosya ve Devri Yenile: iptal-kapali-devir-257.
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { ZIRAAT_IBAN } from "./banka-210-hesap-ortak.mjs";
import { OUR_VKN, startMockEdm } from "./einvoice-mock.mjs";
import { dosyaAc } from "./fixtures/fatura-255-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";

const acilan = [];
const ac = async (...args) => { const D = await dosyaAc(...args); acilan.push(D); return D; };
after(async () => { for (const D of acilan) await D.close().catch(() => {}); for (const root of new Set(acilan.map(D => D.yer.root))) removeTestDir(root); });
const bakiye = async (D, kod) => (await D.oku("ledger")).trial.accounts.find(row => row.code === kod)?.balance || 0;
const kalan = async D => [await bakiye(D, "391"), await bakiye(D, "191")];
const MAHSUP = "Raporlar › KDV Özeti'nde “KDV Mahsup Fişi Oluştur” penceresinden";

describe("2.5.7 — İptal Et kapalıysa nedeni ve çalışan yolu önceden yazar", () => {
  it("B9: kilitli aydaki faturada düğme kapalı, neden yazılı; kilit açılınca iptal olur", async () => {
    const D = await ac("2026-02-10");
    const f = await D.fatura(await D.cari("Müşteri"), "2026-02-10", { net: 1000, kdv: 20 });
    D.gun("2026-03-05");
    const oku = async () => { const doc = await D.oku(`invoices/${f}`); return [doc.canCancel, doc.cancelBlock]; };
    assert.deepEqual(await oku(), [true, ""]);
    await D.kilit("2026-02-28");
    assert.deepEqual(await oku(), [false, "Belge 10.02.2026 tarihli; 28.02.2026 ve öncesi kilitli dönem. İptal için dönem kilidi açılmalı."]);
    assert.equal((await D.iptalDene(f)).status, 409, "sunucu yine reddeder");
    await D.kilit("");
    await D.iptal(f);
  });

  it("B10: Aralık ve Ocak mahsupluyken cümle iki ayı geri alma sırasıyla yazar; o sırayla iptal olur", async () => {
    const D = await ac("2026-11-20");
    const M = await D.cari("Müşteri");
    const f = await D.fatura(M, "2026-11-20", { net: 1000, kdv: 20 });
    D.gun("2026-12-10");
    await D.mahsup("2026-11");
    await D.fatura(M, "2026-12-10", { net: 3000, kdv: 20 });
    D.gun("2027-01-10");
    await D.mahsup("2026-12");
    const cumleler = async () => { const doc = await D.oku(`invoices/${f}`); return [doc.canCancel, doc.cancelBlock, doc.deleteBlock]; };
    const bas = "Bu fatura 20.11.2026 tarihli; geçen yılın faturası olduğu için iptali 31.12.2026 tarihiyle yazılır, ama Aralık 2026 KDV mahsubu yapılmış.";
    const sil = "Bu belge Kasım 2026 KDV'sine girdi ve o ayın KDV mahsubu yapıldı; silinmez.";
    const tek = `Ne yapmalı: ${MAHSUP} Aralık 2026 mahsubunu geri alın, faturayı iptal edin, mahsubu yeniden yapın; ya da bu yıl iade faturası kesin.`;
    assert.deepEqual(await cumleler(), [false, `${bas} ${tek}`, `${sil} ${tek}`]);
    await D.fatura(M, "2027-01-10", { net: 2000, kdv: 20 });
    D.gun("2027-02-05");
    await D.mahsup("2027-01");
    const iki = `Ne yapmalı: ${MAHSUP} en yeniden başlayarak Ocak 2027 ve Aralık 2026 mahsuplarını geri alın, faturayı iptal edin, Aralık'tan başlayarak mahsupları sırayla yeniden yapın (Aralık 2026, Ocak 2027; KDV'si kalmayan ay atlanır); ya da bu yıl iade faturası kesin.`;
    assert.deepEqual(await cumleler(), [false, `${bas} ${iki}`, `${sil} ${iki}`]);
    const ret = await D.iptalDene(f);
    assert.deepEqual([ret.status, ret.code, ret.data.error], [409, "invoice-cancel-year-closed", `${bas} İptal yapılmadı, hiçbir kayıt değişmedi. ${iki}`]);
    await D.fisGeriAl("2027-01");
    await D.fisGeriAl("2026-12");
    await D.iptal(f);
    await D.mahsup("2026-12");
    await D.mahsup("2027-01");
    assert.equal(await bakiye(D, "391"), 0, "yazılan yol 391'i kapatır");
    await D.mutabakat("B10");
  });

  /** Kasım belgesi (Kasım mahsuplu), Aralık'ta KDV yok, Ocak ve Şubat mahsuplu; gün 05.03.2027. */
  async function kasimBelgesi(kind) {
    const D = await ac("2026-11-20");
    const M = await D.cari("Müşteri");
    const C = kind === "purchase" ? await D.cari("Satıcı", "supplier") : M;
    const f = await D.fatura(C, "2026-11-20", { kind, net: 1000, kdv: 20 });
    D.gun("2026-12-10");
    await D.mahsup("2026-11");
    D.gun("2027-02-10");
    await D.fatura(M, "2027-01-10", { net: 2000, kdv: 20 });
    await D.fatura(M, "2027-02-10", { net: 3000, kdv: 20 });
    await D.mahsup("2027-01");
    D.gun("2027-03-05");
    await D.mahsup("2027-02");
    return { D, C, f };
  }
  const bas = "Bu fatura 20.11.2026 tarihli; geçen yılın faturası olduğu için iptali 31.12.2026 tarihiyle yazılır, ama Ocak 2027 ve Şubat 2027 KDV mahsubu yapılmış; Aralık 2026 mahsubu bundan sonra yapılamaz, iptalin KDV'si hesapta kalırdı.";
  const yol = `Ne yapmalı: ${MAHSUP} en yeniden başlayarak Şubat 2027 ve Ocak 2027 mahsuplarını geri alın, faturayı iptal edin, Aralık'tan başlayarak mahsupları sırayla yeniden yapın (Aralık 2026, Ocak 2027, Şubat 2027; KDV'si kalmayan ay atlanır); ya da bu yıl iade faturası kesin.`;

  for (const [ad, kind] of [["satış", "sale"], ["alış", "purchase"]]) {
    it(`C2, ${ad}: Aralık mahsupsuz, sonraki aylar mahsupluyken iptal edilmez; kart ve ret aynı cümleyle, birinci yol (mahsupları geri al) kalansız biter`, async () => {
      const { D, f } = await kasimBelgesi(kind);
      const oku = async () => { const doc = await D.oku(`invoices/${f}`); return [doc.canCancel, doc.cancelBlock]; };
      const once = [await D.mizan(), await D.fisler()];
      assert.deepEqual(await oku(), [false, `${bas} ${yol}`]);
      const ret = await D.iptalDene(f);
      assert.deepEqual([ret.status, ret.code, ret.data.error], [409, "invoice-cancel-year-closed", `${bas} İptal yapılmadı, hiçbir kayıt değişmedi. ${yol}`]);
      assert.deepEqual([await D.mizan(), await D.fisler()], once);
      for (const ay of ["2027-02", "2027-01"]) await D.fisGeriAl(ay);
      assert.deepEqual(await oku(), [true, ""]);
      await D.iptal(f);
      for (const ay of ["2026-12", "2027-01", "2027-02"]) await D.mahsup(ay);
      assert.deepEqual(await kalan(D), [0, 0], "eski kodda iptal edilince 200 kalır");
      await D.mutabakat(`C2 ${ad} 1`);
    });

    it(`C2, ${ad}: ikinci yol (bu yıl iade faturası) kalansız biter; iadeli belgede kart da sunucu da önce iadeyi söyler`, async () => {
      const { D, C, f } = await kasimBelgesi(kind);
      const [{ id: originLineId }] = (await D.oku(`invoices/${f}`)).lines;
      await D.fatura(C, "2027-03-05", { kind: `${kind}_return`, originalId: f, lines: [{ originLineId, name: "Hizmet", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 20 }] });
      assert.equal((await D.oku(`invoices/${f}`)).cancelBlock, "Bu faturanın 1 iade faturası var; önce iadeleri iptal edin.");
      assert.equal((await D.iptalDene(f)).code, "invoice-has-returns");
      D.gun("2027-04-02");
      await D.mahsup("2027-03");
      assert.deepEqual(await kalan(D), [0, 0]);
      await D.mutabakat(`C2 ${ad} 2`);
    });
  }

  it("C2'nin sınırı: iptali KDV bırakmayan belge bugünkü gibi iptal edilir — KDV'siz, kendi ayı da mahsupsuz, KDV indirim dönemi bu yıl, sonraki ay mahsupsuz", async () => {
    const D = await ac("2026-11-20");
    const [M, S] = [await D.cari("Müşteri"), await D.cari("Satıcı", "supplier")];
    const kdvsiz = await D.fatura(M, "2026-11-20", { net: 500 });
    const kasim = await D.fatura(M, "2026-11-20", { net: 1000, kdv: 20 });
    D.gun("2026-12-20");
    await D.mahsup("2026-11");
    const satis = await D.fatura(M, "2026-12-20", { net: 1000, kdv: 20 });
    const alis = await D.fatura(S, "2026-12-20", { kind: "purchase", net: 400, kdv: 20 });
    const donemli = await D.fatura(S, "2026-12-20", { kind: "purchase", net: 700, kdv: 20, vatPeriod: "2027-01" });
    D.gun("2027-01-10");
    assert.equal((await D.oku(`invoices/${kasim}`)).canCancel, true, "sonraki ay mahsupsuz: Aralık açık");
    await D.fatura(M, "2027-01-10", { net: 2000, kdv: 20 });
    D.gun("2027-02-05");
    await D.mahsup("2027-01");
    assert.equal((await D.oku(`invoices/${kasim}`)).canCancel, false);
    // Aralık belgesinde iade yolu 391'de 200 bırakırdı (Aralık'a mahsup yapılamaz); iptal sıfırlar.
    for (const id of [kdvsiz, satis, alis, donemli]) {
      assert.deepEqual([(await D.oku(`invoices/${id}`)).canCancel, (await D.iptalDene(id)).status], [true, 200]);
    }
    await D.fatura(M, "2027-02-05", { net: 100, kdv: 20 });
    D.gun("2027-03-02");
    await D.mahsup("2027-02");
    assert.deepEqual(await kalan(D), [0, 0]);
    await D.mutabakat("C2 sınır");
  });

  it("C2, Banka › Ters Kaydet: aynı durumda KDV'li masraf bugünkü gibi kendi gününe ters kaydedilir", async () => {
    const D = await ac("2026-11-01");
    const hesap = await D.yaz("hesap", "bank/accounts", { bankName: "Ziraat Bankası", name: "Ana TL Hesabı", kind: "demand", currency: "TRY", iban: ZIRAAT_IBAN, opening: { date: "2026-11-01", amount: "10.000", confirmed: true } });
    const [M, T] = [await D.cari("Müşteri"), await D.cari("Ziraat Bankası", "supplier")];
    D.gun("2026-11-20");
    const masraf = await D.yaz("masraf", "bank/vouchers", { type: "fee", accountId: hesap.id, date: "2026-11-20", amount: "120", feeType: "eft", tax: "vat_incl", taxRate: "20", partyId: T, invoiceNo: "ZB-2026-0003", similarOk: true });
    await D.fatura(M, "2026-11-20", { net: 1000, kdv: 20 });
    D.gun("2027-02-05");
    await D.mahsup("2026-11");
    await D.fatura(M, "2027-01-10", { net: 2000, kdv: 20 });
    await D.mahsup("2027-01");
    await D.yaz("Ters Kaydet", `bank/events/${masraf.id ?? masraf.event?.id ?? masraf.eventId}/reverse`, { reason: "yanlış" });
    const [belge] = D.satirlar("SELECT status, cancel_date AS gun FROM invoices WHERE kind = 'purchase'");
    assert.deepEqual([belge.status, belge.gun, (await D.mizan())["102"]], ["cancelled", "2026-11-20", 10000]);
    await D.mutabakat("C2 banka");
  });

  it("C2, e-Arşiv: ret entegratörde iptalden önce gelir (EDM'ye iptal gitmez); yol yürününce belge EDM'de de iptal olur", async () => {
    const edm = await startMockEdm();
    try {
      const D = await ac("2026-11-20", { edocEnabled: true, edocStatusPollMs: [10, 10] });
      const ayar = await D.api.put(D.w("invoices/settings"), { seller: { name: "Deneme Ofis Ltd.", taxNo: OUR_VKN, taxOffice: "Çankaya", address: "Atatürk Blv. 1", district: "Çankaya", city: "Ankara", email: "bilgi@deneme.com.tr" }, efatura: true, earsiv: true, integrator: { env: "test", baseUrl: edm.url, username: "edmkullanici", password: "Gizli-Parola-1", senderAlias: "urn:mail:defaultgb@deneme.com.tr" } });
      assert.equal(ayar.status, 200, JSON.stringify(ayar.data));
      const M = (await D.yaz("cari", "accounts", { name: "Ayşe Yılmaz", type: "customer", taxNo: "10000000146", city: "İzmir", email: "ayse@example.com" })).id;
      const f = await D.fatura(M, "2026-11-20", { net: 1000, kdv: 20, eSend: "later" });
      D.gun("2027-01-30");
      await D.mahsup("2026-11");
      await D.yaz("e-Arşiv gönder", `invoices/${f}/send`);
      await D.yaz("Durum Sorgula", `invoices/${f}/e-refresh`);
      D.gun("2027-02-03");
      await D.fatura(M, "2027-01-30", { net: 2000, kdv: 20, eSend: "later" });
      await D.mahsup("2027-01");
      const iptaller = () => edm.state.calls.filter(call => call.op === "CancelInvoice").length;
      const kart = await D.oku(`invoices/${f}`);
      assert.deepEqual([kart.profile, kart.canCancel, kart.canLocalCancel, kart.cancelWindow.late], ["EARSIVFATURA", false, false, false], kart.eStatus);
      const ret = await D.iptalDene(f);
      assert.deepEqual([ret.status, ret.code, iptaller()], [409, "invoice-cancel-year-closed", 0], ret.error);
      assert.equal(ret.data.error.replace(" İptal yapılmadı, hiçbir kayıt değişmedi.", ""), kart.cancelBlock);
      await D.fisGeriAl("2027-01");
      await D.iptal(f);
      assert.deepEqual([(await D.oku(`invoices/${f}`)).eStatus, iptaller()], ["cancelled", 1]);
      for (const ay of ["2026-12", "2027-01"]) await D.mahsup(ay);
      assert.deepEqual(await kalan(D), [0, 0]);
    } finally {
      await edm.close();
    }
  });
});
