// 2.5.8 Teklifin kabulü: cari + sipariş + teklif durumu TEK işlemde; önce var olan cari önerilir (kural 2, 13; S-258-1).
// "NASIL BOZULUR?": 1) aynı adlı iki kişi: sessizce yenisi açılır ya da yanlışı seçilir; 2) kimliği bilinmeyen alıcının 11111111111'i herkesle eşleşir; 3) iki kişi aynı anda / çift tıklama iki sipariş ya da
// iki cari açar; 4) Cari Yönetimi olmayan yeni cari açar; 5) kabul yarıda düşünce cari açılmış kalır; 6) miktar artırılır; 7) kabul teklifin aslını değiştirir; 8) aday listesi görülmeden "yeni aç" gönderilir,
// arada açılan aynı kişi atlanır; 9) süresi dolmuş teklif sorulmadan kabul edilir; 10) ürünü silinmiş satır faturada stok düşürmeye kalkar.
// ESKİ KODDA (5e0fc9d3e) KIRMIZI: /api/workspace/offers yok (404).
// DERS 59 — HANGİ YANLIŞ KOD GEÇERDİ? Yalnız ada bakan: telefonu ve vergi no'su tutan ama adı başka olan aday beklenir. İlk adayı kendiliğinden seçen: 409 ve hiç yazılmadığı ayrıca sınanır. "seen"i okumayan:
// görülmemiş aday varken newAccount yine 409 beklenir.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { phoneKeys } from "../server/lib/offer-input.mjs";
import { createUser } from "./helpers.mjs";
import { T, W, bekle, hata, kur } from "./fixtures/teklif-258.mjs";

let k;
const kabul = (t, body = {}, user = k.admin) => user.post(`${T}/${t.id}/accept`, { updatedAt: t.updatedAt, ...body });
const sayi = () => ({ cari: k.store.get("SELECT COUNT(*) AS n FROM accounts").n, siparis: k.store.get("SELECT COUNT(*) AS n FROM trade_docs WHERE kind = 'order'").n });
before(async () => {
  k = await kur();
});
after(() => k?.server.close());

