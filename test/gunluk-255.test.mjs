// 2.5.5 — günlük iş incelemesinin bulguları (G1–G10), sunucu yanı. Ekran karşılığı test/e2e/senaryo-gunluk-255.mjs. Bulguların hepsi 2.5.4'te de vardı.
//
// NASIL BOZULUR (testler bu listeden):
//   G1  faturadan tahsilatta POS / taksit / provizyon düşer; tahsilat formu müşterinin borcundan çok ister ve bunu söylemez (Alacak Yaz, açık alış, birden çok fatura, yetki)
//   G2  aynı fatura iki pencerede; taslak iki pencerede; faturanın çeki kendi kartından düzeltilir; portal taslağı EDM'den silinmiş; onay sorusundan sonra ikinci gönderim
//   G3  elle verilen taksit vadesi / açıklaması / kart notu / grup / telefon varken faturanın tutarı artar, azalır; tarihi değişir
//   G4  yanlış alış silinir / iptal edilir: önce ya da sonra başka alış, Düzenle ile değişen fiyat, aynı alış iki kez, yıl sonu, elle değişen kart fiyatı, geri yükleme
//   G6  çekin vadesi / no'su / bankası evrak kartında düzeltilir: cari, taksit ve banka satırlarının yazısı; ek ve kullanıcı notu
//   G7  iadenin yalnız açıklaması düzeltilir: taksitler olduğu gibi; miktar / fiyat / tarih / cari değişince bugünkü yol
//   G8  POS geçişinin komisyonu banka özetinde iki kez
//   G10 mahsup edilmiş fatura düşürülür ya da carisi değiştirilir
// Beklenen sayılar girilen tutarlardan elle. Saat her yazımda ilerler (donuk saatte iki kaydın güncelleme anı aynı kalır, fiyat geçmişine satır düşmez).
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { resetEdmCaches } from "../server/lib/einvoice/edm.mjs";
import { OUR_VKN, startMockEdm } from "./einvoice-mock.mjs";
import { createUser } from "./helpers.mjs";
import { apiOf, integrityOk } from "./banka-210-ortak.mjs";
import { BANK, bootBank, expectStatus, must, openAccount } from "./banka-210-hesap-ortak.mjs";

const W = "/api/workspace";
const GUN = "2026-12-08";
const acik = new Set();
after(async () => {
  for (const server of [...acik]) await server.close().catch(() => null);
});

