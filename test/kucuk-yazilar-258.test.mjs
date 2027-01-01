// 2.5.8 S-258-16 = A — yanıltan küçük yazı ve davranışların sunucudaki yarısı (ekrandakiler: test/e2e/senaryo-kucuk-258.mjs). Hiçbiri borcu ya da bakiyeyi değiştirmez.
//   a1 stok hareketleri PDF'inde ödeme yolu · a2 mahsup edilen iki faturanın kartında karşı faturanın numarası · a5 çek / senet listesinde alınan ve verilen ayrı · a10 faturayla gelen çekte Düzenle
//   a12 hesabı pasife alırken doğru yol · b2 çekin tutarı düzeltilince makbuz no aynı · b3 sonradan ciro edenin adı · b4 valör boşaltma · b13 WhatsApp işçisinin hatası Hata Kaydı'nda
//
// NASIL BOZULUR: nakit satır da "Havale" yazar · iki yön tek yönmüş gibi · mahsubun yalnız bir ucu düzelir · yeni tahsilat eski makbuz numarasını alır · çek başka karta alınır ·
//   ilk ciro edilenin adı da değişir · değişmeyen transfer ters kaydedilir
// "Hangi yanlış kod geçerdi?": her düzeltmede numara veren [2; 250], numarayı hiç ilerletmeyen "sonraki tahsilat 2" hücresinde; faturayı kesenin adını hep yazan ya da hep düzenleyeni yazan ciro hücresinde düşer.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { apiOf, must, pdfText } from "./banka-210-ortak.mjs";
import { bootBank, openAccount } from "./banka-210-hesap-ortak.mjs";
import { createUser } from "./helpers.mjs";

const W = "/api/workspace";
const acilis = { date: "2026-09-15", amount: "50.000", confirmed: true };
const bos = { cash: [], cheques: [], endorse: [], rest: "open" };

