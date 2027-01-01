// 2.5.8 (S-258-8 = A) — eski müşteriye yeni taksit: Yeni Borç kartının borcu BUGÜNE yazılır (tek kart, Toplu Taksitlendir, Excel); ilk vade geçmişteyse o güne; yazılan tarih değişmez. Var olan borcu
// taksite bölen kartta müşterinin kayıt tarihi aynen kalır. Yıl kilitliyken ve devirden sonra da yeni taksit açılır. Beklenen günler ELLE.
// DERS 59: "bütün kartlara bugünü yaz" Mevcut Borç ve stoktan satış hücrelerinde, "yalnız formu düzelt" toplu ve Excel hücrelerinde, "ilk vadeyi yok say" geçmiş vadeli hücrede düşer.
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { boot, pdfText } from "./banka-210-ortak.mjs";
import { devret } from "./fixtures/ikiz-255-ortak.mjs";
import { islemler, saat } from "./fixtures/para-254-ortak.mjs";
import { createLogger } from "../server/lib/logger.mjs";

const KAYIT = "2026-01-10";
const KASIM = "2026-11-05";
const OCAK = "2027-01-05";

describe("2.5.8 — yeni taksitin borcu bugüne yazılır", { timeout: 300_000 }, () => {
  const s = saat(KASIM);
  let side;
  // En çok iki şirket açılabildiğinden her sınama kendi sunucusunda.
  const kapat = () => side?.server.close();
  after(kapat);
  const kur = async ad => {
    await kapat();
    side = await boot({ log: createLogger("silent"), now: s.now });
    const p = islemler(side.api, (await side.api.post("/api/companies", { name: ad })).data.company.id);
    const { api, w, ok } = p;
    let no = 0;
    const eski = async () => (await ok("cari", api.post(w("accounts"), { name: `Eski ${no += 1}`, phone: `0532 000 00 ${10 + no}`, type: "customer", registeredOn: KAYIT }))).id;
    /** Carinin kartları: [kartın tarihi, cari ekstresine yazdığı borcun günü ya da null (yazmaz)]. */
    const oku = async C => {
      const cari = await ok("cari", api.get(w(`accounts/${C}`)));
      const out = [];
      for (const { id } of cari.plans) {
        const kart = await ok("kart", api.get(w(`plans/${id}`)));
        out.push([kart.registeredOn, cari.ledger.find(line => line.planId === id && line.debit > 0)?.date ?? null]);
      }
      return out;
    };
    const govde = (C, ek = {}) => ({ name: "Kart", accountId: C, total: "6000", mode: "auto", count: "3", firstDue: "2027-02-01", ...ek });
    const tek = async ek => { const C = await eski(); await ok("kart", api.post(w("plans"), govde(C, ek))); return C; };
    const toplu = async ek => {
      const C = await eski();
      const r = await ok("toplu", api.post(w("accounts/bulk-plan"), { ids: [C], amountMode: "fixed", total: "9000", count: "3", firstDue: "2027-02-01", everyMonths: "1", skipExisting: true, ...ek }));
      return [C, r.created];
    };
    const excel = async (C, basliklar, satir) => {
      const { name, phone } = await ok("cari", api.get(w(`accounts/${C}`)));
      const matrix = [["Ad Soyad", "Telefon", ...basliklar], [name, phone, ...satir]];
      const on = await ok("ön izleme", api.post(w("plans/import/preview"), { matrix }));
      return ok("yükleme", api.post(w("plans/import"), { matrix, headerAt: on.headerAt, roles: on.roles, fileName: "k.xlsx" }));
    };
    return { p, api, w, ok, eski, oku, tek, toplu, excel };
  };
  const TARIHSIZ = [["Toplam Tutar", "Taksit Sayısı", "İlk Vade"], ["6000", "3", "01.02.2027"]];

  it("5 Kasım: tek kart, toplu ve Excel bugüne; geçmiş ilk vade, yazılan ve Excel'deki tarih kendi gününe", async () => {
    const { oku, tek, toplu, excel, eski } = await kur("Kasım");
    assert.deepEqual(await oku(await tek()), [[KASIM, KASIM]], "tek kart, Yeni Borç");
    assert.deepEqual(await oku(await tek({ registeredOn: "2026-10-01" })), [["2026-10-01", "2026-10-01"]], "yazılan tarih");
    assert.deepEqual(await oku(await tek({ firstDue: "2026-10-15" })), [["2026-10-15", "2026-10-15"]], "ilk vade geçmişte");
    const [T, acilan] = await toplu();
    assert.deepEqual([acilan, await oku(T)], [1, [[KASIM, KASIM]]], "Toplu Taksitlendir, herkese aynı tutar");
    const E = await eski();
    await excel(E, ...TARIHSIZ);
    assert.deepEqual(await oku(E), [[KASIM, KASIM]], "Excel, tarih kolonu yok");
    const F = await eski();
    await excel(F, ["Kayıt Tarihi", "Toplam Tutar"], ["20.02.2026", "900"]);
    assert.deepEqual(await oku(F), [["2026-02-20", "2026-02-20"]], "Excel'deki tarih");
  });
  it("Mevcut Borç (tek ve toplu) ve stoktan taksitli satış: kartta müşterinin kayıt tarihi, borç kendi gününde", async () => {
    const { p, ok, api, w, eski, oku } = await kur("Mevcut");
    const C = await eski();
    await p.kayit(C, "debt", 6000, "2026-10-20");
    await ok("kart", api.post(w("plans"), { name: "Kart", accountId: C, total: "6000", mode: "auto", count: "3", firstDue: "2027-02-01", coversBalance: true }));
    assert.deepEqual(await oku(C), [[KAYIT, null]]);
    const D = await eski();
    await p.kayit(D, "debt", 6000, "2026-10-20");
    await ok("toplu", api.post(w("accounts/bulk-plan"), { ids: [D], amountMode: "balance", count: "3", firstDue: "2027-02-01", everyMonths: "1", skipExisting: true }));
    assert.deepEqual(await oku(D), [[KAYIT, null]]);
    const S = await eski();
    const urun = (await ok("ürün", api.post(w("stock"), { name: "Kablo", unit: "Adet", unitPrice: "10", openingQty: "100", openingCash: false, openingDate: "2026-10-01" }))).id;
    await ok("taksitli satış", api.post(w(`stock/${urun}/moves`), { kind: "out", qty: "10", unitPrice: "100", pay: "account", accountId: S, date: "2026-10-25", installments: { count: 2, firstDue: "2027-02-01" } }));
    const cari = await ok("cari", api.get(w(`accounts/${S}`)));
    assert.deepEqual([(await oku(S))[0][0], cari.ledger.filter(line => line.debit > 0).map(line => line.date)], [KAYIT, ["2026-10-25"]]);
  });
  for (const devirli of [false, true]) it(`5 Ocak, geçen yıl ${devirli ? "devredilmiş" : "kilitli"}: üç yol da reddedilmez, bugüne yazılır`, async () => {
    s.gun(KASIM);
    const { p, oku, toplu, excel, eski, ok, api, w } = await kur(`Ocak ${devirli}`);
    const [A, B] = [await eski(), await eski()];
    for (const C of [A, B]) await p.kayit(C, "debt", 100, KASIM);
    s.gun(OCAK);
    if (devirli) await devret(side.api, p.company);
    else await p.kilit("2026-12-31");
    await ok("kart", api.post(w("plans"), { name: "Kart", accountId: A, total: "6000", mode: "auto", count: "3", firstDue: "2027-02-01" }));
    assert.deepEqual(await oku(A), [[OCAK, OCAK]], "tek kart");
    await excel(B, ...TARIHSIZ);
    assert.deepEqual(await oku(B), [[OCAK, OCAK]], "Excel");
    const [T, acilan] = await toplu();
    assert.deepEqual([acilan, await oku(T)], [1, [[OCAK, OCAK]]], "toplu");
    const red = await api.post(w("plans"), { name: "Kart", accountId: A, total: "100", mode: "auto", count: "1", firstDue: "2026-12-15" });
    assert.equal(red.status, 409);
    assert.match(red.data?.error || red.error, /Borç Tarihi/, "ilk vade geçen yılda: ret, kutunun adıyla");
    await p.mutabakat("Ocak");
  });
  it("listelerde sütunun adı Kayıt / Borç Tarihi; ileri tarih reddi kutunun adıyla", async () => {
    s.gun(KASIM);
    const { p, api, w, tek, eski } = await kur("Liste");
    await tek();
    assert.equal((await p.rapor("taksit-kartlari", "planStatus=all")).headers[4], "Kayıt / Borç Tarihi");
    const pdf = await api.raw("GET", w("plans/liste.pdf"));
    assert.match(pdfText(pdf.buffer).replace(/\s+/g, " "), /Kayıt \/ Borç/);
    const red = await api.post(w("plans"), { name: "Kart", accountId: await eski(), total: "100", registeredOn: "2026-12-01" });
    assert.deepEqual([red.status, red.data?.error || red.error], [400, "Borç Tarihi ileri bir tarih olamaz."]);
  });
});
