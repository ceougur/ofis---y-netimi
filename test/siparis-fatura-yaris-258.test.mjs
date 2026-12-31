// 2.5.8 Siparişten fatura, aynı anda: iki kişi, çift tıklama, kopan bağlantı (docs/devir/2.5.8-TEKLIF-PLANI.md kural 4). Hiçbir an faturalanan miktar, onaylı fazla dışında siparişi aşmaz.
// "NASIL BOZULUR?": 1) iki kişi aynı kalanı aynı anda faturalar, mal iki kez satılır; 2) Kaydet'e iki kez basılır; 3) yanıt gelmeden bağlantı kopar, kullanıcı yeniden kaydeder; 4) iki kişi aynı taslağı kaydeder;
// 5) biri faturalarken öbürü siparişi kapatır ya da miktarını düşürür; 6) reddedilen fatura stok, borç ya da numara bırakır.
// ESKİ KODDA (14c952281) KIRMIZI: ikisi de yazılır, sipariş kalanı 10'da kalır. DERS 59: kalanı işlemden ÖNCE okuyan kod 1. ve 4. sınamada iki faturayı da yazar; toplama değil satıra bakmayan 6 + 6'yı geçirir.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { duzenleGovdesi, faturaGovdesi } from "./fixtures/siparis-fatura-258.mjs";
import { T, W, bekle, hata, kur } from "./fixtures/teklif-258.mjs";
import { loginAdmin } from "./helpers.mjs";

let k;
let iki;
let sira = 0;
before(async () => {
  k = await kur();
  iki = await loginAdmin(k.server);
});
after(() => k?.server.close());
const kalan = async id => bekle(await k.admin.get(`${T}/${id}`)).lines.map(line => [line.invoiced, line.draft, line.remaining, line.over]);
const siparisAc = async () => k.siparis((await k.cari(`Yarış ${(sira += 1)} Ltd`)).id);
const govde = (siparis, qty, extra) => faturaGovdesi(siparis, [qty], extra);
const izler = accountId => [
  k.store.get("SELECT COUNT(*) AS n FROM invoices WHERE account_id = ? AND status = 'issued'", accountId).n,
  k.store.get("SELECT COUNT(*) AS n FROM account_entries WHERE account_id = ?", accountId).n,
];
const ayir = yanitlar => [yanitlar.filter(y => y.status === 200), yanitlar.filter(y => y.status !== 200)];

