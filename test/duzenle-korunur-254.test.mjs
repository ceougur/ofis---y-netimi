// 2.5.4 — kayıt açılıp kaydedilince değiştirilmeyen bilgi olduğu gibi kalır (Dokunmadan Kaydet taramasının bulguları; ekran karşılığı test/e2e/senaryo-dokunmadan-{fatura,para}.mjs).
// Hepsi 2.5.3'te de vardı: Faturayı Düzenle çek kartında yapılan düzeltmeleri geri alıyor ve keşideciyi siliyordu; eski alış ürünün Alış Fiyatı'nı geri çekiyordu; eski satışın maliyeti
// bugünkü alış fiyatına dönüyordu; pasife alınmış hesap ya da POS düzeltme penceresinin listesinde hiç yoktu.
//
// NASIL BOZULUR (testler bu listeden):
//   K1 alınan çek / senet: vade, no, banka, keşideci, açıklama çek kartında düzeltilir → fatura yeniden kaydedilir; formda değiştirilen alan yazılır, öbürü kalır; keşidecisi boş evrak
//   K2 otomatik açıklama ("Alış Faturası <no>") yeni numarayla yenilenir, elle yazılan açıklama kalır
//   K3 verilen çekin hesabı pasif / hesabı hiç yazılmamış eski çek (tek hesap sonradan tanımlı) / senedin önerisi boşaltılır / çek ↔ senet / yeni satır pasif hesapla
//   K4 eski alış, son alış, aynı ürün iki kalemde, yalnız miktar, yeni eklenen ürün, elle değiştirilmiş kart fiyatı
//   K5 eski satışın maliyeti, yeni eklenen ürün, maliyeti hiç yazılmamış kalem
//   K6 seçici listesi: pasif hesap ve POS ayrı listede, seçilebilir listede yok; çek kartında pasif hesap aynen kalır, başka pasif hesap seçilemez
// Beklenen sayılar girilen tutarlardan elle; her bölüm sonunda Mutabakat Testi.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { integrityOk } from "./banka-210-ortak.mjs";
import { BANK, bootBank, expectStatus, must, openAccount } from "./banka-210-hesap-ortak.mjs";

const W = "/api/workspace";
const evrak = (store, invoiceId) =>
  store
    .all("SELECT instrument, amount, due_date AS vade, serial_no AS no, bank AS banka, drawer AS kesideci, note AS aciklama, bank_account_id AS hesap FROM cheques WHERE invoice_id = ? AND deleted_at IS NULL ORDER BY rowid", invoiceId)
    .map(row => ({ ...row }));
const kimlik = (store, invoiceId) => store.all("SELECT id FROM cheques WHERE invoice_id = ? AND deleted_at IS NULL ORDER BY rowid", invoiceId).map(row => row.id);

