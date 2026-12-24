// 2.5.4 (BM-254-IKI-KART; S-KD3-3 = a, KULLANICI: devirli dosyanın borç sırası devirsizinkiyle aynıdır): birden çok taksit kartı olan müşteride devirden sonra her kartın ödenen / kalan taksitleri
// ve gecikmiş borç devirsiz dosyadakiyle aynıdır.
// Eski davranış (2.5.2 ve 2.5.3): kartların borcu devirde tek net satırdı; ödemenin hangi karta gittiği yazılmadığından net bütün kartlara en geç vadeden geriye dağılıyordu (I1: gecikmiş 300 yerine 0).
// KÂHİN (ders 5): iki dosyada AYNI adımlar — biri devredilmez, öbürü programın KENDİ devriyle devredilir; beklenen sayılar ayrıca ELLE (bağsız ödeme alındığı gün ortada olan en eski vadeye).
// DERS 59 — hangi yanlış kod hangi hücrede kırmızı: payı hiç okumayan: I1, I2, I4, I5; yalnız faturalı kartı ele alan: I2; 'ilk kart önce': I3; tam taksit varsayan: I4; iki kartla sınırlı: I5; payı yeni yılın
//   parasına da uygulayan: I6; iadeyi paydan düşmeyen: I7 / I7b; şüpheliyi paya katan: I8b; payı taksit kimliğine bağlayan: I10; payı netin önüne geçiren: I11;
//   payı yalnız ilk devirde yazan: I13; alanı carisiz kartta da pay yapan: I14; 2.5.3'ün alanını yeni anlamla okuyan: I12.
// Y1–Y13: devirden SONRA kart yeniden dağıtılır ya da kapatılır — devirsiz dosyada para, alındığı gün açık olan kartlara bugünkü vade sırasıyla gider, yalnız bir kart açıkken alınan para o kartındır.
//   Payı devirdeki kalanda donduran: Y1, Y2, Y3, Y4, Y6, Y7, Y8; yalnız 2.5.3'ün kuralı: Y3, Y5; üç kartta 'hepsi açıkken alınan' ölçüsüyle yetinen: Y4, yalnız gevşek ölçüyle yetinen: Y8;
//   önceki devrin parasını unutan: Y6; kart açılmadan alınmış parayı yer değiştirir sayan: Y9, Y9b; kartın iadesini ya da kendi tahsilatını yer değiştirir sayan: Y12, Y13; K'de kapanmış kartın kalanını dağıtmayan: Y11;
//   paylar nete yetmezse artanı dağıtmayan: P.
// Z1–Z3: kartın şüpheliye alınmış payı devirde ayrı satırdır; yeni yılda şüpheliden çıkınca kartın GÜNCEL taksitinin vadesiyle ve taksitle tek borç sayılır (2.5.3: eski vadeyle, ayrı borç).
//   Yalnız ilk yıl: İKİNCİ devir o payı karta geri yazmaz, kartta ödenmiş görünür (2.5.3'te de; BİLİNEN SINIR).
// K1–K20 (BM-254-IK-KOK, -UC-DUZELTME): kartın şüpheliye alınmış payı borç sırasında kartın KENDİ taksitidir; kartın kendi tahsilatı en eski VADEDEN kapatır.
//   Tahsilatı taksit sırasıyla düşen (bölünmemiş kalanı sona bırakan): K1, K2, K3; payı karta geri koymayan ya da kartın açılışını o kadar azaltmayan: K4–K15, I8, I8b, Y7, Z1–Z3;
//   taksiti silinmiş payı yerleştirmeyen: K4, K4b, K7, K9, K10, K15, Z1, taksiti duran paydan ÖNCE yerleştiren: K15 (bölünmemiş kalandakini unutan: K15b), kartı tahmin eden: K16; geri ödenen tahsilatın kilit izini silmeyen: K17; eşit vadede payın satırını okumayan: K12b, yalnız 'önce gelir' diyen: K12; payı Mahsup Et'te aday gösteren: K13;
//   iki kartın taksiti aynı güne gelince şüpheli payı olanı öne alan: K18, K18b, K18c, K20, K20b, araya giren faturayı unutan: K20b, K20c; aynı vadede kalemin kendi belge gününe
//   bakmayan: K21–K21d, K23, K24b, faturasız şüpheli payın gününü bilmeyen: K24, K24b; aynı gün açılmış iki kartta payı olanı öne alan: K22–K22c; iki kartın da payı ortada kalınca hiçbirini yerleştirmeyen: K19;
//   ikinci devirde kalemin kendi belge gününü yazmayan: K30–K30e;
//   Mahsup Et'e bağlı payı da taşıyan, net satırın tuttuğu yeri boş sayan, sığmayan payı da karta katan: I12 (2.5.3'ün dosyası). İade kuralı (S-P345F-1): devir-p345e-matris-253.
// I7 / I7b: devirden sonraki iadede kartın TOPLAMI devirli dosyada küçülmez (bugünkü görünüm); yalnız kalan karşılaştırılır.
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { after, before, describe, it } from "node:test";
import { createAccountLines } from "../server/lib/account-lines.mjs";
import { accountLedger } from "../server/lib/accounts.mjs";
import { keepOnCards } from "../server/lib/obligation-queue.mjs";
import { boot } from "./banka-210-ortak.mjs";
import { bitir, read, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { previewOf } from "./fixtures/devir-d4b1-ortak.mjs";
import { waitJob } from "./fixtures/devir-d4b2-ortak.mjs";
import { liveOf } from "./fixtures/devir-d4c1-ortak.mjs";
import { islemler, kurus, saat } from "./fixtures/para-254-ortak.mjs";
import { bootVersion, tagsAvailable } from "./guvenilirlik/surumler.mjs";
import { removeTestDir } from "./helpers.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const ESKI = "v2.5.3";
const [OCAK, SUBAT] = ["2027-01-20", "2027-02-20"];
const [OCAK28, SUBAT28] = ["2028-01-20", "2028-02-20"];
const DEVIR_GUNLERI = { "2027-01-05": "2026-12-31", "2028-01-05": "2027-12-31" };

// ---- adımlar: [gün, işlev(p, o)] — o.k: kartlar, o.f: faturalar (açılış sırasıyla) ----
const taksitli = (count, firstDue) => ({ cash: [], rest: "installments", installments: { count, firstDue, everyMonths: 1 } });
const faturaKarti = (gun, adet, ilkVade) => [gun, async (p, o) => {
  const f = await p.fatura(o.C, gun, adet, taksitli(adet, ilkVade));
  o.f.push(f);
  o.k.push((await p.ok("fatura", p.api.get(p.w(`invoices/${f.id}`)))).planId);
}];
const karti = (gun, adet, fiyat, ilkVade) => [gun, async (p, o) => {
  const f = await p.fatura(o.C, gun, adet, taksitli(adet, ilkVade), { fiyat });
  o.k.push((await p.ok("fatura", p.api.get(p.w(`invoices/${f.id}`)))).planId);
}];
const elKarti = (gun, adet, ilkVade) => [gun, async (p, o) => { o.k.push(await p.kart(o.C, gun, adet * 300, adet, ilkVade)); }];
/** gun'de açılan, Kayıt Tarihi kayit olan Mevcut Borcu Taksitlendir kartı. */
const borcKarti = (gun, kayit, tutar, adet, ilkVade) => [gun, async (p, o) => { o.k.push(await p.borcKarti(o.C, kayit, tutar, adet, ilkVade)); }];
const tahsilat = (gun, tutar) => [gun, (p, o) => p.kayit(o.C, "in", tutar, gun)];
const odeme = (gun, tutar) => [gun, (p, o) => p.kayit(o.C, "out", tutar, gun)];
const kartPut = (sira, url, body, method = "post") => (p, o) => p.ok(url || "kart", p.api[method](p.w(`plans/${o.k[sira]}${url}`), body));
const dagit = (gun, sira, count, firstDue) => [gun, kartPut(sira, "/distribute", { count, firstDue, everyMonths: 1 })];
const iade = (gun, sira) => [gun, (p, o) => p.iade(o.C, o.f[sira], gun, 1)];
const karttan = (gun, sira, tutar) => [gun, (p, o) => p.karttan(o.C, tutar, gun, o.k[sira])];
const supheli = (gun, tutar) => [gun, (p, o) => p.supheli(o.C, tutar, gun)];
const acikFatura = (gun, fiyat, vade) => [gun, (p, o) => p.fatura(o.C, gun, 1, { rest: "open" }, { fiyat, vade })];
const borcYaz = (gun, tutar, vade = "") => [gun, (p, o) => p.kayit(o.C, "debt", tutar, gun, vade ? { dueDate: vade } : {})];
/** + Tahsilat, 'Kapatılacak Fatura' = carinin listedeki ilk faturası (devirli dosyada arşivdeki faturanın devir kalemi). */
const faturayaBagli = (gun, tutar) => [gun, async (p, o) => p.kayit(o.C, "in", tutar, gun, { invoiceId: (await p.secici(o.C))[0].id })];
/** + Tahsilat, 'Kapatılacak Fatura' = 300'lük fatura (tutarıyla bulunur; devirli dosyada devir kalemi). */
const ikinciyeBagli = (gun, tutar) => [gun, async (p, o) => p.kayit(o.C, "in", tutar, gun, { invoiceId: (await p.secici(o.C)).find(row => row.tutar === 30000 || row.kalan === 30000).id })];
/** Aynı gün yazılan iki belgenin kayıt anı kesin ayrılsın (kayıt anı eşitse sıra rastgele kimliktir). */
const araVer = gun => [gun, () => new Promise(resolve => { setTimeout(resolve, 1100); })];
/** Kartın no'lu taksiti (0'dan): govde verilirse düzenlenir, verilmezse silinir. */
const taksitIsle = (gun, sira, no, govde = null) => [gun, async (p, o) => {
  const { items } = await p.ok("kart", p.api.get(p.w(`plans/${o.k[sira]}`)));
  const url = p.w(`plans/${o.k[sira]}/items/${items[no].id}`);
  await p.ok("taksit", govde ? p.api.put(url, govde) : p.api.del(url));
}];
const supheliyiCoz = gun => [gun, async (p, o) => {
  const { records } = await p.ok("şüpheli kayıtlar", p.api.get(p.w(`accounts/${o.C}/doubtful`)));
  await p.ok("Şüpheliden Çıkar", p.api.post(p.w(`accounts/${o.C}/doubtful/${records.find(row => row.status === "open").id}/release`), { date: gun, reason: "other", note: "x" }));
}];
const kaydiCoz = (gun, tutar) => [gun, async (p, o) => {
  const { records } = await p.ok("şüpheli kayıtlar", p.api.get(p.w(`accounts/${o.C}/doubtful`)));
  await p.ok("Şüpheliden Çıkar", p.api.post(p.w(`accounts/${o.C}/doubtful/${records.find(row => kurus(row.amount) === tutar * 100).id}/release`), { date: gun, reason: "other", note: "x" }));
}];
const A = faturaKarti("2026-12-01", 3, "2027-02-01");
const B = faturaKarti("2026-12-20", 2, "2027-01-15");
const I1 = [A, tahsilat("2026-12-05", 600), B];
const UC_KALEM = [acikFatura("2026-12-01", 200, "2027-02-10"), karti("2026-12-02", 1, 300, "2027-02-10"), karti("2026-12-03", 1, 100, "2027-01-15"), supheli("2026-12-10", 300),
  taksitIsle("2027-01-11", 1, 0, { dueDate: "2027-02-10" })];
// beklenen: { gün: [bakiye, gecikmiş, kart başına taksit kalanları] } — TL.
const HUCRELER = {
  T1: { ad: "tek kart", adim: [A, tahsilat("2026-12-05", 450)], beklenen: { [OCAK]: [450, 0, "0/150/300"], [SUBAT]: [450, 0, "0/150/300"] } },
  I1: { ad: "kart A, ödeme 600, sonra kart B: ödeme A'nındır", adim: I1, beklenen: { [OCAK]: [900, 300, "0/0/300 300/300"], [SUBAT]: [900, 600, "0/0/300 300/300"] } },
  I2: { ad: "I1, elle açılmış kartlarla", adim: [elKarti("2026-12-01", 3, "2027-02-01"), tahsilat("2026-12-05", 600), elKarti("2026-12-20", 2, "2027-01-15")], beklenen: { [OCAK]: [900, 300, "0/0/300 300/300"], [SUBAT]: [900, 600, "0/0/300 300/300"] } },
  I3: { ad: "ödeme iki karttan sonra: en eski iki vade", adim: [A, B, tahsilat("2026-12-25", 600)], beklenen: { [OCAK]: [900, 0, "0/300/300 0/300"], [SUBAT]: [900, 300, "0/300/300 0/300"] } },
  I4: { ad: "ödeme 450: taksitin yarısı", adim: [A, tahsilat("2026-12-05", 450), B], beklenen: { [OCAK]: [1050, 300, "0/150/300 300/300"], [SUBAT]: [1050, 600, "0/150/300 300/300"] } },
  I5: {
    ad: "üç kart, ödeme 750 ikinci ile üçüncü arasında",
    adim: [faturaKarti("2026-12-01", 2, "2027-02-01"), faturaKarti("2026-12-05", 2, "2027-01-15"), tahsilat("2026-12-10", 750), faturaKarti("2026-12-20", 2, "2027-01-10")],
    beklenen: { [OCAK]: [1050, 300, "0/300 0/150 300/300"], [SUBAT]: [1050, 750, "0/300 0/150 300/300"] },
  },
  I6: { ad: "I1 + 10.01'de ödeme 300: en eski vade B'nin 15.01'i", adim: [...I1, tahsilat("2027-01-10", 300)], beklenen: { [OCAK]: [600, 0, "0/0/300 0/300"], [SUBAT]: [600, 300, "0/0/300 0/300"] } },
  I7: { ad: "I1 + devirden sonra A'dan 300 iade", adim: [...I1, iade("2027-01-10", 0)], yalnizKalan: true, beklenen: { [OCAK]: [600, 300, "0 600"], [SUBAT]: [600, 600, "0 600"] } },
  I7b: { ad: "I1 + devirden sonra B'den 300 iade", adim: [...I1, iade("2027-01-10", 1)], yalnizKalan: true, beklenen: { [OCAK]: [600, 0, "300 300"], [SUBAT]: [600, 300, "300 300"] } },
  I7c: { ad: "I1 + devirden önce yazılmış Ocak iadesi (A)", adim: [...I1, iade("2027-01-03", 0)], yalnizKalan: true, beklenen: { [OCAK]: [600, 300, "0 600"], [SUBAT]: [600, 600, "0 600"] } },
  I8: { ad: "I1 + B'nin 300'ü şüpheliye", adim: [...I1, ["2026-12-28", (p, o) => p.supheli(o.C, 300, "2026-12-28")]], supheli: 300, beklenen: { [OCAK]: [900, 0, "0/0/300 300/300"], [SUBAT]: [900, 300, "0/0/300 300/300"] } },
  I8b: { ad: "I1 + A'nın 300'ü (B'den önce) şüpheliye", adim: [A, tahsilat("2026-12-05", 600), ["2026-12-10", (p, o) => p.supheli(o.C, 300, "2026-12-10")], B], supheli: 300, beklenen: { [OCAK]: [900, 300, "0/0/300 300/300"], [SUBAT]: [900, 600, "0/0/300 300/300"] } },
  I9: {
    ad: "Mevcut Borcu Taksitlendir kartı + kart B",
    adim: [["2026-12-01", async (p, o) => { await p.kayit(o.C, "debt", 900, "2026-12-01"); o.k.push(await p.borcKarti(o.C, "2026-12-01", 900, 3, "2027-02-01")); }], tahsilat("2026-12-05", 600), B],
    beklenen: { [OCAK]: [900, 300, "0/0/300 300/300"], [SUBAT]: [900, 600, "0/0/300 300/300"] },
  },
  I9b: {
    ad: "'Borçta Kalsın' ile kapanmış kart + iki kart",
    adim: [elKarti("2026-12-01", 3, "2027-02-01"), ["2026-12-03", kartPut(0, "", { status: "closed" }, "put")], A, tahsilat("2026-12-05", 1500), B].sort((a, b) => a[0].localeCompare(b[0])),
    beklenen: { [OCAK]: [900, 300, "0/0/0 0/0/300 300/300"], [SUBAT]: [900, 600, "0/0/0 0/0/300 300/300"] },
  },
  I10: { ad: "I1 + 10.01'de A dört taksite yeniden dağıtılır", adim: [...I1, dagit("2027-01-10", 0, 4, "2027-02-01")], beklenen: { [OCAK]: [900, 300, "0/0/75/225 300/300"], [SUBAT]: [900, 600, "0/0/75/225 300/300"] } },
  I11: {
    ad: "I1 + 15.12 alış 400: netleşme durur, kalan 500 B'nindir",
    adim: [A, tahsilat("2026-12-05", 600), ["2026-12-15", (p, o) => p.fatura(o.C, "2026-12-15", 1, { rest: "open" }, { kind: "purchase", fiyat: 400, vade: "2027-01-05" })], B],
    gorunumFarki: true, // alışla kapanan pay devirsizde kartın Kalan'ında durur, devirlide yıl sonunda netleşmiştir (kararlı tasarım) — taksitler ve gecikmiş aynı
    beklenen: { [OCAK]: [500, 200, "0/0/0 200/300"], [SUBAT]: [500, 500, "0/0/0 200/300"] },
  },
  // Karttan geri ödenen tahsilat A'yı yeniden açar; bağsız ödeme en eski vadeye (A'nın 10.01'i) gider, B tam açık kalır.
  X1: {
    ad: "A'nın tahsilatı karttan geri ödenir",
    adim: [elKarti("2026-12-01", 1, "2027-01-10"), ["2026-12-02", (p, o) => p.karttan(o.C, 300, "2026-12-02", o.k[0])], B, tahsilat("2026-12-25", 300), ["2026-12-28", kartPut(0, "/entries", { kind: "out", amount: "300", method: "cash", date: "2026-12-28", similarOk: true, cashForce: true })]],
    beklenen: { [OCAK]: [600, 300, "0 300/300"], [SUBAT]: [600, 600, "0 300/300"] },
  },
  I13: {
    ad: "I1, 2027'de ödeme 300 ve üçüncü kart, yıl sonunda İKİNCİ devir",
    adim: [...I1, tahsilat("2027-03-01", 300), faturaKarti("2027-12-20", 2, "2028-01-15")],
    beklenen: { [OCAK]: [900, 300, "0/0/300 300/300"], [SUBAT]: [900, 600, "0/0/300 300/300"], [OCAK28]: [1200, 900, "0/0/300 0/300 300/300"], [SUBAT28]: [1200, 1200, "0/0/300 0/300 300/300"] },
  },
  // Ödeme 600 iki karttan sonra: devirde B'nin 15.01'i ile A'nın 01.02'si kapalıdır. B 01.05'e alınınca en eski iki vade A'nın 01.02 ve 01.03'üdür.
  Y1: { ad: "I3 + 10.01'de B tek taksite dağıtılır", adim: [A, B, tahsilat("2026-12-25", 600), dagit("2027-01-10", 1, 1, "2027-05-01")], beklenen: { [OCAK]: [900, 0, "0/0/300 600"], [SUBAT]: [900, 0, "0/0/300 600"] } },
  // Kapanan kartın kalanı kapanış gününde istenir (10.01): 600 onun iki taksitini kapatır, üçüncüsü ve B açıktır.
  Y2: { ad: "I3 + 10.01'de A 'Borçta Kalsın' ile kapatılır", adim: [A, B, tahsilat("2026-12-25", 600), ["2027-01-10", kartPut(0, "", { status: "closed" }, "put")]], beklenen: { [OCAK]: [900, 600, "0/0/300 300/300"], [SUBAT]: [900, 900, "0/0/300 300/300"] } },
  // 100 yalnız A varken alındı → A'nındır; 400 iki kart varken → en eski vadeler B'nin 15.01'i (300) ve 15.02'si (100).
  Y3: {
    ad: "ödeme 100 B'den önce, 400 B'den sonra; 10.01'de A nisandan başlar",
    adim: [A, tahsilat("2026-12-05", 100), B, tahsilat("2026-12-25", 400), dagit("2027-01-10", 0, 3, "2027-04-01")],
    beklenen: { [OCAK]: [1000, 0, "200/300/300 0/200"], [SUBAT]: [1000, 200, "200/300/300 0/200"] },
  },
  // 300 üçüncü karttan önce alındı: A ile B arasında yer değiştirir (B nisana alınınca A'nın 01.02'si), C'ye gitmez.
  Y4: {
    ad: "üç kart, ödeme 300 ikinci ile üçüncü arasında; 10.01'de ikinci kart nisandan başlar",
    adim: [faturaKarti("2026-12-01", 2, "2027-02-01"), faturaKarti("2026-12-05", 2, "2027-01-15"), tahsilat("2026-12-10", 300), faturaKarti("2026-12-20", 2, "2027-03-15"), dagit("2027-01-10", 1, 2, "2027-04-05")],
    beklenen: { [OCAK]: [1500, 0, "0/300 300/300 300/300"], [SUBAT]: [1500, 0, "0/300 300/300 300/300"] },
  },
  Y5: { ad: "I1 + 10.01'de B 15.02'den başlar: ödeme yine A'nındır", adim: [...I1, dagit("2027-01-10", 1, 2, "2027-02-15")], beklenen: { [OCAK]: [900, 0, "0/0/300 300/300"], [SUBAT]: [900, 300, "0/0/300 300/300"] } },
  Y6: {
    ad: "I3, İKİNCİ devirden sonra 10.01.2028'de B tek taksite dağıtılır",
    adim: [A, B, tahsilat("2026-12-25", 600), dagit("2028-01-10", 1, 1, "2028-05-01")],
    beklenen: { [OCAK]: [900, 0, "0/300/300 0/300"], [SUBAT]: [900, 300, "0/300/300 0/300"], [OCAK28]: [900, 300, "0/0/300 600"], [SUBAT28]: [900, 300, "0/0/300 600"] },
  },
  // Ödeme B'nin 15.01'ini kapatır, ertesi gün A'nın 01.02'si şüpheliye alınır (sonradan gelen bağsız para önce şüpheliyi kapatırdı); B mayısa alınınca ödeme A'nındır. Şüpheli pay devirde yazıldığı
  // taksitte kalır (2.5.3'te de: devirsizde 01.03'e kayar, devirlide 01.02'de yaşlanır) → kart toplamları karşılaştırılır.
  Y7: {
    ad: "ödeme 300 iki karttan sonra, ardından 300 şüpheliye; 10.01'de B mayıstan başlar",
    adim: [A, B, tahsilat("2026-12-21", 300), ["2026-12-22", (p, o) => p.supheli(o.C, 300, "2026-12-22")], dagit("2027-01-10", 1, 2, "2027-05-05")],
    yalnizKalan: true, gorunumFarki: true, supheli: 300,
    beklenen: { [OCAK]: [1200, 0, "600 600"], [SUBAT]: [1200, 0, "600 600"] },
  },
  // 300 C'den önce alındı: A ile B arasında yer değiştirir; 450 üçü de açıkken: C aralığa alınınca A'nın 10.06'sı (300) ile B'nin 10.08'ine (150) gider.
  Y8: {
    ad: "üç kart, 300 ikinci ile üçüncü arasında, 450 üçüncüden sonra; 10.01'de C aralığa alınır",
    adim: [faturaKarti("2026-12-01", 2, "2027-05-10"), faturaKarti("2026-12-05", 2, "2027-08-10"), tahsilat("2026-12-10", 300), faturaKarti("2026-12-15", 2, "2027-02-10"), tahsilat("2026-12-20", 450), dagit("2027-01-10", 2, 1, "2027-12-10")],
    beklenen: { [OCAK]: [1050, 0, "0/0 150/300 600"], [SUBAT]: [1050, 0, "0/0 150/300 600"] },
  },
  // Avans kartlar doğarken açılış sırasıyla kapanır (ilk kart 300, ikinci kart 100); vade değişince yer değiştirmez.
  Y9: {
    ad: "400 avans, aynı gün iki kart; 10.01'de ilk kart aralığa alınır",
    adim: [tahsilat("2026-12-05", 400), faturaKarti("2026-12-10", 1, "2027-02-01"), faturaKarti("2026-12-10", 2, "2027-03-01"), dagit("2027-01-10", 0, 1, "2027-12-10")],
    beklenen: { [OCAK]: [500, 0, "0 200/300"], [SUBAT]: [500, 0, "0 200/300"] },
  },
  // 400'ün 300'ü açık olan tek kartı kapatır, 100'ü avans kalıp sonra açılan ikinci kartı kapatır: üçüncü karta geçmez.
  Y9b: {
    ad: "ilk karttan artan 100, sonra açılan iki kart; 10.01'de ikinci kart aralığa alınır",
    adim: [faturaKarti("2026-12-01", 1, "2027-02-01"), tahsilat("2026-12-05", 400), faturaKarti("2026-12-10", 2, "2027-03-01"), faturaKarti("2026-12-12", 2, "2027-05-01"), dagit("2027-01-10", 1, 1, "2027-12-10")],
    beklenen: { [OCAK]: [1100, 0, "0 500 300/300"], [SUBAT]: [1100, 0, "0 500 300/300"] },
  },
  // İade kendi kartınındır: B aralığa alınınca da 300'ü B'den düşer.
  Y10: {
    ad: "B'den 28.12'de 300 iade; 10.01'de B aralığa alınır",
    adim: [A, B, iade("2026-12-28", 1), dagit("2027-01-10", 1, 1, "2027-12-10")],
    beklenen: { [OCAK]: [1200, 0, "300/300/300 300"], [SUBAT]: [1200, 300, "300/300/300 300"] },
  },
  // Kapanmış kartın kalanı kapanış gününde istenir (03.12): 900 + B'nin 15.01'i.
  Y11: {
    ad: "'Borçta Kalsın' ile kapanmış, 900 kalanlı kart + kart B",
    adim: [elKarti("2026-12-01", 3, "2027-02-01"), ["2026-12-03", kartPut(0, "", { status: "closed" }, "put")], B],
    beklenen: { [OCAK]: [1500, 1200, "300/300/300 300/300"], [SUBAT]: [1500, 1500, "300/300/300 300/300"] },
  },
  // A 1.200'ün 300'ü B açılmadan alınmış bağsız para, 300'ü iade, 300'ü kartın kendi tahsilatı: üçü de A'nındır → A 300, B 600 (iade ya da kendi tahsilatı yer değiştirir sayılsa A 600, B 300 çıkar).
  Y12: {
    ad: "A'ya B'den önce 300 bağsız, sonra 300 iade ve 300 karttan tahsilat; 10.01'de A aralıkta tek taksite dağıtılır",
    adim: [faturaKarti("2026-12-01", 4, "2027-01-10"), tahsilat("2026-12-05", 300), faturaKarti("2026-12-20", 2, "2027-05-15"), iade("2026-12-22", 0), ["2026-12-22", (p, o) => p.karttan(o.C, 300, "2026-12-22", o.k[0])], dagit("2027-01-10", 0, 1, "2027-12-01")],
    beklenen: { [OCAK]: [900, 0, "300 300/300"], [SUBAT]: [900, 0, "300 300/300"] },
  },
  // Yeni yılda yazılmış iade ikinci devirde de kendi kartınındır: A 1.200 − 300 bağsız (yalnız A açıkken) − 300 iade = 600, B 600 (iade yer değiştirir sayılsa A 900, B 300 çıkar).
  Y13: {
    ad: "A'ya B'den önce 300 bağsız, 10.01.2027'de 300 iade; ikinci devirden sonra A aralıkta tek taksite dağıtılır",
    adim: [faturaKarti("2026-12-01", 4, "2027-02-01"), tahsilat("2026-12-05", 300), faturaKarti("2026-12-20", 2, "2028-05-15"), iade("2027-01-10", 0), dagit("2028-01-10", 0, 1, "2028-12-01")],
    beklenen: { [OCAK]: [1200, 0, "600 600"], [SUBAT]: [1200, 0, "600 600"], [OCAK28]: [1200, 0, "600 600"], [SUBAT28]: [1200, 0, "600 600"] },
    yalnizKalan: true, // iadenin kapattığı taksit (01.03) devirsiz dosyada karttan kalkar, devirlide 0 kalanla durur
  },
  // 200 şüpheliye; yeni yılda 200 bağsız para şüpheliyi kapatır, X'in 200'ünü öder. Kart 5'e dağıtılınca 05.02 taksiti ile X'in kalanı gecikmiştir: iki borç, 100 + 80.
  Z1: {
    ad: "tek kart, 200'ü şüpheli; 06.01'de 200 tahsilat, 08.01'de kart beş taksite dağıtılır",
    adim: [karti("2026-12-01", 2, 200, "2027-01-25"), ["2026-12-10", (p, o) => p.supheli(o.C, 200, "2026-12-10")], ["2026-12-13", (p, o) => p.fatura(o.C, "2026-12-13", 1, { rest: "open" }, { vade: "2027-01-10" })],
      tahsilat("2027-01-06", 200), dagit("2027-01-08", 0, 5, "2027-02-05")],
    beklenen: { [OCAK]: [500, 100, "80/80/80/80/80"], [SUBAT]: [500, 180, "80/80/80/80/80"] }, geciken: { [OCAK]: 1, [SUBAT]: 2 }, ilkYil: true,
  },
  // Taksitin 100'ü şüpheli, 200'ü değil: şüpheli kapanınca taksit yine TEK gecikmiş borçtur.
  Z2: {
    ad: "taksitin 100'ü şüpheli; 06.01'de 100 tahsilat başka faturayı kapatır",
    adim: [karti("2026-12-01", 1, 300, "2027-01-25"), ["2026-12-10", (p, o) => p.supheli(o.C, 100, "2026-12-10")], ["2026-12-13", (p, o) => p.fatura(o.C, "2026-12-13", 1, { rest: "open" }, { vade: "2027-01-10", fiyat: 100 })],
      tahsilat("2027-01-06", 100)],
    beklenen: { [OCAK]: [300, 0, "300"], [SUBAT]: [300, 300, "300"] }, geciken: { [OCAK]: 0, [SUBAT]: 1 }, ilkYil: true,
  },
  // 15.01'de kapanan kartın üç taksiti o gün istenir: 150 onları kapatır, kalan 150'nin 100'ü şüphelidir → 50 gecikmiş; 10.02'de X'in 200'ü eklenir. Şüpheli payın taksitteki yeri ayrışır (Y7).
  Z3: {
    ad: "kart + açık fatura, 250'si şüpheli; 11.01'de 150 tahsilat, 15.01'de kart 'Borçta Kalsın' ile kapatılır",
    adim: [karti("2026-12-04", 3, 100, "2027-03-25"), ["2026-12-06", (p, o) => p.fatura(o.C, "2026-12-06", 1, { rest: "open" }, { vade: "2027-02-10", fiyat: 200 })], ["2026-12-10", (p, o) => p.supheli(o.C, 250, "2026-12-10")],
      tahsilat("2027-01-11", 150), ["2027-01-15", kartPut(0, "", { status: "closed" }, "put")]],
    yalnizKalan: true, gorunumFarki: true, supheli: 100,
    beklenen: { [OCAK]: [350, 50, "150"], [SUBAT]: [350, 250, "150"] }, geciken: { [OCAK]: 1, [SUBAT]: 2 }, ilkYil: true,
  },
  // K1–K16 (BM-254-IK-KOK): devirden SONRA kartın taksitleri değişir. K1–K3: A 600 (10.03, 10.04), B 1.200 (05.01'den dört ay); kartın kendi tahsilatı en eski VADEDEN kapatır — taksitlere
  // bölünmemiş kalanın vadesi kartın günüdür (en eski). Bağsız 100 her durumda B'nin 05.01'ine gider → gecikmiş 200, 20.02'de 500.
  K1: {
    ad: "A'nın karttan 350 tahsilatı var; 11.01'de A'nın 2. taksiti 300'den 200'e iner",
    adim: [elKarti("2026-12-01", 2, "2027-03-10"), karttan("2026-12-02", 0, 350), elKarti("2026-12-03", 4, "2027-01-05"), tahsilat("2026-12-04", 100), taksitIsle("2027-01-11", 0, 1, { amount: "200" })],
    beklenen: { [OCAK]: [1350, 200, "50/200 200/300/300/300"], [SUBAT]: [1350, 500, "50/200 200/300/300/300"] },
  },
  K2: {
    ad: "K1, A'nın 2. taksiti silinir",
    adim: [elKarti("2026-12-01", 2, "2027-03-10"), karttan("2026-12-02", 0, 350), elKarti("2026-12-03", 4, "2027-01-05"), tahsilat("2026-12-04", 100), taksitIsle("2027-01-11", 0, 1)],
    beklenen: { [OCAK]: [1350, 200, "250 200/300/300/300"], [SUBAT]: [1350, 500, "250 200/300/300/300"] },
  },
  K3: {
    ad: "K1, karttan yalnız 100 tahsilatla",
    adim: [elKarti("2026-12-01", 2, "2027-03-10"), karttan("2026-12-02", 0, 100), elKarti("2026-12-03", 4, "2027-01-05"), tahsilat("2026-12-04", 100), taksitIsle("2027-01-11", 0, 1, { amount: "200" })],
    beklenen: { [OCAK]: [1600, 200, "300/200 200/300/300/300"], [SUBAT]: [1600, 500, "300/200 200/300/300/300"] },
  },
  // Şüpheli kayıt AÇIKKEN: kart 300 (05.05'ten üç ay). Şüpheli tutar kartın GÜNCEL taksitlerini en eskiden tutar; gecikmiş = vadesi geçen − şüphelinin tuttuğu.
  K4: {
    ad: "kartın 150'si şüpheli; 11.01'de kart 15.01'den başlayarak yeniden dağıtılır",
    adim: [karti("2026-12-04", 3, 100, "2027-05-05"), supheli("2026-12-10", 150), dagit("2027-01-11", 0, 3, "2027-01-15")], supheli: 150,
    beklenen: { [OCAK]: [300, 0, "100/100/100"], [SUBAT]: [300, 50, "100/100/100"] }, geciken: { [OCAK]: 0, [SUBAT]: 1 }, ilkYil: true,
  },
  K4b: {
    ad: "K4, 25.01'de şüpheliden çıkar",
    adim: [karti("2026-12-04", 3, 100, "2027-05-05"), supheli("2026-12-10", 150), dagit("2027-01-11", 0, 3, "2027-01-15"), supheliyiCoz("2027-01-25")],
    beklenen: { [OCAK]: [300, 0, "100/100/100"], [SUBAT]: [300, 200, "100/100/100"] }, geciken: { [OCAK]: 0, [SUBAT]: 2 }, ilkYil: true,
  },
  K5: {
    ad: "kartın 60'ı şüpheli; 11.01'de son taksit 15.01'e alınır",
    adim: [karti("2026-12-04", 3, 100, "2027-05-05"), supheli("2026-12-10", 60), taksitIsle("2027-01-11", 0, 2, { dueDate: "2027-01-15" })], supheli: 60,
    beklenen: { [OCAK]: [300, 40, "100/100/100"], [SUBAT]: [300, 40, "100/100/100"] }, geciken: { [OCAK]: 1, [SUBAT]: 1 }, ilkYil: true,
  },
  // Silinen taksitin 100'ü taksitlere bölünmemiş kalandır: vadesi kartın günü (04.12), 60'ı şüpheli.
  K6: {
    ad: "kartın 60'ı şüpheli; 11.01'de 2. taksit silinir",
    adim: [karti("2026-12-04", 3, 100, "2027-05-05"), supheli("2026-12-10", 60), taksitIsle("2027-01-11", 0, 1)], supheli: 60,
    beklenen: { [OCAK]: [300, 40, "100/100"], [SUBAT]: [300, 40, "100/100"] }, geciken: { [OCAK]: 1, [SUBAT]: 1 }, ilkYil: true,
  },
  // Bağsız 130 kartın 15.01'ini (100) ve 15.02'sinin 30'unu kapatır; ikisi de şüphelinin tuttuğu yerdir → şüpheli 20, 15.02'nin kalan 70'inde.
  K7: {
    ad: "K4 + 08.01'de bağsız 130 tahsilat",
    adim: [karti("2026-12-04", 3, 100, "2027-05-05"), supheli("2026-12-10", 150), tahsilat("2027-01-08", 130), dagit("2027-01-11", 0, 3, "2027-01-15")], supheli: 20,
    beklenen: { [OCAK]: [170, 0, "0/70/100"], [SUBAT]: [170, 50, "0/70/100"] }, geciken: { [OCAK]: 0, [SUBAT]: 1 }, ilkYil: true,
  },
  // Bağsız 600 yalnız ilk kart varken alındı → onundur; ikinci kartın 600'ünün TAMAMI şüpheli. 2.5.3'ün dosyasında (I12) tahmin net 600'ü ikinci karta yazar, şüpheli paya yer kalmaz.
  K8: {
    ad: "ilk kart bağsız 600 ile kapanmış, ikinci kartın tamamı şüpheli, sonra üçüncü kart",
    adim: [elKarti("2026-12-01", 2, "2027-01-05"), tahsilat("2026-12-02", 600), elKarti("2026-12-03", 2, "2027-04-01"), supheli("2026-12-10", 600), elKarti("2026-12-20", 2, "2027-01-15")], supheli: 600,
    beklenen: { [OCAK]: [1200, 300, "0/0 300/300 300/300"], [SUBAT]: [1200, 600, "0/0 300/300 300/300"] }, ilkYil: true,
  },
  // Karışık borç: şüpheli önce KAYITTAN ÖNCE doğmuş borçları, en eski vadeden tutar.
  K9: {
    ad: "kartın 150'si şüpheli, sonra fatura 200 (12.02); 11.01'de kart 15.01'den başlar",
    adim: [karti("2026-12-04", 3, 100, "2027-05-05"), supheli("2026-12-10", 150), acikFatura("2026-12-15", 200, "2027-02-12"), dagit("2027-01-11", 0, 3, "2027-01-15")], supheli: 150,
    beklenen: { [OCAK]: [500, 0, "100/100/100"], [SUBAT]: [500, 250, "100/100/100"] }, geciken: { [OCAK]: 0, [SUBAT]: 2 }, ilkYil: true,
  },
  // Devirde şüpheli: kartın 15.01'i (100) + faturanın 70'i. Kart mayısa alınınca 170'in tamamı faturada: gecikmiş 200 − 170.
  K10: {
    ad: "kart + fatura (01.02), 170'i şüpheli; 11.01'de kart 15.05'ten başlar",
    adim: [karti("2026-12-04", 3, 100, "2027-01-15"), acikFatura("2026-12-05", 200, "2027-02-01"), supheli("2026-12-10", 170), dagit("2027-01-11", 0, 3, "2027-05-15")], supheli: 170,
    beklenen: { [OCAK]: [500, 0, "100/100/100"], [SUBAT]: [500, 30, "100/100/100"] }, geciken: { [OCAK]: 0, [SUBAT]: 1 }, ilkYil: true,
  },
  // Borç Yaz 200 (02.12) + silinen taksitin 100'ü (04.12) vadesi geçmiş; şüpheli 250 ikisini en eskiden tutar.
  K11: {
    ad: "Borç Yaz 200 + kart, 250'si şüpheli; 11.01'de 2. taksit silinir",
    adim: [["2026-12-02", (p, o) => p.kayit(o.C, "debt", 200, "2026-12-02")], karti("2026-12-04", 3, 100, "2027-05-05"), supheli("2026-12-10", 250), taksitIsle("2027-01-11", 0, 1)], supheli: 250,
    beklenen: { [OCAK]: [500, 50, "100/100"], [SUBAT]: [500, 50, "100/100"] }, geciken: { [OCAK]: 1, [SUBAT]: 1 }, ilkYil: true,
  },
  // EŞİT vade (05.05): önce tarihi eski olan belge kapanır — K12'de fatura (03.12), K12b'de kart (03.12).
  K12: {
    ad: "fatura 200 ile kart 300 aynı vadeli, 250'si şüpheli; 08.01'de 100 tahsilat faturanındır",
    adim: [acikFatura("2026-12-03", 200, "2027-05-05"), karti("2026-12-04", 1, 300, "2027-05-05"), supheli("2026-12-10", 250), tahsilat("2027-01-08", 100)], supheli: 150,
    beklenen: { [OCAK]: [400, 0, "300"], [SUBAT]: [400, 0, "300"] }, ilkYil: true,
  },
  K12b: {
    ad: "K12, kart faturadan eski: tahsilat kartındır",
    adim: [karti("2026-12-03", 1, 300, "2027-05-05"), acikFatura("2026-12-04", 200, "2027-05-05"), supheli("2026-12-10", 350), tahsilat("2027-01-08", 100)], supheli: 250,
    beklenen: { [OCAK]: [400, 0, "200"], [SUBAT]: [400, 0, "200"] }, ilkYil: true,
  },
  // Taksitli fatura Mahsup Et'te aday değildir (taksitleri kendi kartından kapanır) — kartın şüpheli payının satırı da olmaz. Alış, carinin borç sırasında en eski taksitten netleşir (I11).
  K13: {
    ad: "kartın 150'si şüpheli; 12.01'de aynı cariden alış 80: payın satırı Mahsup Et'te aday değil",
    adim: [karti("2026-12-04", 3, 100, "2027-05-05"), supheli("2026-12-10", 150), ["2027-01-12", async (p, o) => {
      const alis = await p.fatura(o.C, "2027-01-12", 1, { rest: "open" }, { kind: "purchase", fiyat: 80, vade: "2027-06-01" });
      const { invoices, entries } = await p.ok("Mahsup Et adayları", p.api.get(p.w(`invoices/${alis.id}/offsets`)));
      o.adaylar = [...invoices, ...entries.filter(row => row.id.startsWith("devir-2026-supheli-"))].map(row => [row.kindLabel || row.label, row.open ?? row.left]);
    }]], supheli: 70, adaylar: [],
    beklenen: { [OCAK]: [220, 0, "20/100/100"], [SUBAT]: [220, 0, "20/100/100"] }, ilkYil: true,
  },
  // İki kartın da şüpheli payı var (A'nın 05.02'si 100, B'nin 10.02'si 150). Önce taksiti duran pay kendi kartına konur; geriye yalnız B'de boş yer kalır → B'nin payı da kartını bulur.
  // 20.02: 200 + 100 + 200 vadesi geçmiş, 250'si şüpheli.
  K15: {
    ad: "iki kartın 250'si şüpheli; 11.01'de ikinci kart 15.01'den başlayarak yeniden dağıtılır",
    adim: [karti("2026-12-01", 3, 100, "2027-02-05"), karti("2026-12-03", 3, 200, "2027-02-10"), supheli("2026-12-10", 250), dagit("2027-01-11", 1, 3, "2027-01-15")], supheli: 250,
    beklenen: { [OCAK]: [900, 0, "100/100/100 200/200/200"], [SUBAT]: [900, 250, "100/100/100 200/200/200"] }, geciken: { [OCAK]: 0, [SUBAT]: 2 }, ilkYil: true,
  },
  // İlk kartın şüpheli payı taksitlere BÖLÜNMEMİŞ kalanında (300, vadesi 01.12) → o da kendi yerine önce konur. 20.01: 300 + 200 vadesi geçmiş, 450'si şüpheli.
  K15b: {
    ad: "K15, ilk kartın payı bölünmemiş kalanda; 450'si şüpheli",
    adim: [elKarti("2026-12-01", 2, "2027-03-10"), taksitIsle("2026-12-02", 0, 1), karti("2026-12-03", 3, 200, "2027-02-10"), supheli("2026-12-10", 450), dagit("2027-01-11", 1, 3, "2027-01-15")], supheli: 450,
    beklenen: { [OCAK]: [1200, 50, "300 200/200/200"], [SUBAT]: [1200, 250, "300 200/200/200"] }, geciken: { [OCAK]: 1, [SUBAT]: 2 }, ilkYil: true,
  },
  // Devirden SONRA vadesi öbür kartın taksitiyle eşitlenen taksit: iki kart arasında sıra devirsizdeki gibi kartların kendi günüdür (önce 01.12'nin kartı), şüpheli payı olan öne GEÇMEZ.
  // Ödeme 01.12'nin kartındadır (300 → 200), 03.12'nin kartı açık kalır; ödeme şüpheli 100'ü de kapatır. 20.02'de iki kart da gecikmiş: 200 + 100. Yanlış kodda "300 " ve adet 1.
  K18: {
    ad: "ikinci kartın şüpheli taksiti 11.01'de ilk kartın gününe alınır, sonra 100 tahsilat",
    adim: [karti("2026-12-01", 1, 300, "2027-02-10"), karti("2026-12-03", 1, 100, "2027-01-15"), supheli("2026-12-10", 100), taksitIsle("2027-01-11", 1, 0, { dueDate: "2027-02-10" }), tahsilat("2027-01-12", 100)],
    beklenen: { [OCAK]: [300, 0, "200 100"], [SUBAT]: [300, 300, "200 100"] }, geciken: { [OCAK]: 0, [SUBAT]: 2 }, ilkYil: true,
  },
  // K18'in aynası (ilk kartın taksiti ikincinin gününe çekilir) ve ödemesiz hâli: şüpheli 100 ilk karttadır → gecikmiş 200 + 100, iki kalem.
  K18b: {
    ad: "ilk kartın taksiti 11.01'de ikinci kartın şüpheli taksitinin gününe çekilir, sonra 100 tahsilat",
    adim: [karti("2026-12-01", 1, 300, "2027-03-10"), karti("2026-12-03", 1, 100, "2027-02-10"), supheli("2026-12-10", 100), taksitIsle("2027-01-11", 0, 0, { dueDate: "2027-02-10" }), tahsilat("2027-01-12", 100)],
    beklenen: { [OCAK]: [300, 0, "200 100"], [SUBAT]: [300, 300, "200 100"] }, geciken: { [OCAK]: 0, [SUBAT]: 2 }, ilkYil: true,
  },
  K18c: {
    ad: "K18, tahsilat yok",
    adim: [karti("2026-12-01", 1, 300, "2027-02-10"), karti("2026-12-03", 1, 100, "2027-01-15"), supheli("2026-12-10", 100), taksitIsle("2027-01-11", 1, 0, { dueDate: "2027-02-10" })], supheli: 100,
    beklenen: { [OCAK]: [400, 0, "300 100"], [SUBAT]: [400, 300, "300 100"] }, geciken: { [OCAK]: 0, [SUBAT]: 2 }, ilkYil: true,
  },
  // Aynı güne İKİ KART ve şüpheli payı olan bir AÇIK FATURA gelir (ilk kart 11.01'de 10.04'ten 10.02'ye çekilir). Devirsizde sıra kart 01.12, kart 02.12, fatura 03.12: ödeme ilk kartı 200'e indirir,
  // kalan şüpheli 200 ilk karttadır; 20.02'de ikinci kart 100 + fatura 200 gecikmiştir, iki kalem. Yalnız iki kartı kıyaslayıp faturada 'şüpheli önce' diyen sıra kendisiyle çelişir (kart 2 < fatura < kart 1 < kart 2).
  K20: {
    ad: "iki kart + 03.12'nin şüpheli faturası aynı güne gelir, sonra 100 tahsilat",
    adim: [karti("2026-12-01", 1, 300, "2027-04-10"), karti("2026-12-02", 1, 100, "2027-02-10"), acikFatura("2026-12-03", 200, "2027-02-10"), supheli("2026-12-10", 300), taksitIsle("2027-01-11", 0, 0, { dueDate: "2027-02-10" }), tahsilat("2027-01-12", 100)], supheli: 200,
    beklenen: { [OCAK]: [500, 0, "200 100"], [SUBAT]: [500, 300, "200 100"] }, geciken: { [OCAK]: 0, [SUBAT]: 2 }, ilkYil: true,
  },
  // K20, fatura kartlardan ÖNCE (01.12): ödeme faturanındır, kartlar "300 100"; kalan şüpheli 200 faturanın 100'ü + ilk kartın 100'ü → gecikmiş 200 + 100, iki kalem. İlk kartı faturanın da önüne alan: "200 100".
  K20b: {
    ad: "iki kart + 01.12'nin şüpheli faturası aynı güne gelir, sonra 100 tahsilat",
    adim: [acikFatura("2026-12-01", 200, "2027-02-10"), karti("2026-12-02", 1, 300, "2027-04-10"), karti("2026-12-03", 1, 100, "2027-02-10"), supheli("2026-12-10", 300), taksitIsle("2027-01-11", 0, 0, { dueDate: "2027-02-10" }), tahsilat("2027-01-12", 100)], supheli: 200,
    beklenen: { [OCAK]: [500, 0, "300 100"], [SUBAT]: [500, 300, "300 100"] }, geciken: { [OCAK]: 0, [SUBAT]: 2 }, ilkYil: true,
  },
  // Üçü de şüpheli ve aynı gün vadeli, fatura iki kartın ARASINDA kesilmiş (01.12 kart, 02.12 fatura, 03.12 kart): 150 tahsilat ilk kartı kapatır, 50'si faturanındır. İlk karta ikinci kartın yerini veren: "100 100".
  K20c: {
    ad: "iki kart ve aralarında kesilmiş fatura aynı vadeli, hepsi şüpheli; 08.01'de 150 tahsilat",
    adim: [karti("2026-12-01", 1, 100, "2027-02-10"), acikFatura("2026-12-02", 200, "2027-02-10"), karti("2026-12-03", 1, 100, "2027-02-10"), supheli("2026-12-10", 400), tahsilat("2027-01-08", 150)], supheli: 250,
    beklenen: { [OCAK]: [250, 0, "0 100"], [SUBAT]: [250, 0, "0 100"] }, geciken: { [OCAK]: 0, [SUBAT]: 0 }, ilkYil: true,
  },
  // BM-254-DK-UC-ONAY — devirden sonra AYNI vadeye gelen kalemlerin sırası kendi belge günleridir (devirsizdeki sıra); devirdeki vadeye bağlı 'şüpheli pay önce' yeri onların önüne geçmez.
  // K21 ailesi: 01.12 fatura 200 ve 02.12 kart 300 (ikisi 10.02), 03.12 kart 100 (15.01); şüpheli 300 devirde ikinci kartın 100'ü + faturanın 200'üdür. 11.01'de ikinci kart da 10.02'ye alınır →
  // devirsizde sıra fatura, ilk kart, ikinci kart. Alınan her para şüpheli kaydı da azaltır.
  // K21: 100 ikinci karttan (kapanır), 100 bağsız → faturanın 100'ü; kalan şüpheli 100 faturanın kalanıdır → 20.02'de yalnız ilk kart gecikmiş (300, tek kalem). İlk kartı öne alan: "200 0", iki kalem.
  K21: {
    ad: "şüpheli fatura + iki kart; ikinci kart 11.01'de aynı güne alınır, sonra karttan 100 ve bağsız 100",
    adim: [...UC_KALEM, karttan("2027-01-12", 1, 100), tahsilat("2027-01-13", 100)], supheli: 100,
    beklenen: { [OCAK]: [400, 0, "300 0"], [SUBAT]: [400, 300, "300 0"] }, geciken: { [OCAK]: 0, [SUBAT]: 1 }, ilkYil: true,
  },
  // 200 faturaya bağlı: fatura ve şüphelinin 200'ü kapanır, kalan şüpheli 100 ilk karttadır → gecikmiş 200 + 100 (yanlış kodda 100).
  K21b: {
    ad: "K21, tahsilat yalnız faturaya bağlı 200",
    adim: [...UC_KALEM, faturayaBagli("2027-01-12", 200)], supheli: 100,
    beklenen: { [OCAK]: [400, 0, "300 100"], [SUBAT]: [400, 300, "300 100"] }, geciken: { [OCAK]: 0, [SUBAT]: 2 }, ilkYil: true,
  },
  K21c: {
    ad: "K21, karttan 100, faturaya bağlı 50, bağsız 100",
    adim: [...UC_KALEM, karttan("2027-01-12", 1, 100), faturayaBagli("2027-01-13", 50), tahsilat("2027-01-14", 100)], supheli: 50,
    beklenen: { [OCAK]: [350, 0, "300 0"], [SUBAT]: [350, 300, "300 0"] }, geciken: { [OCAK]: 0, [SUBAT]: 1 }, ilkYil: true,
  },
  K21d: {
    ad: "K21, yalnız bağsız 100",
    adim: [...UC_KALEM, tahsilat("2027-01-13", 100)], supheli: 200,
    beklenen: { [OCAK]: [500, 0, "300 100"], [SUBAT]: [500, 300, "300 100"] }, geciken: { [OCAK]: 0, [SUBAT]: 2 }, ilkYil: true,
  },
  // K21d'nin aynısı, ilk kart faturayla AYNI GÜN ve ondan sonra açılmış: aynı günde de şüphelinin tuttuğu fatura önce. İkinci kartın payını kartların gününe bakmadan ilk karta taşıyan: "200 100".
  K23: {
    ad: "K21d, ilk kart faturayla aynı gün açılmış",
    adim: [acikFatura("2026-12-01", 200, "2027-02-10"), araVer("2026-12-01"), karti("2026-12-01", 1, 300, "2027-02-10"), karti("2026-12-02", 1, 100, "2027-01-15"), supheli("2026-12-10", 300),
      taksitIsle("2027-01-11", 1, 0, { dueDate: "2027-02-10" }), tahsilat("2027-01-12", 100)], supheli: 200,
    beklenen: { [OCAK]: [500, 0, "300 100"], [SUBAT]: [500, 300, "300 100"] }, geciken: { [OCAK]: 0, [SUBAT]: 2 }, ilkYil: true,
  },
  // AYNI GÜN açılmış iki kart (K18'in ve K20 / K20b'nin aynısı): gün eşit olduğundan sıra kayıt anıdır; yalnız ikinci kartta ya da faturada pay olması ilk kartı geriye atmaz.
  K22: {
    ad: "K18, iki kart aynı gün açılmış",
    adim: [karti("2026-12-01", 1, 300, "2027-02-10"), araVer("2026-12-01"), karti("2026-12-01", 1, 100, "2027-01-15"), supheli("2026-12-10", 100), taksitIsle("2027-01-11", 1, 0, { dueDate: "2027-02-10" }), tahsilat("2027-01-12", 100)],
    beklenen: { [OCAK]: [300, 0, "200 100"], [SUBAT]: [300, 300, "200 100"] }, geciken: { [OCAK]: 0, [SUBAT]: 2 }, ilkYil: true,
  },
  K22b: {
    ad: "K20, iki kart ve sonra fatura aynı gün",
    adim: [karti("2026-12-01", 1, 300, "2027-04-10"), araVer("2026-12-01"), karti("2026-12-01", 1, 100, "2027-02-10"), araVer("2026-12-01"), acikFatura("2026-12-01", 200, "2027-02-10"), supheli("2026-12-10", 300),
      taksitIsle("2027-01-11", 0, 0, { dueDate: "2027-02-10" }), tahsilat("2027-01-12", 100)], supheli: 200,
    beklenen: { [OCAK]: [500, 0, "200 100"], [SUBAT]: [500, 300, "200 100"] }, geciken: { [OCAK]: 0, [SUBAT]: 2 }, ilkYil: true,
  },
  K22c: {
    ad: "K20b, önce fatura sonra iki kart aynı gün",
    adim: [acikFatura("2026-12-01", 200, "2027-02-10"), araVer("2026-12-01"), karti("2026-12-01", 1, 300, "2027-04-10"), araVer("2026-12-01"), karti("2026-12-01", 1, 100, "2027-02-10"), supheli("2026-12-10", 300),
      taksitIsle("2027-01-11", 0, 0, { dueDate: "2027-02-10" }), tahsilat("2027-01-12", 100)], supheli: 200,
    beklenen: { [OCAK]: [500, 0, "300 100"], [SUBAT]: [500, 300, "300 100"] }, geciken: { [OCAK]: 0, [SUBAT]: 2 }, ilkYil: true,
  },
  // Faturasız borcun (Borç Yaz) şüpheli payı da kendi hareket günüyledir (03.12) → 01.12'nin kartı önce: ödeme karttan düşer (300 → 200); hepsi şüpheli, gecikmiş yok. Payı günsüz sayıp öne alan: "280".
  K24: {
    ad: "kart + Borç Yaz, ikisi de şüpheli; kart 11.01'de Borç Yaz'ın vadesine alınır, sonra 100 tahsilat",
    adim: [karti("2026-12-01", 1, 300, "2027-01-15"), borcYaz("2026-12-03", 80, "2027-02-10"), supheli("2026-12-10", 380), taksitIsle("2027-01-11", 0, 0, { dueDate: "2027-02-10" }), tahsilat("2027-01-12", 100)], supheli: 280,
    beklenen: { [OCAK]: [280, 0, "200"], [SUBAT]: [280, 0, "200"] }, geciken: { [OCAK]: 0, [SUBAT]: 0 }, ilkYil: true,
  },
  // Vadesiz Borç Yaz (20.12): vadesi hareket günüdür ve payın açıklamasında ayrıca gün yazılı değildir. Kart 20.12'ye alınınca kart (01.12) önce: 300 → 200; ödeme şüpheliyi kapatır → gecikmiş 200 + 100.
  K24b: {
    ad: "şüpheli vadesiz Borç Yaz; kart 11.01'de onun gününe alınır, sonra 100 tahsilat",
    adim: [karti("2026-12-01", 1, 300, "2027-02-10"), borcYaz("2026-12-20", 100), supheli("2026-12-21", 100), taksitIsle("2027-01-11", 0, 0, { dueDate: "2026-12-20" }), tahsilat("2027-01-12", 100)],
    beklenen: { [OCAK]: [300, 300, "200"], [SUBAT]: [300, 300, "200"] }, geciken: { [OCAK]: 2, [SUBAT]: 2 }, ilkYil: true,
  },
  // Vadesiz Borç Yaz'ın yalnız BİR KISMI şüpheli (100'ün 40'ı): payın günü borcun kendi günüdür (04.12) → pay ile kalan aynı borçtur ve pay önce kapanır: 50 tahsilat 40'ı ve kalanın 10'unu kapatır →
  // gecikmiş 50, TEK kalem. Payın Vade Tarihi satırın kendisinde değil kuyruğun okuduğu yerdedir; satırdan okuyan kodda gecikmiş kalem sayısı 2 çıkar.
  K25: {
    ad: "vadesiz Borç Yaz'ın 40'ı şüpheli; 12.01'de bağsız 50 tahsilat",
    adim: [karti("2026-12-01", 1, 300, "2027-06-10"), borcYaz("2026-12-04", 100), supheli("2026-12-10", 40), tahsilat("2027-01-12", 50)],
    beklenen: { [OCAK]: [350, 50, "300"], [SUBAT]: [350, 50, "300"] }, geciken: { [OCAK]: 1, [SUBAT]: 1 }, ilkYil: true,
  },
  // İki kartın da şüpheli payı var (A'nın 10.01'i 200 ve 10.02'sinin 150'si, B'nin 20.01'i 150) ve İKİSİ de yeniden dağıtılır: payların hiçbirinin taksiti durmuyor. Bağsız parayla kapanmış yer olmadığından
  // payların toplamı (500) kartların boş yerinin tamamıdır → hepsi yerleşir. Şüpheli 500 yeni sırayla B'nin 10.02'si 225, 10.03'ü 225 ve A'nın 01.04'ünün 50'si: 20.02'de gecikmiş 0 (yanlış kodda 75).
  K19: {
    ad: "iki kartın da şüpheli payı var; 10.01'de birinci, 11.01'de ikinci kart yeniden dağıtılır",
    adim: [karti("2026-12-01", 3, 200, "2027-01-10"), karti("2026-12-02", 3, 150, "2027-01-20"), supheli("2026-12-10", 500), dagit("2027-01-10", 0, 2, "2027-04-01"), dagit("2027-01-11", 1, 2, "2027-02-10")], supheli: 500,
    beklenen: { [OCAK]: [1050, 0, "300/300 225/225"], [SUBAT]: [1050, 0, "300/300 225/225"] }, geciken: { [OCAK]: 0, [SUBAT]: 0 }, ilkYil: true,
  },
  // Şüpheli payın taksiti silinmiş ve İKİ kartta da boş yer var (ilk kartın bağsız 100'le kapanmış yeri): pay KENDİ kartındadır (devir payın kartını da yazar) → ikinci kartın Kalan'ı 600 (kartı
  // bilmeyen kodda 400; ocakta gecikmiş 100 yerine 0).
  K16: {
    ad: "ilk kartta bağsız 100, ikinci kartın 200'ü şüpheli; 11.01'de o taksit silinir",
    adim: [karti("2026-12-01", 2, 300, "2027-06-10"), tahsilat("2026-12-02", 100), karti("2026-12-03", 2, 300, "2027-02-05"), supheli("2026-12-10", 200), taksitIsle("2027-01-11", 1, 0)], supheli: 200,
    beklenen: { [OCAK]: [1100, 100, "200/300 300"], [SUBAT]: [1100, 100, "200/300 300"] }, ilkYil: true,
  },
  // İKİ KART DA YENİDEN DAĞITILIR. Bağsız 100 (04.12) devirde A'yı kapatmıştı (vadesi önce); yeni taksitlerle B'nin 15.01'i en eskidir → 100 oraya geçer: A 300, B 100 (devredilmemiş dosyadaki gibi).
  // K26: 05.12'de müşteriye ödenen 100 en eski borçtur; şüpheli 150 onu ve B'nin 15.02'sinin 50'sini tutar → 20.02'de gecikmiş 50. Payın kartını bilmeyen kodda A 250 ve gecikmiş 100 (2.5.3 doğruydu).
  K26: {
    ad: "A'nın 50'si şüpheli, bağsız 100 tahsilat ve 100 geri ödeme; ocakta iki kart da yeniden dağıtılır",
    adim: [karti("2026-12-01", 1, 300, "2027-01-15"), karti("2026-12-02", 1, 200, "2027-02-10"), tahsilat("2026-12-04", 100), odeme("2026-12-05", 100), supheli("2026-12-10", 150),
      dagit("2027-01-10", 0, 2, "2027-04-10"), dagit("2027-01-11", 1, 2, "2027-01-15")], supheli: 150,
    beklenen: { [OCAK]: [500, 0, "150/150 0/100"], [SUBAT]: [500, 50, "150/150 0/100"] }, ilkYil: true,
  },
  // K27: şüpheli 300 geri ödemeyi, B'nin 100'ünü ve A'nın 100'ünü tutar → gecikmiş yok (kartı bilmeyen kodda A 100 ve gecikmiş 100).
  K27: {
    ad: "K26, şüpheli 300 (A'nın tamamı)",
    adim: [karti("2026-12-01", 1, 300, "2027-01-15"), karti("2026-12-02", 1, 200, "2027-02-10"), tahsilat("2026-12-04", 100), odeme("2026-12-05", 100), supheli("2026-12-10", 300),
      dagit("2027-01-10", 0, 2, "2027-04-10"), dagit("2027-01-11", 1, 2, "2027-01-15")], supheli: 300,
    beklenen: { [OCAK]: [500, 0, "150/150 0/100"], [SUBAT]: [500, 0, "150/150 0/100"] }, ilkYil: true,
  },
  // K28: iki kartta da pay var (A 200, B 150) ve net yalnız 50: kalanlar ancak net ile paylar BİRLİKTE dağıtılınca doğru çıkar (yalnız kartını bilen kodda A 200 / B 200).
  K28: {
    ad: "Borç Yaz 100 ve iki kart, 500'ün 450'si şüpheli; ocakta iki kart da yeniden dağıtılır",
    adim: [karti("2026-12-01", 1, 300, "2027-01-15"), karti("2026-12-02", 1, 200, "2027-02-10"), tahsilat("2026-12-04", 100), borcYaz("2026-12-05", 100), supheli("2026-12-10", 450),
      dagit("2027-01-10", 0, 2, "2027-04-10"), dagit("2027-01-11", 1, 2, "2027-01-15")], supheli: 450,
    beklenen: { [OCAK]: [500, 0, "150/150 0/100"], [SUBAT]: [500, 0, "150/150 0/100"] }, ilkYil: true,
  },
  // K29: şüpheli kayıt ikinci karttan ÖNCE: 720'nin tamamı A'da. Kayıttan sonra gelen her tahsilat önce şüpheliden düşer (serbest tahsilat da taksit tahsilatı da): 720 − 340 − 100 = 280. Yeni taksitlerle A tek
  // taksit 15.01, B 15.01 + 15.02 (85 + 85); B'nin kendi 100'ü 85 + 15'i kapatır; bağsız 340'ın tamamı A'ya geçer (vade aynı, belgesi eski): A 380, B 70. 20.01'de gecikmiş 380 − 280 = 100, 20.02'de 170.
  // Devrin yazdığı sınır netle paylar birlikte doğrulanmazsa para B'de kalır.
  K29: {
    ad: "şüpheli A'da, bağsız 340 iki kartı da kapatmış; ocakta B'den 100 tahsilat, sonra iki kart da yeniden dağıtılır",
    adim: [karti("2026-12-01", 3, 240, "2027-01-15"), supheli("2026-12-02", 720), karti("2026-12-03", 1, 170, "2027-02-10"), tahsilat("2026-12-04", 340), karttan("2027-01-08", 1, 100),
      dagit("2027-01-12", 0, 1, "2027-01-15"), dagit("2027-01-13", 1, 2, "2027-01-15")], supheli: 280,
    beklenen: { [OCAK]: [450, 100, "380 0/70"], [SUBAT]: [450, 170, "380 0/70"] }, ilkYil: true,
  },
};
// Kendi kurulumunda koşar: rapor ekranının yanıtı ilk 200 satırdır, tek kurulum bu hücrelerle sınırı aşar.
const IKINCI_YIL = {
  // K30 ailesi — İKİNCİ YIL DEVRİ: 200 (01.12) ve kart 300 (05.12), ikisi 10.02.2028. Ocak 2028'de gelen 100 önce yazılmış borcundur → kart 300. İkinci devirde kaleme kendi belge günü yerine ilk devrin gününü
  // (01.01.2027) yazan kodda kart öne geçer: "200". Faturada Açık Faturalar'ın belge numarası ikinci devirde 'Borç Yaz' görünür (2.5.3'te de; BİLİNEN SINIR) → tam görünüm yalnız ilk yıl karşılaştırılır.
  K30: {
    ad: "ikinci devir: tamamı şüpheli fatura, sonra kart, aynı vade",
    adim: [acikFatura("2026-12-01", 200, "2028-02-10"), elKarti("2026-12-05", 1, "2028-02-10"), supheli("2026-12-10", 200), tahsilat("2028-01-10", 100)],
    beklenen: { [OCAK]: [500, 0, "300"], [OCAK28]: [400, 0, "300"], [SUBAT28]: [400, 300, "300"] }, ilkYil: true,
  },
  K30b: {
    ad: "K30, faturanın yarısı şüpheli",
    adim: [acikFatura("2026-12-01", 200, "2028-02-10"), elKarti("2026-12-05", 1, "2028-02-10"), supheli("2026-12-10", 100), tahsilat("2028-01-10", 100)],
    beklenen: { [OCAK]: [500, 0, "300"], [OCAK28]: [400, 0, "300"], [SUBAT28]: [400, 400, "300"] }, ilkYil: true,
  },
  K30c: {
    ad: "K30, şüpheli yok",
    adim: [acikFatura("2026-12-01", 200, "2028-02-10"), elKarti("2026-12-05", 1, "2028-02-10"), tahsilat("2028-01-10", 100)],
    beklenen: { [OCAK]: [500, 0, "300"], [OCAK28]: [400, 0, "300"], [SUBAT28]: [400, 400, "300"] }, ilkYil: true,
  },
  // K30d / K30e: faturasız borç; 2028'de bütün görünüm (Alacak Yaşlandırma'nın günü dahil) devirsizle aynı. K30e'de şüpheliye 2027'de alınır: payın hareket günü de borcun kendi günüdür.
  K30d: {
    ad: "ikinci devir: Borç Yaz, sonra kart, aynı vade",
    adim: [borcYaz("2026-12-01", 200, "2028-02-10"), elKarti("2026-12-05", 1, "2028-02-10"), tahsilat("2028-01-10", 100)],
    beklenen: { [OCAK]: [500, 0, "300"], [OCAK28]: [400, 0, "300"], [SUBAT28]: [400, 400, "300"] },
  },
  K30e: {
    ad: "K30d, borç 2027'de şüpheliye alınır",
    adim: [borcYaz("2026-12-01", 200, "2028-02-10"), elKarti("2026-12-05", 1, "2028-02-10"), supheli("2027-03-10", 200), tahsilat("2028-01-10", 100)],
    beklenen: { [OCAK]: [500, 0, "300"], [OCAK28]: [400, 0, "300"], [SUBAT28]: [400, 300, "300"] },
  },
  // Kart faturadan ÖNCE: 100 kartındır, fatura şüpheli olsa da öne geçmez.
  K30f: {
    ad: "ikinci devir: kart, sonra tamamı şüpheli fatura",
    adim: [elKarti("2026-12-05", 1, "2028-02-10"), acikFatura("2026-12-08", 200, "2028-02-10"), supheli("2026-12-10", 200), tahsilat("2028-01-10", 100)],
    beklenen: { [OCAK]: [500, 0, "300"], [OCAK28]: [400, 0, "200"], [SUBAT28]: [400, 300, "200"] }, ilkYil: true,
  },
  // Yalnız borcun YAŞI: tutarlar iki kodda da aynı; Alacak Yaşlandırma vadesiz borcu ikinci devirden sonra da 01.12.2026'dan sayar (kendi günü yazılmazsa ilk devrin gününden: 20.01.2028'de 415 yerine 384 gün).
  K30g: {
    ad: "ikinci devir: vadesiz Borç Yaz kendi gününden yaşlanır",
    adim: [borcYaz("2026-12-01", 200), elKarti("2026-12-05", 1, "2028-02-10")],
    beklenen: { [OCAK]: [500, 200, "300"], [OCAK28]: [500, 200, "300"], [SUBAT28]: [500, 500, "300"] },
  },
};
// K31 ailesi — İKİ ŞÜPHELİ KAYIT: ilk kayıt (02.12) vadesi uzak borcu tutar, ondan SONRA kesilen ve vadesi daha önce gelen fatura ikinci kayda (10.12) kalır. Devreden kalemin doğumunu devrin günü sayan kodda
// ilk kayıt öbür faturanın tamamını tutar, Gecikmiş eksik kalır (150 yerine 0). Elle: kayıt gününden sonra kesilen belge o kayda ancak öbürleri yetmezse girer (M13); ödeme önce eski kaydı düşürür (S14), faturaya
// bağlı ödeme o faturanın şüpheli payını düşürür (S25 (c)).
const uzakFatura = acikFatura("2026-12-01", 400, "2027-06-10");
const ikiKayit = ilk => [ilk, supheli("2026-12-02", 400), acikFatura("2026-12-05", 300, "2027-01-10"), supheli("2026-12-10", 150)];
const IKI_SUPHELI = {
  K31: { ad: "iki şüpheli kayıt: vadesi uzak fatura, sonra vadesi yakın fatura", adim: ikiKayit(uzakFatura), beklenen: { [OCAK]: [700, 150, ""], [SUBAT]: [700, 150, ""], [SUBAT28]: [700, 150, ""] }, supheli: 550, ilkYil: true },
  K31b: { ad: "K31, ilk borç Borç Yaz", adim: ikiKayit(borcYaz("2026-12-01", 400, "2027-06-10")), beklenen: { [OCAK]: [700, 150, ""], [SUBAT]: [700, 150, ""], [SUBAT28]: [700, 150, ""] }, supheli: 550, ilkYil: true },
  K31c: {
    ad: "K31, ilk borç taksit kartı",
    adim: [elKarti("2026-12-01", 1, "2027-06-10"), supheli("2026-12-02", 300), acikFatura("2026-12-05", 300, "2027-01-10"), supheli("2026-12-10", 150)],
    beklenen: { [OCAK]: [600, 150, "300"], [SUBAT]: [600, 150, "300"], [SUBAT28]: [600, 150, "300"] }, supheli: 450, ilkYil: true,
  },
  K31d: { ad: "K31, Ocak'ta kart ve fatura seçilmeden 100 ödeme: eski kaydı düşürür, yakın faturayı kapatır", adim: [...ikiKayit(uzakFatura), tahsilat("2027-01-08", 100)], beklenen: { [OCAK]: [600, 50, ""], [SUBAT]: [600, 50, ""] }, supheli: 450, ilkYil: true },
  K31e: { ad: "K31, Ocak'ta ikinci faturaya bağlı 100 ödeme: o faturanın şüpheli payını düşürür", adim: [...ikiKayit(uzakFatura), ikinciyeBagli("2027-01-08", 100)], beklenen: { [OCAK]: [600, 150, ""], [SUBAT]: [600, 150, ""] }, supheli: 450, ilkYil: true },
  K31f: {
    ad: "K31, üçüncü fatura ve üçüncü kayıt",
    adim: [...ikiKayit(uzakFatura), acikFatura("2026-12-12", 200, "2027-01-05"), supheli("2026-12-15", 100)],
    beklenen: { [OCAK]: [900, 250, ""], [SUBAT]: [900, 250, ""], [SUBAT28]: [900, 250, ""] }, supheli: 650, ilkYil: true,
  },
  // Kayıt gününde kesilmiş belge kayda dahildir; ilk kayıt yetmeyince (üç belge) sonraki belgeden tamamlar — iki dosyada da aynı.
  K31g: {
    ad: "ilk kayıt kendi gününün borcunu aşar: artanı sonra kesilen belgeden",
    adim: [uzakFatura, supheli("2026-12-02", 400), tahsilat("2026-12-04", 100), acikFatura("2026-12-05", 300, "2027-01-10"), supheli("2026-12-10", 200)],
    beklenen: { [OCAK]: [600, 100, ""], [SUBAT]: [600, 100, ""] }, supheli: 500, ilkYil: true,
  },
  // Bağlı 100 ikinci kaydı düşürür (150 → 50); ilk kayıt çıkarılınca şüpheli 50 kalır. Öbür kaydı düşüren kodda 150 kalırdı.
  K31h: {
    ad: "K31e, sonra ilk kayıt şüpheliden çıkarılır",
    adim: [...ikiKayit(uzakFatura), ikinciyeBagli("2027-01-08", 100), kaydiCoz("2027-01-12", 400)],
    beklenen: { [OCAK]: [600, 150, ""], [SUBAT]: [600, 150, ""] }, supheli: 50, ilkYil: true,
  },
  // Tek kayıt, devirde payı olmayan fatura: 170'in tamamı kartın 15.01 taksitinde; kart mayısa alınınca faturaya geçer (200 − 170).
  K31i: {
    ad: "kart 300 (15.01) + fatura 200 (01.02), 170'i şüpheli; 11.01'de kart 15.05'e alınır",
    adim: [karti("2026-12-04", 1, 300, "2027-01-15"), acikFatura("2026-12-05", 200, "2027-02-01"), supheli("2026-12-10", 170), dagit("2027-01-11", 0, 1, "2027-05-15")],
    beklenen: { [OCAK]: [500, 0, "300"], [SUBAT]: [500, 30, "300"] }, supheli: 170, ilkYil: true,
  },
  // Mevcut Borç kartı kapsadığı son borcun gününde (08.12) doğar, Kayıt Tarihi (05.12) daha eskidir: 07.12 kaydı kartı değil sonraki faturayı tutar (90 − 60 = 30). 2.5.4'te yeni yıl dosyası
  // kartın doğduğu günü bilmiyordu (90); 2.5.5: devrin yazdığı borç geçmişinden okunur (S-KD3-3 = a).
  K31j: {
    ad: "geriye tarihli Mevcut Borç kartı: kayıt karttan önce, fatura sonra",
    adim: [acikFatura("2026-12-01", 100, "2027-01-20"), supheli("2026-12-07", 60), acikFatura("2026-12-08", 200, "2027-01-12"), borcKarti("2026-12-09", "2026-12-05", 300, 2, "2027-02-15"),
      acikFatura("2026-12-10", 90, "2027-01-08")],
    beklenen: { [OCAK]: [390, 30, "150/150"], [SUBAT]: [390, 180, "150/150"] }, supheli: 60, belgeAdi: true, // iki kez devreden açık fatura ikinci yıl 'Borç Yaz' adıyla yazılıyor (2.5.4'te de; tutar, gün ve vade aynı)
  },
  // İkinci kayıt Ocak'ta çıkarılır: ilk kayıt (100) ilk borçta kalır, Borç Yaz'ın 50'si nisanda vadeli → gecikmiş 0.
  K31k: {
    ad: "şüpheli fatura ve şüpheli Borç Yaz; ikinci kayıt Şüpheliden Çıkar",
    adim: [uzakFatura, supheli("2026-12-02", 100), borcYaz("2026-12-05", 50, "2027-04-01"), supheli("2026-12-10", 50), kaydiCoz("2027-01-12", 50)],
    beklenen: { [OCAK]: [450, 0, ""], [SUBAT]: [450, 0, ""] }, supheli: 100, ilkYil: true,
  },
  K31l: {
    ad: "K31k, ilk borç taksit kartı",
    adim: [elKarti("2026-12-01", 1, "2027-06-10"), supheli("2026-12-02", 100), borcYaz("2026-12-05", 50, "2027-04-01"), supheli("2026-12-10", 50), kaydiCoz("2027-01-12", 50)],
    beklenen: { [OCAK]: [350, 0, "300"], [SUBAT]: [350, 0, "300"] }, supheli: 100, ilkYil: true,
  },
  // K31j'nin olağan eşi: geriye tarihli kart kapsadığı borçtan (03.12) sonra doğmaz, günü Kayıt Tarihi'dir. Geriye tarihli her kartı 'günü bilinmeyen' sayan kod: 0.
  K31m: {
    ad: "K31 ve geriye tarihli Mevcut Borç kartı",
    adim: [uzakFatura, supheli("2026-12-02", 400), borcYaz("2026-12-03", 100, "2026-12-20"), borcKarti("2026-12-04", "2026-12-03", 100, 1, "2027-06-10"), acikFatura("2026-12-05", 300, "2027-01-10"), supheli("2026-12-10", 150)],
    beklenen: { [OCAK]: [800, 150, "100"], [SUBAT]: [800, 150, "100"] }, supheli: 550, ilkYil: true,
  },
};
const OKUMALAR = [OCAK, SUBAT, OCAK28, SUBAT28];
// Ayrı şirkette (Dönem Kilidi bütün müşterileri etkiler): kart 900 (05.01'den üç ay), karttan 100 tahsilat, 100'ü şüpheli. Kilit 10.01'e kadar; 12.01'de 300 tahsilat 05.01'in 200'ünü (100'ü şüpheli)
// ve 05.02'nin 100'ünü kapatır, 13.01'de geri ödenince ikisi de açılır → 05.01'in 200'ü gecikmiş, şüpheli 0. Geri açılan payın kilit izi kalırsa: gecikmiş 300, "300/200/300".
const KILITLI = {
  K17: {
    ad: "Dönem Kilidi varken bağlı tahsilat ve Taksit İadesi, kartın 100'ü şüpheli",
    adim: [karti("2026-12-04", 3, 300, "2027-01-05"), karttan("2026-12-06", 0, 100), supheli("2026-12-10", 100),
      ["2027-01-12", async (p, o) => {
        const { items } = await p.ok("kart", p.api.get(p.w(`plans/${o.k[0]}`)));
        await kartPut(0, "/entries", { kind: "in", amount: "300", method: "cash", date: "2027-01-12", itemId: items[0].id, overpay: true, similarOk: true, cashForce: true })(p, o);
      }],
      ["2027-01-13", kartPut(0, "/entries", { kind: "out", amount: "300", method: "cash", date: "2027-01-13", similarOk: true, cashForce: true })]],
    beklenen: { [OCAK]: [800, 200, "200/300/300"], [SUBAT]: [800, 500, "200/300/300"] },
  },
};

async function devret(api, company, cutoff) {
  const govde = { company, cutoff, option: "borc-alacak" };
  const onizleme = await previewOf(api, govde);
  assert.equal(onizleme.state, "done", `ön izleme ${cutoff}: ${JSON.stringify(onizleme.error || {}).slice(0, 400)}`);
  const basla = await api.post("/api/admin/devir/uygula", { ...govde, previewId: onizleme.id });
  assert.equal(basla.status, 200, `devir ${cutoff}: ${JSON.stringify(basla.data).slice(0, 600)}`);
  const is = await waitJob(api, basla.data.id);
  assert.equal(is.state, "done", `devir ${cutoff}: ${JSON.stringify(is.nedenler || is.error || is).slice(0, 900)}`);
}
/** Carinin ekranlarda ve raporlarda görünen hâli: cari kartı, kartlar, Açık Faturalar, Alacak Yaşlandırma, Taksit Kartları, Taksit Vade Listesi, Geciken Taksitler, Cari Listesi. */
async function gorunum(p, O) {
  const adlar = Object.values(O).map(o => o.ad);
  const raporlar = {};
  // Ekranın yanıtı ilk 200 satırdır (total: hepsi) → vade listesi iki dönemde okunur.
  const vadeler = ["from=2026-01-01&to=2027-03-31", "from=2027-04-01&to=2030-12-31"];
  for (const [id, sorgular] of [["alacak-yaslandirma", [""]], ["taksit-kartlari", ["planStatus=all"]], ["taksit-vadeleri", vadeler], ["geciken-taksitler", [""]]]) {
    const satirlar = [];
    for (const sorgu of sorgular) {
      const { rows, total } = await p.rapor(id, sorgu);
      assert.equal(rows.length, total, `${id}: rapor kesilmemiş`);
      satirlar.push(...rows);
    }
    raporlar[id] = Object.fromEntries(adlar.map(ad => [ad, satirlar.filter(row => row.includes(ad)).map(row => row.map(String))]));
  }
  const liste = (await p.ok("Cari Listesi", p.api.get(p.w("accounts?limit=500")))).accounts;
  const sonuc = {};
  for (const [no, o] of Object.entries(O)) {
    const okunan = await p.oku(o.C);
    const kartlar = [];
    for (const id of o.k) kartlar.push(await p.taksitler(id));
    const satir = liste.find(row => row.id === o.C);
    sonuc[no] = {
      bakiye: okunan.bakiye, gecikmis: okunan.gecikmis, supheli: okunan.supheli, kartlar,
      geciken: (await p.ok("cari", p.api.get(p.w(`accounts/${o.C}`)))).totals.overdueDebtCount, acikFaturalar: (await p.acikFaturalar(o.C)).satirlar,
      liste: { bakiye: kurus(satir.balance), gecikmis: kurus(satir.overdueDebt ?? satir.overdue) },
      ...Object.fromEntries(Object.entries(raporlar).map(([id, satirlar]) => [id, satirlar[o.ad]])),
    };
  }
  return sonuc;
}
/** Aynı adımlar; devretmek = her yılın 5 Ocak'ında programın kendi devri. kilit: { gün: Dönem Kilidi'nin son günü }. */
async function kos(devirli, { hucreler = HUCRELER, okumalar = OKUMALAR, kilit = {} } = {}) {
  const s = saat("2026-01-02");
  const side = await boot({ now: s.now });
  try {
    const company = (await side.api.post("/api/companies", { name: "İki Kart" })).data.company.id;
    const p = islemler(side.api, company);
    const O = Object.fromEntries(Object.keys(hucreler).map(no => [no, { ad: `Cari ${no}`, k: [], f: [] }]));
    s.gun("2026-12-01");
    for (const o of Object.values(O)) o.C = await p.cari(o.ad);
    const gunler = [...new Set([...Object.values(hucreler).flatMap(h => h.adim.map(([gun]) => gun)), ...okumalar, ...Object.keys(kilit), ...Object.keys(DEVIR_GUNLERI)])].filter(gun => gun <= okumalar.at(-1)).sort();
    const sonuc = {};
    for (const gun of gunler) {
      s.gun(gun);
      if (kilit[gun]) await p.kilit(kilit[gun]);
      if (devirli && DEVIR_GUNLERI[gun]) {
        const cutoff = DEVIR_GUNLERI[gun];
        await devret(side.api, company, cutoff);
        for (const o of Object.values(O)) for (const f of o.f) f.arsiv ||= `arsiv:${cutoff.slice(0, 4)}:${f.id}`;
      }
      for (const [no, h] of Object.entries(hucreler)) for (const [adimGunu, f] of h.adim) if (adimGunu === gun) await f(p, O[no]);
      if (okumalar.includes(gun)) {
        sonuc[gun] = await gorunum(p, O);
        for (const [no, h] of Object.entries(hucreler)) if (h.adaylar) sonuc[gun][no].adaylar = O[no].adaylar;
        await p.mutabakat(`${devirli ? "devirli" : "devirsiz"} ${gun}`);
      }
    }
    return sonuc;
  } finally {
    await side.server.close();
  }
}
const taksitKalanlari = kart => kart.satirlar.map(row => Number(row.split("→")[1]) / 100).join("/");
const ozet = (r, yalnizKalan) => [r.bakiye / 100, Number(r.gecikmis.split("/")[0]) / 100, r.kartlar.map(kart => (yalnizKalan ? kart.kalan / 100 : taksitKalanlari(kart))).join(" ")];

/** Hücreler devredilmemiş ve devredilmiş dosyada: elle hesapla ve birbiriyle. */
function karsilastir(hucreler) {
  let devirsiz;
  let devirli;
  before(async () => {
    devirsiz = await kos(false, { hucreler });
    devirli = await kos(true, { hucreler });
  }, { timeout: 600_000 });
  for (const [no, h] of Object.entries(hucreler)) {
    it(`(${no}) ${h.ad}`, () => {
      const gorulen = kaynak => Object.fromEntries(Object.keys(h.beklenen).map(gun => [gun, ozet(kaynak[gun][no], h.yalnizKalan)]));
      assert.deepEqual(gorulen(devirsiz), h.beklenen, "devirsiz ↔ elle");
      assert.deepEqual(gorulen(devirli), h.beklenen, "devirli ↔ elle");
      if (h.geciken) assert.deepEqual(Object.keys(h.geciken).map(gun => devirli[gun][no].geciken), Object.values(h.geciken), "gecikmiş borç adedi");
      if (h.adaylar) assert.deepEqual(devirli[OCAK][no].adaylar, h.adaylar, "Mahsup Et adayları");
      if (h.supheli) assert.equal(devirli[OCAK][no].supheli, h.supheli * 100, "şüpheli pay");
      for (const gun of h.ilkYil ? [OCAK, SUBAT] : OKUMALAR) {
        const [li, siz] = [devirli, devirsiz].map(kaynak => ({ ...kaynak[gun][no] }));
        if (h.yalnizKalan || h.gorunumFarki) for (const r of [li, siz]) {
          r.kartlar = r.kartlar.map(kart => (h.yalnizKalan ? kart.kalan : kart.satirlar));
          for (const ad of ["taksit-kartlari", "taksit-vadeleri", "geciken-taksitler"]) delete r[ad];
          if (h.gorunumFarki) delete r["alacak-yaslandirma"];
        }
        if (h.belgeAdi && gun >= "2028") for (const r of [li, siz]) r.acikFaturalar = r.acikFaturalar.map(({ no, ...satir }) => satir);
        assert.deepEqual(li, siz, `devirli = devirsiz: ${gun}`);
      }
    });
  }
}

describe("2.5.4 BM-254-IKI-KART — ikinci yıl devri: kalem kendi belge gününü taşır", () => karsilastir(IKINCI_YIL));
describe("2.5.4 S-254-IKI-SUPHELI — iki şüpheli kayıt: devreden borç kayda kendi belge günüyle girer", () => karsilastir(IKI_SUPHELI));

describe("2.5.4 BM-254-IKI-KART — birden çok taksit kartı: devirli = devirsiz", () => {
  karsilastir(HUCRELER);
  for (const [no, h] of Object.entries(KILITLI)) {
    it(`(${no}) ${h.ad}`, { timeout: 300_000 }, async () => {
      const ayar = { hucreler: KILITLI, okumalar: [OCAK, SUBAT], kilit: { "2027-01-11": "2027-01-10" } };
      const [siz, li] = [await kos(false, ayar), await kos(true, ayar)];
      for (const [gun, beklenen] of Object.entries(h.beklenen)) {
        assert.deepEqual(ozet(siz[gun][no]), beklenen, `devirsiz ↔ elle: ${gun}`);
        assert.deepEqual(ozet(li[gun][no]), beklenen, `devirli ↔ elle: ${gun}`);
        assert.equal(li[gun][no].supheli, 0, "şüpheli pay tahsil edilmiş");
        assert.deepEqual(li[gun][no], siz[gun][no], `devirli = devirsiz: ${gun}`);
      }
    });
  }
});

// I12: 2.5.3 alana kartın KENDİ kalanını yazdı (tahsilatın bağsız kısmı düşülmemiş): bağsız paranın hangi karta gittiği o dosyada yazılı değildir, tahmin edilir. Yeni sürüm:
//   AYNEN: şüpheli payı olmayan ve taksiti değişmemiş müşteride 2.5.3'ün gösterdiği. KOK: kartın payı tahmin gerektirmiyorsa (K hücreleri) yanlış gösterilen müşteri DÜZELİR — yenilemeden, devirsizle aynı.
//   I8: tahmin edilen kartın şüpheli payı da varsa taksit dağılımı değişir (BİLİNEN SINIR; bakiye, gecikmiş, şüpheli aynı). K14: 2.5.3'te kartın şüpheli payına yazılmış Mahsup Et hedefinde kalır.
//   IKI (K31 ailesi) ve IKI_SINIR: 2.5.3 payın faturasını, kartını ve kendi gününü yazmadı → şüpheli tutar o sürümdeki gibi dağılır: doğru sayı bozulmaz, yanlış olan (K10, K31d, K31i) yenilemeyi bekler.
//   Payı en eski sayan ya da yalnız kalemin gününü okuyan kod: K31, K31c, K31f, K31g (0) ve K31k, K31l (50).
// Devri Yenile payı yazar: bütün müşterilerde sayılar devirsizle aynı olur.
describe(`2.5.4 BM-254-IKI-KART — ${ESKI} ile devredilmiş dosya`, { skip: tagsAvailable([ESKI]) ? false : `${ESKI} etiketi yok` }, () => {
  const kok = mkdtempSync(path.join(tmpdir(), "iki-kart-eski-"));
  const dizin = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups") };
  after(() => removeTestDir(kok));
  it("(I12) yeni sürümde 2.5.3'ün doğru gösterdiği aynen, yanlış gösterdiği düzelmiş; Devri Yenile'den sonra hepsi doğru, ikinci yenilemede de aynı", { timeout: 600_000 }, async () => {
    const AYNEN = ["T1", "I1", "I2", "I3", "I4", "I5", "I8b", "I9", "I9b", "K8"];
    const YANLIS = ["K1", "K2", "K3", "K4", "K5", "K6", "K7", "K9", "K11"]; // eski sürümde gecikmişi yanlış (ön koşul), yeni sürümde doğru
    const KOK = [...YANLIS, "K12", "K12b"];
    const IKI = ["K31", "K31b", "K31c", "K31f", "K31g", "K31j", "K31k", "K31l", "K31m"];
    const IKI_SINIR = { K10: 130, K31d: 150, K31i: 200 }; // 2.5.3'ün gösterdiği gecikmiş (BİLİNEN SINIR; doğrusu 30, 50 ve 30)
    const HUCRE = { ...HUCRELER, ...IKI_SUPHELI };
    const nolar = [...AYNEN, "I8", ...KOK, ...IKI, ...Object.keys(IKI_SINIR)];
    const O = Object.fromEntries([...nolar, "K14"].map(no => [no, { ad: `Cari ${no}`, k: [], f: [] }]));
    const adimlar = { ...Object.fromEntries(nolar.map(no => [no, HUCRE[no].adim])), K14: HUCRELER.K4.adim.slice(0, 2) };
    const s = saat("2026-01-02");
    let company = "";
    let once = null;
    const eski = await bootVersion(ESKI, { ...dizin, now: s.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
    try {
      const api = await eski.login();
      company = (await api.post("/api/companies", { name: "Eski Devir" })).data.company.id;
      const p = islemler(api, company);
      s.gun("2026-12-01");
      for (const o of Object.values(O)) o.C = await p.cari(o.ad);
      for (const gun of [...new Set([...Object.values(adimlar).flatMap(adim => adim.map(([g]) => g)), "2027-01-05"])].sort()) {
        s.gun(gun);
        if (gun === "2027-01-05") await devret(api, company, "2026-12-31");
        for (const [no, adim] of Object.entries(adimlar)) for (const [adimGunu, f] of adim) if (adimGunu === gun) await f(p, O[no]);
      }
      s.gun("2027-01-12");
      const alis = await p.fatura(O.K14.C, "2027-01-12", 1, { rest: "open" }, { kind: "purchase", fiyat: 80, vade: "2027-06-01" });
      const { entries } = await p.ok("Mahsup Et adayları", p.api.get(p.w(`invoices/${alis.id}/offsets`)));
      const payi = entries.filter(row => /^devir-2026-supheli-[^:]+:\d+t\./.test(row.id));
      assert.deepEqual(payi.map(row => row.left), [100, 50], `ön koşul: eski sürüm kartın şüpheli payını aday gösterir ${JSON.stringify(entries).slice(0, 700)}`);
      await p.mahsup(alis.id, "entry", payi[0].id, 80, "2027-01-12");
      s.gun(SUBAT);
      once = await gorunum(p, O);
    } finally {
      await eski.close();
    }
    assert.deepEqual(ozet(once.I1), [900, 300, "0/300/300 0/300"], "ön koşul: eski sürümün devri ödemeyi iki karta dağıtmış");
    const beklenen = no => HUCRE[no].beklenen[SUBAT];
    assert.deepEqual(KOK.filter(no => JSON.stringify(ozet(once[no])) !== JSON.stringify(beklenen(no))), YANLIS, "ön koşul: eski sürümde yanlış olanlar");
    const side = await boot({ ...dizin, now: s.now });
    try {
      const p = islemler(side.api, company);
      const simdi = await gorunum(p, O);
      for (const no of AYNEN) assert.deepEqual(simdi[no], once[no], `${no}: yeni sürüm ${ESKI}'ün devrini aynen gösterir`);
      for (const no of KOK) assert.deepEqual(ozet(simdi[no]), beklenen(no), `${no}: yenilemeden, devirsizle aynı`);
      for (const no of IKI) assert.deepEqual([ozet(once[no]), ozet(simdi[no]), simdi[no].supheli], [beklenen(no), beklenen(no), once[no].supheli], `${no}: ${ESKI}'ün doğru sayısı bozulmaz`);
      for (const [no, gecikmis] of Object.entries(IKI_SINIR)) {
        const [bakiye, , kart] = beklenen(no);
        assert.deepEqual([ozet(once[no]), ozet(simdi[no])], [[bakiye, gecikmis, kart], [bakiye, gecikmis, kart]], `${no}: ${ESKI}'teki gibi (BİLİNEN SINIR)`);
      }
      assert.deepEqual([ozet(once.I8), ozet(simdi.I8), simdi.I8.supheli], [[900, 0, "0/300/300 300/0"], [900, 0, "0/300/300 0/300"], 30000], "I8 (BİLİNEN SINIR)");
      // K14: bağlı payın kalan 20'si carinin kalemidir, kartın taksitinde görünmez (bakiye 220 ve şüpheli 70 aynı).
      assert.deepEqual([ozet(once.K14), ozet(simdi.K14), once.K14.supheli, simdi.K14.supheli], [[220, 0, "20/100/100"], [220, 0, "0/100/100"], 7000, 7000], "K14 (BİLİNEN SINIR)");
      for (const sira of [1, 2]) {
        const son = await bitir(side.api, await yenileBaslat(side.api, company));
        assert.equal(son.state, "done", `${sira}. Devri Yenile: ${JSON.stringify(son.nedenler || son).slice(0, 600)}`);
        const sonra = await gorunum(p, O);
        assert.deepEqual(Object.fromEntries(nolar.map(no => [no, ozet(sonra[no])])), Object.fromEntries(nolar.map(no => [no, beklenen(no)])), `${sira}. yenilemeden sonra`);
        // 2.5.5 para-1 (S-KD3-3 = a; D BM-255-PARA1-BEKLENTI): Yenile'nin yazdığı geçmişle kart, alışın kapattığından kalan 220'yi taşır (önce 200: şüpheli payın bağlı 20'si kartta görünmüyordu).
        assert.deepEqual([ozet(sonra.K14), sonra.K14.supheli], [[220, 0, "20/100/100"], 7000], `K14 ${sira}. yenilemeden sonra`);
        await p.mutabakat(`${sira}. yenilemeden sonra`);
      }
    } finally {
      await side.server.app.close();
    }
  });
});

// Kilitli Ocak'ı 2.5.3 dondurmuştur: şüpheli tutar başka dağılırsa donmuş defterle hesap ayrılır (ikinci faturaya bağlı 100: 120 ↔ 128), Mutabakat Testi bozulur.
describe(`2.5.4 S-254-IKI-SUPHELI — ${ESKI} ile devredilmiş, Ocak'ı kilitlenmiş dosya`, { skip: tagsAvailable([ESKI]) ? false : `${ESKI} etiketi yok` }, () => {
  const kok = mkdtempSync(path.join(tmpdir(), "iki-supheli-kilit-"));
  const dizin = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups") };
  after(() => removeTestDir(kok));
  it("(I15) yeni sürümde Kural Değişikliği Farkı çıkmaz; 120, 128, bakiye ve gecikmiş aynı", { timeout: 300_000 }, async () => {
    const s = saat("2026-12-01");
    const o = { ad: "Cari K31", k: [], f: [] };
    const oku = async p => ({ ozet: ozet((await gorunum(p, { K31: o })).K31), 120: await p.hesap("120"), 128: await p.hesap("128") });
    let [company, dosya, once] = ["", "", null];
    const donmus = () => read(dosya, "SELECT kind, state, through FROM ledger_snapshot_runs ORDER BY no DESC LIMIT 1")[0];
    const eski = await bootVersion(ESKI, { ...dizin, now: s.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
    try {
      const api = await eski.login();
      company = (await api.post("/api/companies", { name: "Kilitli" })).data.company.id;
      dosya = liveOf({ server: eski }, company);
      const p = islemler(api, company);
      o.C = await p.cari(o.ad);
      for (const [gun, f] of ikiKayit(uzakFatura)) { s.gun(gun); await f(p, o); }
      s.gun("2027-01-05");
      await devret(api, company, "2026-12-31");
      s.gun("2027-01-08");
      // 2.5.3'ün listesi ikinci faturanın yalnız şüpheli olmayan 150'sini gösterir.
      await p.kayit(o.C, "in", 100, "2027-01-08", { invoiceId: (await p.secici(o.C)).find(row => row.kalan === 15000).id });
      s.gun("2027-02-02");
      await p.kilit("2027-01-31");
      for (let i = 0; i < 100 && donmus()?.state !== "done"; i++) await new Promise(resolve => { setTimeout(resolve, 100); });
      once = await oku(p);
    } finally {
      await eski.close();
    }
    assert.deepEqual({ ...donmus() }, { kind: "freeze", state: "done", through: "2027-01-31" }, `ön koşul: Ocak'ı ${ESKI} dondurmuş`);
    const side = await boot({ ...dizin, now: s.now });
    try {
      const p = islemler(side.api, company);
      const { checks } = await p.ok("Mutabakat Testi", side.api.get(p.w("ledger/integrity")));
      // Donmuş defterin denetimleri yalnız sorun varken listededir (lib/ledger-snapshots.mjs checks).
      assert.deepEqual(checks.filter(row => row.ok === false || row.code === "ledger:rule-diff").map(row => `${row.code} ${row.count ?? ""}`), [], "Mutabakat Testi tamam, kural farkı yok");
      assert.deepEqual(await oku(p), once);
    } finally {
      await side.server.app.close();
    }
  });
});

describe("2.5.4 BM-254-IKI-KART — alanın öbür okuyucuları", () => {
  const kok = mkdtempSync(path.join(tmpdir(), "iki-kart-carisiz-"));
  const dizin = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups") };
  after(() => removeTestDir(kok));
  // Carisiz kart yalnız çok eski dosyada kalmıştır, programın API'si üretmez (kart her zaman cariyle açılır) → aynı kartların cari bağı, program kapalıyken dosyadan kaldırılır (ek denetim).
  it("(I14) carisiz iki kart: 127 ve 519 bugünküyle aynı, 127 kartların kendi kalanından; alan carisiz kartta kartın kalanı, carili kartta payı", { timeout: 300_000 }, async () => {
    const s = saat("2026-12-01");
    let side = await boot({ ...dizin, now: s.now });
    try {
      const company = (await side.api.post("/api/companies", { name: "Carisiz" })).data.company.id;
      let p = islemler(side.api, company);
      const o = { C: "", k: [], f: [] };
      const cari = { C: await p.cari("Cari I1"), k: [], f: [] };
      const carisiz = [elKarti("2026-12-01", 3, "2027-02-01"), ["2026-12-05", () => p.karttan("", 450, "2026-12-05", o.k[0])], elKarti("2026-12-20", 2, "2027-01-15")];
      for (const [i, [gun, f]] of carisiz.entries()) {
        s.gun(gun);
        await f(p, o);
        await I1[i][1](p, cari);
      }
      s.gun("2027-01-05");
      const dosya = liveOf(side, company);
      await side.server.app.close();
      const duzenle = new DatabaseSync(dosya);
      for (const id of o.k) duzenle.prepare("UPDATE plans SET account_id = '' WHERE id = ?").run(id);
      duzenle.close();
      side = await boot({ ...dizin, now: s.now });
      p = islemler(side.api, company);
      assert.equal(await p.hesap("127"), 105000, "devirden önce: 450 + 600");
      await devret(side.api, company, "2026-12-31");
      assert.equal(await p.hesap("127"), 105000, "devirden sonra: aynı");
      const mizan = {};
      for (const kod of ["100", "120", "519", "590"]) mizan[kod] = await p.hesap(kod);
      assert.deepEqual(mizan, { 100: 105000, 120: 90000, 519: 0, 590: -300000 }, "yıl kârı 3.000 = kasa 1.050 + cari 900 + carisiz kartlar 1.050; açılışta artık yok");
      const pay = id => read(dosya, "SELECT devir_open_minor AS pay FROM plans WHERE id = ?", id)[0].pay;
      assert.deepEqual([...o.k, ...cari.k].map(pay), [45000, 60000, 30000, 60000]);
      await p.mutabakat("carisiz kartlı devir");
      // Kart satırını yükleyen iki toplu yol aynı payı taşır (şüpheli defteri tek carinin haritasını, raporlar bütün haritayı okur).
      const db = new DatabaseSync(dosya, { readOnly: true });
      try {
        const lines = createAccountLines({ store: { db, get: (sql, ...args) => db.prepare(sql).get(...args), all: (sql, ...args) => db.prepare(sql).all(...args) } });
        const [butun, tek] = [lines.ledgerPlansByAccount(), lines.ledgerPlansOf([cari.C])].map(harita => harita.get(cari.C).map(kart => ({ ...kart })));
        assert.deepEqual(tek, butun);
        assert.deepEqual(accountLedger([], tek).lines.filter(line => line.devirCard).map(line => line.devirShare).sort(), [300, 600]);
      } finally {
        db.close();
      }
    } finally {
      await side.server.app.close();
    }
  });
});

// Koruma yolu: net, payların toplamını aşarsa (devrin kendisi üretmez) artan da kartlara gider — sahipsiz, 1 Ocak'ta vadesi gelmiş bir borç olarak kalmaz.
describe("P — devrin net satırının kartlara dağıtımı", () => {
  const parca = (planId, vade, amount) => ({ planId, vade, date: "2026-12-01", at: "", sub: 0, amount });
  const dagitim = (net, paylar) => {
    const parcalar = [parca("A", "2027-02-01", 300), parca("B", "2027-01-15", 300), parca("A", "2027-03-01", 300), parca("B", "2027-02-15", 300)];
    const { kept, loose } = keepOnCards(parcalar, net, new Map(Object.entries(paylar)));
    return [Object.fromEntries(kept), Object.fromEntries(loose), parcalar.map(row => row.kept).join("/")];
  };
  it("paylar yeterse en geç vadeden geriye, her kart kendi payı kadar", () => {
    assert.deepEqual(dagitim(700, { A: 300, B: 600 }), [{ A: 300, B: 400 }, { A: 0, B: 200 }, "0/100/300/300"]);
  });
  it("paylar yetmezse artan net aynı sırayla: 900 = A 300 + B 300 + artan 300 A'nın 01.02'sine", () => {
    assert.deepEqual(dagitim(900, { A: 300, B: 300 }), [{ A: 600, B: 300 }, { A: -300, B: 0 }, "300/0/300/300"]);
  });
  it("net kartların açığını aşarsa kartlar dolar, fazlası dağıtılmaz", () => {
    assert.deepEqual(dagitim(1500, { A: 600, B: 600 })[0], { A: 600, B: 600 });
  });
});
