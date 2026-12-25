// 2.5.5 go — KARŞILIĞINI YAZ: adaylar ve toplu yazma (S-PG-5 / S-PG-6 / S-DKKCSE-1 / S-KS35-3; go-sunucu-girdi.md §5 hücre 11, 12, 13, 16b, 17, 18; istek ve cümleler go-sozlesme.md §5).
// DERS 59: 9.000 − 2.000 → 7.000 (brüt yazan 9.000, bakiye −2.000); ikinci yazım var olan satırı BÜYÜTÜR (ikinci satır açan sil + geri al sonrası 3.000 borçlu); 13'te A 4.000 saklanır (0 sayan
// kod düzeltmede 4.000 alacaklı bırakır); 17'de 4.000 / 2.500 / 1.500 / 700 her toplamı ayırır. Eski kodda (t255-zemin) kırmızı: istek yok (404).
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openAccount } from "./banka-210-hesap-ortak.mjs";
import { apiOf } from "./banka-210-ortak.mjs";
import { bitir, oturum, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { kos } from "./fixtures/ikiz-255-ortak.mjs";
import { islemler } from "./fixtures/para-254-ortak.mjs";
import { ACC, AVANS, TODAY, bootGO, esit, must, red } from "./gider-odemesi-255-ortak.mjs";
import { createUser } from "./helpers.mjs";

const NEDEN = {
  customer: "Müşteri carisi",
  cheque: "Çek / senetle yapılan ödemenin karşılığı buradan yazılmaz; Alacak Yaz ile borcu girin.",
  linked: "Bu ödeme bir faturaya bağlı; fazlası giderse Kapatılacak Fatura'yı Otomatik yapıp yeniden deneyin.",
  pos: "POS İadesi gider ödemesi değildir.",
  closed: "Bu ödemenin karşılığı girilmiş ya da ödeme kapanmış.",
  devir: "Bu ödeme devredilen yılın kaydı: karşılığını o yıla yazmak için Yönetim › Yıl Sonu Devri'nde Devri Yenile'yi kullanın; bu yılın gideriyse Alacak Yaz ile girin.",
};
const kilitli = gun => `Dönem kilitli (${gun}'ya kadar) — önce Dönem Kilidi'ni kaldırın`;
const kalem = (entryId, amount, expenseCode = "rent") => ({ entryId, amount, expenseCode });

describe("2.5.5 go — Karşılığını Yaz (kilitsiz)", () => {
  let go;
  before(async () => {
    go = await bootGO();
  });
  after(() => go?.server.close());

  it("11 — kalemin KALANI yazılır (7.000), tarihi ödemenin günü; aynı istek iki kez → ikinci satır yok", async () => {
    const id = await go.cari("T11 Kalan");
    const { entryId: p } = await go.odeme(id, 9000, "2026-10-16", { note: "Ekim" });
    await go.alacak(id, 2000, "2026-10-20");
    const aday = await go.adaylar(`?entryId=${p}`);
    esit(aday.types.length, 16); // S-MMI-4 = A: Finansman Gideri eklendi
    esit(aday.items, [{ entryId: p, accountId: id, accountName: "T11 Kalan", refNo: aday.items[0].refNo, date: "2026-10-16", note: "Ekim", amount: 7000, entryAmount: 9000, expenseCode: "other", code: "", reason: "" }]);
    esit(aday.total, 7000);
    const istek = { requestId: "go-toplu-000000000011" };
    const yazilan = await must("yaz", go.karsiliginiYaz([kalem(p, 7000)], istek));
    esit(yazilan, { written: [{ entryId: p, accountId: id, amount: 7000 }], skipped: [], total: 7000 });
    esit(await must("yinele", go.karsiliginiYaz([kalem(p, 7000)], istek)), { written: [], skipped: [], total: 0, replayed: true });
    esit(go.karsilik(p).map(row => [row.amount, row.date, row.tur, row.note]), [[7000, "2026-10-16", "rent", "Ekim"]]);
    esit(await go.bakiye(id), 0);
    esit((await go.kart(id)).entries.find(row => row.id === p).expense, { code: "rent", label: "Kira", amount: 7000, open: 2000 });
    esit((await go.adaylar(`?entryId=${p}`)).items.map(row => [row.code, row.reason, row.amount]), [["closed", NEDEN.closed, 0]]);
    esit((await go.adaylar("?entryId=yok")).items, []);
    await go.mutabakat("T11");
  });

  it("12 — işaretli ödemede yeniden doğan avans: var olan karşılık BÜYÜR (tek satır 12.000); sil + geri al aynı", async () => {
    const id = await go.cari("T12 Büyür", "supplier");
    const alacak = await go.alacak(id, 3000, "2026-10-01");
    const { entryId: p } = await go.gider(id, 12000, "2026-10-16");
    await go.sil(id, alacak.entryId);
    const kart = await go.kart(id);
    esit([kart.totals.balance, kart.entries.find(row => row.id === p).avansLeft], [3000, 3000]);
    esit((await go.vade(id)).map(row => [row.amount, row.label]), [[3000, AVANS]]);
    const aday = await go.adaylar(`?entryId=${p}`);
    esit(aday.items.map(row => [row.amount, row.entryAmount, row.expenseCode, row.code]), [[3000, 12000, "rent", ""]]);
    await must("yaz", go.karsiliginiYaz([kalem(p, 3000)]));
    esit(go.karsilik(p).map(row => row.amount), [12000]);
    esit(await go.bakiye(id), 0);
    await go.sil(id, p);
    await go.geriAl(p);
    esit([go.karsilik(p).map(row => row.amount), await go.bakiye(id)], [[12000], 0]);
  });

  it("13 — alış 4.000 sonra Karşılığını Yaz: K 5.000; ödeme 6.000 yapılınca K 2.000, bakiye 0, faturanın Kalan'ı 0", async () => {
    const id = await go.cari("T13 Alış", "supplier");
    const { entryId: p } = await go.odeme(id, 9000, "2026-10-16");
    const fatura = await go.alis(id, 4000, "2026-10-20");
    esit((await must("yaz", go.karsiliginiYaz([kalem(p, 5000)]))).total, 5000);
    esit((await go.duzelt(id, p, { amount: 6000 })).expenseWritten, { amount: 2000, open: 4000 });
    esit([await go.bakiye(id), await go.faturaKalan(fatura.id)], [0, 0]);
  });

  it("18 — kalemlerden biri arada silindi: 409 expense-stale, HİÇBİRİ yazılmaz; kalanı değişen de öyle", async () => {
    const id = await go.cari("T18 Bayat");
    const a = (await go.odeme(id, 400, "2026-10-16")).entryId;
    const b = (await go.odeme(id, 600, "2026-10-17")).entryId;
    const cumle = "Seçilen ödemelerden birinin kalanı değişti; hiçbiri yazılmadı. Listeyi yenileyip yeniden deneyin.";
    red(await go.karsiliginiYaz([kalem(a, 400), kalem(b, 500)]), 409, "expense-stale", cumle);
    await go.sil(id, b);
    red(await go.karsiliginiYaz([kalem(a, 400), kalem(b, 600)]), 409, "expense-stale", cumle);
    esit([go.karsilik(a).length, await go.bakiye(id)], [0, 400]);
  });

  it("19 — havale ile ödenmiş giderin karşılığını, banka hareketi yetkisi kaldırılmış muhasebe kullanıcısı da yazar (işaret ödemenin parasını değiştirmez); tutarını yine değiştiremez", async () => {
    const hesap = await openAccount(go.api, { bankName: "Akbank", name: "Vadesiz", kind: "demand", currency: "TRY", opening: { date: "2026-10-01", amount: "50000", confirmed: true } });
    const id = await go.cari("T19 Havale");
    const { entryId: p } = await go.odeme(id, 3000, "2026-10-16", { method: "bank", bankAccountId: hesap.id });
    const muhasebe = apiOf(await createUser(go.server, go.api.client, { username: "bankasiz", role: "muhasebe" }));
    const hedef = (await must("kullanıcılar", go.api.get("/api/admin/users"))).find(user => user.username === "bankasiz");
    esit((await go.api.client.patch(`/api/admin/users/${hedef.id}`, { grants: { add: [], remove: ["bank.move"] } })).status, 200);
    esit((await must("yaz", muhasebe.post(`${ACC}/expense-offsets`, { items: [kalem(p, 3000)] }))).total, 3000);
    esit([go.karsilik(p).map(row => row.amount), await go.bakiye(id)], [[3000], 0]);
    red(await muhasebe.put(`${ACC}/${id}/entries/${p}`, { amount: "2500" }), 403, "bank-permission");
    await go.mutabakat("T19");
  });

  it("girdi: 0 kalem, 501 kalem, aynı ödeme iki kez, listede olmayan tür reddedilir", async () => {
    const id = await go.cari("T Girdi");
    const { entryId: p } = await go.odeme(id, 400, "2026-10-16");
    esit((await go.karsiliginiYaz([])).status, 400);
    esit((await go.karsiliginiYaz(Array.from({ length: 501 }, (_, i) => kalem(`x${i}`, 1)))).status, 400);
    esit((await go.karsiliginiYaz([kalem(p, 400), kalem(p, 400)])).status, 400);
    red(await go.karsiliginiYaz([kalem(p, 400, "asset")]), 400, "expense-code-invalid");
    esit(go.karsilik(p).length, 0);
    red(await go.api.get(`${ACC}/${id}/open-payable?date=2026-02-30`), 400, undefined);
    red(await go.api.get(`${ACC}/${id}/open-payable`), 400, undefined);
  });

  it("16b — Müşteri'ye ÇEKLE ödeme: neden 'Müşteri carisi' (çek nedeninden önce); bağlı ve POS nedenleri", async () => {
    const m = await go.cari("T16b Müşteri", "customer");
    await go.cek(m, 700, TODAY);
    const satir = (await go.adaylar()).items.find(row => row.accountId === m);
    esit([satir.code, satir.reason, satir.amount], ["customer", NEDEN.customer, 700]);
    const s = await go.cari("T Bağlı", "supplier");
    const fatura = await go.alis(s, 100, "2026-10-10");
    const { entryId: p } = await go.odeme(s, 250, "2026-10-16", { invoiceId: fatura.id });
    esit((await go.adaylar(`?entryId=${p}`)).items.map(row => [row.code, row.reason, row.amount]), [["linked", NEDEN.linked, 150]]);
  });
});

describe("2.5.5 go — Karşılığını Yaz (Dönem Kilidi)", () => {
  it("17 — kilit 31.10: yazılan 1 / 2.500; yazılamayan 3, üç ayrı neden", async () => {
    const go = await bootGO();
    try {
      const d1 = await go.cari("T17 Kilitli");
      const a = (await go.odeme(d1, 4000, "2026-10-10")).entryId;
      const d2 = await go.cari("T17 Açık", "other");
      const b = (await go.odeme(d2, 2500, TODAY)).entryId;
      const s = await go.cari("T17 Çek", "supplier");
      await go.cek(s, 1500, TODAY);
      const m = await go.cari("T17 Müşteri", "customer");
      await go.odeme(m, 700, TODAY);
      await go.kilit("2026-10-31");
      const liste = await go.adaylar();
      esit(liste.total, 2500);
      esit(liste.items.map(row => [row.accountName, row.amount, row.code, row.reason]), [
        ["T17 Kilitli", 4000, "locked", kilitli("31.10.2026")],
        ["T17 Açık", 2500, "", ""],
        ["T17 Çek", 1500, "cheque", NEDEN.cheque],
        ["T17 Müşteri", 700, "customer", NEDEN.customer],
      ]);
      const sonuc = await must("yaz", go.karsiliginiYaz(liste.items.map(row => kalem(row.entryId, row.amount, row.expenseCode))));
      esit([sonuc.written, sonuc.total, sonuc.skipped.map(row => row.code).sort()], [[{ entryId: b, accountId: d2, amount: 2500 }], 2500, ["cheque", "customer", "locked"]]);
      esit([go.karsilik(a).length, await go.bakiye(d1), await go.bakiye(d2), await go.bakiye(s), await go.bakiye(m)], [0, 4000, 0, 1500, 700]);
      // Kilitli dönemdeki işaretli / işaretsiz ödeme düzeltilemez; kilidin ötesi olağan.
      esit((await go.duzeltIste(d1, a, { expense: true, expenseCode: "rent" })).code, "period-locked");
      await go.mutabakat("T17");
    } finally {
      await go.server.close();
    }
  });
});

// Son inceleme (ms-255 ORTA 2): tedarikçiye iade edilen malın alacağı da "karşılığı girilmemiş ödeme" görünür (iade kendi faturasını kapatır, ödeme açığa çıkar); gider yazılırsa alacak kaybolur.
// returnDue yalnız uyarıdır, tutar / bakiye / yazma kuralı değişmez. DERS 59 — sayılar: alış 1.000 + 200, iade 300 + 60 = 360 (KDV'siz sayan 300); 1.500 ödemede kalan 660'ın 360'ı; sonradan 100 borç → 260'ın
// 260'ı (en küçüğü almayan 360); parası geri alınan iade + yeni 500 → uyarı yok (geri alınanı saymayan 360); tamamı iade → 1.200; iptal edilen iade ve iadesiz ödeme → uyarı yok.
describe("2.5.5 — Karşılığını Yaz: alıştan iade alacağı uyarısı", () => {
  it("20 — uyarı yalnız geri alınmamış iade kadar; iadesiz avansta, parası alınmış ya da iptal edilmiş iadede yok; yazma kuralı aynı", async () => {
    const go = await bootGO();
    try {
      const { api } = go;
      const alis = async (ad, odenen) => {
        const id = await go.cari(ad, "supplier");
        const lines = [{ name: "Mal", qty: 1000, unitPrice: 1, discountRate: 0, vatRate: 20, expenseCode: "other" }];
        const fatura = await must("alış", api.post("/api/workspace/invoices", { kind: "purchase", accountId: id, number: ad.replace(/\W/g, ""), issueDate: "2026-10-01", lines, payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }));
        if (odenen) await go.odeme(id, odenen, "2026-10-05");
        return { id, fatura };
      };
      const iade = async (fatura, net, cash = []) => {
        const { lines } = await must("fatura", api.get(`/api/workspace/invoices/${fatura.id}`));
        return must("iade", api.post("/api/workspace/invoices", { kind: "purchase_return", originalId: fatura.id, issueDate: "2026-10-10", lines: [{ originLineId: lines[0].id, qty: net }], payment: { cash, cheques: [], endorse: [], rest: "open" }, force: true }));
      };
      const kisa = await alis("T20 İade", 1200);
      await iade(kisa.fatura, 300);
      const fazla = await alis("T20 Fazla", 1500);
      await iade(fazla.fatura, 300);
      const borclu = await alis("T20 Borçlu", 1200);
      await iade(borclu.fatura, 300);
      await go.alacak(borclu.id, 100, "2026-10-15");
      const tamami = await alis("T20 Tamamı", 1200);
      await iade(tamami.fatura, 1000);
      const alindi = await alis("T20 Alındı", 1200);
      await iade(alindi.fatura, 300);
      await go.yaz(alindi.id, { kind: "in", amount: 360, date: "2026-10-12" });
      await go.odeme(alindi.id, 500, "2026-10-20");
      const iptal = await alis("T20 İptal", 1500);
      const vazgecilen = await iade(iptal.fatura, 300);
      await must("iadeyi iptal et", api.post(`/api/workspace/invoices/${vazgecilen.id}/cancel`, { reason: "Yanlış belge" }));
      const avans = await go.cari("T20 Avans", "other");
      await go.odeme(avans, 700, "2026-10-20");
      // dk-inceleme-1 İ-1: iade alacağı yeni alışla kapanmışsa ya da iadeden sonra ayrı bir avans verilmişse o avans uyarı almaz; iadeden sonra tam ödenen iadeli fatura alır.
      const kapandi = await alis("T20 Kapandı", 1200);
      await iade(kapandi.fatura, 300);
      await go.alacak(kapandi.id, 360, "2026-10-12");
      await go.odeme(kapandi.id, 700, "2026-10-20");
      const ayri = await alis("T20 Ayrı", 1200);
      await iade(ayri.fatura, 300);
      await go.odeme(ayri.id, 500, "2026-10-20");
      const sonradan = await alis("T20 Sonradan", 0);
      await iade(sonradan.fatura, 300);
      await go.odeme(sonradan.id, 1200, "2026-10-14");
      const liste = await go.adaylar();
      const oku = id => liste.items.filter(row => row.accountId === id).map(row => [row.amount, row.returnDue ?? null, row.code]);
      esit([kisa.id, fazla.id, borclu.id, tamami.id, alindi.id, iptal.id, avans].map(oku), [[[360, 360, ""]], [[660, 360, ""]], [[260, 260, ""]], [[1200, 1200, ""]], [[500, null, ""]], [[300, null, ""]], [[700, null, ""]]]);
      esit([kapandi.id, ayri.id, sonradan.id].map(oku), [[[700, null, ""]], [[360, 360, ""], [500, null, ""]], [[360, 360, ""]]]);
      esit(liste.total, 360 + 660 + 260 + 1200 + 500 + 300 + 700 + 700 + 860 + 360);
      const [eski, yeni] = liste.items.filter(row => row.accountId === ayri.id);
      esit([(await go.adaylar(`?entryId=${eski.entryId}`)).items.map(row => row.returnDue), (await go.adaylar(`?entryId=${yeni.entryId}`)).items.map(row => row.returnDue)], [[360], [undefined]]);
      const [satir] = liste.items.filter(row => row.accountId === kisa.id);
      esit((await go.adaylar(`?entryId=${satir.entryId}`)).items[0].returnDue, 360);
      // Uyarıdır, engel değildir: kullanıcı kendisi seçerse yazılır.
      esit((await must("yaz", go.karsiliginiYaz([kalem(satir.entryId, 360)]))).total, 360);
      esit(await go.bakiye(kisa.id), 0);
      await go.mutabakat("T20");
    } finally {
      await go.server.close();
    }
  });
});

describe("2.5.5 go — Karşılığını Yaz (devredilmiş dosya)", () => {
  it("geçen yılın avansı yazılmaz, nedeni ne yapılacağını söyler; söylediği iki yol da (Alacak Yaz, Devri Yenile) kalemi kapatır; müşteriye ödemede o yol söylenmez", async () => {
    const avans = (ad, tur, tutar) => ["2026-12-10", async (p, o) => { o.T = await p.cari(ad, tur); await p.kayit(o.T, "out", tutar, "2026-12-10"); }];
    const { ek } = await kos({
      devirli: true, raporlu: false, okumalar: ["2027-01-20"],
      hucreler: { A: { adim: [avans("Ev Sahibi", "other", 900)] }, B: { adim: [avans("Depo Sahibi", "supplier", 700)] }, M: { adim: [avans("Müşteri", "customer", 500)] } },
      sonra: async ({ p, O, side, company }) => {
        const adaylar = async kim => (await kim.ok("adaylar", kim.api.get(kim.w("accounts/expense-candidates")))).items;
        const oku = async no => (await adaylar(p)).filter(row => row.accountId === O[no].T).map(row => [row.amount, row.code, row.reason]);
        const bakiye = async no => (await p.ok("cari", p.api.get(p.w(`accounts/${O[no].T}`)))).totals.balance;
        const once = [await oku("A"), await oku("B"), await oku("M")];
        await p.kayit(O.A.T, "credit", 900, "2027-01-15");
        const alacakla = [await oku("A"), await bakiye("A")];
        const job = await yenileBaslat(side.api, company);
        const o = islemler(side.api, company, url => oturum(url, company, job));
        const kalemler = (await adaylar(o)).filter(row => row.accountId === O.B.T);
        await o.ok("oturumda yaz", o.api.post(o.w("accounts/expense-offsets"), { items: kalemler.map(row => kalem(row.entryId, row.amount)) }));
        const musteri = (await adaylar(o)).filter(row => row.accountId === O.M.T).map(row => row.code); // oturumda da yazılamaz (S-KS35-3): yeni yılda 'Devri Yenile' denseydi sonuç vermezdi
        const son = await bitir(side.api, job);
        await p.mutabakat("yenilemeden sonra");
        return { once, musteri, alacakla, yenile: [son.state, await oku("B"), await bakiye("B"), await bakiye("A")] };
      },
    });
    esit(ek, { once: [[[900, "devir", NEDEN.devir]], [[700, "devir", NEDEN.devir]], [[500, "customer", NEDEN.customer]]], musteri: ["customer"], alacakla: [[], 0], yenile: ["done", [], 0, 0] });
  });
});
