// 2.5.8 S-258-48 (ET-61) — vergi no'su olmayan (ya da 11111111111) müşterinin kartta düzeltilen adı ve adresi, Düzenle ile kaydedilen belgeye geçer: fiş / fatura PDF'i, e-Arşiv, taslak.
// Belgeye AYRICA yazılmış alıcı düzenlemede korunur ve satışın iadesine geçer.
//
// NASIL BOZULUR: düzenlenmeyen belge değişmez · belgeye özel ad kart düzeltilince silinir · belgeye özel ad başka cariye taşınır · 11111111111'li carinin e-Arşivi eski adla gider ·
//   vergi no'su sonradan yazılır · özel adlı belgenin öbür bilgileri (adres) karttan gelmez · iade satışın alıcısını kaybeder
// "Hangi yanlış kod geçerdi?": saklı alıcıyı hep atan kod "belgeye özel ad" hücresinde, hep koruyan kod ilk üç hücrede düşer; bütün saklı alanları özel sayan kod adres hücresinde düşer.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { apiOf, must, pdfText } from "./banka-210-ortak.mjs";
import { OUR_VKN, startMockEdm } from "./einvoice-mock.mjs";
import { loginAdmin, startTestServer } from "./helpers.mjs";

const W = "/api/workspace";
const LINES = [{ name: "Terzilik Hizmeti", qty: 1, unitPrice: 500, vatRate: 20 }];
const alici = xml => (/<cac:AccountingCustomerParty>([\s\S]*?)<\/cac:AccountingCustomerParty>/.exec(xml)?.[1] || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

describe("2.5.8 ET-61 — düzeltilen ad belgeye geçer", () => {
  let edm;
  let server;
  let api;
  const oku = id => must("belge", api.get(`${W}/invoices/${id}`));
  const cari = async (more = {}) => (await must("cari", api.post(`${W}/accounts`, { name: "Yanlış Ahmed Yılmaz", type: "customer", partyKind: "person", city: "Ankara", district: "Çankaya", address: "Eski Sokak 1", force: true, allowDuplicate: true, ...more }))).id;
  const duzelt = async (id, more) => must("cari düzelt", api.put(`${W}/accounts/${id}`, { ...(await must("cari oku", api.get(`${W}/accounts/${id}`))), name: "Doğru Ahmet Yılmaz", address: "Yeni Sokak 2", ...more }));
  const fatura = (accountId, more = {}) => must("fatura", api.post(`${W}/invoices`, { scenario: "service_sale", accountId, lines: LINES, payment: { rest: "open" }, force: true, ...more }));
  const govde = (doc, more = {}) => ({ scenario: doc.scenario, kind: doc.kind, accountId: doc.accountId, issueDate: doc.issueDate, lines: LINES, payment: { rest: "open" }, updatedAt: doc.updatedAt, force: true, ...more });
  const duzenle = async (id, more) => must("düzenle", api.post(`${W}/invoices/${id}/edit`, govde(await oku(id), more)));
  const kisi = doc => [doc.party.name, doc.party.address];
  const pdf = async id => {
    const yanit = await api.raw("GET", `${W}/invoices/${id}/fatura.pdf`);
    assert.equal(yanit.status, 200);
    return pdfText(yanit.buffer).replace(/\s+/g, " ");
  };
  const listeAdi = async id => (await must("liste", api.get(`${W}/invoices?tab=sale&range=all`))).invoices.find(row => row.id === id)?.accountName;

  before(async () => {
    edm = await startMockEdm();
    server = await startTestServer({
      edocEnabled: true,
      env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" },
      fetchImpl: (input, init) => {
        assert.ok(String(input?.url || input).startsWith("http://127.0.0.1"), "test dış ağa çıkmaz");
        return fetch(input, init);
      },
    });
    api = apiOf(await loginAdmin(server));
    await must("ayar", api.put(`${W}/invoices/settings`, {
      seller: { name: "Deneme Ofis Ltd.", taxNo: OUR_VKN, taxOffice: "Çankaya", address: "Atatürk Blv. 1", district: "Çankaya", city: "Ankara", email: "bilgi@deneme.com.tr" },
      integrator: { env: "test", baseUrl: edm.url, username: "edmkullanici", password: "Gizli-Parola-1", senderAlias: "urn:mail:defaultgb@deneme.com.tr" },
    }));
  });
  after(async () => {
    await server?.close();
    await edm?.close();
  });

  it("vergi no'suz müşterinin fişi: düzenlenmeden değişmez, Düzenle ile yeni ad ve adres; PDF ve liste de", async () => {
    const id = await cari({ taxNo: "" });
    const belge = await fatura(id, { profile: "KAGIT" });
    const once = await oku(belge.id);
    await duzelt(id);
    assert.deepEqual(kisi(await oku(belge.id)), ["Yanlış Ahmed Yılmaz", "Eski Sokak 1"], "dokunulmayan belge değişmez");
    await duzenle(belge.id);
    const sonra = await oku(belge.id);
    assert.deepEqual(kisi(sonra), ["Doğru Ahmet Yılmaz", "Yeni Sokak 2"]);
    assert.deepEqual([sonra.number, sonra.totals?.payable ?? sonra.payable], [once.number, once.totals?.payable ?? once.payable], "numara ve tutar aynı");
    const metin = await pdf(belge.id);
    assert.ok(metin.includes("Doğru Ahmet Yılmaz") && metin.includes("Yeni Sokak 2") && !metin.includes("Yanlış Ahmed"), metin.slice(0, 600));
    assert.equal(await listeAdi(belge.id), "Doğru Ahmet Yılmaz");
  });

  it("taslak kaydedilince de karttaki ad", async () => {
    const id = await cari({ taxNo: "" });
    const taslak = await fatura(id, { profile: "KAGIT", status: "draft" });
    await duzelt(id);
    const doc = await oku(taslak.id);
    await must("taslağı kaydet", api.post(`${W}/invoices/${taslak.id}/issue`, govde(doc, { profile: "KAGIT" })));
    assert.deepEqual(kisi(await oku(taslak.id)), ["Doğru Ahmet Yılmaz", "Yeni Sokak 2"]);
  });

  it("belgeye ayrıca yazılmış ad korunur, yazılmamış adres karttan gelir; iade satışın alıcısını taşır; başka cariye geçmez", async () => {
    const id = await cari({ taxNo: "" });
    const satis = await fatura(id, { profile: "KAGIT", buyer: { name: "Özel Alıcı Can Kaya" } });
    assert.deepEqual(kisi(await oku(satis.id)), ["Özel Alıcı Can Kaya", "Eski Sokak 1"]);
    await duzelt(id);
    for (let kez = 0; kez < 2; kez += 1) await duzenle(satis.id); // ikinci düzenlemede de durur
    const doc = await oku(satis.id);
    assert.deepEqual(kisi(doc), ["Özel Alıcı Can Kaya", "Yeni Sokak 2"]);
    const iade = await must("iade", api.post(`${W}/invoices`, { kind: "sale_return", scenario: "sale_return", originalId: satis.id, accountId: id, lines: [{ originLineId: doc.lines[0].id, qty: 1 }], payment: { rest: "open" }, force: true }));
    assert.equal((await oku(iade.id)).party.name, "Özel Alıcı Can Kaya");
    assert.match(await pdf(iade.id), /Özel Alıcı Can Kaya/);
    await must("iade sil", api.del(`${W}/invoices/${iade.id}`, { reason: "deneme" }));
    const baska = await cari({ name: "Başka Müşteri", taxNo: "" });
    await duzenle(satis.id, { accountId: baska });
    assert.deepEqual(kisi(await oku(satis.id)), ["Başka Müşteri", "Eski Sokak 1"]);
  });

  it("vergi no'su sonradan yazılan müşteride belge kartın kendisidir", async () => {
    const id = await cari({ taxNo: "" });
    const belge = await fatura(id, { profile: "KAGIT", buyer: { name: "Özel Alıcı" } });
    await duzelt(id, { taxNo: "10000000146" });
    await duzenle(belge.id);
    const { party } = await oku(belge.id);
    assert.deepEqual([party.name, party.address, party.taxNo], ["Doğru Ahmet Yılmaz", "Yeni Sokak 2", "10000000146"]);
  });

  it("11111111111'li müşterinin sonra gönderilen e-Arşivi yeni ad ve adresle gider", async () => {
    await must("e-Belge açık", api.put(`${W}/invoices/settings`, { efatura: true, earsiv: true }));
    const id = await cari({ taxNo: "11111111111" });
    const belge = await fatura(id, { eSend: "later" });
    await duzelt(id);
    await duzenle(belge.id, { eSend: "later" });
    const doc = await oku(belge.id);
    assert.equal(doc.profile, "EARSIVFATURA");
    await must("gönder", api.post(`${W}/invoices/${belge.id}/send`, { updatedAt: doc.updatedAt }));
    const giden = alici(edm.state.sent.at(-1).xml);
    assert.match(giden, /Yeni Sokak 2/);
    assert.match(giden, /Doğru Ahmet Yılmaz/);
    assert.doesNotMatch(giden, /Yanlış|Eski Sokak/);
  });
});
