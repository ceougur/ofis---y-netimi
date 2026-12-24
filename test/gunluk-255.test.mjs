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
import { apiOf, integrityOk, pdfText, xlsxSheets } from "./banka-210-ortak.mjs";
import { BANK, bootBank, expectStatus, must, openAccount } from "./banka-210-hesap-ortak.mjs";
import { ziraatPos } from "./banka-220-pos-ortak.mjs";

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
      const portaldaDuran = async ek => {
        const doc = await must("satış", o.api.post(`${W}/invoices`, { scenario: "goods_sale", accountId: kisi.id, issueDate: GUN, lines: [{ itemId: mal.id, name: "Masa", qty: 1, unitPrice: 100, vatRate: 20 }], payment: { rest: "open" }, ...ek }));
        const yuklu = await must("portala taslak", o.api.post(`${W}/invoices/${doc.id}/e-draft`, {}));
        assert.equal(yuklu.eStatus, "draft");
        return o.oku(doc.id);
      };
      const taslakli = async ek => {
        const doc = await portaldaDuran(ek);
        edm.state.drafts.delete(doc.ettn);
        edm.state.statuses.delete(doc.ettn);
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
      // [G2-8] Düzenle EDM'nin yanıtını beklerken faturanın çeki kendi kartından düzeltilir (yanıt gelmeden araya zorla girilir): Düzenle reddedilir, çekin yeni vadesi durur.
      const uc = await portaldaDuran({ force: true, payment: { rest: "open", cheques: [{ instrument: "cheque", amount: 120, dueDate: "2027-02-17", serialNo: "E-1", bank: "Akbank", drawer: "" }] } });
      const vade = () => o.store.get("SELECT due_date AS d FROM cheques WHERE invoice_id = ? AND deleted_at IS NULL", uc.id).d;
      const oku = edm.state.statuses.get;
      let araya = 0;
      edm.state.statuses.get = function get(uuid) {
        if (uuid === uc.ettn && (araya += 1) === 1) o.store.run("UPDATE cheques SET due_date = '2027-03-31', updated_at = ? WHERE invoice_id = ?", new Date(o.server.clock.ms() + 1000).toISOString(), uc.id);
        return oku.call(this, uuid);
      };
      expectStatus(await o.api.post(`${W}/invoices/${uc.id}/edit`, { ...govde(uc), updatedAt: uc.updatedAt, note: "Not", force: true }), 409, "invoice-stale", "çeki o arada değişen fatura");
      assert.ok(araya > 0, "ön koşul: EDM'ye soruldu");
      assert.deepEqual([vade(), (await o.oku(uc.id)).note], ["2027-03-31", ""]);
      await integrityOk(o.api, "G2-5");
    } finally {
      await o.kapat();
      await edm.close();
    }
  });
});

