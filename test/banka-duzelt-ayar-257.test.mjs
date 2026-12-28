// 2.5.7 P5 — Banka: dokunmadan kaydet.
//   D19  Düzelt hiçbir şey değişmeden kaydedilince ters kayıt ve yeni kayıt yazılmaz; bir alan değişince bugünkü gibi yazılır. Kilitli dönemde
//        yalnız bugünle açılan tarih kutusu değişiklik sayılmaz; pencere ve bildirim işlemin kendi tarihinde kaldığını yazar.
//   G5   Masraf türü ayarlardan kaldırılmış (ya da adı değişmiş) masraf Düzelt'te kendi adı ve hesabıyla durur; 653'lük komisyon "EFT" (770) olmaz.
//   G6   Banka Ayarları kaydedilince pasife alınmış varsayılan hesap / POS boşalmaz; hesap etkinleşince seçim geri gelir. Kullanıcı başkasını seçerse değişir.
//   G2   Fatura Ayarları'nda virgüllü stopaj oranı (17,5) kaydedilir.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, describe, it } from "node:test";
import vm from "node:vm";
import { integrityOk } from "./banka-210-ortak.mjs";
import { BANK, bootBank, expectStatus, lockPeriod, must, openAccount } from "./banka-210-hesap-ortak.mjs";
import { ziraatPos } from "./banka-220-pos-ortak.mjs";

const W = "/api/workspace";
const GUN = "2026-10-08";

