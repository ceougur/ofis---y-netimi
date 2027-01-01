// 2.5.8 gorunum-ekran (S-258-38 = A) — görünüm turunun kalanından SUNUCUDA görülen üç satır. Ekranda ölçülenler: test/e2e/senaryo-yerlesim-258.mjs.
//   1. T1-22: stoğu zaten eksi ürünün faturası değiştirilmeden kaydedilince "Stok Eksiye Düşecek" sorulmaz; miktar artınca ya da eksiye düşecek yeni ürün eklenince sorulur.
//   2. T2-41 / T3-22: carisi değiştirilen faturanın İKİNCİ düzenlemesinde de stok satırı kendi yerinde kalır (S-255-12 = A).
//   3. T1-63: geçen yılın faturasına bağlı tahsilat devirden sonra geri yüklenince "silindiği için" yazmaz; gerçekten silinmiş faturada yazar.
// DERS 59 (hangi yanlış kod bu testi geçerdi?): 1 soruyu Düzenle'den bütünüyle kaldıran ↔ 5 Kg ve yeni ürün soruları · 2 stok satırını hep başa koyan ↔ satır ortada (giriş, FATURA, çıkış) · 3 her
//   faturada yıl yazan ↔ silinmiş fatura.
import assert from "node:assert/strict";
import { it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
import { at } from "./fixtures/devir-d4b2-ortak.mjs";
import { devret } from "./fixtures/ikiz-255-ortak.mjs";
import { islemler, saat } from "./fixtures/para-254-ortak.mjs";

const W = "/api/workspace";
const ok = async (ad, istek) => {
  const res = await istek;
  assert.equal(res.status, 200, `${ad}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
  return res.data;
};
const govde = (accountId, lines) => ({ kind: "sale", scenario: "goods_sale", accountId, issueDate: "2026-10-05", lines: lines.map(line => ({ unit: "Kg", unitPrice: 25, discountRate: 0, vatRate: 0, ...line })), payment: { cash: [], cheques: [], endorse: [], rest: "open" } });
const kur = async () => {
  const s = saat("2026-10-05");
  const side = await boot({ now: s.now });
  const { api } = side;
  const cari = async name => (await ok(name, api.post(`${W}/accounts`, { name, type: "customer", registeredOn: "2026-09-01" }))).id;
  const urun = async (name, openingQty) => (await ok(name, api.post(`${W}/stock`, { name, unit: "Kg", kind: "product", openingQty, openingDate: "2026-09-01", unitPrice: "10", salePrice: "25", vatRate: 0 }))).id;
  return { ...side, cari, urun, stok: async id => (await ok("stok", api.get(`${W}/stock/${id}`))).qty };
};

it("T1-22: eksi stoklu fatura değiştirilmeden kaydedilince sorulmaz; eksi büyürse ve yeni ürün eksiye düşerse sorulur", async () => {
  const { server, api, cari, urun, stok } = await kur();
  try {
    const [C, mal, yeni] = [await cari("Ayşe Demir"), await urun("Eksi Ürün", "1"), await urun("Yeni Ürün", "2")];
    const satir = qty => ({ itemId: mal, name: "Eksi Ürün", qty });
    const { id } = await ok("fatura", api.post(`${W}/invoices`, { ...govde(C, [satir(4)]), force: true }));
    assert.equal(await stok(mal), -3, "ön koşul: stok eksi");
    const duzenle = (lines, ek = {}) => api.post(`${W}/invoices/${id}/edit`, { ...govde(C, lines), ...ek });
    await ok("aynı hâliyle", duzenle([satir(4)]));
    assert.equal(await stok(mal), -3);
    const artan = await duzenle([satir(5)]);
    assert.deepEqual([artan.status, artan.data.code ?? artan.data.error?.code], [409, "stock-negative"], "eksi büyüyor");
    const eklenen = await duzenle([satir(4), { itemId: yeni, name: "Yeni Ürün", qty: 3 }]);
    assert.deepEqual([eklenen.status, eklenen.data.code ?? eklenen.data.error?.code], [409, "stock-negative"], "yeni ürün eksiye düşüyor");
    assert.match(JSON.stringify(eklenen.data), /Yeni Ürün/);
    assert.deepEqual([await stok(mal), await stok(yeni)], [-3, 2], "sorulan kayıt hiçbir şey yazmaz");
    await ok("azalan", duzenle([satir(3)]));
    assert.equal(await stok(mal), -2, "eksi küçülürken sorulmaz");
    await ok("artan, onaylı", duzenle([satir(5)], { force: true }));
    assert.equal(await stok(mal), -4);
  } finally {
    await server.close();
  }
});

it("T2-41: carisi değişen faturanın ikinci düzenlemesinde stok satırı yerinde kalır", async () => {
  const { server, api, cari, urun, store } = await kur();
  const bekle = () => new Promise(done => setTimeout(done, 15));
  try {
    const [A, B, mal] = [await cari("Ayşe Demir"), await cari("Veli Er"), await urun("Mal", "100")];
    const hareket = async (kind, qty) => (await bekle(), ok(kind, api.post(`${W}/stock/${mal}/moves`, { kind, qty, date: "2026-10-05", note: `${kind} ${qty}` })));
    await hareket("in", "10");
    await bekle();
    const { id } = await ok("fatura", api.post(`${W}/invoices`, govde(A, [{ itemId: mal, name: "Mal", qty: 4 }])));
    await hareket("out", "7");
    const sira = () => store.all("SELECT qty FROM stock_moves WHERE item_id = ? AND date = '2026-10-05' ORDER BY created_at, rowid", mal).map(row => row.qty);
    assert.deepEqual(sira(), [10, 4, 7], "ön koşul");
    for (const [ad, hesap] of [["cari değişir", B], ["ikinci düzenleme", B], ["üçüncü düzenleme", A]]) {
      await bekle();
      await ok(ad, api.post(`${W}/invoices/${id}/edit`, govde(hesap, [{ itemId: mal, name: "Mal", qty: 4 }])));
      assert.deepEqual(sira(), [10, 4, 7], ad);
    }
  } finally {
    await server.close();
  }
});

it("T1-63: devredilmiş yılın faturasına bağlı tahsilat geri yüklenince 'silindiği için' denmez; silinmiş faturada denir", async () => {
  const s = saat("2026-12-10");
  const side = await boot({ now: s.now });
  try {
    const { api } = side;
    const sirket = (await ok("şirket", api.post("/api/companies", { name: "Ocak" }))).company.id;
    const p = islemler(api, sirket);
    const C = await p.cari("Ayşe Demir");
    const [f, iptal] = [await p.fatura(C, "2026-12-10", 1, { rest: "open" }, { fiyat: 1000 }), await p.fatura(C, "2026-12-10", 1, { rest: "open" }, { fiyat: 50 })];
    // Silinen fatura: bağlı tahsilatı, sonra kendisi aynı gün silinir; hiçbir yılın dosyasında durmaz.
    const silinecek = await p.fatura(C, "2026-12-10", 1, { rest: "open" }, { fiyat: 60 });
    const silinmis = await p.kayit(C, "in", 60, "2026-12-10", { invoiceId: silinecek.id });
    await p.ok("sil", api.del(p.w(`accounts/${C}/entries/${silinmis.entryId}`)));
    await p.ok("fatura sil", api.del(p.w(`invoices/${silinecek.id}`)));
    s.gun("2027-01-04");
    const tahsilat = await p.kayit(C, "in", 400, "2027-01-04", { invoiceId: f.id });
    const iptalli = await p.kayit(C, "in", 50, "2027-01-04", { invoiceId: iptal.id });
    for (const e of [tahsilat, iptalli]) await p.ok("sil", api.del(p.w(`accounts/${C}/entries/${e.entryId}`)));
    await p.ok("iptal", api.post(p.w(`invoices/${iptal.id}/cancel`), { reason: "deneme", force: true }));
    s.gun("2027-01-06");
    await devret(api, sirket);
    const geri = async ref => {
      const satir = (await p.ok("Silinenler", api.get(at("/api/admin/trash", sirket)))).find(item => item.ref === ref);
      return (await p.ok("geri yükle", api.post(at("/api/admin/trash/restore", sirket), { id: satir.id }))).message;
    };
    assert.match(await geri(tahsilat.entryId), new RegExp(`Bağlı olduğu ${f.no} faturası 2026 yılının dosyasında kaldığı için faturaya bağlanmadı`));
    assert.match(await geri(iptalli.entryId), new RegExp(`Bağlı olduğu ${iptal.no} faturası iptal edildiği için faturaya bağlanmadı`));
    assert.match(await geri(silinmis.entryId), /Bağlı olduğu fatura silindiği için faturaya bağlanmadı/);
    const { totals } = await p.ok("cari", api.get(p.w(`accounts/${C}`)));
    assert.equal(totals.balance, 1000 - 400 - 50 - 60, "tutarlar değişmez");
  } finally {
    await side.server.close();
  }
});
