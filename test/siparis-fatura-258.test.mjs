// 2.5.8 Siparişten fatura: bağ, kalan, fazla sorusu, geri alınan işler (docs/devir/2.5.8-TEKLIF-PLANI.md kural 3–8, 14–16; T2-teklif-kahin-girdi.md N5–N11, N25). Beklenen sayılar elle yazıldı.
// "NASIL BOZULUR?": 1) Faturayı Düzenle, taslağı kaydetme ya da Seçilenleri Kaydet bağı düşürür, aynı mal ikinci kez faturalanır; 2) Kopyala / Tekrarla bağı taşır, mal iki kez sayılır; 3) iptal edilip yeniden
// kesilen fatura siparişten düşmez; 4) taslak kalanı düşürür; 5) eksi stok onayı sipariş fazlasını da geçirir; 6) onaylı fazla, not düzeltirken yeniden sorulur; 7) ürünü değişen satır eski ürünü teslim edilmiş gösterir;
// 8) iade siparişi yeniden açar; 9) silinen fatura geri yüklenince sipariş aşılır; 10) kapatılmış ya da silinmiş siparişe fatura yazılır; 11) faturanın carisi değişir; 12) arşiv açılamayınca "hepsi kaldı" denir;
// 13) siparişi olmayan faturanın yanıtı değişir.
// ESKİ KODDA (14c952281) KIRMIZI: fatura kaleminde sipariş satırı atılır, kalan hiç düşmez.
// DERS 59 — HANGİ YANLIŞ KOD GEÇERDİ? Taslağı sayan: 10'luk siparişte 3 taslak → Kalan 10 (7 değil). Yalnız belgeye bakan (satıra değil): iki satırlı siparişte satırların kalanı ayrı ayrı 6 ve 3 beklenir.
import assert from "node:assert/strict";
import { renameSync } from "node:fs";
import { after, before, describe, it } from "node:test";
import { archiveFileOf } from "../server/lib/devir/archives.mjs";
import { yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { YEAR, basicScenario, boot, restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { dataDirOf } from "./fixtures/devir-d4c1-ortak.mjs";
import { T, W, bekle, hata, kur } from "./fixtures/teklif-258.mjs";
import { loginAdmin, startTestServer } from "./helpers.mjs";
import { duzenleGovdesi, faturaGovdesi, satirBagla } from "./fixtures/siparis-fatura-258.mjs";

let k;
before(async () => {
  k = await kur();
});
after(() => k?.server.close());
const oku = async id => bekle(await k.admin.get(`${T}/${id}`));
const faturaOku = async id => bekle(await k.admin.get(`${W}/invoices/${id}`));
const kalan = async id => (await oku(id)).lines.map(line => [line.invoiced, line.draft, line.remaining, line.over]);
const siparisAc = async (ad, lines, extra = {}) => {
  const cari = await k.cari(ad);
  const siparis = await k.siparis(cari.id, { ...(lines ? { lines } : {}), ...extra });
  return { cari, siparis };
};
const kes = async (siparis, miktarlar, extra = {}) => k.admin.post(`${W}/invoices`, faturaGovdesi(siparis, miktarlar, extra));
const copte = async (tur, id) => {
  const data = bekle(await k.admin.get("/api/admin/trash"));
  return (Array.isArray(data) ? data : data.items).find(item => item.kind === tur && (item.id.endsWith(id) || item.ref === id));
};
const geriYukle = (id, extra = {}) => k.admin.post("/api/admin/trash/restore", { id, ...extra });

describe("bağ ve kalan", () => {
  it("parça parça: 10'luk siparişten 4 + 6; iptal ve silme kalanı açar, iade ve iptali açmaz", async () => {
    const { siparis } = await siparisAc("Parça Ltd");
    const bir = bekle(await kes(siparis, [4]));
    assert.deepEqual([bir.order, bir.lines[0].orderLineId], [{ id: siparis.id, number: siparis.number, issueDate: "2027-01-10", deleted: false }, siparis.lines[0].id]);
    assert.deepEqual(await kalan(siparis.id), [[4, 0, 6, 0]]);
    const iki = bekle(await kes(siparis, [6]));
    assert.equal((await oku(siparis.id)).state, "done");
    // İade siparişi yeniden açmaz (kural 5).
    const iade = bekle(await k.admin.post(`${W}/invoices`, { kind: "sale_return", profile: "KAGIT", originalId: iki.id, issueDate: "2027-01-10", status: "issued", lines: [{ originLineId: iki.lines[0].id, qty: 2 }], payment: { cash: [] } }));
    assert.deepEqual(await kalan(siparis.id), [[10, 0, 0, 0]]);
    bekle(await k.admin.post(`${W}/invoices/${iade.id}/cancel`, { reason: "yanlış" }));
    assert.deepEqual(await kalan(siparis.id), [[10, 0, 0, 0]]);
    bekle(await k.admin.post(`${W}/invoices/${iki.id}/cancel`, { reason: "vazgeçildi" }));
    assert.deepEqual(await kalan(siparis.id), [[4, 0, 6, 0]]);
    bekle(await k.admin.del(`${W}/invoices/${bir.id}`));
    assert.deepEqual([await kalan(siparis.id), (await oku(siparis.id)).state], [[[0, 0, 10, 0]], "open"]);
  });
  it("iki satırlı siparişte satırların kalanı ayrıdır; satırı çıkarılan faturada o satır yeniden açılır, eklenen satır siparişi etkilemez", async () => {
    const { siparis } = await siparisAc("Satır Ltd", [{ name: "Masa", qty: 6, unit: "Adet", unitPrice: 100, vatRate: 20 }, { name: "Raf", qty: 3, unit: "Adet", unitPrice: 50, vatRate: 20 }]);
    const f = bekle(await kes(siparis, [2, 3]));
    assert.deepEqual(await kalan(siparis.id), [[2, 0, 4, 0], [3, 0, 0, 0]]);
    const govde = duzenleGovdesi(await faturaOku(f.id));
    const sonra = bekle(await k.admin.post(`${W}/invoices/${f.id}/edit`, { ...govde, lines: [govde.lines[0], { name: "Nakliye", qty: 5, unit: "Sefer", unitPrice: 10, vatRate: 20 }] }));
    assert.deepEqual([await kalan(siparis.id), sonra.lines.map(line => line.orderLineId)], [[[2, 0, 4, 0], [0, 0, 3, 0]], [siparis.lines[0].id, undefined]]);
  });
  it("dokunmadan kaydet: Düzenle ve taslak bağı taşır; yeniden kaydedilen fatura kendini fazla saymaz", async () => {
    const { siparis } = await siparisAc("Dokunmadan Ltd");
    const f = bekle(await kes(siparis, [10]));
    for (let i = 0; i < 2; i += 1) {
      const sonra = bekle(await k.admin.post(`${W}/invoices/${f.id}/edit`, duzenleGovdesi(await faturaOku(f.id))));
      assert.equal(sonra.lines[0].orderLineId, siparis.lines[0].id);
      assert.deepEqual(await kalan(siparis.id), [[10, 0, 0, 0]]);
    }
  });
  it("taslak kalanı düşürmez, Taslakta yazar; düzenlenir, tek tek ve Seçilenleri Kaydet ile kaydedilir, bağ sürer", async () => {
    const { siparis } = await siparisAc("Taslak Ltd");
    const taslak = bekle(await kes(siparis, [3], { status: "draft" }));
    assert.deepEqual(await kalan(siparis.id), [[0, 3, 10, 0]]);
    assert.equal(hata(await k.admin.del(`${T}/${siparis.id}`), 409, "order-invoiced").message.includes("taslak faturası var"), true);
    const govde = duzenleGovdesi(await faturaOku(taslak.id));
    bekle(await k.admin.put(`${W}/invoices/${taslak.id}`, { ...govde, status: "draft", lines: [{ ...govde.lines[0], qty: 4 }] }));
    assert.deepEqual(await kalan(siparis.id), [[0, 4, 10, 0]]);
    bekle(await k.admin.post(`${W}/invoices/${taslak.id}/issue`, {}));
    assert.deepEqual(await kalan(siparis.id), [[4, 0, 6, 0]]);
    const toplu = bekle(await kes(siparis, [6], { status: "draft" }));
    const sonuc = bekle(await k.admin.post(`${W}/invoices/bulk-issue`, { ids: [toplu.id] }));
    assert.deepEqual([sonuc.issued, await kalan(siparis.id)], [1, [[10, 0, 0, 0]]]);
  });
  it("Tekrarla bağı taşımaz: her ayın taslağı siparişten sayılmaz", async () => {
    const own = await kur();
    try {
      const siparis = await own.siparis((await own.cari("Tekrar Ltd")).id);
      const f = bekle(await own.admin.post(`${W}/invoices`, faturaGovdesi(siparis, [4])));
      bekle(await own.admin.post(`${W}/invoices/${f.id}/repeat`, { everyMonths: 1 }));
      own.server.clock.set("2027-02-11T09:00:00");
      bekle(await own.admin.get(`${W}/invoices/meta`));
      const taslaklar = own.store.all("SELECT id FROM invoices WHERE status = 'draft'");
      assert.equal(taslaklar.length, 1);
      const doc = bekle(await own.admin.get(`${T}/${siparis.id}`));
      assert.deepEqual([bekle(await own.admin.get(`${W}/invoices/${taslaklar[0].id}`)).order, doc.lines[0].invoiced, doc.lines[0].draft], [undefined, 4, 0]);
    } finally {
      await own.server.close();
    }
  });
  it("iptal edilmiş siparişli faturanın kopyası bağı taşır; siparişi silinmiş, carisi ya da ürünü değişmişse taşımaz (A4, N11)", async () => {
    const urun = await k.urun("Kopya Ürünü", { openingQty: 50 });
    const { cari, siparis } = await siparisAc("Kopya Ltd", [{ itemId: urun.id, name: urun.name, qty: 5, unit: "Adet", unitPrice: 100, vatRate: 20 }]);
    const f = bekle(await kes(siparis, [5]));
    bekle(await k.admin.post(`${W}/invoices/${f.id}/cancel`, { reason: "yanlış" }));
    let kart = await faturaOku(f.id);
    assert.deepEqual([kart.order.number, kart.lines[0].orderLineId], [siparis.number, siparis.lines[0].id]);
    // Siparişteki ürün değişti: satırın karşılığı kalmadı.
    const oburu = await k.urun("Kopya Öbür", { openingQty: 50 });
    const doc = await oku(siparis.id);
    const degisti = bekle(await k.admin.put(`${T}/${siparis.id}`, { updatedAt: doc.updatedAt, lines: [{ id: doc.lines[0].id, itemId: oburu.id, name: oburu.name, qty: 5, unit: "Adet", unitPrice: 100, vatRate: 20 }] }));
    assert.equal((await faturaOku(f.id)).lines[0].orderLineId, undefined);
    const geri = bekle(await k.admin.put(`${T}/${siparis.id}`, { updatedAt: degisti.updatedAt, lines: [{ id: doc.lines[0].id, itemId: urun.id, name: urun.name, qty: 5, unit: "Adet", unitPrice: 100, vatRate: 20 }] }));
    assert.equal((await faturaOku(f.id)).lines[0].orderLineId, siparis.lines[0].id);
    const yeni = await k.cari("Kopya Başka Cari");
    const tasindi = bekle(await k.admin.put(`${T}/${siparis.id}`, { updatedAt: geri.updatedAt, accountId: yeni.id }));
    assert.equal((await faturaOku(f.id)).lines[0].orderLineId, undefined);
    bekle(await k.admin.put(`${T}/${siparis.id}`, { updatedAt: tasindi.updatedAt, accountId: cari.id }));
    bekle(await k.admin.del(`${T}/${siparis.id}`));
    kart = await faturaOku(f.id);
    assert.deepEqual([kart.lines[0].orderLineId, kart.order.deleted], [undefined, true]);
  });
  it("ürünü ya da birimi değişen satır kopar; stoksuz satıra ürün seçmek koparmaz (C8); ön hesap nedenini söyler", async () => {
    const masa = await k.urun("Kopan Masa", { openingQty: 50 });
    const sandalye = await k.urun("Kopan Sandalye", { openingQty: 50 });
    const { siparis } = await siparisAc("Kopan Ltd", [{ itemId: masa.id, name: masa.name, qty: 5, unit: "Adet", unitPrice: 100, vatRate: 20 }, { name: "Özel Ölçü", qty: 5, unit: "Adet", unitPrice: 10, vatRate: 20 }]);
    const govde = faturaGovdesi(siparis, [2, 2]);
    const hesap = async lines => bekle(await k.admin.post(`${W}/invoices/calc`, { ...govde, lines })).lines.map(line => line.orderBroken || [line.orderLeft, line.orderDraft]);
    assert.deepEqual(await hesap(govde.lines), [[5, 0], [5, 0]]);
    assert.deepEqual(await hesap([{ ...govde.lines[0], itemId: sandalye.id }, { ...govde.lines[1], itemId: sandalye.id }]), ["item", [5, 0]]);
    assert.deepEqual(await hesap([{ ...govde.lines[0], itemId: "" }, { ...govde.lines[1], unit: "Paket" }]), ["item", "unit"]);
    const f = bekle(await k.admin.post(`${W}/invoices`, { ...govde, lines: [{ ...govde.lines[0], itemId: sandalye.id, name: sandalye.name }, { ...govde.lines[1], itemId: sandalye.id }] }));
    assert.deepEqual([f.lines.map(line => line.orderLineId), await kalan(siparis.id)], [[undefined, siparis.lines[1].id], [[0, 0, 5, 0], [2, 0, 3, 0]]]);
  });
});

describe("siparişten fazla yazmak", () => {
  it("fatura: kalan 4, 6 yazıldı → sorulur, hiçbir şey yazılmaz; Yine de Kaydet geçirir; eksi stok onayı geçirmez", async () => {
    const { siparis } = await siparisAc("Fazla Ltd");
    bekle(await kes(siparis, [6]));
    const once = k.store.get("SELECT COUNT(*) AS n FROM invoices").n;
    const red = hata(await kes(siparis, [6], { force: true, stockForce: true, cashForce: true }), 409, "order-exceeds", /“Kapı” satırında siparişte kalan 4 Adet, siz 6 yazdınız/);
    assert.deepEqual([red.orderNumber, k.store.get("SELECT COUNT(*) AS n FROM invoices").n], [siparis.number, once]);
    bekle(await kes(siparis, [4]));
    hata(await kes(siparis, [1]), 409, "order-exceeds", /kalan 0 Adet, siz 1 yazdınız/);
    bekle(await kes(siparis, [1], { orderForce: true }));
    const doc = await oku(siparis.id);
    assert.deepEqual([await kalan(siparis.id), doc.state, doc.notices], [[[11, 0, 0, 1]], "done", ["“Kapı”: siparişten 1 Adet fazla faturalandı."]]);
  });
  it("aynı sipariş satırı bir faturada iki kez geçerse toplanır", async () => {
    const { siparis } = await siparisAc("Toplanan Ltd");
    const govde = faturaGovdesi(siparis, [6]);
    hata(await k.admin.post(`${W}/invoices`, { ...govde, lines: [govde.lines[0], { ...govde.lines[0], qty: 5 }] }), 409, "order-exceeds", /kalan 10 Adet, siz 11 yazdınız/);
    bekle(await k.admin.post(`${W}/invoices`, { ...govde, lines: [govde.lines[0], { ...govde.lines[0], qty: 4 }] }));
    assert.deepEqual(await kalan(siparis.id), [[10, 0, 0, 0]]);
  });
  it("Düzenle: yalnız miktarı ARTAN satır sorulur; onaylı fazla not düzeltirken yeniden sorulmaz", async () => {
    const { siparis } = await siparisAc("Artan Ltd");
    const f = bekle(await kes(siparis, [12], { orderForce: true }));
    const govde = async () => duzenleGovdesi(await faturaOku(f.id));
    const yaz = async (extra, qty) => k.admin.post(`${W}/invoices/${f.id}/edit`, await govde().then(b => ({ ...b, ...extra, lines: [{ ...b.lines[0], qty }] })));
    bekle(await yaz({ note: "düzeltildi" }, 12));
    hata(await yaz({}, 13), 409, "order-exceeds", /kalan 10 Adet, siz 13 yazdınız/);
    bekle(await yaz({}, 11));
    bekle(await yaz({ orderForce: true }, 13));
    assert.deepEqual(await kalan(siparis.id), [[13, 0, 0, 3]]);
  });
  it("taslak yazılırken öbür taslaklar sayılır, fatura kaydedilirken sayılmaz; toplu kayıtta belge belge reddedilir", async () => {
    const { siparis } = await siparisAc("İki Taslak Ltd");
    const a = bekle(await kes(siparis, [7], { status: "draft" }));
    hata(await kes(siparis, [7], { status: "draft" }), 409, "order-exceeds", /kalan 10 Adet \(7 Adet de taslakta\), siz 7 yazdınız/);
    const b = bekle(await kes(siparis, [7], { status: "draft", orderForce: true }));
    const sonuc = bekle(await k.admin.post(`${W}/invoices/bulk-issue`, { ids: [a.id, b.id], force: true, cashForce: true, orderForce: true }));
    assert.deepEqual([sonuc.issued, sonuc.failed, sonuc.results.find(item => !item.ok).code], [1, 1, "order-exceeds"]);
    assert.deepEqual(await kalan(siparis.id), [[7, 7, 3, 0]]);
    hata(await k.admin.post(`${W}/invoices/${b.id}/issue`, {}), 409, "order-exceeds", /kalan 3 Adet, siz 7 yazdınız/);
    bekle(await k.admin.post(`${W}/invoices/${b.id}/issue`, { orderForce: true }));
    assert.deepEqual(await kalan(siparis.id), [[14, 0, 0, 4]]);
  });
});

describe("retler", () => {
  it("siparişe bağlı faturanın carisi değişmez; başka siparişin satırı, olmayan satır ve başka cari reddedilir", async () => {
    const { siparis } = await siparisAc("Cari Sabit Ltd");
    const oburu = await siparisAc("Öbür Cari Ltd");
    const f = bekle(await kes(siparis, [2]));
    const govde = duzenleGovdesi(await faturaOku(f.id));
    hata(await k.admin.post(`${W}/invoices/${f.id}/edit`, { ...govde, accountId: oburu.cari.id }), 409, "order-account", new RegExp(`Bu fatura ${siparis.number} siparişinden yazıldı; carisi değiştirilemez`));
    // Aynı istekte bağı da söken düzenleme cariyi değiştiremez.
    hata(await k.admin.post(`${W}/invoices/${f.id}/edit`, { ...govde, accountId: oburu.cari.id, lines: govde.lines.map(satirBagla("")) }), 409, "order-account");
    hata(await kes(siparis, [1], { accountId: oburu.cari.id }), 409, "order-account", /başka carinin/);
    const karisik = faturaGovdesi(siparis, [1]);
    hata(await k.admin.post(`${W}/invoices`, { ...karisik, lines: [...karisik.lines, faturaGovdesi(oburu.siparis, [1]).lines[0]] }), 409, "order-mixed", /tek siparişten yazılır/);
    hata(await k.admin.post(`${W}/invoices`, { ...karisik, lines: karisik.lines.map(satirBagla("tline-yok")) }), 409, "order-line-missing", /siparişte artık yok/);
    assert.deepEqual(await kalan(siparis.id), [[2, 0, 8, 0]]);
  });
  it("kapatılmış sipariş: yeni fatura, taslak ve taslağın kaydedilmesi reddedilir; var olan fatura düzenlenir, taslak silinip geri yüklenir (N7)", async () => {
    const { siparis } = await siparisAc("Kapalı Ltd");
    const f = bekle(await kes(siparis, [2]));
    const taslak = bekle(await kes(siparis, [3], { status: "draft" }));
    bekle(await k.admin.post(`${T}/${siparis.id}/close`, {}));
    for (const extra of [{}, { status: "draft" }]) hata(await kes(siparis, [1], extra), 409, "order-closed", /Önce sipariş kartında Yeniden Aç'a basın/);
    hata(await k.admin.post(`${W}/invoices/${taslak.id}/issue`, {}), 409, "order-closed");
    hata(await k.admin.put(`${W}/invoices/${taslak.id}`, { ...duzenleGovdesi(await faturaOku(taslak.id)), status: "draft" }), 409, "order-closed");
    // Bütün satırları siparişten koparılarak da yazılmaz ve kaydedilmez; taslak olduğu gibi durur.
    const kopuk = { ...duzenleGovdesi(await faturaOku(taslak.id)), lines: [{ name: "Raf", qty: 1, unit: "Adet", unitPrice: 10, vatRate: 20 }] };
    hata(await k.admin.put(`${W}/invoices/${taslak.id}`, { ...kopuk, status: "draft" }), 409, "order-closed");
    hata(await k.admin.post(`${W}/invoices/${taslak.id}/issue`, kopuk), 409, "order-closed");
    assert.deepEqual(await kalan(siparis.id), [[2, 3, 8, 0]]);
    const govde = duzenleGovdesi(await faturaOku(f.id));
    bekle(await k.admin.post(`${W}/invoices/${f.id}/edit`, { ...govde, lines: [{ ...govde.lines[0], qty: 5 }] }));
    bekle(await k.admin.del(`${W}/invoices/${taslak.id}`));
    assert.deepEqual(await kalan(siparis.id), [[5, 0, 5, 0]]);
    bekle(await geriYukle((await copte("invoice", taslak.id)).id));
    assert.deepEqual([await kalan(siparis.id), (await oku(siparis.id)).state], [[[5, 3, 5, 0]], "closed"]);
    bekle(await k.admin.post(`${T}/${siparis.id}/open`, {}));
    bekle(await k.admin.post(`${W}/invoices/${taslak.id}/issue`, {}));
    assert.deepEqual(await kalan(siparis.id), [[8, 0, 2, 0]]);
  });
  it("sipariş düzenleme: faturalı satırın birimi ve ürünü değişmez; onayla fazla faturalanan satır başka düzeltmeyi durdurmaz (N5, N6)", async () => {
    const { siparis } = await siparisAc("Düzen Ltd", [{ name: "Masa", qty: 100, unit: "Adet", unitPrice: 10, vatRate: 20 }, { name: "Raf", qty: 5, unit: "Adet", unitPrice: 10, vatRate: 20 }]);
    bekle(await kes(siparis, [120, 0], { orderForce: true }));
    const yaz = async degis => {
      const doc = await oku(siparis.id);
      return k.admin.put(`${T}/${siparis.id}`, { updatedAt: doc.updatedAt, lines: doc.lines.map(({ id, itemId, name, qty, unit, unitPrice, vatRate }, index) => ({ id, itemId, name, qty, unit, unitPrice, vatRate, ...(degis[index] || {}) })), ...(degis.note ? { note: degis.note } : {}) });
    };
    hata(await yaz([{ unit: "Paket" }]), 409, "order-invoiced", /satırın birimi değiştirilemez/);
    bekle(await yaz({ note: "aradı" }));
    bekle(await yaz([null, { qty: 7 }]));
    hata(await yaz([{ qty: 90 }]), 409, "order-invoiced", /sipariş miktarı bundan az olamaz/);
    bekle(await yaz([{ qty: 110 }]));
    assert.deepEqual(await kalan(siparis.id), [[120, 0, 0, 10], [0, 0, 7, 0]]);
  });
});

describe("Silinenler'den dönüş", () => {
  it("siparişi silinmiş fatura: önce sipariş istenir; sipariş dönünce taslak bağıyla döner", async () => {
    const { siparis } = await siparisAc("Önce Sipariş Ltd");
    const taslak = bekle(await kes(siparis, [3], { status: "draft" }));
    bekle(await k.admin.del(`${W}/invoices/${taslak.id}`));
    bekle(await k.admin.del(`${T}/${siparis.id}`));
    const oge = (await copte("invoice", taslak.id)).id;
    hata(await geriYukle(oge), 409, "order-deleted", new RegExp(`Önce Yönetim › Silinenler'den ${siparis.number} siparişini geri yükleyin`));
    bekle(await geriYukle(`order:${siparis.id}`));
    bekle(await geriYukle(oge));
    assert.deepEqual(await kalan(siparis.id), [[0, 3, 10, 0]]);
  });
  it("sipariş aşılacaksa sorulur, onayla döner (A5); siparişte karşılığı kalmayan satır bağsız döner (N5), carisi değişmişse fatura bütünüyle (N25)", async () => {
    const { siparis } = await siparisAc("Aşan Ltd");
    const taslak = bekle(await kes(siparis, [8], { status: "draft" }));
    bekle(await k.admin.del(`${W}/invoices/${taslak.id}`));
    const f = bekle(await kes(siparis, [6]));
    const oge = (await copte("invoice", taslak.id)).id;
    hata(await geriYukle(oge), 409, "order-exceeds", /kalan 4 Adet, bu belgede 8 Adet/);
    bekle(await geriYukle(oge, { orderForce: true }));
    assert.deepEqual(await kalan(siparis.id), [[6, 8, 4, 0]]);
    bekle(await k.admin.del(`${W}/invoices/${taslak.id}`));
    bekle(await k.admin.del(`${W}/invoices/${f.id}`));
    // Sipariş satırı çıkarıldı, yerine yenisi yazıldı.
    const doc = await oku(siparis.id);
    bekle(await k.admin.put(`${T}/${siparis.id}`, { updatedAt: doc.updatedAt, lines: [{ name: "Pencere", qty: 1, unit: "Adet", unitPrice: 5, vatRate: 20 }] }));
    const dondu = bekle(await geriYukle((await copte("invoice", taslak.id)).id));
    assert.match(dondu.message, /1 satırı siparişe bağlanmadan döndü/);
    assert.deepEqual([(await faturaOku(taslak.id)).order, await kalan(siparis.id)], [undefined, [[0, 0, 1, 0]]]);
    // N25
    const iki = await siparisAc("Carisi Değişen Ltd");
    const t2 = bekle(await kes(iki.siparis, [2], { status: "draft" }));
    bekle(await k.admin.del(`${W}/invoices/${t2.id}`));
    const d2 = await oku(iki.siparis.id);
    bekle(await k.admin.put(`${T}/${iki.siparis.id}`, { updatedAt: d2.updatedAt, accountId: (await k.cari("Yeni Sahibi Ltd")).id }));
    bekle(await geriYukle((await copte("invoice", t2.id)).id));
    const dönen = await faturaOku(t2.id);
    assert.deepEqual([dönen.accountId, dönen.order, await kalan(iki.siparis.id)], [iki.cari.id, undefined, [[0, 0, 10, 0]]]);
  });
});

describe("tutarlar", () => {
  it("tek faturada sipariş = fatura (KDV dahil, iskonto, döviz); üç parçada kuruş farkı kalır (S-258-54 = A: 371,96 ↔ 371,97)", async () => {
    const { siparis } = await siparisAc("Kuruş Ltd", [{ name: "Boya", qty: 10, unit: "Kg", unitPrice: 33.33, discountRate: 7, vatRate: 20 }]);
    assert.equal(siparis.totals.payable, 371.96);
    const parcalar = [];
    for (const qty of [3, 3, 4]) parcalar.push(bekle(await kes(siparis, [qty])).payableTotal);
    assert.deepEqual([parcalar, Math.round(parcalar.reduce((a, b) => a + b, 0) * 100) / 100], [[111.59, 111.59, 148.79], 371.97]);
    const dahil = await siparisAc("Dahil Ltd", [{ name: "Avize", qty: 3, unit: "Adet", unitPrice: 99.99, discountRate: 0, vatRate: 20 }], { pricesIncludeVat: true, discountRate: 5 });
    const f1 = bekle(await kes(dahil.siparis, [3]));
    assert.deepEqual([f1.payableTotal, f1.netTotal, f1.vatTotal], [dahil.siparis.totals.payable, dahil.siparis.totals.net, dahil.siparis.totals.vat]);
    const usd = await siparisAc("Dolar Ltd", [{ name: "Motor", qty: 2, unit: "Adet", unitPrice: 500, vatRate: 20 }], { currency: "USD", rate: 40 });
    const f2 = bekle(await kes(usd.siparis, [2], { rate: 42 }));
    assert.deepEqual([f2.payableTotal, f2.tryPayable, bekle(await k.admin.post(`${W}/invoices/calc`, faturaGovdesi(usd.siparis, [1], { rate: 42 }))).order.rate], [1200, 50400, 40]);
  });
  it("siparişi olmayan faturanın yanıtında sipariş alanı yoktur", async () => {
    const cari = await k.cari("Siparişsiz Ltd");
    const f = bekle(await k.admin.post(`${W}/invoices`, { kind: "sale", profile: "KAGIT", accountId: cari.id, issueDate: "2027-01-10", status: "issued", lines: [{ name: "Kapı", qty: 1, unit: "Adet", unitPrice: 100, vatRate: 20 }] }));
    assert.deepEqual([Object.hasOwn(f, "order"), f.lines.some(line => Object.keys(line).some(key => /order/i.test(key)))], [false, false]);
    const hesap = bekle(await k.admin.post(`${W}/invoices/calc`, { kind: "sale", accountId: cari.id, lines: [{ name: "Kapı", qty: 1, unitPrice: 100 }] }));
    assert.deepEqual([Object.hasOwn(hesap, "order"), hesap.lines.some(line => Object.keys(line).some(key => /order/i.test(key)))], [false, false]);
  });
});

describe("yıl sonu devri", () => {
  it("faturası arşivde kalan siparişte kalan 6; fazla sorulur; tamamı faturalanınca carinin nedeni sipariş değildir; Devri Yenile oturumunda ve arşiv açılamazken fatura yazılmaz", async () => {
    let side = await boot({ now: { time: "2027-01-05T10:00:00+03:00", fixed: true }, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
    try {
      await basicScenario(side.api);
      const post = async (url, body) => bekle(await side.api.post(url, body));
      const satir = [{ name: "Kapı", qty: 10, unit: "Adet", unitPrice: 100, vatRate: 0 }]; // KDV %0: yapılmamış Aralık mahsubu devri durdurur
      const ac = async ad => post(T, { kind: "order", issueDate: "2026-12-05", accountId: (await post(`${W}/accounts`, { name: ad, type: "customer" })).id, lines: satir });
      const [order, biten] = [await ac("Devreden Ltd"), await ac("Biten Ltd")];
      await post(`${W}/invoices`, faturaGovdesi(order, [4], { issueDate: "2026-12-10" }));
      await post(`${W}/invoices`, faturaGovdesi(biten, [10], { issueDate: "2026-12-10" }));
      const { job } = await takas(side.api);
      assert.ok(["done", "restarting", "restart"].includes(job.state) || job.takas, JSON.stringify(job).slice(0, 600));
      side = await restart(side);
      const oku = async id => bekle(await side.api.get(`${T}/${id}`));
      assert.deepEqual([(await oku(order.id)).lines[0].remaining, (await oku(biten.id)).state], [6, "done"]);
      const yeni = (qty, extra = {}) => side.api.post(`${W}/invoices`, faturaGovdesi(order, [qty], { issueDate: "2027-01-05", ...extra }));
      hata(await yeni(7), 409, "order-exceeds", /kalan 6 Adet, siz 7 yazdınız/);
      // Madde 7: tamamı faturalanmış siparişte "Kalanı Kapat'a basın" denmez (basılsa reddedilirdi).
      const silme = await side.api.del(`${W}/accounts/${biten.accountId}`);
      assert.ok(silme.status >= 400 && !/Kalanı Kapat|açık siparişi var/.test(JSON.stringify(silme.data ?? silme.body)), JSON.stringify(silme.data ?? silme.body));
      // Devri Yenile oturumu (kural 14): arşiv yılına bağlı fatura ve taslak yazılmaz.
      const is = await yenileBaslat(side.api, "sirket-001");
      for (const status of ["issued", "draft"])
        hata(await side.api.post(`${W}/invoices?hofArchive=${YEAR}&yenile=${is.id}`, faturaGovdesi(order, [1], { issueDate: "2026-12-20", status })), 409, "order-renewing", /siparişten fatura yazılmaz/);
      bekle(await side.api.post(`/api/admin/devir/yenile/${is.id}/vazgec`, {}));
      const dosya = archiveFileOf(dataDirOf(side, "sirket-001"), YEAR);
      const { dataDir, backupDir } = side.server;
      await side.server.app.close();
      renameSync(dosya, `${dosya}.yok`);
      const server = await startTestServer({ dataDir, backupDir, now: { time: "2027-01-05T10:00:00+03:00", fixed: true } });
      side = { server, api: await loginAdmin(server) };
      for (const extra of [{}, { status: "draft" }, { orderForce: true }]) hata(await yeni(1, extra), 409, "order-remaining-unknown", new RegExp(`${YEAR} arşivi açılamadı`));
      assert.equal(side.server.app.store.get("SELECT COUNT(*) AS n FROM invoice_lines WHERE order_line_id <> ''").n, 0);
    } finally {
      await side.server.close();
    }
  });
});