// ---------- G4 ----------
// Kuralın rastgele ikizi, Düzenle dizileri ve Devri Yenile: test/alis-fiyati-255.test.mjs. Burada iş emrinin elle yazılmış hücreleri.
describe("G4 silinen / iptal edilen alışın fiyatı", () => {
  /** Ofis + tek tedarikçi; alış satırı [ürün, miktar, fiyat]. */
  const depo = async () => {
    const o = await ofis();
    const tedarikci = await o.cari("Toptancı", "supplier");
    let no = 0;
    const satirlar = kalemler => kalemler.map(([item, qty, unitPrice, ek = {}]) => ({ itemId: item.id, name: item.name, qty, unitPrice, vatRate: 20, ...ek }));
    return Object.assign(o, {
      mal: (qty = 17, fiyat = 43.25) => o.urun(`Ürün ${(no += 1)}`, qty, fiyat),
      al: (kalemler, ek = {}) => o.alis(tedarikci.id, `AL-${(no += 1)}`, satirlar(kalemler), ek),
      duzelt: async (id, kalemler) => must("düzenle", o.api.post(`${W}/invoices/${id}/edit`, { ...govde(await o.oku(id)), lines: satirlar(kalemler) })),
      sil: id => must("sil", o.api.del(`${W}/invoices/${id}?force=1`)),
      iptal: id => must("iptal", o.api.post(`${W}/invoices/${id}/cancel`, { reason: "Yanlış giriş", force: true })),
      geriYukle: async kind => {
        const kayit = (await must("silinenler", o.api.get("/api/admin/trash"))).find(item => item.kind === kind);
        return must("geri yükle", o.api.post("/api/admin/trash/restore", { id: kayit.id }));
      },
      deger: async item => (await must("ürün", o.api.get(`${W}/stock/${item.id}`))).value,
      giris: async (item, qty, unitPrice) => {
        await must("giriş", o.api.post(`${W}/stock/${item.id}/moves`, { kind: "in", qty: String(qty), unitPrice: String(unitPrice).replace(".", ","), pay: "none", date: GUN }));
        return o.store.get("SELECT id FROM stock_moves WHERE item_id = ? ORDER BY rowid DESC LIMIT 1", item.id).id;
      },
    });
  };

  it("[G4-1, G4-2] iptal ve silme: fiyat, stok değeri ve sonraki satışın maliyeti", async () => {
    const o = await depo();
    for (const yol of ["iptal", "sil"]) {
      const a = await o.mal(21, 99.1);
      const doc = await o.al([[a, 6, 971]]);
      assert.equal(o.kart(a.id), 971);
      await o[yol](doc.id);
      assert.deepEqual([o.kart(a.id), await o.deger(a)], [99.1, 2081.1], yol);
    }
    const b = await o.mal();
    const surum = o.store.get("SELECT updated_at AS u FROM stock_items WHERE id = ?", b.id).u;
    await o.sil((await o.al([[b, 8, 512.5]])).id);
    assert.deepEqual([o.kart(b.id), await o.deger(b)], [43.25, 735.25]);
    assert.notEqual(o.store.get("SELECT updated_at AS u FROM stock_items WHERE id = ?", b.id).u, surum, "açık ürün kartının sürümü ilerler");
    assert.equal(o.store.get("SELECT COUNT(*) AS n FROM audit_events WHERE type = 'stock.price.restored' AND entity_id = ?", b.id).n, 1);
    const musteri = await o.cari("Alıcı");
    const satis = await o.fatura(musteri.id, 0, { scenario: "goods_sale", lines: [{ itemId: b.id, name: "x", qty: 3, unitPrice: 100, vatRate: 20 }] });
    assert.equal(o.store.get("SELECT ROUND(unit_cost * qty, 2) AS c FROM invoice_lines WHERE invoice_id = ?", satis.id).c, 129.75);
    await integrityOk(o.api, "G4-1");
    await o.kapat();
  });

  it("[G4-3, G4-4, G4-5, G4-10, G4-15] önce / sonra başka alış, Düzenle ile değişen fiyat, aynı alış iki kez, iskonto ve iki kalem", async () => {
    const o = await depo();
    const kontrol = async (ad, beklenen, islem) => {
      const item = await o.mal();
      await islem(item);
      assert.equal(o.kart(item.id), beklenen, ad);
    };
    await kontrol("önce 61,40", 61.4, async m => {
      await o.al([[m, 4, 61.4]]);
      await o.sil((await o.al([[m, 8, 512.5]])).id);
    });
    await kontrol("sonra 47,80", 47.8, async m => {
      const yanlis = await o.al([[m, 8, 512.5]]);
      await o.al([[m, 4, 47.8]]);
      await o.sil(yanlis.id);
    });
    await kontrol("iki kez düzeltilmiş", 43.25, async m => {
      const yanlis = await o.al([[m, 8, 512.5]]);
      await o.duzelt(yanlis.id, [[m, 8, 498]]);
      await o.duzelt(yanlis.id, [[m, 8, 505]]);
      assert.equal(o.kart(m.id), 505);
      await o.sil(yanlis.id);
    });
    await kontrol("aynı alış iki kez: önce eskisi, sonra yenisi", 43.25, async m => {
      const eski = await o.al([[m, 8, 512.5]]);
      const yeni = await o.al([[m, 8, 512.5]]);
      await o.sil(eski.id);
      assert.equal(o.kart(m.id), 512.5, "öbür alış duruyor");
      await o.sil(yeni.id);
    });
    await kontrol("iskontolu", 43.25, async m => {
      const doc = await o.al([[m, 10, 100, { discountRate: 20 }]]);
      assert.equal(o.kart(m.id), 80);
      await o.sil(doc.id);
    });
    await kontrol("iki kalemde aynı ürün", 43.25, async m => {
      const doc = await o.al([[m, 1, 500], [m, 1, 520]]);
      assert.equal(o.kart(m.id), 520);
      assert.equal(o.store.get("SELECT COUNT(*) AS n FROM stock_price_history WHERE item_id = ?", m.id).n, 1, "geçmişte tek değişiklik (iki yazım aynı milisaniyede kaybolmasın)");
      await o.sil(doc.id);
    });
    await o.kapat();
  });

  it("[G4-6, G4-14] Düzenle ile çıkarılan ürün; eski faturaya sonradan eklenen ürün", async () => {
    const o = await depo();
    const yanlis = await o.mal();
    const oteki = await o.mal(5, 10);
    const doc = await o.al([[yanlis, 8, 512.5], [oteki, 2, 12.5]]);
    await o.duzelt(doc.id, [[oteki, 2, 12.5]]);
    assert.deepEqual([o.kart(yanlis.id), o.kart(oteki.id)], [43.25, 12.5]);

    const p = await o.mal();
    const eski = await o.al([[oteki, 1, 13.5]]);
    await o.al([[p, 3, 61.4]]);
    await o.duzelt(eski.id, [[oteki, 1, 13.5], [p, 2, 512.5]]);
    assert.equal(o.kart(p.id), 512.5);
    await o.sil(eski.id);
    assert.deepEqual([o.kart(p.id), o.kart(oteki.id)], [61.4, 12.5]);
    await o.kapat();
  });

  it("[G4-14] geçmişin ilk satırını belgenin öbür kalemi yazmışsa belge geçmişten eski sayılmaz", async () => {
    const o = await depo();
    const oteki = await o.mal(5, 10);
    const p = await o.mal();
    const eski = await o.al([[oteki, 1, 13.5]]);
    assert.equal(o.store.get("SELECT COUNT(*) AS n FROM stock_price_history").n, 1, "tablonun ilk satırı");
    await o.al([[p, 3, 61.4]]);
    await o.duzelt(eski.id, [[oteki, 1, 13.5], [p, 2, 512.5]]);
    await o.sil(eski.id);
    assert.deepEqual([o.kart(p.id), o.kart(oteki.id)], [61.4, 10]);
    await o.kapat();
  });

  it("[G4] silinen alıştan sonra elle verilen fiyat durur (silinen alışın fiyatıyla aynı olsa da)", async () => {
    const o = await depo();
    const m = await o.mal();
    const a = await o.al([[m, 5, 971]]);
    await o.al([[m, 5, 60]]);
    await must("elle fiyat", o.api.put(`${W}/stock/${m.id}`, { unitPrice: "971" }));
    await o.iptal(a.id);
    assert.equal(o.kart(m.id), 971, "başka alıştan sonra elle yazılmış 971 silinen alışın değildir");
    await o.kapat();
  });
  it("[G4-7, G4-16] Stok › Giriş silinir, Silinenler'den geri yüklenir; Düzelt ile fiyatı değişmiş giriş", async () => {
    const o = await depo();
    const m = await o.mal();
    const silGeri = async araya => {
      const id = await o.giris(m, 8, 512.5);
      assert.equal(o.kart(m.id), 512.5);
      await must("hareketi sil", o.api.del(`${W}/stock/${m.id}/moves/${id}`));
      assert.equal(o.kart(m.id), 43.25);
      if (araya) await must("elle fiyat", o.api.put(`${W}/stock/${m.id}`, { unitPrice: araya }));
      await o.geriYukle("stock-move");
      return id;
    };
    const ilk = await silGeri("");
    assert.equal(o.kart(m.id), 512.5, "silinmeden önceki fiyat döner");
    await must("yeniden sil", o.api.del(`${W}/stock/${m.id}/moves/${ilk}`));
    assert.equal(o.kart(m.id), 43.25);
    await silGeri("50");
    assert.equal(o.kart(m.id), 50, "araya girilen fiyat durur");

    const k = await o.mal();
    const id = await o.giris(k, 8, 512.5);
    await must("Düzelt", o.api.put(`${W}/stock/${k.id}/moves/${id}`, { kind: "in", qty: "8", unitPrice: "51,25", pay: "none", date: GUN }));
    assert.equal(o.kart(k.id), 512.5);
    await must("sil", o.api.del(`${W}/stock/${k.id}/moves/${id}`));
    assert.equal(o.kart(k.id), 43.25);
    await o.kapat();
  });

  it("[G4-8, G4-9] toplu silme sırası belge tarihiyle; Silinenler'den dönen iptal edilmiş fatura fiyat yazmaz", async () => {
    const o = await depo();
    const m = await o.mal();
    const bir = await o.al([[m, 8, 512.5]], { issueDate: "2026-12-07" });
    const iki = await o.al([[m, 8, 530]], { issueDate: "2026-12-01" });
    const sonuc = await must("toplu sil", o.api.post(`${W}/invoices/bulk-delete`, { ids: [bir.id, iki.id], force: true }));
    assert.deepEqual(sonuc.results.map(row => row.ok), [true, true], JSON.stringify(sonuc.results));
    assert.deepEqual([o.kart(m.id), await o.deger(m)], [43.25, 735.25]);
    const doc = await o.al([[m, 8, 512.5]]);
    await o.sil(doc.id);
    await o.geriYukle("invoice");
    assert.deepEqual([(await o.oku(doc.id)).status, o.kart(m.id)], ["cancelled", 43.25]);
    await o.kapat();
  });

  it("[G4-17] fiyat geçmişinden eski belge: ondan önceki alışın fiyatı; öyle alış yoksa fiyat değişmez", async () => {
    const o = await depo();
    const m = await o.mal();
    const yalniz = await o.mal();
    await o.al([[m, 4, 61.4]]);
    const eski = await o.al([[m, 8, 512.5]]);
    const eskiYalniz = await o.al([[yalniz, 8, 512.5]]);
    o.server.app.db.exec("DELETE FROM stock_price_history"); // 2.5.2'den önce yazılmış belgeler: geçmişte satırları yok
    for (const item of [m, yalniz]) await o.sil((await o.al([[item, 1, 530]])).id);
    assert.deepEqual([o.kart(m.id), o.kart(yalniz.id)], [512.5, 512.5]);
    await o.sil(eski.id);
    await o.sil(eskiYalniz.id);
    assert.deepEqual([o.kart(m.id), o.kart(yalniz.id)], [61.4, 512.5]);
    await o.kapat();
  });

  it("[G4-11, G4-12, G4-13] Aralık alışı Ocak'ta iptal edilir: yıl sonu devrinin açılış değeri belge yazılmamış gibi", async () => {
    const o = await depo();
    o.gun("2026-12-28");
    const al = (item, qty, fiyat, issueDate) => o.al([[item, qty, fiyat]], { issueDate });
    const u11 = await o.mal(21, 99.1);
    const u12 = await o.mal(20, 100);
    const u13 = await o.mal(21, 99.1);
    const yanlis = [await al(u11, 6, 971, "2026-12-28"), await al(u12, 1, 1000, "2026-12-28"), await al(u13, 6, 971, "2026-12-28")];
    await al(await o.mal(1, 10), 1, 50, "2026-12-28"); // Aralık'ın KDV'si (mahsup için)
    o.gun("2027-01-03");
    await al(u13, 2, 120, "2027-01-03");
    o.gun("2027-01-05");
    for (const doc of yanlis) await o.iptal(doc.id);
    assert.deepEqual([u11, u12, u13].map(item => o.kart(item.id)), [99.1, 100, 120]);
    await must("Aralık KDV Mahsubu", o.api.post("/api/workspace/tax/vat-offset", { month: "2026-12" }));
    const { restart, takas } = await import("./fixtures/devir-d4b2-ortak.mjs");
    const { job } = await takas(o.api);
    assert.equal(job.state, "done", JSON.stringify(job.nedenler || job.error || {}).slice(0, 800));
    acik.delete(o.server);
    const yeni = await restart(o);
    acik.add(yeni.server);
    const acilis = id => yeni.app.store.get("SELECT qty, amount FROM stock_moves WHERE item_id = ? AND is_opening = 1", id);
    assert.deepEqual([u11, u12, u13].map(item => ({ ...acilis(item.id) })), [{ qty: 21, amount: 2081.1 }, { qty: 20, amount: 2000 }, { qty: 21, amount: 2081.1 }]);
    await integrityOk(yeni.api, "yeni yıl");
    acik.delete(yeni.server);
    await yeni.server.close();
  });
});