/** Yeni ofis: her yazan istekten önce saat 7 sn ilerler. */
async function ofis(options = {}) {
  const ctx = await bootBank({ now: `${GUN}T10:00:00+03:00`, ...options });
  acik.add(ctx.server);
  const ilerleyen = ham => {
    const adim = fn => (...args) => {
      ctx.server.clock.advance({ seconds: 7 });
      return fn(...args);
    };
    return { ...ham, post: adim(ham.post), put: adim(ham.put), del: adim(ham.del) };
  };
  const api = ilerleyen(ctx.api);
  const { store, server } = ctx;
  const o = {
    ...ctx,
    api,
    gun: iso => server.clock.set(`${iso}T10:00:00+03:00`),
    kapat: async () => {
      acik.delete(server);
      await server.close();
    },
    kullanici: async (username, role = "admin", yetki = null) => {
      const client = await createUser(server, ctx.api.client, { username, role });
      if (yetki) {
        const user = (await ctx.api.client.get("/api/admin/users")).data.data.find(item => item.username === username);
        assert.equal((await ctx.api.client.patch(`/api/admin/users/${user.id}`, { grants: { add: [], remove: [], ...yetki } })).status, 200, `${username} yetkisi`);
      }
      return ilerleyen(apiOf(client));
    },
    cari: (name, type = "customer") => must(`cari ${name}`, api.post(`${W}/accounts`, { name, type })),
    urun: (name, qty, unitPrice) => must(`ürün ${name}`, api.post(`${W}/stock`, { name, unit: "Adet", openingQty: String(qty), unitPrice: String(unitPrice).replace(".", ",") })),
    oku: id => must("fatura oku", api.get(`${W}/invoices/${id}`)),
    /** Fatura: tutar (KDV'siz tek hizmet kalemi) ya da kalemler. */
    fatura: (accountId, tutar, ek = {}) =>
      must("fatura", api.post(`${W}/invoices`, { scenario: "service_sale", accountId, issueDate: GUN, lines: [{ name: "Hizmet", qty: 1, unitPrice: tutar, vatRate: 0 }], payment: { rest: "open" }, ...ek })),
    alis: (accountId, number, lines, ek = {}) => must(`alış ${number}`, api.post(`${W}/invoices`, { scenario: "goods_purchase", accountId, number, issueDate: GUN, pricesIncludeVat: false, lines, payment: { rest: "open" }, ...ek })),
    hareket: (accountId, body) => must("hareket", api.post(`${W}/accounts/${accountId}/entries`, { date: GUN, method: "cash", ...body })),
    bakiye: async accountId => (await must("cari", api.get(`${W}/accounts/${accountId}`))).totals.balance,
    kart: itemId => store.get("SELECT unit_price AS p FROM stock_items WHERE id = ?", itemId).p,
  };
  return o;
}
const banka = (api, name, date = "2026-12-01", ek = {}) => openAccount(api, { bankName: name, name: "Ana Hesap", kind: "demand", currency: "TRY", opening: { date, amount: "10.000", confirmed: true }, ...ek });
/** Düzenle formunun hiçbir şey değiştirmeden gönderdiği gövde (belgenin kendisinden). */
const govde = (doc, ek = {}) => ({
  scenario: doc.scenario, accountId: doc.accountId, issueDate: doc.issueDate, number: doc.number, pricesIncludeVat: doc.pricesIncludeVat, note: doc.note,
  ...(doc.originalId ? { originalId: doc.originalId } : {}),
  lines: doc.lines.map(line => ({ itemId: line.itemId, name: line.name, unit: line.unit, qty: line.qty, unitPrice: line.unitPrice, discountRate: line.discountRate, vatRate: line.vatRate, ...(line.originLineId ? { originLineId: line.originLineId } : {}), ...(line.expenseCode ? { expenseCode: line.expenseCode } : {}) })),
  payment: { cash: doc.payment.cash || [], cheques: doc.payment.cheques || [], endorse: doc.payment.endorse || [], rest: doc.payment.installments ? "installments" : "open", dueDate: doc.dueDate, ...(doc.payment.installments ? { installments: doc.payment.installments } : {}) },
  ...ek,
});

