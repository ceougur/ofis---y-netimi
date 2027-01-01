// 2.5.8 gorunum-ekran (S-258-38 = A) — görünüm turunun kalanından SUNUCUDA görülen dört satır. Ekranda ölçülenler: test/e2e/senaryo-yerlesim-258.mjs.
//   1. T1-22: stoğu zaten eksi ürünün faturası değiştirilmeden kaydedilince "Stok Eksiye Düşecek" sorulmaz; miktar artınca ya da eksiye düşecek yeni ürün eklenince sorulur.
//   2. T2-41 / T3-22: carisi değiştirilen faturanın İKİNCİ düzenlemesinde de stok satırı kendi yerinde kalır (S-255-12 = A).
//   3. T1-63: geçen yılın faturasına bağlı tahsilat devirden sonra geri yüklenince "silindiği için" yazmaz; gerçekten silinmiş faturada yazar. S-258-127 = A: fatura yeni yıla açık geçtiyse bağ kurulur.
//   4. T2-80: geçen yıl karta sayılıp yeni yılda dönen çek devirli kartta "iade" diye okunur; "fazla" ondan doğmaz.
// DERS 59 (hangi yanlış kod bu testi geçerdi?): 1 soruyu Düzenle'den bütünüyle kaldıran ↔ 5 Kg ve yeni ürün soruları · 2 stok satırını hep başa koyan ↔ satır ortada (giriş, FATURA, çıkış) · 3 her
//   faturada yıl yazan ↔ silinmiş fatura · 4 "fazla"yı hep 0 yapan ↔ gerçekten 50 fazla alınan kart.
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

it("T1-63, S-258-127 = A: devredilmiş yılın faturasına bağlı tahsilat geri yüklenir: fatura yeni yıla açık geçtiyse bağ kurulur, geçmediyse nedeni yazar; silinmiş faturada 'silindiği için' denir", async () => {
  const s = saat("2026-12-10");
  const side = await boot({ now: s.now });
  try {
    const { api } = side;
    const sirket = (await ok("şirket", api.post("/api/companies", { name: "Ocak" }))).company.id;
    const p = islemler(api, sirket);
    const C = await p.cari("Ayşe Demir");
    const [f, iptal] = [await p.fatura(C, "2026-12-10", 1, { rest: "open" }, { fiyat: 1000 }), await p.fatura(C, "2026-12-10", 1, { rest: "open" }, { fiyat: 50 })];
    const silinecek = await p.fatura(C, "2026-12-10", 1, { rest: "open" }, { fiyat: 60 });
    const kapanan = await p.fatura(C, "2026-12-10", 1, { rest: "open" }, { fiyat: 70 });
    // İki faturalı müşteri: vadesi önce gelen 500 ile ileri vadeli 1.000. Hangi yanlış kod geçerdi?: bağı düşüren → 400 önce vadesi gelene gider, Gecikmiş 100.
    const ikiFatura = async ad => {
      const cari = await p.cari(ad);
      return { cari, f: [await p.fatura(cari, "2026-12-10", 1, { rest: "open" }, { fiyat: 500 }), await p.fatura(cari, "2026-12-10", 1, { rest: "open" }, { fiyat: 1000, vade: "2027-03-10" })] };
    };
    const [silinen, ikiz] = [await ikiFatura("Nur Tan"), await ikiFatura("Nur Tan İkizi")];
    s.gun("2027-01-04");
    // Silinen fatura: önce bağlı tahsilatı, sonra kendisi silinir; hiçbir yılın dosyasında durmaz.
    const silinmis = await p.kayit(C, "in", 60, "2027-01-04", { invoiceId: silinecek.id });
    await p.ok("sil", api.del(p.w(`accounts/${C}/entries/${silinmis.entryId}`)));
    await p.ok("fatura sil", api.del(p.w(`invoices/${silinecek.id}`)));
    const tahsilat = await p.kayit(C, "in", 400, "2027-01-04", { invoiceId: f.id });
    const iptalli = await p.kayit(C, "in", 50, "2027-01-04", { invoiceId: iptal.id });
    const kapali = await p.kayit(C, "in", 70, "2027-01-04", { invoiceId: kapanan.id });
    for (const e of [tahsilat, iptalli, kapali]) await p.ok("sil", api.del(p.w(`accounts/${C}/entries/${e.entryId}`)));
    await p.kayit(C, "in", 70, "2026-12-30", { invoiceId: kapanan.id }); // geçen yılın sonuna sonradan yazılan tahsilat: fatura yeni yıla geçmez
    const bagli = await p.kayit(silinen.cari, "in", 400, "2027-01-04", { invoiceId: silinen.f[1].id });
    await p.ok("sil", api.del(p.w(`accounts/${silinen.cari}/entries/${bagli.entryId}`)));
    await p.kayit(ikiz.cari, "in", 400, "2027-01-04", { invoiceId: ikiz.f[1].id });
    await p.ok("iptal", api.post(p.w(`invoices/${iptal.id}/cancel`), { reason: "deneme", force: true }));
    s.gun("2027-01-06");
    await devret(api, sirket);
    const geri = async ref => {
      const satir = (await p.ok("Silinenler", api.get(at("/api/admin/trash", sirket)))).find(item => item.ref === ref);
      return (await p.ok("geri yükle", api.post(at("/api/admin/trash/restore", sirket), { id: satir.id }))).message;
    };
    for (const e of [tahsilat, bagli]) assert.equal(await geri(e.entryId), "Cari hareketi geri eklendi; bakiye ve Kasa yeniden hesaplandı.");
    assert.match(await geri(kapali.entryId), new RegExp(`Bağlı olduğu ${kapanan.no} faturası 2026 yılının dosyasında kaldığı için faturaya bağlanmadı`));
    assert.match(await geri(iptalli.entryId), new RegExp(`Bağlı olduğu ${iptal.no} faturası iptal edildiği için faturaya bağlanmadı`));
    assert.match(await geri(silinmis.entryId), /Bağlı olduğu fatura silindiği için faturaya bağlanmadı/);
    const { totals } = await p.ok("cari", api.get(p.w(`accounts/${C}`)));
    assert.equal(totals.balance, 1000 - 400 - 50 - 60 - 70, "tutarlar değişmez");
    const oku = async ({ cari, f: list }) => {
      const { totals: toplam } = await p.ok("cari", api.get(p.w(`accounts/${cari}`)));
      const { satirlar } = await p.acikFaturalar(cari);
      return [toplam.balance, toplam.overdueDebt, ...list.map(({ no }) => satirlar.find(satir => satir.no === no)?.kalan ?? 0)];
    };
    assert.deepEqual([await oku(silinen), await oku(ikiz)], [[1100, 500, 50_000, 60_000], [1100, 500, 50_000, 60_000]], "[bakiye, Gecikmiş, açık faturalar]: silinip geri yüklenen tahsilat hiç silinmemiş gibi");
  } finally {
    await side.server.close();
  }
});