describe("G6 çekin yazısı", () => {
  const kur = async () => {
    const o = await ofis();
    const evrak = body => must("evrak", o.api.post(`${W}/cheques`, { direction: "in", instrument: "cheque", issueDate: GUN, ...body }));
    const duzelt = (id, body) => must("evrak kartı", o.api.put(`${W}/cheques/${id}`, body));
    const islem = (id, body) => must(`evrak işlemi ${body.action}`, o.api.post(`${W}/cheques/${id}/actions`, { date: GUN, ...body }));
    const cariYazi = id => o.store.all("SELECT note FROM account_entries WHERE source = 'cheque' AND source_id = ? ORDER BY rowid", id).map(row => row.note);
    /** Yazı dışındaki her şey (sıra dahil). */
    const govdeler = () => [["account_entries", "note"], ["plan_entries", "note"], ["fin_events", "description"]].map(([tablo, yazi]) => o.store.all(`SELECT * FROM ${tablo} ORDER BY rowid`).map(row => ({ ...row, [yazi]: "" })));
    return Object.assign(o, { evrak, duzelt, islem, cariYazi, govdeler });
  };
  it("[G6-1, G6-5] alınan çek ve faturadaki çek: ekstre, Bu Faturayı Kapatanlar; başka hiçbir şey değişmez", async () => {
    const o = await kur();
    const c = await o.cari("Çek Veren");
    const cek = await o.evrak({ accountId: c.id, amount: "400,40", dueDate: "2027-02-17", bank: "Akbank Kızılay", serialNo: "" });
    const doc = await o.fatura(c.id, 400.4, { payment: { rest: "open", cheques: [{ instrument: "cheque", amount: 400.4, dueDate: "2027-02-17", serialNo: "", bank: "Akbank Kızılay", drawer: "" }] } });
    const faturaCeki = o.store.get("SELECT id FROM cheques WHERE invoice_id = ?", doc.id).id;
    assert.deepEqual([o.cariYazi(cek.id), o.cariYazi(faturaCeki)], [["Çek alındı · Akbank Kızılay · vade 17.02.2027"], [`Çek alındı · Akbank Kızılay · vade 17.02.2027 · ${doc.number}`]]);
    const once = o.govdeler();
    const bakiye = await o.bakiye(c.id);
    await o.duzelt(cek.id, { dueDate: "2027-02-19", serialNo: "AK-900" });
    await o.duzelt(faturaCeki, { dueDate: "2027-02-19", serialNo: "AK-901" });
    const yeni = no => `Çek alındı · No ${no} · Akbank Kızılay · vade 19.02.2027`;
    assert.deepEqual([o.cariYazi(cek.id), o.cariYazi(faturaCeki)], [[yeni("AK-900")], [`${yeni("AK-901")} · ${doc.number}`]]);
    const ekstre = (await must("ekstre", o.api.get(`${W}/accounts/${c.id}`))).ledger.map(line => line.note || "");
    assert.ok(ekstre.includes(yeni("AK-900")), JSON.stringify(ekstre));
    assert.ok(JSON.stringify((await o.oku(doc.id)).closers).includes(yeni("AK-901")), "Bu Faturayı Kapatanlar");
    assert.deepEqual(o.govdeler(), once, "yalnız yazı değişti");
    assert.equal(await o.bakiye(c.id), bakiye);
    // Faturanın Düzenle'si aynı metni yazar.
    await must("fatura düzenle", o.api.post(`${W}/invoices/${doc.id}/edit`, govde(await o.oku(doc.id))));
    assert.deepEqual(o.cariYazi(o.store.get("SELECT id FROM cheques WHERE invoice_id = ? AND deleted_at IS NULL", doc.id).id), [`${yeni("AK-901")} · ${doc.number}`]);
    await integrityOk(o.api, "G6-1");
    await o.kapat();
  });

  it("[G6-2] taksite sayılmış senet: cari ve kart satırı", async () => {
    const o = await kur();
    const c = await o.cari("Senet Veren");
    const kart = await must("taksit kartı", o.api.post(`${W}/plans`, { accountId: c.id, name: "Senet Veren", total: "2550", count: 2, firstDue: "2027-01-10" }));
    const plan = kart.id || kart.plan?.id;
    const senet = await o.evrak({ instrument: "note", accountId: c.id, planId: plan, amount: "1275", dueDate: "2027-03-09", serialNo: "SN-70", bank: "" });
    await o.duzelt(senet.id, { dueDate: "2027-03-19" });
    const yazi = "Senet alındı · No SN-70 · vade 19.03.2027";
    const kartta = o.store.all("SELECT note FROM plan_entries WHERE cheque_id = ?", senet.id).map(row => row.note);
    const ekstre = (await must("ekstre", o.api.get(`${W}/accounts/${c.id}`))).ledger.map(line => line.note || "").filter(note => note.includes("SN-70"));
    assert.deepEqual([kartta, ekstre], [[yazi], [yazi]]);
    await integrityOk(o.api, "G6-2");
    await o.kapat();
  });

  it("[G6-3, G6-4] ciro, karşılıksız, tahsile verme; kullanıcı notu, elle yazılmış açıklama, kilitli dönem", async () => {
    const o = await kur();
    const c = await o.cari("Keşideci");
    const t = await o.cari("Ciro Edilen", "supplier");
    const hesap = await banka(o.api, "Ziraat Bankası", "2026-12-01", { useCheque: true });
    const cek = (serialNo, ek = {}) => o.evrak({ accountId: c.id, amount: "100", dueDate: "2027-01-10", serialNo, bank: "Eski Banka", allowDuplicate: true, ...ek });
    const ciro = await cek("CR-1");
    await o.islem(ciro.id, { action: "endorse", accountId: t.id, note: "acele" });
    await o.islem(ciro.id, { action: "bounce", note: "imza tutmadı" });
    const once = o.cariYazi(ciro.id);
    assert.ok(once.some(note => note.startsWith("Çek ciro edildi · No CR-1 · Eski Banka · vade 10.01.2027 · acele")) && once.some(note => note.endsWith(" · imza tutmadı")), JSON.stringify(once));
    await o.duzelt(ciro.id, { serialNo: "CR-2", bank: "Yeni Banka" });
    assert.deepEqual(o.cariYazi(ciro.id), once.map(note => note.replace("No CR-1 · Eski Banka", "No CR-2 · Yeni Banka")));

    const bankada = await cek("TH-1", { amount: "120" });
    await o.islem(bankada.id, { action: "bank-deposit", bankAccountId: hesap.id, note: "şubeye bırakıldı" });
    const olay = () => o.store.get("SELECT description AS d FROM fin_events WHERE cheque_id = ? AND type = 'cheque_deposit'", bankada.id).d;
    const olayOnce = olay();
    assert.ok(olayOnce.endsWith(" · Çek No TH-1 · Eski Banka · vade 10.01.2027 · şubeye bırakıldı"), olayOnce);
    await o.duzelt(bankada.id, { serialNo: "TH-2", bank: "Yeni Banka" });
    assert.equal(olay(), olayOnce.replace("No TH-1 · Eski Banka", "No TH-2 · Yeni Banka"));

    const elle = await cek("EL-1", { amount: "130" });
    o.server.app.db.prepare("UPDATE account_entries SET note = 'Kendi yazım' WHERE source_id = ?").run(elle.id);
    const kilitli = await cek("KL-1", { amount: "140" });
    await must("kilit", o.api.put("/api/admin/period-lock", { lockedUntil: GUN })).catch(async () => {
      o.gun("2026-12-10");
      await must("kilit (ertesi gün)", o.api.put("/api/admin/period-lock", { lockedUntil: GUN }));
    });
    await o.duzelt(elle.id, { dueDate: "2027-01-20" });
    await o.duzelt(kilitli.id, { dueDate: "2027-01-20" });
    assert.deepEqual([o.cariYazi(elle.id), o.cariYazi(kilitli.id)], [["Kendi yazım"], ["Çek alındı · No KL-1 · Eski Banka · vade 20.01.2027"]]);
    await integrityOk(o.api, "G6-4");
    await o.kapat();
  });
});