describe("G1 faturadan tahsilat", () => {
  it("[G1-1, G1-2] iki POS: seçilen POS, taksit, provizyon ve son 4 hane faturaya bağlı kayıtta", async () => {
    const o = await ofis();
    const hesap = await banka(o.api, "Ziraat Bankası", "2026-12-01", { usePos: true });
    const pos = name => must(`POS ${name}`, o.api.post(`${BANK}/pos`, { name, bankAccountId: hesap.id, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays: 1, installmentPayout: "monthly", provisionDays: 0, refundCommission: "none", validFrom: "2026-12-01", rates: [{ installments: 1, rate: "2,5" }, { installments: 3, rate: "3,5" }] })).then(data => data.pos);
    await pos("Kasa POS");
    const ikinci = await pos("Mobil POS");
    const musteri = await o.cari("POS Müşterisi");
    const tahsil = async ek => {
      const doc = await o.fatura(musteri.id, 300);
      await o.hareket(musteri.id, { kind: "in", amount: "300,00", method: "card", invoiceId: doc.id, posId: ikinci.id, similarOk: true, ...ek });
      assert.equal((await o.oku(doc.id)).open, 0, "fatura kapandı");
      return { ...o.store.get("SELECT pos_id AS posId, installments, auth_code AS prov, card_last4 AS son4, commission_minor AS komisyon FROM pos_sales WHERE status = 'active' ORDER BY rowid DESC LIMIT 1") };
    };
    assert.deepEqual(await tahsil({ posInstallments: 1 }), { posId: ikinci.id, installments: 1, prov: "", son4: "", komisyon: 750 });
    assert.deepEqual(await tahsil({ posInstallments: 3, authCode: "445566", cardLast4: "1234" }), { posId: ikinci.id, installments: 3, prov: "445566", son4: "1234", komisyon: 1050 });
    await integrityOk(o.api, "G1-1");
    await o.kapat();
  });

  it("[G1-6, G1-7, G1-8] payHint: müşterinin borcu ve mahsup edilebilecek tutar", async () => {
    const o = await ofis();
    const ipucu = async id => (await o.oku(id)).payHint;
    const alacakYaz = (id, amount) => o.hareket(id, { kind: "credit", amount, method: undefined });
    const tedarik = (id, number, tutar) => must("gider alışı", o.api.post(`${W}/invoices`, { scenario: "expense_purchase", accountId: id, number, issueDate: GUN, lines: [{ name: "Gider", qty: 1, unitPrice: tutar, vatRate: 0, expenseCode: "other" }], payment: { rest: "open" } }));

    const bir = await o.cari("Borcu Az");
    const f1 = await o.fatura(bir.id, 400);
    assert.equal(f1.payHint, null, "kaydeden yanıtta alan var, fark yok");
    await alacakYaz(bir.id, "100");
    assert.deepEqual(await ipucu(f1.id), { balance: 300, offset: 100 });
    assert.equal((await o.oku(f1.id)).open, 400, "kutunun tutarı değişmez");
    await o.fatura(bir.id, 250);
    assert.equal(await ipucu(f1.id), null, "borç 550");

    const iki = await o.cari("Hem Satar Hem Alır", "other");
    const f2 = await o.fatura(iki.id, 400);
    const a2 = await tedarik(iki.id, "TD-1", 150);
    assert.deepEqual(await ipucu(f2.id), { balance: 250, offset: 150 });
    assert.equal(await ipucu(a2.id), null, "alış faturasında yok");

    const uc = await o.cari("Alacaklı");
    const f3 = await o.fatura(uc.id, 400);
    await alacakYaz(uc.id, "500");
    assert.deepEqual(await ipucu(f3.id), { balance: -100, offset: 400 }, "mahsup faturanın açığını aşmaz");

    const dort = await o.cari("Serbest Tahsilatlı");
    const f4 = await o.fatura(dort.id, 400);
    await o.hareket(dort.id, { kind: "in", amount: "100" });
    const d4 = await o.oku(f4.id);
    assert.deepEqual([d4.open, d4.payHint], [300, null]);

    const carisiz = await o.kullanici("carisiz", "avukat", { remove: ["accounts.view"] });
    const gorulen = await carisiz.get(`${W}/invoices/${f1.id}`);
    assert.deepEqual([gorulen.status, gorulen.data?.payHint], [200, null], "Carileri Görme yetkisi yok");
    const izleyen = await o.kullanici("izleyen", "avukat", { remove: ["invoices.manage"] });
    assert.deepEqual((await must("izleyen", izleyen.get(`${W}/invoices/${f2.id}`))).payHint, { balance: 250, offset: 0 }, "Mahsup Et yetkisi yok");

    // Mahsup ekleyen / kaldıran yanıt da ekrana kart döndürür.
    const [aday] = (await must("adaylar", o.api.get(`${W}/invoices/${f2.id}/offsets`))).invoices;
    const mahsup = await must("mahsup", o.api.post(`${W}/invoices/${f2.id}/offsets`, { counterType: "invoice", counterId: aday.id, amount: "150", date: GUN }));
    assert.deepEqual([mahsup.open, mahsup.payHint], [250, null]);
    const kaldir = await must("kaldır", o.api.del(`${W}/invoices/${f2.id}/offsets/${mahsup.offsetId}`));
    assert.deepEqual([kaldir.open, kaldir.payHint], [400, { balance: 250, offset: 150 }]);
    await integrityOk(o.api, "G1-6");
    await o.kapat();
  });
});

