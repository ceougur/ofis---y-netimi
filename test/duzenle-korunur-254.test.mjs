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
//   K7 çek kartında fatura tarihinden önceye alınmış vade ve "Yine de" ile onaylanmış aynı no: değişmeden kaydedilir; değiştirilirse ya da yeni evraksa denetim sürer (aynı faturanın öbür evrakıyla da)
//   K6 seçici listesi: pasif hesap ve POS ayrı listede, seçilebilir listede yok; çek kartında pasif hesap aynen kalır, başka pasif hesap seçilemez
//   K8 belgenin carisi değişince alıcı bilgisi yeni caridir (Düzenle, taslak, taslağı kaydederken; vergi no'su olmayan cari); aynı caride belgeye yazılmış alıcı kalır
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

  it("[K7] çek kartında kabul edilmiş vade ve aynı no: fatura değişmeden kaydedilir, değişen ya da yeni evrakta denetim sürer", async () => {
    const mal = await urun("Vadesi Düzeltilen Mal", "10", 100);
    const kalem = [{ itemId: mal.id, qty: 10, unitPrice: 100, vatRate: 0 }];
    const cek = (amount, serialNo) => ({ instrument: "cheque", amount, dueDate: "2026-12-15", serialNo, bank: "X Bank", drawer: "Keşideci" });
    const doc = await satis("2026-10-02", kalem, { cheques: [cek(400, "VD-1")] });
    await must("vade fatura tarihinden önceye", api.put(`${W}/cheques/${kimlik(store, doc.id)[0]}`, { dueDate: "2026-10-01" }));
    const once = evrak(store, doc.id);
    assert.equal(once[0].vade, "2026-10-01");
    await kaydet(doc.id);
    assert.deepEqual(evrak(store, doc.id), once, "vadesi önceye düzeltilmiş çek olduğu gibi kaydedilir");
    const degis = async (label, fn, code) => expectStatus(await api.post(`${W}/invoices/${doc.id}/edit`, fn(govde(await oku(doc.id)))), code === "cheque-duplicate" ? 409 : 400, code, label);
    const cekleri = fn => body => ({ ...body, payment: { ...body.payment, cheques: fn(body.payment.cheques) } });
    await degis("vade başka bir eski güne", cekleri(list => list.map(item => ({ ...item, dueDate: "2026-09-30" }))), "cheque-due-before-issue");
    await degis("fatura tarihi ileri alındı", body => ({ ...body, issueDate: "2026-10-04" }), "cheque-due-before-issue");
    await degis("yeni evrak", cekleri(list => [...list, { ...cek(100, "VD-2"), dueDate: "2026-10-01" }]), "cheque-due-before-issue");
    assert.deepEqual(evrak(store, doc.id), once, "reddedilen kayıt bir şey değiştirmez");

    // Aynı no: çek kartında "Yine de" ile onaylanmıştı.
    const ilk = await satis("2026-10-02", kalem, { cheques: [cek(300, "ORTAK")] });
    const ikiz = await satis("2026-10-02", kalem, { cheques: [cek(250, "İKİZ")] });
    const [id] = kimlik(store, ikiz.id);
    expectStatus(await api.put(`${W}/cheques/${id}`, { serialNo: "ORTAK" }), 409, "cheque-duplicate", "çek kartı sorar");
    await must("yine de", api.put(`${W}/cheques/${id}`, { serialNo: "ORTAK", allowDuplicate: true }));
    const ikizOnce = evrak(store, ikiz.id);
    await kaydet(ikiz.id);
    assert.deepEqual(evrak(store, ikiz.id), ikizOnce, "aynı no'lu çek olduğu gibi kaydedilir");
    await kaydet(ilk.id);
    assert.equal(evrak(store, ilk.id)[0].no, "ORTAK");
    await degis("başka çekin no'su", cekleri(list => list.map(item => ({ ...item, serialNo: "ORTAK" }))), "cheque-duplicate");

    // Aynı faturanın iki evrakı: no'su değişen satır, kendisinden önceki ve sonraki DEĞİŞMEYEN kardeşiyle de karşılaştırılır; yer değiştiren iki no kabul edilir.
    const cift = await satis("2026-10-02", kalem, { cheques: [cek(300, "KRD-1"), cek(250, "KRD-2"), { ...cek(150, "KRD-1"), instrument: "note" }, { ...cek(120, "KRD-1"), bank: "Y Bank" }] });
    const ciftOnce = evrak(store, cift.id);
    const kardes = async (label, fn, status = 409) => expectStatus(await api.post(`${W}/invoices/${cift.id}/edit`, cekleri(fn)(govde(await oku(cift.id)))), status, status === 409 ? "cheque-duplicate" : undefined, label);
    await kardes("birinci çek ikincinin no'suna", ([a, b, ...kalan]) => [{ ...a, serialNo: "KRD-2" }, b, ...kalan]);
    await kardes("ikinci çek birincinin no'suna", ([a, b, ...kalan]) => [a, { ...b, serialNo: "KRD-1" }, ...kalan]);
    await kardes("çek, aynı no'lu senedin yanında senede", ([a, ...kalan]) => [{ ...a, instrument: "note" }, ...kalan]);
    await kardes("çek, aynı no'lu çekin bankasına", ([a, ...kalan]) => [{ ...a, bank: "Y Bank" }, ...kalan]);
    await kardes("yeni satır öne, no aynı", list => [cek(50, "KRD-1"), ...list]);
    await kardes("aynı evrak iki satırda", ([a, ...kalan]) => [a, { ...a, amount: 50 }, ...kalan]);
    assert.deepEqual(evrak(store, cift.id), ciftOnce, "reddedilen kayıt bir şey değiştirmez");
    await kardes("iki no yer değiştirir", ([a, b, ...kalan]) => [{ ...a, serialNo: "KRD-2" }, { ...b, serialNo: "KRD-1" }, ...kalan], 200);
    assert.deepEqual(evrak(store, cift.id).map(item => item.no), ["KRD-2", "KRD-1", "KRD-1", "KRD-1"]);
    await integrityOk(api, "K7");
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

  it("[K8] belgenin carisi değişince alıcı bilgisi ve çekin keşidecisi yeni caridir; aynı caride belgeye yazılmış alıcı kalır", async () => {
    const GUN = "2026-10-08";
    const cari = (name, ek = {}) => must("cari", api.post(`${W}/accounts`, { name, type: "customer", ...ek }));
    const ayse = await cari("Ayşe Deneme", { phone: "0500 111 22 33", address: "Eski Sokak 1" });
    const bora = await cari("Bora Örnek", { address: "Yeni Cadde 2" });
    const vergili = await cari("Vergi Numaralı Ltd", { taxNo: "1234567890", address: "Sanayi 3" });
    const urunu = await urun("K8 ürünü", "20", 50);
    const govdesi = (accountId, ek = {}) => ({ scenario: "goods_sale", accountId, issueDate: GUN, lines: [{ itemId: urunu.id, name: "K8 ürünü", unit: "Adet", qty: "1", unitPrice: "100", vatRate: "20" }], payment: { rest: "open" }, ...ek });
    const alici = async id => {
      const doc = await oku(id);
      const liste = await must("liste", api.get(`${W}/invoices?tab=all&limit=200`));
      return [doc.party.name, doc.party.address, doc.party.phone, doc.party.taxNo, liste.invoices.find(row => row.id === id).accountName];
    };
    const AYSE = ["Ayşe Deneme", "Eski Sokak 1", "0500 111 22 33", "", "Ayşe Deneme"];
    const BORA = ["Bora Örnek", "Yeni Cadde 2", "", "", "Bora Örnek"];
    const yaz = (body, yol = "") => must("fatura", api.post(`${W}/invoices${yol}`, body));
    // Kaydedilmiş fatura: vergi no'su olmayan iki cari arasında ve vergi no'lu cariden geriye.
    const fatura = await yaz(govdesi(ayse.id));
    assert.deepEqual(await alici(fatura.id), AYSE);
    await yaz(govdesi(bora.id), `/${fatura.id}/edit`);
    assert.deepEqual(await alici(fatura.id), BORA, "Düzenle'de değişen cari belgeye yazılır");
    await yaz(govdesi(vergili.id), `/${fatura.id}/edit`);
    assert.equal((await oku(fatura.id)).party.taxNo, "1234567890");
    await yaz(govdesi(ayse.id), `/${fatura.id}/edit`);
    assert.deepEqual(await alici(fatura.id), AYSE, "vergi no'lu eski carinin adı ve numarası belgede kalmaz");
    // Taslak: carisi düzeltilir, sonra kaydedilir; ya da cari kaydederken değişir.
    const taslak = await yaz(govdesi(ayse.id, { status: "draft" }));
    await must("taslak", api.put(`${W}/invoices/${taslak.id}`, govdesi(bora.id)));
    assert.deepEqual(await alici(taslak.id), BORA, "taslakta değişen cari");
    await yaz({}, `/${taslak.id}/issue`);
    assert.deepEqual(await alici(taslak.id), BORA, "kaydedilen taslak");
    const taslak2 = await yaz(govdesi(vergili.id, { status: "draft" }));
    await yaz(govdesi(bora.id), `/${taslak2.id}/issue`);
    assert.deepEqual(await alici(taslak2.id), BORA, "kaydederken değişen cari");
    // Çekli satış: keşidecisi yazılmamış çekte ad yeni carinindir, elle yazılmış keşideci kalır.
    const cek = (serialNo, ek = {}) => ({ instrument: "cheque", amount: "50", dueDate: "2026-12-01", serialNo, bank: "Ziraat", ...ek });
    const cekli = await yaz(govdesi(ayse.id, { payment: { rest: "open", cheques: [cek("K8-1"), cek("K8-2", { drawer: "Başka Keşideci" })] } }));
    assert.deepEqual(evrak(store, cekli.id).map(row => row.kesideci), ["Ayşe Deneme", "Başka Keşideci"]);
    await yaz(govdesi(bora.id, { payment: { ...(await oku(cekli.id)).payment, rest: "open" } }), `/${cekli.id}/edit`);
    assert.deepEqual(evrak(store, cekli.id).map(row => row.kesideci), ["Bora Örnek", "Başka Keşideci"]);
    // Aynı caride belgeye ayrıca yazılmış alıcı (kimliksiz perakende satış) Düzenle'de ve taslakta kalır.
    const elden = await yaz(govdesi(ayse.id, { buyer: { name: "Elden Alan Kişi", address: "Pazar 5" } }));
    await yaz(govdesi(ayse.id), `/${elden.id}/edit`);
    assert.deepEqual((await alici(elden.id)).slice(0, 2), ["Elden Alan Kişi", "Pazar 5"]);
    const eldenTaslak = await yaz(govdesi(ayse.id, { status: "draft", buyer: { name: "Elden Alan Kişi", address: "Pazar 5" } }));
    await yaz({}, `/${eldenTaslak.id}/issue`);
    assert.deepEqual((await alici(eldenTaslak.id)).slice(0, 2), ["Elden Alan Kişi", "Pazar 5"]);
    await integrityOk(api, "K8");
  });
});