describe("2.5.8 S-258-16 — küçük yazı ve davranışlar", () => {
  let ctx;
  let api;
  let store;
  let banka;
  const cari = async (name, type = "customer") => (await must(name, api.post(`${W}/accounts`, { name, type, registeredOn: "2026-09-01" }))).id;
  const cek = (body, ek = {}) => must("çek", api.post(`${W}/cheques`, { direction: "in", instrument: "cheque", amount: "100", issueDate: "2026-10-01", dueDate: "2026-12-01", bank: "Akbank", ...body, ...ek }));
  const fatura = (accountId, body) => must("fatura", api.post(`${W}/invoices`, { kind: "sale", accountId, issueDate: "2026-10-05", lines: [{ name: "Hizmet", qty: 1, unitPrice: 300, vatRate: 0, expenseCode: body.kind === "purchase" ? "other" : undefined }], payment: bos, force: true, ...body }));
  const pdf = async url => {
    const yanit = await api.raw("GET", url);
    assert.equal(yanit.status, 200, url);
    return pdfText(yanit.buffer).replace(/\s+/g, " ");
  };

  before(async () => {
    ctx = await bootBank();
    ({ api, store } = ctx);
    banka = (await openAccount(api, { bankName: "Ziraat Bankası", name: "Vadesiz", kind: "demand", useCheque: true, usePos: true, opening: acilis })).id;
  });
  after(() => ctx.server.close());

  it("a1: havaleyle satılan malın PDF satırında yol yazar, nakitte Kasa", async () => {
    const hali = (await must("ürün", api.post(`${W}/stock`, { name: "Halı", unit: "Adet", openingQty: "50", openingCash: false, openingDate: "2026-09-02" }))).id;
    const hareket = body => must("hareket", api.post(`${W}/stock/${hali}/moves`, { kind: "out", reason: "sale", qty: "1", unitPrice: "300", pay: "cash", date: "2026-10-02", cashForce: true, ...body }));
    await hareket({ method: "bank", bankAccountId: banka });
    await hareket({ method: "cash", unitPrice: "310" });
    await hareket({ kind: "in", reason: "", method: "bank", bankAccountId: banka, unitPrice: "200" });
    const metin = await pdf(`${W}/stock/${hali}/hareketler.pdf`);
    assert.deepEqual([/Havale \/ EFT ile tahsil/.test(metin), /Havale \/ EFT ile ödendi/.test(metin), (metin.match(/Kasa'ya tahsil/g) || []).length, /Kasa'dan ödendi/.test(metin)], [true, true, 1, false], metin.slice(0, 900));
  });

  it("a2: satış ile alış mahsup edilince iki kart da KARŞI faturayı yazar", async () => {
    const C = await cari("Hem Alıcı Hem Satıcı");
    const satis = await fatura(C, {});
    const alis = await fatura(C, { kind: "purchase", number: "DNZ-117", lines: [{ name: "Hizmet", qty: 1, unitPrice: 500, vatRate: 0, expenseCode: "other" }] });
    await must("mahsup", api.post(`${W}/invoices/${satis.id}/offsets`, { counterType: "invoice", counterId: alis.id, amount: "300", date: "2026-10-05" }));
    const kapatan = async id => (await must("kart", api.get(`${W}/invoices/${id}`))).closers.map(item => [item.label, item.amount]);
    assert.deepEqual([await kapatan(satis.id), await kapatan(alis.id)], [[["Mahsup · Alış DNZ-117", 300]], [[`Mahsup · Satış ${satis.number}`, 300]]]);
  });

  it("a5: çek / senet listesinin toplamı alınan ve verilen diye ayrı; liste, PDF ve Çek / Senet Portföyü raporu aynı", async () => {
    const [M, T] = [await cari("Çek Veren"), await cari("Çek Alan", "supplier")];
    await cek({ accountId: M, serialNo: "L-1" });
    await cek({ accountId: T, serialNo: "L-2", amount: "700", direction: "out", bank: "", bankAccountId: banka });
    const { listed } = await must("liste", api.get(`${W}/cheques?status=all`));
    assert.deepEqual(listed, { count: 2, amount: 800, in: 100, out: 700 });
    assert.match(await pdf(`${W}/cheques/liste.pdf?status=all`), /2 · alınan 100,00 TL · verilen 700,00 TL/);
    assert.match(await pdf(`${W}/cheques/liste.pdf?status=all&direction=in`), /Listelenen 1 · 100,00 TL/);
    const ozet = async sorgu => (await must("rapor", api.get(`${W}/report-center/cek-portfoy${sorgu}`))).summary[0];
    assert.deepEqual([await ozet(""), await ozet("?direction=out")], [["Listelenen", "2 · alınan 100,00 TL · verilen 700,00 TL"], ["Listelenen", "1 · 700,00 TL"]]);
  });

  it("a10: faturayla gelen çekte not ve ret Düzenle'yi gösterir; Düzenle ile tutar gerçekten değişir", async () => {
    const C = await cari("Çekle Ödeyen");
    const cekli = amount => ({ ...bos, cheques: [{ instrument: "cheque", amount, dueDate: "2026-12-02", serialNo: "F-1", bank: "Akbank" }] });
    const f = await fatura(C, { payment: cekli("120") });
    const evrak = async () => (await must("belge", api.get(`${W}/invoices/${f.id}`))).cheques[0];
    const kart = await must("çek kartı", api.get(`${W}/cheques/${(await evrak()).id}`));
    assert.match(kart.coreNote, /Tutar, cari ve tarih faturadan gelir; değiştirmek için faturayı açıp Düzenle'yi kullanın\.$/);
    for (const body of [{ amount: "150" }, { invoiceId: "baska-fatura" }]) {
      const ret = await api.put(`${W}/cheques/${kart.id}`, body);
      assert.equal(ret.status, 409);
      assert.match(ret.error, /Değiştirmek için faturayı açıp Düzenle'yi kullanın\.$/);
    }
    await must("Düzenle", api.post(`${W}/invoices/${f.id}/edit`, { kind: "sale", accountId: C, issueDate: "2026-10-05", lines: [{ name: "Hizmet", qty: 1, unitPrice: 300, vatRate: 0 }], payment: cekli("150"), force: true }));
    assert.equal((await evrak()).amount, 150);
  });

  it("a12: bekleyen POS'u olan hesap pasife alınırken ekrandaki yol yazar", async () => {
    const { pos } = await must("POS", api.post(`${W}/bank/pos`, { bankAccountId: banka, name: "Dükkân", rates: [{ installments: 1, rate: "2" }] }));
    const C = await cari("Kartla Ödeyen");
    await must("POS tahsilatı", api.post(`${W}/accounts/${C}/entries`, { kind: "in", amount: "100", date: "2026-10-08", method: "card", posId: pos.id, similarOk: true }));
    const ret = await api.post(`${W}/bank/accounts/${banka}/status`, { status: "passive" });
    assert.equal(ret.status, 409, JSON.stringify(ret.data));
    assert.match(ret.error, /Önce Banka → POS'ta bu POS'un Düzenle'sinden Bağlı Banka Hesabı'nı değiştirin, sonra aynı satırda çıkan Bekleyenleri Yeni Hesaba Taşı'ya basın\.$/);
  });

  it("b2: taksite sayılan çekin tutarı düzeltilince makbuz no aynı kalır, sonraki tahsilat sıradaki numarayı alır", async () => {
    const C = await cari("Kart Müşterisi");
    const kart = await must("kart", api.post(`${W}/plans`, { name: "Kart", accountId: C, total: "900", registeredOn: "2026-10-01", mode: "auto", count: "3", firstDue: "2026-11-10", coversBalance: false }));
    const evrak = await cek({ accountId: C, planId: kart.id, amount: "200", serialNo: "M-1" });
    const makbuzlar = async () => (await must("kart", api.get(`${W}/plans/${kart.id}`))).entries.map(item => [Number(item.receiptNo), item.amount]).sort((a, b) => a[0] - b[0]);
    const [[no]] = await makbuzlar();
    await must("tutar", api.put(`${W}/cheques/${evrak.id}`, { amount: "250" }));
    await must("tarih", api.put(`${W}/cheques/${evrak.id}`, { issueDate: "2026-10-02" }));
    assert.deepEqual(await makbuzlar(), [[no, 250]]);
    await must("nakit tahsilat", api.post(`${W}/plans/${kart.id}/entries`, { kind: "in", amount: "50", date: "2026-10-08", similarOk: true }));
    assert.deepEqual(await makbuzlar(), [[no, 250], [no + 1, 50]]);
    // Taksitten çıkarılıp yeniden sayılan çek yeni tahsilattır.
    await must("taksitten çıkar", api.put(`${W}/cheques/${evrak.id}`, { planId: "" }));
    await must("yeniden say", api.put(`${W}/cheques/${evrak.id}`, { planId: kart.id }));
    assert.deepEqual(await makbuzlar(), [[no + 1, 50], [no + 2, 250]]);
  });

  it("b3: alışa sonradan ciro çeki ekleyenin adı yazar; önceden ciro edilmiş çek ilk edenin adında kalır", async () => {
    const [M, T] = [await cari("Portföy Müşterisi"), await cari("Alış Yeri", "supplier")];
    const [ilk, ikinci] = [(await cek({ accountId: M, serialNo: "P-1", amount: "250,25" })).id, (await cek({ accountId: M, serialNo: "P-2", amount: "60" })).id];
    const govde = endorse => ({ kind: "purchase", number: "C-1", accountId: T, issueDate: "2026-10-05", lines: [{ name: "Mal", qty: 1, unitPrice: 1200, vatRate: 0, expenseCode: "other" }], payment: { ...bos, endorse }, force: true });
    const f = await must("alış", api.post(`${W}/invoices`, govde([ilk])));
    const zeynep = apiOf(await createUser(ctx.server, api.client, { username: "zeynep", role: "admin", name: "Zeynep" }));
    await must("Zeynep düzenler", zeynep.post(`${W}/invoices/${f.id}/edit`, govde([ilk, ikinci])));
    const yazan = id => store.get("SELECT u.display_name AS ad FROM account_entries e JOIN users u ON u.id = e.created_by WHERE e.account_id = ? AND e.source = 'cheque' AND e.source_id = ?", T, id)?.ad;
    const yonetici = store.get("SELECT display_name AS ad FROM users WHERE username = 'admin'").ad;
    assert.deepEqual([yazan(ilk), yazan(ikinci)], [yonetici, "Zeynep"]);
  });

  it("b4: transferde valör işlem tarihine boşaltılır; valörü zaten olmayan transfer değişmemiş sayılır", async () => {
    const oteki = (await openAccount(api, { bankName: "Garanti BBVA", name: "Ticari", kind: "demand", opening: acilis })).id;
    const govde = more => ({ type: "transfer", accountId: banka, toAccountId: oteki, amount: "500", date: "2026-10-06", feeAmount: "0", ...more });
    const valorlu = await must("transfer", api.post(`${W}/bank/transfers`, govde({ valueDate: "2026-10-07" })));
    const duzelt = (id, more) => must("düzelt", api.post(`${W}/bank/events/${id}/correct`, govde(more)));
    const yeni = await duzelt(valorlu.id, { valueDate: "2026-10-06" });
    assert.ok(yeni.next?.id && !yeni.unchanged);
    assert.equal(store.get("SELECT value_date AS gun FROM fin_events WHERE id = ?", yeni.next.id)?.gun || "", "");
    assert.equal((await duzelt(yeni.next.id, { valueDate: "2026-10-06" })).unchanged, true);
  });

  it("b13: WhatsApp gönderim işçisinin hatası şirketin Hata Kaydı'na yazılır; öbür şirketin kuyruğu sürer", async () => {
    const { app } = ctx.server;
    const kuyruk = app.context.whatsapp.queue;
    const adim = kuyruk.step;
    let oteki = 0;
    app.whatsapp.scheduler.register("öteki", { maintain: () => {}, step: async () => ({ did: false, waitMs: (oteki += 1) }) });
    kuyruk.step = async () => {
      throw new Error("kuyruk okunamadı");
    };
    try {
      for (let tur = 0; tur < 4; tur += 1) await app.whatsapp.scheduler.runOnce();
    } finally {
      kuyruk.step = adim;
      app.whatsapp.scheduler.unregister("öteki");
    }
    assert.ok(oteki > 0);
    assert.deepEqual({ ...store.get("SELECT route, message, method FROM error_log WHERE route = 'WhatsApp gönderimi'") }, { route: "WhatsApp gönderimi", message: "kuyruk okunamadı", method: "ARKA PLAN" });
  });
});