it("T2-80: devirli kartta dönen çek iade diye okunur, 'fazla' yazmaz; gerçek fazla yazılır", async () => {
  const s = saat("2026-11-10");
  const side = await boot({ now: s.now });
  try {
    const { api } = side;
    const sirket = (await ok("şirket", api.post("/api/companies", { name: "Devirli" }))).company.id;
    const p = islemler(api, sirket);
    const musteri = async ad => {
      const C = await p.cari(ad);
      const f = await p.fatura(C, "2026-11-10", 3, { rest: "installments", installments: { count: 3, firstDue: "2026-12-10", everyMonths: 1 } });
      const kart = (await p.ok("cari", api.get(p.w(`accounts/${C}`)))).plans[0].id;
      const cek = (await p.ok("çek", api.post(p.w("cheques"), { direction: "in", instrument: "cheque", accountId: C, amount: "300", issueDate: "2026-11-10", dueDate: "2027-01-10", serialNo: `C-${ad}`, bank: "Ziraat", planId: kart }))).id;
      return { C, f: { ...f, arsiv: `arsiv:2026:${f.id}` }, kart, cek };
    };
    const [tam, fazla] = [await musteri("Ayşe Demir"), await musteri("Veli Er")];
    s.gun("2027-01-06");
    await devret(api, sirket);
    const oku = async ({ kart }) => {
      const { totals: t } = await p.ok("kart", api.get(p.w(`plans/${kart}`)));
      return { tahsil: t.paid, iade: (t.paidOut || 0) + (t.pastBounced || 0), fazla: t.extra, kalan: t.remaining };
    };
    s.gun("2027-01-12");
    for (const [x, tutar, son] of [[tam, "600", 0], [fazla, "650", 50]]) {
      assert.deepEqual(await oku(x), { tahsil: 300, iade: 0, fazla: 0, kalan: 600 }, "devirden sonra");
      await p.ok("döndü", api.post(p.w(`cheques/${x.cek}/actions`), { action: "bounce", date: "2027-01-10" }));
      assert.deepEqual(await oku(x), { tahsil: 0, iade: 300, fazla: 0, kalan: 900 }, "çek döndü");
      await p.iade(x.C, x.f, "2027-01-11", 1);
      await p.ok("tahsilat", api.post(p.w(`plans/${x.kart}/entries`), { kind: "in", amount: tutar, date: "2027-01-12", method: "cash", similarOk: true, overpay: true }));
      const { iade, fazla: artan, kalan } = await oku(x);
      assert.deepEqual({ iade, artan, kalan }, { iade: 300, artan: son, kalan: 0 }, `${tutar} tahsil edildi`);
    }
  } finally {
    await side.server.close();
  }
});
