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
const tahsilat = (gun, tutar) => [gun, (p, o) => p.kayit(o.C, "in", tutar, gun)];
const kartPut = (sira, url, body, method = "post") => (p, o) => p.ok(url || "kart", p.api[method](p.w(`plans/${o.k[sira]}${url}`), body));
const dagit = (gun, sira, count, firstDue) => [gun, kartPut(sira, "/distribute", { count, firstDue, everyMonths: 1 })];
const iade = (gun, sira) => [gun, (p, o) => p.iade(o.C, o.f[sira], gun, 1)];
const A = faturaKarti("2026-12-01", 3, "2027-02-01");
const B = faturaKarti("2026-12-20", 2, "2027-01-15");
const I1 = [A, tahsilat("2026-12-05", 600), B];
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
};
const OKUMALAR = [OCAK, SUBAT, OCAK28, SUBAT28];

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
  for (const [id, sorgu] of [["alacak-yaslandirma", ""], ["taksit-kartlari", "planStatus=all"], ["taksit-vadeleri", "preset=all"], ["geciken-taksitler", ""]]) {
    const { rows } = await p.rapor(id, sorgu);
    assert.ok(rows.length < 200, `${id}: rapor kesilmemiş`);
    raporlar[id] = Object.fromEntries(adlar.map(ad => [ad, rows.filter(row => row.includes(ad)).map(row => row.map(String))]));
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
/** Aynı adımlar; devretmek = her yılın 5 Ocak'ında programın kendi devri. */
async function kos(devirli) {
  const s = saat("2026-01-02");
  const side = await boot({ now: s.now });
  try {
    const company = (await side.api.post("/api/companies", { name: "İki Kart" })).data.company.id;
    const p = islemler(side.api, company);
    const O = Object.fromEntries(Object.keys(HUCRELER).map(no => [no, { ad: `Cari ${no}`, k: [], f: [] }]));
    s.gun("2026-12-01");
    for (const o of Object.values(O)) o.C = await p.cari(o.ad);
    const gunler = [...new Set([...Object.values(HUCRELER).flatMap(h => h.adim.map(([gun]) => gun)), ...OKUMALAR, ...Object.keys(DEVIR_GUNLERI)])].sort();
    const sonuc = {};
    for (const gun of gunler) {
      s.gun(gun);
      if (devirli && DEVIR_GUNLERI[gun]) {
        const cutoff = DEVIR_GUNLERI[gun];
        await devret(side.api, company, cutoff);
        for (const o of Object.values(O)) for (const f of o.f) f.arsiv ||= `arsiv:${cutoff.slice(0, 4)}:${f.id}`;
      }
      for (const [no, h] of Object.entries(HUCRELER)) for (const [adimGunu, f] of h.adim) if (adimGunu === gun) await f(p, O[no]);
      if (OKUMALAR.includes(gun)) {
        sonuc[gun] = await gorunum(p, O);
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

describe("2.5.4 BM-254-IKI-KART — birden çok taksit kartı: devirli = devirsiz", () => {
  let devirsiz;
  let devirli;
  before(async () => {
    devirsiz = await kos(false);
    devirli = await kos(true);
  }, { timeout: 600_000 });
  for (const [no, h] of Object.entries(HUCRELER)) {
    it(`(${no}) ${h.ad}`, () => {
      const gorulen = kaynak => Object.fromEntries(Object.keys(h.beklenen).map(gun => [gun, ozet(kaynak[gun][no], h.yalnizKalan)]));
      assert.deepEqual(gorulen(devirsiz), h.beklenen, "devirsiz ↔ elle");
      assert.deepEqual(gorulen(devirli), h.beklenen, "devirli ↔ elle");
      if (h.geciken) assert.deepEqual(Object.keys(h.geciken).map(gun => devirli[gun][no].geciken), Object.values(h.geciken), "gecikmiş borç adedi");
      if (h.supheli) assert.equal(devirli[OCAK][no].supheli, h.supheli * 100, "şüpheli pay");
      for (const gun of h.ilkYil ? [OCAK, SUBAT] : OKUMALAR) {
        const [li, siz] = [devirli, devirsiz].map(kaynak => ({ ...kaynak[gun][no] }));
        if (h.yalnizKalan || h.gorunumFarki) for (const r of [li, siz]) {
          r.kartlar = r.kartlar.map(kart => (h.yalnizKalan ? kart.kalan : kart.satirlar));
          for (const ad of ["taksit-kartlari", "taksit-vadeleri", "geciken-taksitler"]) delete r[ad];
          if (h.gorunumFarki) delete r["alacak-yaslandirma"];
        }
        assert.deepEqual(li, siz, `devirli = devirsiz: ${gun}`);
      }
    });
  }
});

// I12: 2.5.3 alana kartın KENDİ kalanını yazdı (tahsilatın bağsız kısmı düşülmemiş) — yeni sürüm o dosyayı 2.5.3 gibi gösterir; Devri Yenile payı yazar, sayılar devirsizle aynı olur.
describe(`2.5.4 BM-254-IKI-KART — ${ESKI} ile devredilmiş dosya`, { skip: tagsAvailable([ESKI]) ? false : `${ESKI} etiketi yok` }, () => {
  const kok = mkdtempSync(path.join(tmpdir(), "iki-kart-eski-"));
  const dizin = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups") };
  after(() => removeTestDir(kok));
  it("(I12) yeni sürümde önce aynı sayılar; Devri Yenile'den sonra doğru sayılar, ikinci yenilemede de aynı", { timeout: 600_000 }, async () => {
    const nolar = ["T1", "I1", "I2", "I3", "I4", "I5", "I8", "I8b", "I9", "I9b"];
    const O = Object.fromEntries(nolar.map(no => [no, { ad: `Cari ${no}`, k: [], f: [] }]));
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
      for (const gun of [...new Set(nolar.flatMap(no => HUCRELER[no].adim.map(([g]) => g)))].sort()) {
        s.gun(gun);
        for (const no of nolar) for (const [adimGunu, f] of HUCRELER[no].adim) if (adimGunu === gun) await f(p, O[no]);
      }
      s.gun("2027-01-05");
      await devret(api, company, "2026-12-31");
      s.gun(OCAK);
      once = await gorunum(p, O);
    } finally {
      await eski.close();
    }
    assert.deepEqual(ozet(once.I1), [900, 0, "0/300/300 0/300"], "ön koşul: eski sürümün devri ödemeyi iki karta dağıtmış");
    const side = await boot({ ...dizin, now: s.now });
    try {
      const p = islemler(side.api, company);
      assert.deepEqual(await gorunum(p, O), once, `yeni sürüm ${ESKI}'ün devrini aynen gösterir`);
      for (const sira of [1, 2]) {
        const son = await bitir(side.api, await yenileBaslat(side.api, company));
        assert.equal(son.state, "done", `${sira}. Devri Yenile: ${JSON.stringify(son.nedenler || son).slice(0, 600)}`);
        const sonra = await gorunum(p, O);
        assert.deepEqual(Object.fromEntries(nolar.map(no => [no, ozet(sonra[no])])), Object.fromEntries(nolar.map(no => [no, HUCRELER[no].beklenen[OCAK]])), `${sira}. yenilemeden sonra`);
        await p.mutabakat(`${sira}. yenilemeden sonra`);
      }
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