describe("G7 iadenin yalnız açıklaması", () => {
  const kur = async (options = {}) => {
    const o = await ofis(options);
    /** Kartın taksitleri: "gün tutar(kalan)". */
    const taksitler = async plan => {
      const kalan = new Map((await must("kart", o.api.get(`${W}/plans/${plan}`))).items.map(item => [item.id, item.remaining]));
      return o.store.all("SELECT id, due_date AS d, amount AS a FROM plan_items WHERE plan_id = ? ORDER BY due_date, seq", plan).map(row => `${row.d} ${row.a} (${kalan.get(row.id)})`);
    };
    const tahsil = (accountId, amount, date) => o.hareket(accountId, { kind: "in", amount: String(amount), date });
    const sonKart = accountId => o.store.get("SELECT id FROM plans WHERE account_id = ? AND deleted_at IS NULL ORDER BY rowid DESC LIMIT 1", accountId).id;
    const satis = (accountId, date, qty, ek = {}) => o.fatura(accountId, 0, { issueDate: date, lines: [{ name: "Mal", qty, unitPrice: 300, vatRate: 0 }], ...ek });
    const iade = async (accountId, original, date, ek = {}) => must("iade faturası", o.api.post(`${W}/invoices`, { kind: "sale_return", accountId, originalId: original.id, issueDate: date, lines: [{ originLineId: original.lines[0].id, qty: 1 }], payment: {}, ...ek }));
    const yaz = async (id, ek = {}) => {
      const doc = await o.oku(id);
      return must("iade düzenle", o.api.post(`${W}/invoices/${id}/edit`, { ...govde(doc), payment: { cash: doc.payment.cash || [], cheques: [], endorse: [], rest: "open" }, ...ek }));
    };
    return Object.assign(o, { taksitler, tahsil, sonKart, satis, iade, yaz });
  };

  const kartTahsil = (o, kart, amount, date) => must("karttan tahsilat", o.api.post(`${W}/plans/${kart}/entries`, { kind: "in", amount: String(amount), method: "cash", date }));
  const STOK_IADE = { kind: "in", reason: "return", qty: "1", unitPrice: "300", pay: "account", date: "2026-08-29", note: "ilk" };
  /** Stoktan 3 × 300 taksitli satış, 1 adet iade, SONRA karttan 150; iade `ek` ile düzeltilir. */
  async function stokIadeleri(adlar) {
    const o = await kur({ now: "2026-08-16T10:00:00+03:00" });
    const mal = await o.urun("Mal", 50, 100);
    const kurulan = [];
    for (const ad of adlar) {
      const c = await o.cari(ad);
      await must("satış", o.api.post(`${W}/stock/${mal.id}/moves`, { kind: "out", qty: "3", unitPrice: "300", pay: "account", accountId: c.id, date: "2026-08-16", installments: { count: 3, firstDue: "2026-09-16" } }));
      kurulan.push({ c, kart: o.sonKart(c.id) });
    }
    o.gun(GUN);
    for (const item of kurulan) {
      await must("iade", o.api.post(`${W}/stock/${mal.id}/moves`, { ...STOK_IADE, accountId: item.c.id }));
      item.hareket = o.store.get("SELECT id FROM stock_moves WHERE reason = 'return' ORDER BY rowid DESC LIMIT 1").id;
      await kartTahsil(o, item.kart, 150, "2026-09-18");
      item.duzelt = ek => must("iadeyi düzelt", o.api.put(`${W}/stock/${mal.id}/moves/${item.hareket}`, { ...STOK_IADE, accountId: item.c.id, note: "açıklama", ...ek }));
    }
    return { o, kurulan };
  }
  it("[G7-1] stok iadesi: yalnız açıklama taksitlere dokunmaz", async () => {
    const { o, kurulan: [{ kart, hareket, duzelt }] } = await stokIadeleri(["Açıklama"]);
    const iz = () => o.store.get("SELECT COUNT(*) AS n FROM audit_events WHERE type = 'stock.return.cuts' AND entity_id = ?", hareket).n;
    const izOnce = iz();
    await duzelt({});
    assert.deepEqual(await o.taksitler(kart), ["2026-09-16 300 (150)", "2026-11-16 300 (300)"]);
    assert.equal(iz(), izOnce, "kesim izi yeniden yazılmaz");
    await integrityOk(o.api, "G7-1");
    await o.kapat();
  });
  it("[G7-5, değişmez] stok iadesi: miktar, fiyat, tarih ya da cari değişince yeniden kesilir (2.5.4 ile aynı)", async () => {
    const { o, kurulan } = await stokIadeleri(["Miktar", "Fiyat", "Tarih", "Cari"]);
    const obur = await o.cari("Öbür Müşteri");
    const ekler = [{ qty: "2" }, { unitPrice: "150" }, { date: "2026-08-30" }, { accountId: obur.id }];
    for (const [index, item] of kurulan.entries()) await item.duzelt(ekler[index]);
    assert.deepEqual(await Promise.all(kurulan.map(item => o.taksitler(item.kart))), [
      ["2026-09-16 300 (150)"],
      ["2026-09-16 300 (150)", "2026-10-16 150 (150)", "2026-11-16 300 (300)"],
      ["2026-09-16 300 (150)", "2026-10-16 150 (150)", "2026-11-16 150 (150)"],
      ["2026-09-16 300 (150)", "2026-10-16 300 (300)", "2026-11-16 300 (300)"],
    ]);
    await integrityOk(o.api, "G7-5");
    await o.kapat();
  });

  /** Mevcut Borç kartlı 900 = 3 × 300, 1 adet iade, sonra karttan 150. */
  const mevcutBorc = async (o, ad) => {
    const c = await o.cari(ad);
    const f = await o.satis(c.id, "2026-08-16", 3);
    await must("mevcut borç kartı", o.api.post(`${W}/plans`, { accountId: c.id, name: "Mevcut", total: "900", count: 3, firstDue: "2026-09-16", coversBalance: true, registeredOn: "2026-08-16" }));
    const kart = o.sonKart(c.id);
    const r = await o.iade(c.id, f, "2026-08-29");
    await kartTahsil(o, kart, 150, "2026-09-18");
    return { c, f, kart, r };
  };
  it("[G7-2, G7-4] iade faturası, Mevcut Borç kartı; sonra iade iptal edilir", async () => {
    const o = await kur();
    const bir = await mevcutBorc(o, "Düzeltilen");
    const ikiz = await mevcutBorc(o, "Hiç Düzeltilmeyen");
    await o.yaz(bir.r.id, { note: "açıklama" });
    assert.deepEqual(await o.taksitler(bir.kart), ["2026-10-16 300 (150)", "2026-11-16 300 (300)"]);
    assert.equal((await o.oku(bir.r.id)).note, "açıklama");
    const cari = await must("cari", o.api.get(`${W}/accounts/${bir.c.id}`));
    assert.equal(cari.totals.balance, 450);
    assert.equal(cari.totals.overdue ?? cari.overdue?.amount ?? 450, 450, "Gecikmiş");
    for (const { r } of [bir, ikiz]) await must("iade iptal", o.api.post(`${W}/invoices/${r.id}/cancel`, { reason: "vazgeçildi", force: true }));
    assert.deepEqual(await o.taksitler(bir.kart), await o.taksitler(ikiz.kart), "düzeltilmemiş iadenin iptaliyle aynı");
    await integrityOk(o.api, "G7-4");
    await o.kapat();
  });

  /** Kendi kartlı 1.200 = 4 × 300 (10.10–10.01), 1 adet iade, sonra karttan 100. */
  const kendiKart = async (o, ad) => {
    const c = await o.cari(ad);
    const f = await o.satis(c.id, "2026-09-10", 4, { payment: { rest: "installments", installments: { count: 4, firstDue: "2026-10-10" } } });
    const kart = o.sonKart(c.id);
    const r = await o.iade(c.id, f, "2026-09-20");
    await kartTahsil(o, kart, 100, "2026-11-12");
    return { c, f, kart, r };
  };
  it("[G7-3] iade faturası, faturanın kendi kartı", async () => {
    const o = await kur();
    const { r, kart } = await kendiKart(o, "Kendi Kart");
    await o.yaz(r.id, { note: "açıklama" });
    assert.deepEqual(await o.taksitler(kart), ["2026-11-10 300 (200)", "2026-12-10 300 (300)", "2027-01-10 300 (300)"]);
    await integrityOk(o.api, "G7-3");
    await o.kapat();
  });
  it("[G7-5, değişmez] iade faturası: miktar, tarih, kalem değişince ve kilitli dönemde bugünkü yol (2.5.4 ile aynı)", async () => {
    const o = await kur();
    const sonuc = {};
    const x = await mevcutBorc(o, "Mevcut miktar");
    // Toplamı aynı, kalemi farklı: 1 × 300 yerine 2 × 150.
    const c = await o.cari("İki Kalemli");
    const f = await o.fatura(c.id, 0, { issueDate: "2026-08-16", lines: [{ name: "Büyük", qty: 2, unitPrice: 300, vatRate: 0 }, { name: "Küçük", qty: 2, unitPrice: 150, vatRate: 0 }] });
    await must("mevcut borç kartı", o.api.post(`${W}/plans`, { accountId: c.id, name: "Mevcut", total: "900", count: 3, firstDue: "2026-09-16", coversBalance: true, registeredOn: "2026-08-16" }));
    const kart2 = o.sonKart(c.id);
    const r2 = await o.iade(c.id, f, "2026-08-29");
    await kartTahsil(o, kart2, 150, "2026-09-18");
    await o.yaz(r2.id, { lines: [{ originLineId: f.lines[1].id, qty: 2 }] });
    sonuc.kalem = await o.taksitler(kart2);
    const y = await kendiKart(o, "Kendi miktar");
    const son = await kendiKart(o, "Kendi tarih");
    for (const z of [x, y]) await o.yaz(z.r.id, { lines: [{ originLineId: z.f.lines[0].id, qty: 2 }] });
    await o.yaz(son.r.id, { issueDate: "2026-09-21" });
    sonuc.miktar = [await o.taksitler(x.kart), await o.taksitler(y.kart)];
    sonuc.tarih = await o.taksitler(son.kart);
    assert.deepEqual(sonuc, {
      kalem: ["2026-09-16 150 (0)", "2026-10-16 150 (150)", "2026-11-16 300 (300)"],
      miktar: [["2026-09-16 150 (0)", "2026-11-16 150 (150)"], ["2026-10-10 100 (0)", "2026-12-10 200 (200)", "2027-01-10 300 (300)"]],
      tarih: ["2026-10-10 100 (0)", "2026-11-10 200 (200)", "2026-12-10 300 (300)", "2027-01-10 300 (300)"],
    });
    const k = son;
    const once = await o.taksitler(k.kart);
    await must("kilit", o.api.put("/api/admin/period-lock", { lockedUntil: "2026-10-31", force: true }));
    expectStatus(await o.api.post(`${W}/invoices/${k.r.id}/edit`, { ...govde(await o.oku(k.r.id)), note: "açıklama" }), 409, "invoice-locked", "kilitli iade");
    assert.deepEqual(await o.taksitler(k.kart), once);
    await integrityOk(o.api, "G7-5");
    await o.kapat();
  });

  it("[G7-6] kilit varken yazılmış iade ve arşivdeki faturaya iade: yalnız açıklama, sonra kilit kalkar — hiç düzeltilmemiş ikiziyle aynı", async () => {
    const SUBAT = { time: "2027-02-15T10:00:00+03:00", fixed: true };
    const o = await kur({ now: "2027-02-15T10:00:00+03:00" });
    const kisiler = [];
    for (const ad of ["Düzeltilen İade", "Düzeltilmeyen İade"]) {
      const c = await o.cari(ad);
      const f = await o.satis(c.id, "2026-12-01", 3, { payment: { rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } } });
      kisiler.push({ c, f, kart: o.sonKart(c.id) });
    }
    const { devirliKur } = await import("./fixtures/devir-d4a-yeni-yil.mjs");
    const devirli = await devirliKur({ server: o.server, api: o.api }, { K: "2026-12-31", now: SUBAT });
    acik.add(devirli.server);
    await must("kilit", o.api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
    const bekle = () => new Promise(resolve => setTimeout(resolve, 15));
    const KESIM = ["lockAwareReturn", "coverCuts", "coverCutItems", "ownCutItems", "keptCovers", "keptCoverItems", "keptCut", "keptSplits", "heldCutItems"];
    const kesim = (store, id) => Object.fromEntries(Object.entries(JSON.parse(store.get("SELECT payment_json AS j FROM invoices WHERE id = ?", id).j)).filter(([key]) => KESIM.includes(key)));
    const kalanlar = async (api, plan) => (await must("kart", api.get(`${W}/plans/${plan}`))).items.map(item => `${item.dueDate} ${item.amount} (${item.remaining})`);
    for (const [ad, api, store, asil] of [["kilitli", o.api, o.store, f => f.id], ["devirli", devirli.api, devirli.store, f => `arsiv:2026:${f.id}`]]) {
      const iadeler = [];
      for (const { f, kart } of kisiler) {
        const yaz = async date => (await must(`${ad} iade`, api.post(`${W}/invoices`, { kind: "sale_return", originalId: asil(f), issueDate: date, lines: [{ originLineId: f.lines[0].id, qty: 1 }], payment: {}, force: true, cashForce: true }))).id;
        iadeler.push(await yaz("2027-01-10"));
        await bekle();
        await must(`${ad} tahsilat`, api.post(`${W}/plans/${kart}/entries`, { kind: "in", amount: "300", method: "cash", date: "2027-02-10", cashForce: true }));
        await bekle();
      }
      const once = kesim(store, iadeler[0]);
      assert.ok(Object.keys(once).length > 0, `${ad}: kesim kaydı var`);
      const doc = await must("oku", api.get(`${W}/invoices/${iadeler[0]}`));
      await must(`${ad} düzelt`, api.post(`${W}/invoices/${iadeler[0]}/edit`, { ...govde(doc), originalId: doc.originalId, payment: { cash: [], cheques: [], endorse: [], rest: "open" }, note: "açıklama" }));
      assert.deepEqual(kesim(store, iadeler[0]), once, `${ad}: kesim kaydı aynen`);
      assert.deepEqual(await kalanlar(api, kisiler[0].kart), await kalanlar(api, kisiler[1].kart), `${ad}: taksitler ikiziyle aynı`);
      if (ad === "kilitli") {
        await must("kilit kalkar", api.put("/api/admin/period-lock", { lockedUntil: "", force: true }));
        assert.deepEqual(await o.taksitler(kisiler[0].kart), await o.taksitler(kisiler[1].kart), "kilit kalkınca ikiziyle aynı");
      }
      await integrityOk(api, `G7-6 ${ad}`);
    }
    acik.delete(devirli.server);
    await devirli.server.close();
    await o.kapat();
  });
});