describe("cari adayları", () => {
  it("aynı adlı iki kişi: ikisi de listelenir, hiçbir şey yazılmaz; seçilenle devam eder", async () => {
    const bir = await k.cari("Mehmet Yılmaz", { phone: "0532 111 22 33" });
    const iki = await k.cari("MEHMET YILMAZ", { phone: "0532 123 45 67", similarOk: true });
    const t = await k.teklif({ party: { name: "Mehmet Yılmaz", phone: "+90 532 123 45 67" } });
    const once = sayi();
    const red = hata(await kabul(t), 409, "account-candidates", /Aynı müşteriyse listeden seçin/);
    // Telefonu da tutan önce.
    assert.deepEqual(red.candidates.map(item => [item.id, item.reasons.join("+")]), [[iki.id, "phone+name"], [bir.id, "name"]]);
    assert.ok(!Object.hasOwn(red.candidates[0], "balance"));
    assert.deepEqual(sayi(), once);
    assert.equal(bekle(await k.admin.get(`${T}/${t.id}`)).state, "waiting");
    const { order, account } = bekle(await kabul(t, { accountId: iki.id }));
    assert.deepEqual([order.accountId, account.created, order.party.phone, sayi().cari], [iki.id, false, iki.phone, once.cari]);
  });
  it("vergi no'lu firma: adı başka yazılmış olsa da vergi numarasıyla önerilir", async () => {
    const firma = await k.cari("Yıldız İnş. San. Tic. Ltd. Şti.", { taxNo: "1234567890", taxOffice: "Kadıköy" });
    const t = await k.teklif({ party: { name: "Yıldız Yapı", taxNo: "1234567890" } });
    const red = hata(await kabul(t), 409, "account-candidates");
    assert.deepEqual(red.candidates.map(item => [item.id, item.reasons]), [[firma.id, ["taxNo"]]]);
    // Yeni aç: aday görülmüş olmalı.
    hata(await kabul(t, { newAccount: true }), 409, "account-candidates");
    const { account } = bekle(await kabul(t, { newAccount: true, seen: [firma.id] }));
    assert.equal(account.created, true);
  });
  it("telefon kutusunda iki numara: carinin ya da teklifin herhangi bir numarası tutarsa cari önerilir, ikinci cari açılmaz", async () => {
    const kart = {};
    for (const [ad, phone] of [["Cep ve Sabit", "0500 111 22 41 / 0216 111 22 44"], ["Sabit Önce", "0216 111 33 44 - 0500 111 22 42"], ["Notlu", "0500 111 22 43 (eşi)"], ["Yurt Dışı", "+49 1512 3456789 (2)"], ["Alan Kodu Ayrı", "(0216) - 111 55 02"], ["Bitişik", "0500/1112245"], ["Dahili Notlu", "0216 111 66 07 dahili 245 / 0500 111 22 46"], ["Artısız", "4915123456780"]]) kart[ad] = (await k.cari(ad, { phone })).id;
    const oner = async phone => {
      const t = await k.teklif({ party: { name: `Yeni Firma ${phone}`, phone } });
      const r = await k.admin.post(`${T}/${t.id}/accept`, { updatedAt: t.updatedAt });
      return r.status === 409 ? r.data.candidates.map(item => [item.name, item.reasons.join("+")]) : r.status;
    };
    for (const [phone, ad] of [
      ["0500 111 22 41", "Cep ve Sabit"], ["+90 216 111 22 44", "Cep ve Sabit"], ["05001112242", "Sabit Önce"], ["0216 111 88 77 / 0500 111 22 43", "Notlu"], ["+49 1512 3456789", "Yurt Dışı"], ["0049 1512 3456789-12", "Yurt Dışı"], ["+49 1512 3456789 dahili 12", "Yurt Dışı"],
      // Aynı numaranın öbür yazılışları: alan kodundan sonra "/" ya da " - ", sondaki dahili / ek, "+90 0…", yalnız boşlukla ayrılmış iki numara.
      ["0500/111 22 41", "Cep ve Sabit"], ["0500 - 111 22 43", "Notlu"], ["0216/111 55 02", "Alan Kodu Ayrı"], ["0216 111 55 02 dahili 12", "Alan Kodu Ayrı"], ["0500 111 22 45 (2)", "Bitişik"], ["0500 111 22 45-12", "Bitişik"], ["+90 0500 111 22 45", "Bitişik"], ["0216 111 88 77 0500 111 22 45", "Bitişik"],
      ["+500 111 22 41", "Cep ve Sabit"], ["0500 111 22 46", "Dahili Notlu"], ["444 0 532 - 0500 111 22 46", "Dahili Notlu"], ["+49 1512 3456780 - 0500 111 22 49", "Artısız"],
    ])
      assert.deepEqual(await oner(phone), [[ad, "phone"]], phone);
    // Hiçbir numarası tutmayan firmaya yeni cari açılır: son yedi hanesi aynı olan başka şehrin numarası, on hanesi Türk cebine benzeyen yurt dışı numara önerilmez; altı haneli yazı numara sayılmaz.
    for (const phone of ["0500 111 22 47", "0312 / 111 55 02", "0501 - 111 22 43", "+50 0111 2241", "111 222"]) assert.equal(await oner(phone), 200, phone);
  });

  // Dar kontrol 2 (31.12.2026): kutudaki başka sayı (444'lü numara, dahili) cebi bozmaz; 90'ı unutulmuş Türk cebi ve "+"sız yazılmış yurt dışı numara kendisiyle eşleşir.
  // DERS 59 — HANGİ YANLIŞ KOD GEÇERDİ? Son yedi haneye bakan: başka alan kodu ve başka cep satırları; her on haneyi Türk numarası sayan: Küba ve Ukrayna satırları.
  it("aynı numaranın iki yazılışı tutar, başka numara tutmaz", () => {
    const [cep, cep2, sabit, yurtDisi] = ["0500 111 22 33", "0500 111 22 41", "0216 111 22 33", "+49 1512 3456789"];
    const tutar = (a, b) => [...phoneKeys(a)].some(key => phoneKeys(b).has(key));
    for (const [a, b] of [
      ["+500 111 22 33", cep], ["00500 111 22 33", cep], ["+90 0500 111 22 33", cep], ["500 111 22 33-12", cep], ["(0500)1112233", cep],
      [`444 0 532 / ${cep}`, cep], [`444 0 532 - ${cep}`, cep], [`444 0 532 ${cep}`, cep], [`444 0 532 / ${cep}`, "444 0 532"], ["444 0 532", "4440532"],
      [`${sabit} dahili 245 / ${cep}`, cep], [`${sabit} dahili 245 / ${cep}`, sabit], [`${sabit} (245) ${cep}`, cep], [`${sabit}-245 / 500 111 22 33`, cep], [`${sabit}-34`, sabit],
      ["0500 022 33 44", "+90 500 022 33 44"], [`5000223344 - ${cep}`, "0500 022 33 44"], [`${cep} ${cep2}`, cep2], ["500 111 22 33 500 111 22 41", cep2],
      ["4915123456789", yurtDisi], ["49 1512 3456789", yurtDisi], [`${yurtDisi} - ${cep}`, yurtDisi], [`${yurtDisi} - ${cep}`, cep], [`${cep} - ${yurtDisi}`, yurtDisi], [`${cep} ${yurtDisi}`, yurtDisi], [`+49 1512 345678 - ${cep}`, cep],
      ["380 50 123 45 67", "+380 50 123 45 67"], ["+49 1512/3456789", yurtDisi], [`+49 1512/3456789 / ${cep}`, cep],
    ])
      assert.deepEqual([tutar(a, b), tutar(b, a)], [true, true], `${a} = ${b}`);
    for (const [a, b] of [
      [cep, cep2], [sabit, "0212 111 22 33"], [`444 0 532 - ${cep}`, `444 0 533 / ${cep2}`], [`0216 111 88 77 dahili 245 / ${cep}`, `0216 111 88 66 dahili 245 / ${cep2}`], ["0216 444 0 532", "444 0 532"],
      ["+53 5001 1122", "0535 001 11 22"], ["380 50 123 45 67", "380 50 123 45 68"], ["111 222", "111 222"], ["+49 1512/3456789", "345 67 89"],
    ])
      assert.equal(tutar(a, b), false, `${a} ≠ ${b}`);
  });

  it("11111111111 (kimliği bilinmeyen alıcı) eşleşmeye girmez", async () => {
    await k.cari("Nihai Tüketici", { taxNo: "11111111111" });
    const t = await k.teklif({ party: { name: "Ayrı Kişi", taxNo: "11111111111" } });
    assert.equal(bekle(await kabul(t)).account.created, true);
  });
  it("aday listesi açıkken aynı kişi için cari açıldı: yeni aç yeniden sorulur", async () => {
    const bir = await k.cari("Selin Ak");
    const t = await k.teklif({ party: { name: "Selin Ak" } });
    const gorulen = hata(await kabul(t), 409, "account-candidates").candidates.map(item => item.id);
    assert.deepEqual(gorulen, [bir.id]);
    const iki = await k.cari("Selin AK", { similarOk: true });
    assert.deepEqual(hata(await kabul(t, { newAccount: true, seen: gorulen }), 409, "account-candidates").candidates.map(item => item.id).sort(), [bir.id, iki.id].sort());
  });
  it("yeni carinin bilgisi tekliften dolar; Yetkili ek bilgi olur; izde teklif numarası var", async () => {
    const party = { name: "Kuzey Mobilya", contact: "Ali Bey", phone: "0216 111 22 33", email: "bilgi@kuzey.example", address: "Çarşı Cad. 5", city: "Bursa", district: "Nilüfer", postalCode: "16110", taxOffice: "Nilüfer", taxNo: "1234567890" };
    k.store.run("UPDATE accounts SET tax_no = '' WHERE tax_no = '1234567890'");
    const t = await k.teklif({ party });
    const { account, order, offer } = bekle(await kabul(t));
    const row = k.store.get("SELECT * FROM accounts WHERE id = ?", account.id);
    // Teklif elle yazılmıştı, kendisi cariye bağlanmaz; kartı siparişin carisini gösterir.
    assert.deepEqual([offer.accountId, offer.order.accountId, offer.order.accountName, offer.order.accountDeleted], ["", account.id, "Kuzey Mobilya", false]);
    assert.deepEqual([row.name, row.type, row.phone, row.email, row.address, row.city, row.district, row.postal_code, row.tax_office, row.tax_no], ["Kuzey Mobilya", "customer", party.phone, party.email, party.address, "Bursa", "Nilüfer", "16110", "Nilüfer", "1234567890"]);
    assert.match(JSON.stringify(row), /Yetkili.*Ali Bey/);
    assert.equal(order.party.contact, "Ali Bey");
    const iz = k.store.get("SELECT payload_json AS p FROM audit_events WHERE type = 'account.created' AND entity_id = ?", account.id);
    assert.equal(JSON.parse(iz.p).offerNo, t.number);
  });
});