describe("2.5.4 Faturayı Düzenle: değiştirilmeyen bilgi korunur", () => {
  let api;
  let store;
  let server;
  let musteri;
  let tedarikci;
  const oku = id => must("fatura oku", api.get(`${W}/invoices/${id}`));
  /** Düzenle formunun hiçbir şey değiştirmeden gönderdiği gövde (belgenin kendisinden). */
  const govde = doc => ({
    scenario: doc.scenario, accountId: doc.accountId, issueDate: doc.issueDate, number: doc.number, pricesIncludeVat: doc.pricesIncludeVat, note: doc.note,
    lines: doc.lines.map(line => ({ itemId: line.itemId, name: line.name, unit: line.unit, qty: line.qty, unitPrice: line.unitPrice, vatRate: line.vatRate, ...(line.expenseCode ? { expenseCode: line.expenseCode } : {}) })),
    payment: { cash: doc.payment.cash, cheques: doc.payment.cheques, endorse: doc.payment.endorse, rest: "open", dueDate: doc.dueDate },
  });
  const kaydet = async (id, degis = body => body) => must("düzenle", api.post(`${W}/invoices/${id}/edit`, degis(govde(await oku(id)))));
  const satis = (gun, lines, payment = {}) => must("satış", api.post(`${W}/invoices`, { scenario: "goods_sale", accountId: musteri.id, issueDate: gun, lines, payment: { rest: "open", ...payment } }));
  const alis = (number, gun, lines, payment = {}) => must("alış", api.post(`${W}/invoices`, { scenario: "goods_purchase", accountId: tedarikci.id, number, issueDate: gun, lines, payment: { rest: "open", ...payment } }));
  const urun = async (name, unitPrice = "", adet = 0) => {
    const item = await must("ürün", api.post(`${W}/stock`, { name, unit: "Adet", salePrice: "500" }));
    if (adet) await must("stok girişi", api.post(`${W}/stock/${item.id}/moves`, { kind: "in", qty: String(adet), pay: "none", date: "2026-09-15" }));
    if (unitPrice) await fiyatYaz(item.id, unitPrice);
    return item;
  };
  const fiyatYaz = async (id, unitPrice) => must("alış fiyatı", api.put(`${W}/stock/${id}`, { ...(await must("ürün oku", api.get(`${W}/stock/${id}`))), unitPrice }));
  const kartFiyati = id => store.get("SELECT unit_price AS p FROM stock_items WHERE id = ?", id).p;
  const gecmis = id => store.get("SELECT COUNT(*) AS n FROM stock_price_history WHERE item_id = ?", id).n;
  const maliyet = invoiceId => store.all("SELECT unit_cost AS c FROM invoice_lines WHERE invoice_id = ? ORDER BY seq", invoiceId).map(row => row.c);

  before(async () => {
    ({ api, store, server } = await bootBank());
    musteri = await must("müşteri", api.post(`${W}/accounts`, { name: "Evrak Müşterisi", type: "customer" }));
    tedarikci = await must("tedarikçi", api.post(`${W}/accounts`, { name: "Evrak Tedarikçisi", type: "supplier" }));
    await must("kasa açılışı", api.post(`${W}/cash/opening`, { amount: "20.000", date: "2026-09-01" }));
  });
  after(() => server?.close());

  it("[K1] alınan çek ve senet: çek kartında düzeltilen bilgiler fatura yeniden kaydedilince kalır", async () => {
    const mal = await urun("Evraklı Mal", "10", 100);
    const doc = await satis("2026-10-02", [{ itemId: mal.id, qty: 10, unitPrice: 100, vatRate: 0 }], {
      cheques: [
        { instrument: "cheque", amount: 400, dueDate: "2026-12-15", serialNo: "CK-ESKİ", bank: "Eski Banka", drawer: "Başka Keşideci A.Ş." },
        { instrument: "note", amount: 300, dueDate: "2027-01-10", serialNo: "SN-1", bank: "", drawer: "" },
      ],
    });
    const ilk = evrak(store, doc.id);
    assert.deepEqual(ilk.map(row => [row.kesideci, row.vade, row.no]), [["Başka Keşideci A.Ş.", "2026-12-15", "CK-ESKİ"], ["Evrak Müşterisi", "2027-01-10", "SN-1"]]);
    assert.deepEqual((await oku(doc.id)).payment.cheques.map(item => item.drawer), ["Başka Keşideci A.Ş.", ""], "keşideci forma gelir; carinin kendisiyse kutu boş (Boşsa cari)");
    await kaydet(doc.id);
    assert.deepEqual(evrak(store, doc.id), ilk, "dokunulmadan kaydedilince evrak aynı");

    const [cek] = kimlik(store, doc.id);
    await must("çek kartı", api.put(`${W}/cheques/${cek}`, { dueDate: "2026-12-30", serialNo: "CK-YENİ", bank: "Yeni Banka", drawer: "Doğru Keşideci", note: "Çek notu" }));
    const duzeltilmis = evrak(store, doc.id);
    assert.deepEqual(duzeltilmis[0], { instrument: "cheque", amount: 400, vade: "2026-12-30", no: "CK-YENİ", banka: "Yeni Banka", kesideci: "Doğru Keşideci", aciklama: "Çek notu", hesap: "" });
    await kaydet(doc.id);
    assert.deepEqual(evrak(store, doc.id), duzeltilmis, "çek kartındaki düzeltmeler fatura kaydedilince geri dönmez");

    // Formda değiştirilen yazılır, öbürü kalır.
    await kaydet(doc.id, body => ({ ...body, payment: { ...body.payment, cheques: body.payment.cheques.map((item, index) => (index ? item : { ...item, dueDate: "2027-02-01" })) } }));
    assert.deepEqual(evrak(store, doc.id), [{ ...duzeltilmis[0], vade: "2027-02-01" }, duzeltilmis[1]], "yalnız vadesi değişen çek");

    // Keşidecisi çek kartında bilerek boş bırakılmış evraka cari adı yazılmaz.
    const [bos] = kimlik(store, doc.id);
    await must("keşideci boş", api.put(`${W}/cheques/${bos}`, { drawer: "" }));
    await kaydet(doc.id);
    assert.equal(evrak(store, doc.id)[0].kesideci, "", "boş keşideci boş kalır");
    await integrityOk(api, "K1");
  });

  it("[K2] otomatik açıklama yeni fatura numarasını alır, elle yazılan açıklama kalır", async () => {
    const mal = await urun("Numaralı Mal");
    const doc = await alis("AL-ESKİ", "2026-10-02", [{ itemId: mal.id, qty: 10, unitPrice: 100, vatRate: 0 }], {
      cheques: [
        { instrument: "cheque", amount: 250, dueDate: "2026-12-15", serialNo: "V-1", bank: "Karnesiz" },
        { instrument: "cheque", amount: 350, dueDate: "2026-12-20", serialNo: "V-2", bank: "Karnesiz" },
      ],
    });
    const [, ikinci] = kimlik(store, doc.id);
    await must("açıklama", api.put(`${W}/cheques/${ikinci}`, { note: "Ustaya verildi" }));
    assert.match(evrak(store, doc.id)[0].aciklama, /AL-ESKİ$/);
    await kaydet(doc.id, body => ({ ...body, number: "AL-YENİ" }));
    const [bir, iki] = evrak(store, doc.id);
    assert.match(bir.aciklama, /AL-YENİ$/, "otomatik açıklama yeni numarayla");
    assert.equal(iki.aciklama, "Ustaya verildi", "elle yazılan açıklama kalır");
  });

  it("[K3] verilen evrak: pasife alınmış hesap, hesabı yazılmamış eski çek ve boşaltılan öneri", async () => {
    const mal = await urun("Çekli Mal");
    const kalem = [{ itemId: mal.id, qty: 10, unitPrice: 100, vatRate: 0 }];
    // Hiç Çek Hesabı yokken: çek metinle, hesapsız.
    const eski = await alis("CK-1", "2026-10-02", kalem, { cheques: [{ instrument: "cheque", amount: 500, dueDate: "2026-12-15", serialNo: "ESKİ-1", bank: "Ziraat Meram Şubesi" }] });
    assert.deepEqual(evrak(store, eski.id).map(row => [row.banka, row.hesap]), [["Ziraat Meram Şubesi", ""]]);

    const opening = { date: "2026-10-01", amount: "100.000", confirmed: true };
    const birinci = await openAccount(api, { bankName: "Ziraat Bankası", name: "Birinci", kind: "commercial", useCheque: true, useNote: true, opening });
    // Artık tek Çek Hesabı var: eski çek kendiliğinden ona yazılmaz; aynı kayıtta eklenen yeni çek yazılır.
    await kaydet(eski.id, body => ({ ...body, payment: { ...body.payment, cheques: [...body.payment.cheques, { instrument: "cheque", amount: 200, dueDate: "2026-12-25", serialNo: "YENİ-1" }] } }));
    assert.deepEqual(evrak(store, eski.id).map(row => [row.no, row.banka, row.hesap]), [["ESKİ-1", "Ziraat Meram Şubesi", ""], ["YENİ-1", "Ziraat Bankası · Birinci", birinci.id]]);

    const doc = await alis("CK-2", "2026-10-03", kalem, {
      cheques: [
        { instrument: "cheque", amount: 400, dueDate: "2026-12-15", serialNo: "V-3", bankAccountId: birinci.id },
        { instrument: "note", amount: 300, dueDate: "2027-01-10", serialNo: "S-3", bankAccountId: birinci.id },
      ],
    });
    const ikinci = await openAccount(api, { bankName: "Garanti BBVA", name: "İkinci", kind: "commercial", useCheque: true, useNote: true, opening });
    await must("pasife al", api.post(`${BANK}/accounts/${birinci.id}/status`, { status: "passive" }));
    const once = evrak(store, doc.id);
    assert.deepEqual(once.map(row => row.hesap), [birinci.id, birinci.id]);
    await kaydet(doc.id);
    assert.deepEqual(evrak(store, doc.id), once, "pasif hesaptan verilmiş çek ve senet olduğu gibi kaydedilir");

    // Yeni satır pasif hesapla yazılamaz; kayıttaki çek başka hesaba geçirilebilir; senedin önerisi boşaltılabilir.
    const yeniSatir = await oku(doc.id).then(govde);
    expectStatus(await api.post(`${W}/invoices/${doc.id}/edit`, { ...yeniSatir, payment: { ...yeniSatir.payment, cheques: [...yeniSatir.payment.cheques, { instrument: "cheque", amount: 100, dueDate: "2026-12-28", serialNo: "V-4", bankAccountId: birinci.id }] } }), 400, "bank-account-invalid", "yeni çek pasif hesaptan");
    await kaydet(doc.id, body => ({ ...body, payment: { ...body.payment, cheques: body.payment.cheques.map(item => (item.instrument === "note" ? { ...item, bankAccountId: "" } : { ...item, bankAccountId: ikinci.id })) } }));
    assert.deepEqual(evrak(store, doc.id).map(row => [row.no, row.banka, row.hesap]), [["V-3", "Garanti BBVA · İkinci", ikinci.id], ["S-3", "", ""]]);
    // Türü değişen evrak yeni evrak gibidir: tek etkin Çek Hesabı kendiliğinden yazılır.
    await kaydet(doc.id, body => ({ ...body, payment: { ...body.payment, cheques: body.payment.cheques.map(item => (item.instrument === "note" ? { ...item, instrument: "cheque" } : item)) } }));
    assert.deepEqual(evrak(store, doc.id).map(row => [row.instrument, row.no, row.hesap]), [["cheque", "V-3", ikinci.id], ["cheque", "S-3", ikinci.id]]);
    await must("yeniden etkin", api.post(`${BANK}/accounts/${birinci.id}/status`, { status: "active" }));
    await integrityOk(api, "K3");
  });

  it("[K4] Alış Fiyatı: eski alış düzenlenince ürün kartı geri gitmez; son alışın fiyatı düzeltilince yenilenir", async () => {
    const mal = await urun("Fiyatı Artan Mal");
    const ilk = await alis("FY-1", "2026-10-01", [{ itemId: mal.id, qty: 10, unitPrice: 60, vatRate: 20 }]);
    const son = await alis("FY-2", "2026-10-05", [{ itemId: mal.id, qty: 10, unitPrice: 80, vatRate: 20 }]);
    assert.equal(kartFiyati(mal.id), 80);
    const n = gecmis(mal.id);
    await kaydet(ilk.id);
    await kaydet(son.id);
    assert.deepEqual([kartFiyati(mal.id), gecmis(mal.id)], [80, n], "dokunulmadan kaydet: fiyat ve fiyat geçmişi aynı");
    await kaydet(ilk.id, body => ({ ...body, lines: body.lines.map(line => ({ ...line, qty: 12 })) }));
    assert.equal(kartFiyati(mal.id), 80, "eski alışın miktarı değişti: fiyat aynı");
    await kaydet(ilk.id, body => ({ ...body, lines: body.lines.map(line => ({ ...line, unitPrice: 65 })) }));
    assert.equal(kartFiyati(mal.id), 80, "eski alışın fiyatı düzeltildi: son alışın fiyatı kalır");
    await kaydet(son.id, body => ({ ...body, lines: body.lines.map(line => ({ ...line, unitPrice: 82 })) }));
    assert.equal(kartFiyati(mal.id), 82, "son alışın fiyatı düzeltildi: kart yenilenir");

    // Elle yazılan kart fiyatı, fiyatı değişmeyen Düzenle'de kalır.
    await fiyatYaz(mal.id, "90");
    await kaydet(son.id);
    assert.equal(kartFiyati(mal.id), 90);

    // Faturaya sonradan eklenen ürün yeni alıştır; aynı ürünün iki kaleminden sonuncusu geçerlidir.
    const eklenen = await urun("Sonradan Eklenen");
    await kaydet(ilk.id, body => ({ ...body, lines: [...body.lines, { itemId: eklenen.id, name: "Sonradan Eklenen", unit: "Adet", qty: 3, unitPrice: 40, vatRate: 20 }] }));
    assert.deepEqual([kartFiyati(eklenen.id), kartFiyati(mal.id)], [40, 90]);
    const cift = await urun("İki Kalemli");
    const iki = await alis("FY-3", "2026-10-06", [{ itemId: cift.id, qty: 10, unitPrice: 50, vatRate: 20 }, { itemId: cift.id, qty: 5, unitPrice: 55, vatRate: 20 }]);
    const m = gecmis(cift.id);
    assert.equal(kartFiyati(cift.id), 55);
    await kaydet(iki.id);
    assert.deepEqual([kartFiyati(cift.id), gecmis(cift.id)], [55, m], "iki kalemli alış dokunulmadan kaydedildi");
    await kaydet(iki.id, body => ({ ...body, lines: body.lines.map((line, index) => ({ ...line, unitPrice: index ? 57 : 50 })) }));
    assert.equal(kartFiyati(cift.id), 57, "son kalemin fiyatı düzeltildi");
    // KDV Dahil fiyatta kart dört hane taşır (100 / 1,2 = 83,3333); dokunulmadan kaydet onu da değiştirmez.
    const dahil = await urun("KDV Dahil Mal");
    const kdvli = await must("KDV dahil alış", api.post(`${W}/invoices`, { scenario: "goods_purchase", accountId: tedarikci.id, number: "FY-4", issueDate: "2026-10-06", pricesIncludeVat: true, lines: [{ itemId: dahil.id, qty: 30, unitPrice: 100, vatRate: 20 }], payment: { rest: "open" } }));
    const k = gecmis(dahil.id);
    assert.equal(kartFiyati(dahil.id), 83.3333);
    await kaydet(kdvli.id);
    assert.deepEqual([kartFiyati(dahil.id), gecmis(dahil.id)], [83.3333, k]);
    await integrityOk(api, "K4");
  });

  it("[K5] satışın maliyeti satış anındaki alış fiyatıdır: Düzenle bugünkü fiyata çevirmez", async () => {
    const mal = await urun("Maliyetli Mal", "11,25", 100);
    const fiyatsiz = await urun("Fiyatsız Mal", "", 100);
    const { id: satisId } = await satis("2026-10-03", [{ itemId: mal.id, qty: 4, unitPrice: 50, vatRate: 20 }, { itemId: fiyatsiz.id, qty: 1, unitPrice: 30, vatRate: 20 }]);
    assert.deepEqual(maliyet(satisId), [11.25, 0]);
    await fiyatYaz(mal.id, "21,75");
    await fiyatYaz(fiyatsiz.id, "7");
    await kaydet(satisId);
    assert.deepEqual(maliyet(satisId), [11.25, 7], "kayıtlı maliyet kalır; hiç yazılmamış maliyet kartın fiyatını alır");
    const yeni = await urun("Yeni Kalem", "3,5", 100);
    await kaydet(satisId, body => ({ ...body, lines: [{ ...body.lines[0], qty: 5 }, body.lines[1], { itemId: yeni.id, name: "Yeni Kalem", unit: "Adet", qty: 2, unitPrice: 9, vatRate: 20 }] }));
    assert.deepEqual(maliyet(satisId), [11.25, 7, 3.5], "miktarı değişen kalemin maliyeti aynı, yeni kalem bugünkü fiyattan");
    await integrityOk(api, "K5");
  });

  it("[K6] seçici listesi: pasif hesap ve POS ayrı gelir; çek kartında kendi pasif hesabı kalır, başka pasif hesap seçilemez", async () => {
    const opening = { date: "2026-10-01", amount: "1.000", confirmed: true };
    const a = await openAccount(api, { bankName: "Akbank", name: "Kapanan", kind: "commercial", useCheque: true, usePos: true, opening });
    const b = await openAccount(api, { bankName: "Akbank", name: "Öbür Kapanan", kind: "commercial", useCheque: true, opening });
    const { pos } = await must("POS", api.post(`${BANK}/pos`, { name: "Kapanan POS", bankAccountId: a.id, rates: [{ installments: 1, rate: "2" }] }));
    const cek = await must("verilen çek", api.post(`${W}/cheques`, { direction: "out", instrument: "cheque", amount: "750", issueDate: "2026-10-08", dueDate: "2026-11-15", accountId: tedarikci.id, serialNo: "K6", bankAccountId: a.id }));
    const etkin = await must("seçenekler", api.get(`${BANK}/choices`));
    assert.ok(etkin.accounts.some(row => row.id === a.id) && etkin.pos.some(row => row.id === pos.id));
    assert.equal(etkin.passive.accounts.some(row => row.id === a.id), false);
    await must("POS pasif", api.post(`${BANK}/pos/${pos.id}/status`, { status: "passive" }));
    for (const id of [a.id, b.id]) await must("hesap pasif", api.post(`${BANK}/accounts/${id}/status`, { status: "passive" }));
    const sonra = await must("seçenekler", api.get(`${BANK}/choices`));
    assert.deepEqual([sonra.accounts.some(row => row.id === a.id), sonra.pos.some(row => row.id === pos.id), Object.values(sonra.forms).some(form => (form.ids || []).includes(a.id))], [false, false, false], "pasif seçilebilir listelerde yok");
    assert.deepEqual([sonra.passive.accounts.find(row => row.id === a.id)?.passive, sonra.passive.pos.find(row => row.id === pos.id)?.passive], [true, true], "pasif ayrı listede");
    assert.equal(sonra.passive.accounts.find(row => row.id === a.id).label, etkin.accounts.find(row => row.id === a.id).label, "adı aynı");

    const duzelt = body => api.put(`${W}/cheques/${cek.id}`, body);
    await must("yalnız açıklama", duzelt({ note: "Açıklama", bankAccountId: a.id }));
    await must("vade", duzelt({ dueDate: "2026-11-20", bankAccountId: a.id }));
    const row = store.get("SELECT note, due_date AS vade, bank AS banka, bank_account_id AS hesap FROM cheques WHERE id = ?", cek.id);
    assert.deepEqual({ ...row }, { note: "Açıklama", vade: "2026-11-20", banka: "Akbank · Kapanan", hesap: a.id });
    expectStatus(await duzelt({ bankAccountId: b.id }), 400, "bank-account-invalid", "başka pasif hesap");
    await integrityOk(api, "K6");
  });
});