describe("G8 banka özetinin Giriş / Çıkış / Transfer sütunları", () => {
  /** Bir POS'lu Ziraat hesabı ve müşteri; `gun` ofisin günü. */
  async function posOfisi(gun, posEk = {}) {
    const o = await ofis({ now: `${gun}T10:00:00+03:00` });
    o.hesap = await banka(o.api, "Ziraat Bankası", "2026-08-01", { usePos: true });
    o.pos = (await must("POS", o.api.post(`${BANK}/pos`, ziraatPos(o.hesap.id, { validFrom: "2026-08-01", rates: [{ installments: 1, rate: "3,4" }, { installments: 3, rate: "3,5" }], ...posEk })))).pos;
    o.musteri = await o.cari("Kartlı Müşteri");
    o.tahsil = (amount, date, ek = {}) => o.hareket(o.musteri.id, { kind: "in", amount: String(amount), method: "card", posId: o.pos.id, date, ...ek });
    o.akis = async () => {
      await must("Şimdi Aktar", o.api.post(`${BANK}/settle`, {}));
      const { flows } = await must("özet", o.api.get(`${BANK}/summary`));
      const satir = f => [f.inMinor, f.outMinor, f.transferInMinor, f.transferOutMinor].map(value => value / 100);
      return { bugun: satir(flows.today), ay: satir(flows.month) };
    };
    return o;
  }
  it("[G8-1, G8-2] POS geçişi net transferdir; bankalar arası ücret Çıkış kalır", async () => {
    const o = await posOfisi(GUN);
    await o.tahsil(1840, GUN);
    o.gun("2026-12-10");
    assert.deepEqual((await o.akis()).bugun, [0, 0, 1777.44, 0], "G8-1");
    const obur = await banka(o.api, "Garanti BBVA");
    await must("transfer", o.api.post(`${BANK}/transfers`, { accountId: o.hesap.id, toAccountId: obur.id, amount: "500", feeAmount: "12,60", feeTax: "none", date: "2026-12-10" }));
    assert.deepEqual((await o.akis()).bugun, [0, 12.6, 2277.44, 500], "G8-2");
    await integrityOk(o.api, "G8-2");
    await o.kapat();
  });
  it("[G8-4] geçişin ters kaydı aynı gün: Giriş ve Çıkış 0, iki transfer sütunu eşit", async () => {
    const o = await posOfisi(GUN);
    await o.tahsil(1840, GUN);
    o.gun("2026-12-10");
    await o.akis();
    const satir = o.store.get("SELECT id FROM account_entries WHERE account_id = ? AND kind = 'in'", o.musteri.id).id;
    await must("tahsilatı sil (geçiş ters kaydedilir)", o.api.del(`${W}/accounts/${o.musteri.id}/entries/${satir}`));
    assert.equal(o.store.get("SELECT COUNT(*) AS n FROM fin_events r JOIN fin_events f ON f.id = r.reversal_of WHERE f.type = 'pos_settlement'").n, 1, "geçişin ters kaydı var");
    assert.deepEqual((await o.akis()).bugun, [0, 0, 1777.44, 1777.44]);
    await o.kapat();
  });
  it("[G8-3] üç taksitli çekimin aynı aya düşen iki geçişi", async () => {
    const o = await posOfisi("2026-08-31");
    await o.tahsil(1200, "2026-08-31", { installments: 3 });
    o.gun("2026-11-30");
    // 31.08 satışının geçişleri 30.09, 02.11 (31.10 Cumartesi) ve 30.11.
    assert.deepEqual(await o.akis(), { bugun: [0, 0, 386, 0], ay: [0, 0, 772, 0] });
    await o.kapat();
  });
  it("[G8-5, değişmez] faiz 200 yazılıp 210 olarak düzeltilir", async () => {
    const o = await posOfisi(GUN);
    const faiz = await must("faiz", o.api.post(`${BANK}/vouchers`, { type: "interest_in", accountId: o.hesap.id, amount: "200", date: GUN }));
    await must("düzelt", o.api.post(`${BANK}/events/${faiz.id || faiz.event?.id}/correct`, { amount: "210" }));
    assert.deepEqual((await o.akis()).bugun, [410, 200, 0, 0]);
    await o.kapat();
  });
});