// S-258-58 = A. DERS 59: yalnız kabulü düzelten kod son hücreden geçemezdi (kartta silinen ilçe, siparişin düzenlenmesinde belgedekiyle geri gelirdi); Yetkili'yi de boşaltan kod ilkinden.
describe("siparişin alıcısı carinin kartından (S-258-58)", () => {
  const YAZILAN = { name: "Kuzey Yapı", contact: "Ali Bey", phone: "0216 111 22 33", email: "bilgi@kuzey.example", address: "Bağdat Cad. 10", district: "Kadıköy", city: "İstanbul", postalCode: "34710", taxOffice: "Kadıköy", taxNo: "1234567890" };
  const BOS = { contact: "", phone: "", email: "", address: "", district: "", city: "", postalCode: "", country: "", taxOffice: "", taxNo: "" };
  it("elle yazılmış teklif kayıtlı cariyle kabul edilince kartta boş olan boş kalır; Yetkili tekliftendir", async () => {
    const cari = await k.cari("Kuzey Mimarlık", { address: "Kızılay Cad. 5 Çankaya Ankara" });
    const t = await k.teklif({ party: YAZILAN });
    const { order } = bekle(await kabul(t, { accountId: cari.id }));
    assert.deepEqual(order.party, { ...BOS, name: "Kuzey Mimarlık", contact: "Ali Bey", address: "Kızılay Cad. 5 Çankaya Ankara" });
    // Teklif yazıldığı gibi durur; cari kartına da hiçbir şey yazılmaz.
    assert.deepEqual(bekle(await k.admin.get(`${T}/${t.id}`)).party, { ...BOS, ...YAZILAN });
    assert.deepEqual({ ...k.store.get("SELECT phone, city, district, tax_no AS taxNo FROM accounts WHERE id = ?", cari.id) }, { phone: "", city: "", district: "", taxNo: "" });
  });
  it("cariye yazılmış teklif: sonradan karttan silinen bilgi ne kabulde ne siparişin düzenlenmesinde geri gelir", async () => {
    const cari = await k.cari("Güney Mimarlık", { address: "Çarşı Cad. 1", district: "Konak", city: "İzmir", phone: "0500 111 22 47" });
    const t = await k.teklif({ accountId: cari.id, party: { contact: "Muhasebe" } });
    assert.deepEqual([t.party.district, t.party.city], ["Konak", "İzmir"]);
    k.store.run("UPDATE accounts SET district = '' WHERE id = ?", cari.id);
    const { order } = bekle(await kabul(t));
    assert.deepEqual([order.party.address, order.party.district, order.party.city], ["Çarşı Cad. 1", "", "İzmir"]);
    k.store.run("UPDATE accounts SET address = 'Liman Yolu 7', city = '' WHERE id = ?", cari.id);
    const yeni = bekle(await k.admin.put(`${T}/${order.id}`, { updatedAt: order.updatedAt, note: "arandı" }));
    assert.deepEqual(yeni.party, { ...BOS, name: "Güney Mimarlık", contact: "Muhasebe", phone: "0500 111 22 47", address: "Liman Yolu 7" });
  });
});

