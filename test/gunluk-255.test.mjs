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