describe("G2 aynı faturayı iki kişinin düzenlemesi", () => {
  const STALE = "Bu fatura siz bakarken değişti. Kartı yenileyip yeniden deneyin.";
  const reddet = (res, label) => {
    expectStatus(res, 409, "invoice-stale", label);
    assert.equal(res.error, STALE);
  };
  it("[G2-1, G2-3, G2-4] kaydedilmiş fatura: ikinci kişinin eski formu reddedilir; tahsilat, mahsup ve bağlanan çek ret nedeni değildir", async () => {
    const o = await ofis();
    const musteri = await o.cari("Ortak Müşteri", "other");
    const { id } = await o.fatura(musteri.id, 500);
    const acilan = await o.oku(id);
    const ikinci = await o.kullanici("ikinci");
    const yaz = (api, doc, ek) => api.post(`${W}/invoices/${id}/edit`, { ...govde(doc), updatedAt: doc.updatedAt, ...ek });
    const satir = tutar => [{ name: "Hizmet", qty: 1, unitPrice: tutar, vatRate: 0 }];
    await must("birinci kişi 640", yaz(o.api, acilan, { lines: satir(640) }));
    reddet(await yaz(ikinci, acilan, { note: "Not" }), "eski form");
    assert.equal(await o.bakiye(musteri.id), 640);
    assert.ok(acilan.updatedAt, "yanıtta sürüm var");
    await must("yeniden açıp kaydeder", yaz(ikinci, await o.oku(id), { note: "Not" }));
    const son = await o.oku(id);
    assert.deepEqual([son.tryPayable, son.note], [640, "Not"]);

    // Form açıkken: tahsilat, mahsup, Kapatılacak Fatura ile çek.
    const acik2 = await o.oku(id);
    await o.hareket(musteri.id, { kind: "in", amount: "100", invoiceId: id });
    const alis = await must("gider", o.api.post(`${W}/invoices`, { scenario: "expense_purchase", accountId: musteri.id, number: "MH-1", issueDate: GUN, lines: [{ name: "Gider", qty: 1, unitPrice: 50, vatRate: 0, expenseCode: "other" }], payment: { rest: "open" } }));
    await must("mahsup", o.api.post(`${W}/invoices/${id}/offsets`, { counterType: "invoice", counterId: alis.id, amount: "50", date: GUN }));
    await must("çek", o.api.post(`${W}/cheques`, { direction: "in", instrument: "cheque", accountId: musteri.id, amount: "120", issueDate: GUN, dueDate: "2027-01-15", serialNo: "BG-1", bank: "Akbank", invoiceId: id }));
    await must("bağlar sürümü değiştirmez", yaz(o.api, acik2, { note: "Not 2" }));
    // Sürümsüz istek (önceki istemci) denetlenmez.
    await must("sürümsüz düzenle", o.api.post(`${W}/invoices/${id}/edit`, { ...govde(acilan), lines: satir(645) }));
    await integrityOk(o.api, "G2-1");
    await o.kapat();
  });

  it("[G2-2, G2-4] taslak: PUT ve Kaydet eski sürümle reddedilir, numara verilmez; sürümsüz istek ve toplu kaydetme geçer", async () => {
    const o = await ofis();
    const musteri = await o.cari("Taslak Müşterisi");
    const taslak = tutar => o.fatura(musteri.id, tutar, { status: "draft" });
    const ilk = await taslak(1250);
    const satir = tutar => [{ name: "Hizmet", qty: 1, unitPrice: tutar, vatRate: 0 }];
    const yeni = await must("birinci kişi 1.375", o.api.put(`${W}/invoices/${ilk.id}`, { ...govde(ilk), updatedAt: ilk.updatedAt, lines: satir(1375) }));
    reddet(await o.api.put(`${W}/invoices/${ilk.id}`, { ...govde(ilk), updatedAt: ilk.updatedAt }), "taslak PUT");
    reddet(await o.api.post(`${W}/invoices/${ilk.id}/issue`, { ...govde(ilk), updatedAt: ilk.updatedAt }), "taslağı kaydet");
    const son = await o.oku(ilk.id);
    assert.deepEqual([son.status, son.number, son.tryPayable], ["draft", "", 1375]);
    assert.equal((await must("güncel sürümle", o.api.post(`${W}/invoices/${ilk.id}/issue`, { ...govde(yeni), updatedAt: yeni.updatedAt }))).status, "issued");
    const sursuz = await taslak(10);
    await must("sürümsüz PUT", o.api.put(`${W}/invoices/${sursuz.id}`, govde(sursuz)));
    await must("sürümsüz kaydet", o.api.post(`${W}/invoices/${sursuz.id}/issue`, govde(sursuz)));
    const toplu = [await taslak(20), await taslak(30)];
    const sonuc = await must("toplu", o.api.post(`${W}/invoices/bulk-issue`, { ids: toplu.map(doc => doc.id) }));
    assert.deepEqual(sonuc.results.map(row => row.ok), [true, true]);
    await o.api.del(`${W}/invoices/${sursuz.id}`);
    expectStatus(await o.api.put(`${W}/invoices/yok`, { ...govde(ilk), updatedAt: "x" }), 404, undefined, "silinmiş fatura");
    await integrityOk(o.api, "G2-2");
    await o.kapat();
  });

  it("[G2-7] faturanın çeki kendi kartından düzeltilirse açık fatura formu onu geri almaz", async () => {
    const o = await ofis();
    const musteri = await o.cari("Çekli Müşteri");
    const { id } = await o.fatura(musteri.id, 400, { payment: { rest: "open", cheques: [{ instrument: "cheque", amount: 400, dueDate: "2026-12-15", serialNo: "CK-1", bank: "Akbank", drawer: "" }] } });
    const acilan = await o.oku(id);
    const [cek] = o.store.all("SELECT id FROM cheques WHERE invoice_id = ?", id);
    await must("çek kartı", o.api.put(`${W}/cheques/${cek.id}`, { dueDate: "2026-12-30" }));
    reddet(await o.api.post(`${W}/invoices/${id}/edit`, { ...govde(acilan), updatedAt: acilan.updatedAt, note: "Not" }), "çeki değişmiş fatura");
    const vade = () => o.store.get("SELECT due_date AS d FROM cheques WHERE invoice_id = ? AND deleted_at IS NULL", id).d;
    assert.equal(vade(), "2026-12-30");
    const guncel = await o.oku(id);
    await must("yeniden açılan form", o.api.post(`${W}/invoices/${id}/edit`, { ...govde(guncel), updatedAt: guncel.updatedAt, note: "Not" }));
    assert.equal(vade(), "2026-12-30");
    await integrityOk(o.api, "G2-7");
    await o.kapat();
  });

  it("[G2-5, G2-6] portal taslağı EDM'den silinmiş: Düzenle tek seferde, Kasa / stok sorusundan sonra da geçer", async () => {
    resetEdmCaches();
    const edm = await startMockEdm();
    const o = await ofis({ edocEnabled: true });
    try {
      await must("ayarlar", o.api.put(`${W}/invoices/settings`, {
        seller: { name: "Deneme Ofis Ltd.", taxNo: OUR_VKN, taxOffice: "Çankaya", address: "Atatürk Blv. 1", district: "Çankaya", city: "Ankara", email: "bilgi@deneme.com.tr" },
        efatura: true, earsiv: true, eOptions: { draftUpload: true },
        integrator: { env: "test", baseUrl: edm.url, username: "edmkullanici", password: "Gizli-Parola-1", senderAlias: "urn:mail:defaultgb@deneme.com.tr" },
      }));
      const kisi = await must("cari", o.api.post(`${W}/accounts`, { name: "Ayşe Demir", type: "customer", partyKind: "person", firstName: "Ayşe", familyName: "Demir", taxNo: "10000000078", city: "İzmir", address: "Karşıyaka 9", district: "Karşıyaka" }));
      const mal = await o.urun("Masa", 5, 10);
      const taslakli = async ek => {
        const doc = await must("satış", o.api.post(`${W}/invoices`, { scenario: "goods_sale", accountId: kisi.id, issueDate: GUN, lines: [{ itemId: mal.id, name: "Masa", qty: 1, unitPrice: 100, vatRate: 20 }], payment: { rest: "open" }, ...ek }));
        const yuklu = await must("portala taslak", o.api.post(`${W}/invoices/${doc.id}/e-draft`, {}));
        assert.equal(yuklu.eStatus, "draft");
        edm.state.drafts.delete(yuklu.ettn);
        edm.state.statuses.delete(yuklu.ettn);
        return o.oku(doc.id);
      };
      const bir = await taslakli();
      const kaydedilen = await must("tek seferde", o.api.post(`${W}/invoices/${bir.id}/edit`, { ...govde(bir), updatedAt: bir.updatedAt, note: "Not" }));
      assert.deepEqual([kaydedilen.eStatus || "none", kaydedilen.note], ["none", "Not"]);
      const iki = await taslakli();
      const govde2 = { ...govde(iki), updatedAt: iki.updatedAt, lines: [{ ...govde(iki).lines[0], qty: 50 }] };
      expectStatus(await o.api.post(`${W}/invoices/${iki.id}/edit`, govde2), 409, "stock-negative", "stok sorusu");
      await must("Yine de Kaydet", o.api.post(`${W}/invoices/${iki.id}/edit`, { ...govde2, force: true }));
      assert.equal((await o.oku(iki.id)).lines[0].qty, 50);
      await integrityOk(o.api, "G2-5");
    } finally {
      await o.kapat();
      await edm.close();
    }
  });
});