describe("G10 mahsup edilmiş fatura", () => {
  it("[G10-1] mahsup tutarının altına düşürülmez, carisi değişmez; üstünde kalan düzeltme kaydedilir", async () => {
    const o = await ofis();
    const c = await o.cari("Mahsuplu Müşteri", "customer");
    const obur = await o.cari("Öbür Müşteri");
    const f = await o.fatura(c.id, 400);
    const alis = await must("alış", o.api.post(`${W}/invoices`, { scenario: "expense_purchase", accountId: c.id, number: "MHS-1", issueDate: GUN, lines: [{ name: "Gider", qty: 1, unitPrice: 338.8, vatRate: 0, expenseCode: "other" }], payment: { rest: "open" } }));
    await must("mahsup", o.api.post(`${W}/invoices/${f.id}/offsets`, { counterType: "invoice", counterId: alis.id, amount: "338,80", date: GUN }));
    const duzelt = async (id, ek) => {
      const doc = await o.oku(id);
      const asil = govde(doc);
      return o.api.post(`${W}/invoices/${id}/edit`, { ...asil, force: true, ...ek(asil) });
    };
    const fiyat = unitPrice => asil => ({ lines: [{ ...asil.lines[0], unitPrice }] });
    const son = "Önce fatura kartındaki Bu Faturayı Kapatanlar'da mahsubu Kaldır ile kaldırın, sonra faturayı düzeltin.";
    let res = await duzelt(f.id, fiyat(300));
    assert.deepEqual([res.status, res.data.error], [409, `Bu faturanın 338,80 TL'si mahsup edilmiş; tutarı 300,00 TL'ye düşürülemez. ${son}`]);
    res = await duzelt(f.id, () => ({ accountId: obur.id }));
    assert.deepEqual([res.status, res.data.error], [409, `Bu faturanın 338,80 TL'si mahsup edilmiş; carisi değiştirilemez. ${son}`]);
    // Karşı belge (alış) tarafından da aynı.
    res = await duzelt(alis.id, asil => ({ lines: [{ ...asil.lines[0], unitPrice: 300, expenseCode: "other" }] }));
    assert.deepEqual([res.status, res.data.error], [409, `Bu faturanın 338,80 TL'si mahsup edilmiş; tutarı 300,00 TL'ye düşürülemez. ${son}`]);
    assert.equal((await o.oku(f.id)).tryPayable, 400, "hiçbir şey yazılmadı");
    // Sınır ve üstü.
    for (const tutar of [338.8, 350]) {
      res = await duzelt(f.id, fiyat(tutar));
      assert.equal(res.status, 200, JSON.stringify(res.data).slice(0, 300));
      assert.equal(res.data.tryPayable, tutar);
    }
    await integrityOk(o.api, "G10-1");
    await o.kapat();
  });
  it("[G10-2] birim fiyat 0,0745: stok listesinin Excel'i ve PDF'i, faturanın Excel'i ve stok kartının PDF'inde Stok › Giriş satırı dört hane; tutarlar iki hane", async () => {
    const o = await ofis();
    const t = await o.cari("Vidacı", "supplier");
    const vida = await o.urun("Vida", 0, 0);
    await o.alis(t.id, "VD-1", [{ itemId: vida.id, name: "Vida", qty: 4000, unitPrice: 0.0745, vatRate: 0 }]);
    assert.equal(o.kart(vida.id), 0.0745);
    await must("giriş", o.api.post(`${W}/stock/${vida.id}/moves`, { kind: "in", qty: "1000", unitPrice: "0,0745", pay: "none", date: GUN, note: "elden" }));
    const ham = async url => {
      const res = await o.api.client.raw("GET", url);
      assert.equal(res.status, 200, url);
      return res.buffer;
    };
    const [basliklar, satir] = xlsxSheets(await ham(`${W}/stock/export.xlsx`)).Stok;
    assert.deepEqual([satir[basliklar.indexOf("Birim Fiyat")], satir[basliklar.indexOf("Değer")]], [0.0745, 372.5]);
    const liste = pdfText(await ham(`${W}/stock/liste.pdf`)).split("\n");
    assert.ok(liste.includes("0,0745 TL") && liste.includes("372,50 TL"), liste.join("|").slice(0, 900));
    const kalemler = xlsxSheets(await ham(`${W}/invoices/export.xlsx`)).Kalemler;
    assert.deepEqual(["Birim Fiyat", "Toplam"].map(ad => kalemler[1][kalemler[0].indexOf(ad)]), [0.0745, 298]);
    const pdf = pdfText(await ham(`${W}/stock/${vida.id}/hareketler.pdf`)).split("\n");
    assert.ok(pdf.includes("0,0745 TL"), pdf.join("|").slice(0, 900));
    assert.ok(pdf.includes("74,50 TL") && pdf.includes("298,00 TL"), `tutarlar iki hane: ${pdf.join("|").slice(0, 900)}`);
    await o.kapat();
  });
});