describe("aynı kalan aynı anda", () => {
  for (const tur of [1, 2, 3]) {
    it(`iki kişi 10'luk siparişin bütününü faturalar (${tur}): biri yazılır, öbürüne kalan söylenir`, async () => {
      const siparis = await siparisAc();
      const [yazilan, red] = ayir(await Promise.all([k.admin.post(`${W}/invoices`, govde(siparis, 10)), iki.post(`${W}/invoices`, govde(siparis, 10))]));
      assert.deepEqual([yazilan.length, red.length], [1, 1]);
      hata(red[0], 409, "order-exceeds", /kalan 0 Adet, siz 10 yazdınız/);
      assert.deepEqual([await kalan(siparis.id), izler(siparis.accountId)], [[[10, 0, 0, 0]], [1, 1]]);
    });
  }
  it("6 + 6: toplam siparişi aşar, ikincisi durur; kalan 4", async () => {
    const siparis = await siparisAc();
    const [yazilan, red] = ayir(await Promise.all([k.admin.post(`${W}/invoices`, govde(siparis, 6)), iki.post(`${W}/invoices`, govde(siparis, 6))]));
    assert.equal(yazilan.length, 1);
    hata(red[0], 409, "order-exceeds", /kalan 4 Adet, siz 6 yazdınız/);
    assert.deepEqual([await kalan(siparis.id), izler(siparis.accountId)], [[[6, 0, 4, 0]], [1, 1]]);
  });
  it("reddedilen fatura numara harcamaz: sıradaki fatura bir sonraki numarayı alır", async () => {
    const siparis = await siparisAc();
    const [yazilan] = ayir(await Promise.all([k.admin.post(`${W}/invoices`, govde(siparis, 10)), iki.post(`${W}/invoices`, govde(siparis, 10))]));
    const sonraki = bekle(await k.admin.post(`${W}/invoices`, govde(await siparisAc(), 1)));
    const no = value => Number(String(value).slice(-9));
    assert.equal(no(sonraki.number), no(bekle(yazilan[0]).number) + 1);
  });
  it("çift tıklama: aynı pencere aynı gövdeyi üç kez gönderir, bir fatura yazılır", async () => {
    const siparis = await siparisAc();
    const [yazilan, red] = ayir(await Promise.all([1, 2, 3].map(() => k.admin.post(`${W}/invoices`, govde(siparis, 10)))));
    assert.deepEqual([yazilan.length, red.length, izler(siparis.accountId)], [1, 2, [1, 1]]);
    // Formun gönderdiği istek kimliğiyle: hepsi aynı belgeyi görür, soru çıkmaz.
    const kimlikli = await siparisAc();
    const yanitlar = await Promise.all([1, 2, 3].map(() => k.admin.post(`${W}/invoices`, govde(kimlikli, 10), { "x-hof-request": "yaris-cift-tiklama-1" })));
    assert.deepEqual([new Set(yanitlar.map(y => bekle(y).id)).size, izler(kimlikli.accountId), await kalan(kimlikli.id)], [1, [1, 1], [[10, 0, 0, 0]]]);
  });
  it("kopan bağlantı: yanıtı gelmeyen kayıttan sonra yeniden Kaydet ikinci fatura yazmaz", async () => {
    const siparis = await siparisAc();
    // Yanıt kullanıcıya ulaşmadı: istek sunucuda tamamlandı, form yeniden gönderildi.
    await k.admin.post(`${W}/invoices`, govde(siparis, 10));
    hata(await k.admin.post(`${W}/invoices`, govde(siparis, 10)), 409, "order-exceeds");
    assert.deepEqual([await kalan(siparis.id), izler(siparis.accountId)], [[[10, 0, 0, 0]], [1, 1]]);
  });
  it("aynı siparişin iki taslağı aynı anda kaydedilir: ikincisi durur, taslak olarak kalır", async () => {
    const siparis = await siparisAc();
    const taslak = [];
    for (let i = 0; i < 2; i += 1) taslak.push(bekle(await k.admin.post(`${W}/invoices`, govde(siparis, 10, { status: "draft", orderForce: true }))));
    assert.deepEqual(await kalan(siparis.id), [[0, 20, 10, 0]]);
    const [yazilan, red] = ayir(await Promise.all([k.admin.post(`${W}/invoices/${taslak[0].id}/issue`, {}), iki.post(`${W}/invoices/${taslak[1].id}/issue`, {})]));
    assert.equal(yazilan.length, 1);
    hata(red[0], 409, "order-exceeds");
    assert.deepEqual([await kalan(siparis.id), izler(siparis.accountId)], [[[10, 10, 0, 0]], [1, 1]]);
  });
  it("aynı anda iki faturanın miktarı büyütülür: 5 + 3 → 7 + 3 ile 5 + 5 birlikte geçmez", async () => {
    const siparis = await siparisAc();
    const belgeler = [bekle(await k.admin.post(`${W}/invoices`, govde(siparis, 5))), bekle(await k.admin.post(`${W}/invoices`, govde(siparis, 3)))];
    const buyut = async (api, f, qty) => {
      const body = duzenleGovdesi(bekle(await k.admin.get(`${W}/invoices/${f.id}`)));
      return () => api.post(`${W}/invoices/${f.id}/edit`, { ...body, lines: [{ ...body.lines[0], qty }] });
    };
    const isler = [await buyut(k.admin, belgeler[0], 7), await buyut(iki, belgeler[1], 5)];
    const [yazilan, red] = ayir(await Promise.all(isler.map(is => is())));
    assert.equal(yazilan.length, 1);
    hata(red[0], 409, "order-exceeds");
    const [[faturalanan, , sonra, fazla]] = await kalan(siparis.id);
    assert.deepEqual([faturalanan + sonra, sonra, fazla], [10, 0, 0]);
  });
});

describe("biri faturalarken sipariş değişir", () => {
  it("sipariş aynı anda kapatılır: kapanmış siparişe fatura yazılmaz ya da fatura önce yazılmıştır", async () => {
    for (let i = 0; i < 4; i += 1) {
      const siparis = await siparisAc();
      const istek = [() => k.admin.post(`${W}/invoices`, govde(siparis, 4)), () => iki.post(`${T}/${siparis.id}/close`, { updatedAt: siparis.updatedAt })];
      const yanitlar = await Promise.all((i % 2 ? istek.reverse() : istek).map(is => is()));
      const fatura = yanitlar[i % 2 ? 1 : 0];
      const kapat = yanitlar[i % 2 ? 0 : 1];
      bekle(kapat);
      if (fatura.status !== 200) hata(fatura, 409, "order-closed");
      assert.deepEqual([(await kalan(siparis.id))[0][0], izler(siparis.accountId)[0]], fatura.status === 200 ? [4, 1] : [0, 0]);
    }
  });
  it("siparişin miktarı aynı anda 10'dan 5'e düşürülür: 8'lik fatura ile birlikte geçmez", async () => {
    for (let i = 0; i < 4; i += 1) {
      const siparis = await siparisAc();
      const line = siparis.lines[0];
      const duzelt = () => iki.put(`${T}/${siparis.id}`, { kind: "order", accountId: siparis.accountId, issueDate: siparis.issueDate, updatedAt: siparis.updatedAt, lines: [{ id: line.id, name: line.name, unit: line.unit, qty: 5, unitPrice: line.unitPrice, vatRate: line.vatRate }] });
      const istek = [() => k.admin.post(`${W}/invoices`, govde(siparis, 8)), duzelt];
      const [yazilan] = ayir(await Promise.all((i % 2 ? istek.reverse() : istek).map(is => is())));
      assert.equal(yazilan.length, 1);
      const [[faturalanan, , , fazla]] = await kalan(siparis.id);
      assert.deepEqual([[0, 8].includes(faturalanan), fazla], [true, 0]);
    }
  });
});