describe("2.5.7 — Banka'da Düzelt ve ayarlar: dokunmadan kaydet", () => {
  let ctx;
  let api;
  let banka;
  let oteki;
  const adet = () => ctx.store.get("SELECT COUNT(*) AS n FROM fin_events").n;
  const duzelt = (id, body) => api.post(`${BANK}/events/${id}/correct`, body);
  const kart = id => must("kart", api.get(`${BANK}/events/${id}`));
  /** Ekranın Düzelt formunun gönderdiği gövde (hof-bank.js onSubmit): formun ön değerleri. */
  const govde = card => {
    const f = card.form;
    const body = { type: card.type, accountId: f.accountId, amount: f.amount, description: f.description, reference: f.reference, date: card.date };
    if (card.type === "fee") Object.assign(body, { feeType: f.feeType, tax: f.tax, ...(f.taxRate ? { taxRate: f.taxRate } : {}), ...(f.partyId ? { partyId: f.partyId, invoiceNo: f.invoiceNo } : {}) });
    if (card.type === "interest_in") body.stoppageRate = f.stoppageRate;
    if (card.type === "interest_out") body.taxAmount = f.taxAmount;
    if (card.type.startsWith("other_")) body.gl = f.gl;
    if (card.type === "transfer") Object.assign(body, { toAccountId: f.toAccountId, channel: f.channel, feeAmount: f.feeAmount, feeTax: f.feeTax, feeType: f.feeType, ...(f.feeRate ? { feeRate: f.feeRate } : {}), ...(f.valueDate ? { valueDate: f.valueDate } : {}) });
    return body;
  };
  before(async () => {
    ctx = await bootBank();
    api = ctx.api;
    banka = await openAccount(api, { bankName: "Ziraat Bankası", name: "Vadesiz", kind: "demand", usePos: true, opening: { date: "2026-10-01", amount: "100.000", confirmed: true } });
    oteki = await openAccount(api, { bankName: "Garanti BBVA", name: "Vadesiz", kind: "demand", opening: { date: "2026-10-01", amount: "50.000", confirmed: true } });
  });
  after(() => ctx.server.close());

  it("D19: yedi tür işlem değişmeden kaydedilince hiçbir satır yazılmaz; tutar, tarih ya da açıklama değişince ters + yeni", async () => {
    const satici = (await must("cari", api.post(`${W}/accounts`, { name: "Banka Faturası", type: "supplier" }))).id;
    const isler = [
      ["BSMV'li masraf", { type: "fee", amount: "105", feeType: "eft", tax: "bsmv_incl" }],
      ["faturalı masraf", { type: "fee", amount: "120", feeType: "eft", tax: "vat_incl", taxRate: "20", partyId: satici, invoiceNo: "BNK-1" }],
      ["faiz geliri (stopaj tutarı yuvarlanır)", { type: "interest_in", amount: "333,33", stoppageRate: "17,5" }],
      ["faiz gideri", { type: "interest_out", amount: "200", taxAmount: "10" }],
      ["diğer gelir", { type: "other_in", amount: "75" }],
      ["diğer gider", { type: "other_out", amount: "60" }],
      ["transfer", { type: "transfer", toAccountId: oteki.id, amount: "1.000", feeAmount: "10,50", feeTax: "bsmv_incl", feeType: "eft", channel: "eft", valueDate: "2026-10-09" }],
    ];
    for (const [ad, is] of isler) {
      const yazilan = await must(ad, api.post(`${BANK}/${is.type === "transfer" ? "transfers" : "vouchers"}`, { accountId: banka.id, date: GUN, description: "ilk", reference: "R1", ...is }));
      const card = await kart(yazilan.id);
      const once = adet();
      const sonuc = await must(`${ad}: dokunmadan`, duzelt(card.id, govde(card)));
      assert.deepEqual([ad, sonuc.unchanged, sonuc.reversal, sonuc.next.id, adet() - once], [ad, true, null, card.id, 0]);
      assert.equal((await kart(card.id)).status, "active", ad);
      const yeni = await must(`${ad}: açıklama değişti`, duzelt(card.id, { ...govde(card), description: "ikinci" }));
      assert.notEqual(yeni.next.id, card.id, ad);
      assert.equal(yeni.next.description, "ikinci", ad);
      const tutar = await must(`${ad}: tutar değişti`, duzelt(yeni.next.id, { ...govde(yeni.next), amount: "50" }));
      const tarih = await must(`${ad}: tarih değişti`, duzelt(tutar.next.id, { ...govde(tutar.next), date: "2026-10-07" }));
      assert.deepEqual([ad, tarih.unchanged, tarih.next.date], [ad, undefined, "2026-10-07"]);
    }
    await integrityOk(api, "D19");
  });

  it("G5: ayarlardan kaldırılmış ve adı değişmiş masraf türü Düzelt'te kendi adı ve hesabıyla durur", async () => {
    const { values } = await must("ayarlar", api.get(`${BANK}/settings`));
    const turler = values.fee.types;
    const pos = turler.find(item => item.name === "POS Komisyonu");
    const yaz = tur => must("masraf", api.post(`${BANK}/vouchers`, { type: "fee", accountId: banka.id, amount: "40", feeType: tur.key, tax: "none", date: GUN }));
    const kaldirilan = await yaz(pos);
    const plan = await must("plan", api.post(`${BANK}/plans`, { kind: "fee", accountId: banka.id, amount: "40", feeType: pos.key, tax: "none", plannedDate: GUN }));
    const planliTransfer = await must("transfer planı", api.post(`${BANK}/plans`, { kind: "transfer", accountId: banka.id, toAccountId: oteki.id, amount: "100", feeAmount: "5", feeTax: "none", feeType: pos.key, plannedDate: GUN }));
    const adiDegisen = await yaz(turler.find(item => item.name === "EFT"));
    await must("tür kaldırılır", api.put(`${BANK}/settings`, { values: { fee: { types: turler.filter(item => item !== pos).map(item => (item.name === "EFT" ? { ...item, name: "EFT Ücreti" } : item)) } } }));
    const oku = async id => { const card = await kart(id); return { card, sonuc: [card.fee.feeTypeName, card.fee.gl] }; };
    const ilk = await oku(kaldirilan.id);
    assert.deepEqual(ilk.sonuc, ["POS Komisyonu", "653"]);
    assert.ok(ilk.card.form.feeType, "form türün anahtarını bilir");
    const tekrar = await must("açıklama değişti", duzelt(ilk.card.id, { ...govde(ilk.card), description: "not" }));
    assert.deepEqual((await oku(tekrar.next.id)).sonuc, ["POS Komisyonu", "653"], "653 kalır, EFT / 770 olmaz");
    const eski = await oku(adiDegisen.id);
    assert.deepEqual((await oku((await must("adı değişen", duzelt(eski.card.id, { ...govde(eski.card), description: "not" }))).next.id)).sonuc, ["EFT", "770"]);
    // Kaydın kendi türü yalnız o kaydın Düzelt'inde geçerlidir; yeni masrafta yazılamaz.
    expectStatus(await api.post(`${BANK}/vouchers`, { type: "fee", accountId: banka.id, amount: "40", feeType: ilk.card.form.feeType, tax: "none", date: GUN }), 400, "bank-fee-type", "yeni masraf");
    // Planlı işlem kaldırılmış türle gerçekleşmez (kural aynen); ileti iç anahtarı ("pos-komisyonu") değil yapılacak işi yazar.
    for (const { id } of [plan, planliTransfer]) {
      const ret = await api.post(`${BANK}/plans/${id}/execute`, { similarOk: true });
      expectStatus(ret, 400, "bank-fee-type", "planın türü kaldırılmış");
      assert.equal(ret.data.error, "Bu planlı işlemin masraf türü Banka Ayarları'ndan kaldırılmış; işlem bu türle kaydedilmez. Ne yapmalı: planlı işlemi silin, listedeki türlerden biriyle yeniden ekleyin. Hiçbir kayıt yazılmadı.");
      await must("plan silinir", api.del(`${BANK}/plans/${id}`));
    }
    await integrityOk(api, "G5");
  });

  it("G6: pasife alınmış varsayılan hesap başka ayar kaydedilince silinmez; etkinleşince geri gelir; kullanıcı değiştirirse değişir", async () => {
    const secili = async () => { const data = await must("ayarlar", api.get(`${BANK}/settings`)); return [data.values.account.defaultAccountId, data.passive || null]; };
    const kaydet = account => must("kaydet", api.put(`${BANK}/settings`, { values: { account } }));
    await kaydet({ defaultAccountId: oteki.id });
    assert.deepEqual(await secili(), [oteki.id, null]);
    await must("pasife al", api.post(`${BANK}/accounts/${oteki.id}/status`, { status: "passive" }));
    const pasif = { "account.defaultAccountId": { id: oteki.id, label: `Garanti BBVA · Vadesiz (${oteki.code})` } };
    assert.deepEqual(await secili(), ["", pasif], "formlar ilk açılan hesabı önerir; ekran pasif seçimi gösterir");
    // Ekran bütün alanları gönderir (pasif seçim kendi kimliğiyle); bir bölümü gönderen istek de silmez.
    await kaydet({ defaultAccountId: oteki.id });
    await must("başka bölüm", api.put(`${BANK}/settings`, { values: { fee: { tax: "bsmv_incl" } } }));
    assert.deepEqual(await secili(), ["", pasif]);
    expectStatus(await api.put(`${BANK}/settings`, { values: { account: { defaultAccountId: "yok-257" } } }), 400, "bank-account-invalid", "tanınmayan hesap");
    await must("etkinleştir", api.post(`${BANK}/accounts/${oteki.id}/status`, { status: "active" }));
    assert.deepEqual(await secili(), [oteki.id, null]);
    await must("pasife al", api.post(`${BANK}/accounts/${oteki.id}/status`, { status: "passive" }));
    await kaydet({ defaultAccountId: "" });
    assert.deepEqual(await secili(), ["", null], "kullanıcı 'İlk Açılan'ı seçti");
  });

  it("G6: pasife alınmış varsayılan POS da başka ayar kaydedilince silinmez", async () => {
    const { pos } = await must("POS", api.post(`${BANK}/pos`, ziraatPos(banka.id)));
    const oku = async () => { const data = await must("ayarlar", api.get(`${BANK}/settings`)); return [data.values.account.defaultPosId, data.passive?.["account.defaultPosId"]?.id]; };
    await must("kaydet", api.put(`${BANK}/settings`, { values: { account: { defaultPosId: pos.id } } }));
    await must("pasife al", api.post(`${BANK}/pos/${pos.id}/status`, { status: "passive" }));
    await must("başka bölüm", api.put(`${BANK}/settings`, { values: { fee: { tax: "bsmv_incl" } } }));
    assert.deepEqual(await oku(), ["", pos.id]);
    await must("etkinleştir", api.post(`${BANK}/pos/${pos.id}/status`, { status: "active" }));
    assert.deepEqual(await oku(), [pos.id, undefined]);
  });

  it("G2: Fatura Ayarları'nda 17,5 yazılan stopaj oranı kaydedilir; geçersiz değer yine reddedilir", async () => {
    const oran = async () => (await must("ayarlar", api.get(`${W}/invoices/settings`))).defaults.stoppageRate;
    for (const [yazilan, beklenen] of [["17,5", 17.5], ["17.5", 17.5], [20, 20], ["", 0]]) {
      await must(`${yazilan}`, api.put(`${W}/invoices/settings`, { defaults: { stoppageRate: yazilan } }));
      assert.equal(await oran(), beklenen);
    }
    for (const yazilan of ["41", "-1", "yirmi"]) assert.equal((await api.put(`${W}/invoices/settings`, { defaults: { stoppageRate: yazilan } })).status, 400, `"${yazilan}"`);
    assert.equal(await oran(), 0);
  });

  it("D19: kilitli dönemdeki işlem dokunmadan kaydedilince kendi tarihinde kalır; pencere bunu ve bugüne alma yolunu yazar", async () => {
    const eski = await kart((await must("masraf", api.post(`${BANK}/vouchers`, { type: "fee", accountId: banka.id, amount: "42", feeType: "havale", tax: "none", date: "2026-10-02" }))).id);
    await lockPeriod(api, "2026-10-04");
    const card = await kart(eski.id);
    const once = adet();
    const sonuc = await must("kutu bugünle açılır", duzelt(card.id, { ...govde(card), date: GUN }));
    assert.deepEqual([card.locked, sonuc.unchanged, sonuc.next.date, adet() - once], [true, true, "2026-10-02", 0]);
    const metin = readFileSync(new URL("../client/assets/hof-bank.js", import.meta.url), "utf8").replace(/\r\n/g, "\n");
    const yaz = (ad, kayit) => vm.runInNewContext(`(${new RegExp(`\\n  function ${ad}\\([\\s\\S]*?\\n  }`).exec(metin)[0].trim()})`, { dateText: iso => iso.split("-").reverse().join(".") })(kayit);
    assert.ok(yaz("correctIntro", card).endsWith("Asıl işlem kilitli dönemde; ters kaydı bugün tarihli yazılır. Başka bir şey değiştirmezseniz işlem 02.10.2026 tarihiyle kalır; yalnız tarihini bugüne almak için Ters Kaydet ile geri alıp yeniden girin."));
    assert.equal(yaz("unchangedText", card), `Değişiklik yok; ${card.no} 02.10.2026 tarihiyle kaldı. Bugüne almak için Ters Kaydet ile geri alıp yeniden girin.`);
    assert.deepEqual([yaz("correctIntro", eski).endsWith("İşlem Geçmişi'nde kalır."), yaz("unchangedText", eski)], [true, "Değişiklik yok; kayıt olduğu gibi kaldı."]);
    // Yazılan yol: Ters Kaydet bugün tarihli yazılır, işlem bugünün tarihiyle yeniden girilir. Tutarı değişen Düzelt de bugüne yazar.
    const tutar = await must("tutar değişti", duzelt(card.id, { ...govde(card), amount: "43", date: GUN }));
    assert.deepEqual([tutar.unchanged, tutar.next.date, tutar.reversal.date], [undefined, GUN, GUN]);
    await must("Ters Kaydet", api.post(`${BANK}/events/${tutar.next.id}/reverse`, {}));
    await must("yeniden gir", api.post(`${BANK}/vouchers`, { type: "fee", accountId: banka.id, amount: "42", feeType: "havale", tax: "none", date: GUN, similarOk: true }));
    await integrityOk(api, "D19 kilitli");
  });
});