describe("G3 taksitli faturanın tutarı düzeltilince", () => {
  /** Taksitli satış (tek hizmet kalemi): ilk vade 12.12.2026, aylık. */
  async function kur() {
    const o = await ofis();
    const oku = id => ({ ...o.store.get("SELECT id, ref_no AS no, name, note, phone, group_id AS grup, registered_on AS gun, total FROM plans WHERE id = ?", id) });
    const satirlar = async id => (await must("kart", o.api.get(`${W}/plans/${id}`))).items;
    const taksitler = async id => (await satirlar(id)).map(item => `${item.dueDate} ${item.amount}${item.note ? ` ${item.note}` : ""}`);
    const satis = async (cari, tutar, count, ek = {}) => {
      const f = await o.fatura(cari.id, tutar, { payment: { rest: "installments", installments: { count, firstDue: "2026-12-12", everyMonths: 1 } }, ...ek });
      return { cari, f, kart: f.planId || f.plan.id };
    };
    const taksit = async (kart, sira, ek) => must(`taksit ${sira}`, o.api.put(`${W}/plans/${kart}/items/${(await satirlar(kart))[sira - 1].id}`, ek));
    const duzelt = async (x, tutar, ek = {}) => {
      const doc = await o.oku(x.f.id);
      const asil = govde(doc);
      const res = await o.api.post(`${W}/invoices/${x.f.id}/edit`, { ...asil, lines: [{ ...asil.lines[0], unitPrice: tutar }], payment: { ...asil.payment, installments: { count: (await satirlar(x.kart)).length, firstDue: "2026-12-12", everyMonths: 1, ...(ek.plan || {}) } }, force: true, ...(ek.doc || {}) });
      if (res.status === 200) x.kart = res.data.planId || res.data.plan.id;
      return res;
    };
    return Object.assign(o, { kartOku: oku, taksitler, satis, taksit, duzelt });
  }
  const tamam = res => assert.equal(res.status, 200, JSON.stringify(res.data).slice(0, 400));

  it("[G3-1] kart yeniden kurulurken kart no, ad, not, telefon ve grup taşınır; programın yazdığı ad ve not yenilenir", async () => {
    const o = await kur();
    const c = await o.cari("Kefilli Müşteri");
    const x = await o.satis(c, 900, 3);
    const ikiz = await o.satis(c, 900, 3);
    const grup = await must("grup", o.api.post(`${W}/plans/groups`, { name: "Mahalle" }));
    const eski = o.kartOku(x.kart);
    await must("kart bilgisi", o.api.put(`${W}/plans/${x.kart}`, { name: "Ali'nin Kartı", note: "kefil: Ali", phone: "0532 111 22 33", groupId: grup.id || grup.groups?.at(-1)?.id }));
    const once = o.kartOku(x.kart);
    assert.ok(once.grup && once.note === "kefil: Ali", JSON.stringify(once));
    tamam(await o.duzelt(x, 960));
    const sonra = o.kartOku(x.kart);
    assert.notEqual(sonra.id, eski.id, "elle dokunulmamış taksitlerde yeni plan (bugünkü yol)");
    assert.deepEqual(await o.taksitler(x.kart), ["2026-12-12 320", "2027-01-12 320", "2027-02-12 320"]);
    assert.deepEqual({ ...sonra, id: "", total: 0 }, { ...once, id: "", total: 0 });
    const ikizOnce = o.kartOku(ikiz.kart);
    tamam(await o.duzelt(ikiz, 960));
    const ikizSonra = o.kartOku(ikiz.kart);
    assert.deepEqual([ikizSonra.no, ikizSonra.name, ikizSonra.note], [ikizOnce.no, "Kefilli Müşteri", ikizOnce.note]);
    await integrityOk(o.api, "G3-1");
    await o.kapat();
  });
  it("[G3-2] elle verilen vade ve açıklama durur; fark son taksite (960, 840, 500)", async () => {
    const o = await kur();
    for (const [tutar, beklenen] of [
      [960, ["2026-12-12 300", "2027-01-25 300 söz verdi", "2027-02-12 360"]],
      [840, ["2026-12-12 300", "2027-01-25 300 söz verdi", "2027-02-12 240"]],
      [500, ["2026-12-12 300", "2027-01-25 200 söz verdi"]],
    ]) {
      const x = await o.satis(await o.cari(`Sözlü ${tutar}`), 900, 3);
      await must("not", o.api.put(`${W}/plans/${x.kart}`, { note: "kefil: Ali" }));
      await o.taksit(x.kart, 2, { dueDate: "2027-01-25", note: "söz verdi" });
      const once = o.kartOku(x.kart);
      tamam(await o.duzelt(x, tutar));
      assert.deepEqual(await o.taksitler(x.kart), beklenen, String(tutar));
      assert.deepEqual(o.kartOku(x.kart), { ...once, total: tutar }, "aynı kart");
      const oku = await o.oku(x.f.id);
      assert.deepEqual([oku.tryPayable, oku.planId || oku.plan?.id], [tutar, x.kart]);
      if (tutar !== 500) continue;
      // Taksidi azalmış kart yeniden düzeltilir; form kayıtlı sayıyı (3) gönderir.
      tamam(await o.duzelt(x, 600, { plan: { count: 3 } }));
      assert.deepEqual(await o.taksitler(x.kart), ["2026-12-12 300", "2027-01-25 300 söz verdi"], "500 → 600");
    }
    await integrityOk(o.api, "G3-2");
    await o.kapat();
  });
  // S-255-20 = A (KULLANICI, 24.12.2026): "Üç taksit eski vadesi ve notuyla geri gelsin." Hangi yanlış kod geçerdi? Yalnız son kesimi geri veren: iki adımlı küçültmede kırmızı; silineni sona
  // yığan: 700'de; kaydı kart yeniden bölününce de kullanan: "bölündü"de; kaydı dokunmadan kaydedince unutan: "dokunmadan"da.
  it("[G3-6] tutar küçültülünce kesilen taksitler, geri büyütülünce eski vadesi ve notuyla döner; artanı son taksite yazılır", async () => {
    const o = await kur();
    const tam = ["2026-12-12 300", "2027-01-25 300 söz verdi", "2027-02-12 300"];
    const bol = async x => {
      const [ilk] = await must("kart", o.api.get(`${W}/plans/${x.kart}`)).then(kart => kart.items);
      await must("tutar", o.api.put(`${W}/plans/${x.kart}/items/${ilk.id}`, { amount: "100" }));
      await must("ikinci taksit", o.api.post(`${W}/plans/${x.kart}/items`, { dueDate: "2026-12-20", amount: "150", note: "yeni söz" }));
    };
    const vade = async x => o.taksit(x.kart, 1, { dueDate: "2026-12-15" });
    for (const [ad, adimlar, beklenen] of [
      ["sorudaki", [250, 900], tam],
      ["iki adımda", [500, 250, 900], tam],
      ["dokunmadan", [250, 250, 900], tam],
      ["yarısına", [250, 700], ["2026-12-12 300", "2027-01-25 300 söz verdi", "2027-02-12 100"]],
      ["parça parça", [250, 400, 700, 900], tam],
      ["fazlasına", [250, 1000], ["2026-12-12 300", "2027-01-25 300 söz verdi", "2027-02-12 400"]],
      ["yeniden küçük", [250, 900, 450, 900], tam],
      ["vadesi elle", [250, vade, 900], ["2026-12-15 300", "2027-01-25 300 söz verdi", "2027-02-12 300"]],
      ["bölündü", [250, bol, 900], ["2026-12-12 100", "2026-12-20 800 yeni söz"]],
    ]) {
      const x = await o.satis(await o.cari(`Dönen ${ad}`), 900, 3);
      await o.taksit(x.kart, 2, { dueDate: "2027-01-25", note: "söz verdi" });
      const { kart } = x;
      for (const adim of adimlar) typeof adim === "function" ? await adim(x) : tamam(await o.duzelt(x, adim, { plan: { count: 3 } }));
      assert.deepEqual(await o.taksitler(x.kart), beklenen, ad);
      assert.equal(x.kart, kart, `${ad}: aynı kart`);
      const oku = await o.oku(x.f.id);
      assert.equal(o.kartOku(x.kart).total, oku.tryPayable, `${ad}: kart = fatura`);
    }
    await integrityOk(o.api, "G3-6");
    await o.kapat();
  });
  it("[G3-3] kuruşlu plan: tutarı da elle değiştirilmiş taksitler", async () => {
    const o = await kur();
    for (const [tutar, son] of [[693, 231.92], [654.5, 193.42]]) {
      const x = await o.satis(await o.cari(`Maaşlı ${tutar}`), 681.45, 4);
      await o.taksit(x.kart, 2, { dueDate: "2027-01-03", amount: "120,36", note: "maaş gününde" });
      await o.taksit(x.kart, 4, { amount: "220,37" });
      tamam(await o.duzelt(x, tutar));
      assert.deepEqual(await o.taksitler(x.kart), ["2026-12-12 170.36", "2027-01-03 120.36 maaş gününde", "2027-02-12 170.36", `2027-03-12 ${son}`]);
    }
    await integrityOk(o.api, "G3-3");
    await o.kapat();
  });
  it("[G3-4, değişmez] dokunulmamış kart, yalnız not, tahsilat, sayı ve cari değişimi (2.5.4 ile aynı)", async () => {
    const o = await kur();
    for (const tutar of [960, 600]) {
      const x = await o.satis(await o.cari(`Eşit ${tutar}`), 900, 3);
      tamam(await o.duzelt(x, tutar));
      assert.deepEqual(await o.taksitler(x.kart), ["2026-12-12", "2027-01-12", "2027-02-12"].map(gun => `${gun} ${tutar / 3}`));
    }
    const x = await o.satis(await o.cari("Yalnız Not"), 900, 3);
    await o.taksit(x.kart, 2, { dueDate: "2027-01-25", note: "söz verdi" });
    const once = [o.kartOku(x.kart), await o.taksitler(x.kart)];
    tamam(await o.duzelt(x, 900, { doc: { note: "yeni not" } }));
    assert.deepEqual([o.kartOku(x.kart), await o.taksitler(x.kart)], once, "yalnız not: kart aynen");
    tamam(await o.duzelt(x, 960, { plan: { count: 2 } }));
    assert.deepEqual(await o.taksitler(x.kart), ["2026-12-12 480", "2027-01-12 480"], "sayı değişti: yeni plan");
    const y = await o.satis(await o.cari("Cari Değişecek"), 900, 3);
    await must("not", o.api.put(`${W}/plans/${y.kart}`, { note: "kefil: Ali", phone: "0532 111 22 33" }));
    await o.taksit(y.kart, 2, { dueDate: "2027-01-25", note: "söz verdi" });
    const yeni = await o.cari("Yeni Cari");
    tamam(await o.duzelt(y, 960, { doc: { accountId: yeni.id } }));
    assert.deepEqual(await o.taksitler(y.kart), ["2026-12-12 320", "2027-01-12 320", "2027-02-12 320"], "cari değişti: yeni plan");
    const tasinan = o.kartOku(y.kart);
    assert.deepEqual([tasinan.name, tasinan.phone, tasinan.note.includes("kefil")], ["Yeni Cari", "", false], "eski carinin bilgisi taşınmaz");
    const z = await o.satis(await o.cari("Tahsilatlı"), 900, 3);
    await o.taksit(z.kart, 2, { dueDate: "2027-01-25", note: "söz verdi" });
    await must("tahsilat", o.api.post(`${W}/plans/${z.kart}/entries`, { kind: "in", amount: "100", method: "cash", date: GUN }));
    assert.equal((await o.duzelt(z, 960)).status, 409);
    await integrityOk(o.api, "G3-4");
    await o.kapat();
  });
  const hazir = async () => {
    const o = await kur();
    const x = await o.satis(await o.cari("Tarihli"), 900, 3);
    await o.taksit(x.kart, 2, { dueDate: "2027-01-25", note: "söz verdi" });
    return { o, x };
  };
  it("[G3-5] tutar ve tarih birlikte değişir", async () => {
    const { o, x } = await hazir();
    const kart = x.kart;
    tamam(await o.duzelt(x, 960, { doc: { issueDate: "2026-12-05" } }));
    assert.deepEqual([x.kart, o.kartOku(kart).gun, await o.taksitler(kart)], [kart, "2026-12-05", ["2026-12-12 300", "2027-01-25 300 söz verdi", "2027-02-12 360"]]);
    await integrityOk(o.api, "G3-5");
    await o.kapat();
  });
  it("[G3-5, değişmez] tarih ilk vadeyi ya da elle verilen bir vadeyi geçer: bugünkü yol (2.5.4 ile aynı)", async () => {
    const iki = await hazir();
    iki.o.gun("2026-12-16");
    const once = await iki.o.taksitler(iki.x.kart);
    expectStatus(await iki.o.duzelt(iki.x, 960, { doc: { issueDate: "2026-12-15" } }), 400, "due-before-start", "ilk vade 12.12");
    assert.deepEqual(await iki.o.taksitler(iki.x.kart), once, "kart aynen");
    await iki.o.taksit(iki.x.kart, 1, { dueDate: "2026-12-09" });
    const res = await iki.o.duzelt(iki.x, 960, { doc: { issueDate: "2026-12-10" } });
    tamam(res);
    assert.deepEqual(await iki.o.taksitler(iki.x.kart), ["2026-12-12 320", "2027-01-12 320", "2027-02-12 320"], "elle 09.12 verilmiş taksit 10.12'den önce: yeni plan");
    await integrityOk(iki.o.api, "G3-5b");
    await iki.o.kapat();
  });
});