describe("tek işlem", () => {
  it("çift tıklama ve iki kullanıcı aynı anda: bir sipariş, bir cari; ikinci kullanıcı siparişin numarasını okur", async () => {
    const muhasebe = await createUser(k.server, k.admin, { username: "muh258", role: "muhasebe" });
    const user = muhasebe.client ?? muhasebe;
    const t = await k.teklif({ party: { name: "Eş Zamanlı AŞ" } });
    const once = sayi();
    const body = { requestId: "kabul-258-0123456789abcdef" };
    const [a, b, c] = await Promise.all([kabul(t, body), kabul(t, body), kabul(t, { requestId: "kabul-258-baska-0123456789" }, user)]);
    const yanit = [a, b].map(response => bekle(response).order.id);
    assert.equal(yanit[0], yanit[1]);
    hata(c, 409, "offer-accepted", /zaten kabul edildi; SIP2027\d{6} siparişi açıldı\. İkinci sipariş açılmaz/);
    assert.deepEqual(sayi(), { cari: once.cari + 1, siparis: once.siparis + 1 });
  });
  it("sipariş yazılamazsa cari de açılmaz (yarım kabul yok)", async () => {
    const t = await k.teklif({ party: { name: "Yarım Kalan" } });
    const once = sayi();
    k.store.exec("CREATE TEMP TRIGGER kir BEFORE INSERT ON trade_doc_lines BEGIN SELECT RAISE(ABORT, 'zorla'); END");
    const yanit = await kabul(t);
    k.store.exec("DROP TRIGGER kir");
    assert.equal(yanit.status, 500);
    assert.deepEqual(sayi(), once);
    assert.equal(bekle(await k.admin.get(`${T}/${t.id}`)).state, "waiting");
    assert.equal(bekle(await kabul(t)).order.state, "open");
  });
  it("miktar düşürülür, sıfırlanan kalem geçmez, artırılamaz; teklifin aslı değişmez", async () => {
    const t = await k.teklif({ party: { name: "Miktar AŞ" }, deliveryDate: "2027-02-01", paymentTerms: "%50 peşin", lines: [{ name: "Kapı", qty: 10, unitPrice: 1500, vatRate: 20, discountRate: 10 }, { name: "Kasa", qty: 4, unitPrice: 250, vatRate: 10 }, { name: "Montaj", qty: 1, unitPrice: 900, vatRate: 20 }] });
    const [kapi, kasa, montaj] = t.lines;
    const asil = () => JSON.stringify([k.store.all("SELECT * FROM trade_doc_lines WHERE doc_id = ? ORDER BY seq", t.id), k.store.get("SELECT net_total, vat_total, payable_total, party_json, issue_date, valid_until, account_id FROM trade_docs WHERE id = ?", t.id)]);
    const once = asil();
    hata(await kabul(t, { lines: [{ id: kapi.id, qty: 11 }] }), 400, "accept-qty", /teklifte 10 Adet var; kabulde miktar artırılamaz/);
    hata(await kabul(t, { lines: t.lines.map(line => ({ id: line.id, qty: 0 })) }), 400, "accept-qty", /en az bir kalemin/);
    hata(await kabul(t, { lines: [{ id: "yok", qty: 1 }] }), 409, "offer-stale");
    const { order } = bekle(await kabul(t, { lines: [{ id: kapi.id, qty: 6 }, { id: montaj.id, qty: 0 }] }));
    // 6 × 1.500 = 9.000 − %10 = 8.100,00 (KDV 1.620,00); 4 × 250 = 1.000,00 (KDV 100,00) → 9.100,00 + 1.720,00 = 10.820,00.
    assert.deepEqual([order.totals.net, order.totals.vat, order.totals.payable], [9100, 1720, 10820]);
    assert.deepEqual(order.lines.map(line => [line.name, line.qty, line.sourceLineId]), [["Kapı", 6, kapi.id], ["Kasa", 4, kasa.id]]);
    assert.deepEqual([order.deliveryDate, order.paymentTerms, order.issueDate, order.source.number], ["2027-02-01", "%50 peşin", "2027-01-10", t.number]);
    assert.equal(asil(), once);
  });
  it("boş miktar sıfır, boş sipariş tarihi bugün sayılmaz: sipariş ve cari açılmaz, alan söylenir", async () => {
    const t = await k.teklif({ party: { name: "Boş Kutu AŞ" }, lines: [{ name: "Dolap", qty: 3, unitPrice: 100, vatRate: 20 }, { name: "Montaj", qty: 1, unitPrice: 50, vatRate: 20 }] });
    const once = sayi();
    for (const qty of ["", null, "beş"]) {
      const red = hata(await kabul(t, { lines: [{ id: t.lines[0].id, qty }, { id: t.lines[1].id, qty: 1 }] }), 400, "offer-invalid", /1\. kalem: kabul edilen miktarı yazın; siparişe girmeyecekse 0 yazın/);
      assert.deepEqual([red.field, red.line], ["qty", 0]);
    }
    for (const orderDate of ["", "2027-02-30"]) hata(await kabul(t, { orderDate }), 400, "offer-invalid", /Sipariş tarihi geçerli bir tarih değil/);
    assert.deepEqual(sayi(), once);
    const { order } = bekle(await kabul(t, { lines: [{ id: t.lines[0].id, qty: "0" }, { id: t.lines[1].id, qty: "1" }] }));
    assert.deepEqual([order.issueDate, order.lines.map(line => `${line.name} ${line.qty}`)], ["2027-01-10", ["Montaj 1"]]);
  });
  it("süresi dolmuş teklif sorulur, onaylanınca kabul edilir; bu arada değişmiş teklif 409", async () => {
    const t = await k.teklif({ party: { name: "Geç Kalan" }, validUntil: "2027-01-12" });
    k.server.clock.set("2027-01-13T09:00:00");
    hata(await kabul(t), 409, "offer-expired", /süresi 12\.01\.2027'de doldu\. Yine de kabul edilsin mi\?/);
    bekle(await k.admin.put(`${T}/${t.id}`, { updatedAt: t.updatedAt, note: "fiyat güncellendi" }));
    hata(await kabul(t, { expiredOk: true }), 409, "offer-stale");
    bekle(await kabul(bekle(await k.admin.get(`${T}/${t.id}`)), { expiredOk: true }));
    k.server.clock.set("2027-01-10T09:00:00");
  });
  it("ürünü silinmiş kalem siparişe stoksuz satır olarak geçer ve söylenir; carisi silinmiş teklifte adaylar yeniden aranır", async () => {
    const urun = await k.urun("Silinecek Vida");
    const cari = await k.cari("Eski Cari");
    const t = await k.teklif({ party: { name: "Vidacı" }, lines: [{ itemId: urun.id, qty: 3, unitPrice: 1, vatRate: 20 }] });
    const bagli = await k.teklif({ accountId: cari.id });
    bekle(await k.admin.del(`${W}/stock/${urun.id}`));
    const { order, notices } = bekle(await kabul(t));
    assert.deepEqual([order.lines[0].itemId, order.lines[0].name], ["", "Silinecek Vida"]);
    assert.match(notices.join(), /“Silinecek Vida” stoktan silinmiş/);
    k.store.run("UPDATE accounts SET deleted_at = '2027-01-10T00:00:00.000Z' WHERE id = ?", cari.id);
    const { account } = bekle(await kabul(bagli));
    assert.deepEqual([account.created, account.id === cari.id], [true, false]);
  });
});

describe("yetki", () => {
  it("Cari Yönetimi olmayan yeni cari açamaz, var olanı seçer; yalnız görme yetkisi yazamaz; yetkisi olmayan okuyamaz", async () => {
    const ac = async (username, grants) => {
      const made = await createUser(k.server, k.admin, { username, role: "personel" });
      k.store.run("UPDATE users SET grants_json = ? WHERE username = ?", JSON.stringify(grants), username);
      return made.client ?? made;
    };
    const yazan = await ac("yazan258", ["offers.view", "offers.manage"]);
    const goren = await ac("goren258", ["offers.view"]);
    const disari = await ac("disari258", []);
    const t = await k.teklif({ party: { name: "Yetki Müşterisi" } });
    const once = sayi();
    hata(await kabul(t, {}, yazan), 403, "account-create-denied", /Cari Yönetimi yetkiniz yok/);
    assert.deepEqual(sayi(), once);
    const cari = await k.cari("Yetki Müşterisi");
    const red = hata(await kabul(t, { newAccount: true, seen: [cari.id] }, yazan), 403, "account-create-denied");
    assert.ok(red);
    assert.equal(hata(await kabul(t, {}, yazan), 409, "account-candidates").canCreate, false);
    assert.equal(bekle(await kabul(t, { accountId: cari.id }, yazan)).order.can.invoice, false);
    assert.equal(bekle(await goren.get(T)).canManage, false);
    const baska = await k.teklif();
    for (const [method, url, body] of [["post", "", { kind: "offer" }], ["put", `/${baska.id}`, {}], ["put", "/settings", { validDays: 3 }], ["del", `/${baska.id}`], ["post", `/${baska.id}/accept`, {}], ["post", `/${baska.id}/reject`, {}], ["post", `/${baska.id}/reopen`, {}], ["post", `/${baska.id}/close`, {}], ["post", `/${baska.id}/open`, {}]])
      assert.equal((await goren[method](`${T}${url}`, body)).status, 403, `${method} ${url}`);
    for (const url of ["", "/meta", "/items", "/liste.pdf", "/liste.xlsx", `/${baska.id}`, `/${baska.id}/copy`, `/${baska.id}/belge.pdf`, `/${baska.id}/belge.xlsx`]) assert.equal((await disari.get(`${T}${url}`)).status, 403, url);
  });
});
