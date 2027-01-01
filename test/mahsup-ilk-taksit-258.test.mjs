// 2.5.8 ET-17 (S-258-9 = A) — Mevcut Borç kartının içindeki borca yapılan Mahsup Et, tahsilat ve Alacak Yaz gibi kartın İLK açık taksitinden düşer; borç ve kartın Kalan'ı değişmez.
// Örnek: 900 satış, taksitler 200 / 300 / 400 (1 Aralık, 1 Ocak, 1 Şubat), aynı kişiden 250'lik alış. Dört yol da 0 / 250 / 400 kalan, 5 Aralık / 5 Ocak / 5 Şubat'ta Gecikmiş 0 / 250 / 650.
// "NASIL BOZULUR?": mahsuptan önce / sonra karttan, seçilen taksite, cariden para alınmış · kart kısmen bölünmüş (kalanın vadesi taksitlerin önünde, arasında) · iki mahsup, biri kaldırılır · mahsuptan önce / sonra
//   iade · kart açılmadan önce avans · Borç Yaz'ın kartı · iki faturanın iki kartı · hangi borcun olduğu belli olmayan kartlar · şüpheli · Borçta Kalsın · yıl kilidi · devirden önce Ocak'ta mahsup · v2.5.7'nin dosyası.
// DERS 59 — HANGİ YANLIŞ KOD GEÇERDİ? Sondan düşen (eski) → dört yol; ödenmiş taksitin yerini de sayan → "önce karttan 200"ün dökümü; yalnız ilk mahsubun gününe bakan → "mahsup, karttan, mahsup, karttan"; seçilen taksiti kaydıran → "3. taksite 400"; bölünmemiş kısmı hep önce sayan → KISMİ;
//   hep sonra sayan → VADESİZ KISIM; iadenin küçülttüğünü ikinci kez düşen → İADE SONRA (KISMİ); avansı mahsuba ekleyen → AVANS; öbür faturanın kartından düşen → İKİ FATURA; mahsuplu işin iadesini öbür işin kartına yazan → İKİ İŞ.
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
import { DEVIR_GUNU, OCAK, alis, devret, elle, faturaya, g, iade, kartiKapat, karttan, kos, parcaliFatura, supheli, tahsilat, taksitIadesi, taksite } from "./fixtures/ikiz-255-ortak.mjs";
import { islemler, saat } from "./fixtures/para-254-ortak.mjs";
import { CURRENT, bootVersion, tagsAvailable } from "./guvenilirlik/surumler.mjs";
import { rng } from "./mutabakat/motor.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [ARALIK5, OCAK5, SUBAT5] = ["2026-12-05", DEVIR_GUNU, "2027-02-05"];
const elleKart = (gun, toplam, taksitler) => elle(gun, async (p, o) => {
  const { id } = await p.ok("kart", p.api.post(p.w("plans"), { name: "Kart", registeredOn: g(gun), total: String(toplam), accountId: o.C, mode: "manual", coversBalance: true }));
  o.k.push(id);
  for (const [vade, tutar] of taksitler) await p.ok("taksit", p.api.post(p.w(`plans/${id}/items`), { dueDate: g(vade), amount: String(tutar) }));
});
const alacakYaz = (gun, tutar) => elle(gun, (p, o) => p.kayit(o.C, "credit", tutar, g(gun)));
const borcYaz = (gun, tutar, vade) => elle(gun, async (p, o) => { o.borc = (await p.kayit(o.C, "debt", tutar, g(gun), { dueDate: g(vade) })).entryId; });
/** Yeni alış + satır sırası `satis` olan faturayla (−1: Borç Yaz) Mahsup Et. */
const mahsup = (gun, tutar, satis = 0) => elle(gun, async (p, o) => {
  const { id } = await p.fatura(o.C, g(gun), 1, { rest: "open" }, { kind: "purchase", fiyat: tutar });
  (o.a ||= []).push(id);
  await p.mahsup(id, satis < 0 ? "entry" : "invoice", satis < 0 ? o.borc : o.f[satis].id, tutar, g(gun));
});
const mahsupKaldir = (gun, sira) => elle(gun, async (p, o) => {
  const { offsets } = await p.ok("Mahsup Et", p.api.get(p.w(`invoices/${o.a[sira]}/offsets`)));
  await p.ok("mahsubu kaldır", p.api.del(p.w(`invoices/${o.a[sira]}/offsets/${offsets[0].id}`)));
  await p.iptal(o.a[sira]);
});

/** Kart Sil, sonra Silinenler'den Geri Yükle. */
const kartSilGeri = gun => elle(gun, async (p, o) => {
  const cop = ek => p.w("x").replace("/api/workspace/x", `/api/admin/trash${ek}`);
  await p.ok("kart sil", p.api.del(p.w(`plans/${o.k[0]}`)));
  const silinen = (await p.ok("Silinenler", p.api.get(cop("")))).find(row => row.id === `plan:${o.k[0]}`);
  const res = await p.api.post(cop("/restore"), { id: silinen.id });
  if (res.status !== 200) o.k.pop(); // geri yüklenemeyen kart okunmaz: hücre "taksitlerin kalanı" ile kırmızı olur, öbürleri sürer
});

const TAM = [["01.12", 200], ["01.01", 300], ["01.02", 400]];
const S = [parcaliFatura("01.11", 900, "01.12"), elleKart("02.11", 900, TAM)];
// Taksitlere bölünmüş 500, bölünmemiş 400 (faturanın vadesiyle).
const KISMI = vade => [parcaliFatura("01.11", 900, vade), elleKart("02.11", 900, [["01.12", 200], ["01.02", 300]])];
// İki iş: 900'ün taksitleri 10 Aralık, 10 Ocak, 1 Şubat (adet = 2: son 300 bölünmemiş); 500'ün 1 Aralık ve 2 Şubat.
const IKI_IS = (adet = 3) => [parcaliFatura("01.11", 900, "01.02"), elleKart("02.11", 900, [["10.12", 300], ["10.01", 300], ["01.02", 300]].slice(0, adet)), parcaliFatura("03.11", 500, "02.02"), elleKart("04.11", 500, [["01.12", 250], ["02.02", 250]])];
const IKI = { gec: [250, 250, 850], ocak20: 300, bak: 850 };
// gec: 5 Aralık, 5 Ocak, 5 Şubat Gecikmiş; bak: bakiye; kart: taksitlerin kalanı (kart kart); dokum: ilk kartın taksitleri [Alınan, Mahsup / alış]. Hepsi ELLE.
const DORT = { gec: [0, 250, 650], bak: 650, kart: [[0, 250, 400]] };
const H = {
  "düğmesiz alış 250": { adim: [...S, alis("05.11", 250)], ...DORT, dokum: [[0, 200], [0, 50], [0, 0]] },
  "Mahsup Et 250": { adim: [...S, mahsup("05.11", 250)], ...DORT, dokum: [[0, 200], [0, 50], [0, 0]] },
  "cariden tahsilat 250": { adim: [...S, tahsilat("05.11", 250)], ...DORT, dokum: [[200, 0], [50, 0], [0, 0]] },
  "Alacak Yaz 250": { adim: [...S, alacakYaz("05.11", 250)], ...DORT, dokum: [[0, 0], [0, 0], [0, 0]] },
  "Kapatılacak Fatura ile tahsilat 250": { adim: [...S, faturaya("05.11", 0, 250)], ...DORT },
  // Devirden ve kilitten önce, Ocak'ta yazılan mahsup.
  "Mahsup Et 250, 3 Ocak'ta": { adim: [...S, mahsup("03.01", 250)], gec: [200, 250, 650], bak: 650, kart: [[0, 250, 400]] },
  "alış ve Mahsup Et 250, kart açılmadan önce": { adim: [parcaliFatura("01.11", 900, "01.12"), mahsup("01.11", 250), elleKart("02.11", 650, [["01.12", 150], ["01.02", 500]])], gec: [150, 150, 650], bak: 650, kart: [[150, 500]] },
  "iki Mahsup Et 150 + 100": { adim: [...S, mahsup("05.11", 150), mahsup("06.11", 100)], ...DORT },
  "iki Mahsup Et, 100'lük kaldırılır": { adim: [...S, mahsup("05.11", 150), mahsup("06.11", 100), mahsupKaldir("07.11", 1)], gec: [50, 350, 750], bak: 750, kart: [[50, 300, 400]] },
  "iki Mahsup Et, 150'lik kaldırılır": { adim: [...S, mahsup("05.11", 150), mahsup("06.11", 100), mahsupKaldir("07.11", 0)], gec: [100, 400, 800], bak: 800, kart: [[100, 300, 400]] },
  "Mahsup Et 900 (tamamı)": { adim: [...S, mahsup("05.11", 900)], gec: [0, 0, 0], bak: 0, kart: [[0, 0, 0]] },
  // Ödenmiş taksit ödenmiş görünmeye devam eder.
  "önce karttan 200": { adim: [...S, karttan("01.12", 0, 200), mahsup("08.12", 250)], gec: [0, 50, 450], bak: 450, kart: [[0, 50, 400]], dokum: [[200, 0], [0, 250], [0, 0]] },
  "sonra karttan 200": { adim: [...S, mahsup("08.12", 250), karttan("10.12", 0, 200)], gec: [200, 50, 450], bak: 450, kart: [[0, 50, 400]], dokum: [[0, 200], [200, 50], [0, 0]] },
  "önce 3. taksite 400": { adim: [...S, taksite("03.12", 0, 3, 400), mahsup("08.12", 250)], gec: [200, 250, 250], bak: 250, kart: [[0, 250, 0]], dokum: [[0, 200], [0, 50], [400, 0]] },
  "önce cariden 100": { adim: [...S, tahsilat("03.11", 100), mahsup("05.11", 250)], gec: [0, 150, 550], bak: 550, kart: [[0, 150, 400]], dokum: [[100, 100], [0, 150], [0, 0]] },
  "önce karttan 700, Mahsup Et 150": { adim: [...S, karttan("01.12", 0, 700), mahsup("08.12", 150)], gec: [0, 0, 50], bak: 50, kart: [[0, 0, 50]], dokum: [[200, 0], [300, 0], [200, 150]] },
  // Her ay mal alınıp mahsup edilir, arada karttan para alınır (ders 63): her kapanış yazıldığı sıradaki yerinde kalır. 1 Aralık 200 = 100 mahsup + 100 para; 1 Ocak 300 = 50 para + 120 mahsup + 60 para.
  "mahsup, karttan, mahsup, karttan": { adim: [...S, mahsup("05.11", 100), karttan("10.11", 0, 150), mahsup("05.12", 120), karttan("10.12", 0, 60)], gec: [0, 70, 470], bak: 470, kart: [[0, 70, 400]], dokum: [[100, 100], [110, 120], [0, 0]] },
  "karttan 300 alınır, 250'si geri verilir, 100 alınır, mahsup 250": { adim: [...S, karttan("03.11", 0, 300), taksitIadesi("04.11", 0, 250), karttan("05.11", 0, 100), mahsup("06.11", 250)], gec: [0, 100, 500], bak: 500, kart: [[0, 100, 400]], dokum: [[150, 50], [0, 200], [0, 0]] },
  // AVANS: kart, avanstan artan 800 için.
  "önce 100 avans, kart 800": { adim: [tahsilat("31.10", 100), parcaliFatura("01.11", 900, "01.12"), elleKart("02.11", 800, [["01.12", 200], ["01.01", 300], ["01.02", 300]]), mahsup("05.11", 250)], gec: [0, 250, 550], bak: 550, kart: [[0, 250, 300]] },
  // KISMİ: sıra 1 Aralık 200, 15 Ocak bölünmemiş 400, 1 Şubat 300.
  "kısmen bölünmüş, 250": { adim: [...KISMI("15.01"), mahsup("05.11", 250)], gec: [0, 0, 650], ocak20: 350, bak: 650, kart: [[0, 300]], ust: [0, 250] },
  "kısmen bölünmüş, düğmesiz alış 250": { adim: [...KISMI("15.01"), alis("05.11", 250)], gec: [0, 0, 650], ocak20: 350, bak: 650, kart: [[0, 300]], ust: [0, 250] },
  "kısmen bölünmüş, 700": { adim: [...KISMI("15.01"), mahsup("05.11", 700)], gec: [0, 0, 200], ocak20: 0, bak: 200, kart: [[0, 200]], ust: [0, 700] },
  "kısmen bölünmüş, iki mahsup 250 + 200": { adim: [...KISMI("15.01"), mahsup("05.11", 250), mahsup("06.11", 200)], gec: [0, 0, 450], ocak20: 150, bak: 450, kart: [[0, 300]], ust: [0, 450] },
  "kısmen bölünmüş, önce karttan 100": { adim: [...KISMI("15.01"), karttan("03.11", 0, 100), mahsup("05.11", 250)], gec: [0, 0, 550], ocak20: 250, bak: 550, kart: [[0, 300]], dokum: [[100, 100], [0, 0]], ust: [100, 250] },
  "kısmen bölünmüş, 250; kart silinip geri yüklenir": { adim: [...KISMI("15.01"), mahsup("05.11", 250), kartSilGeri("06.11")], gec: [0, 0, 650], ocak20: 350, bak: 650, kart: [[0, 300]], ust: [0, 250] },
  "VADESİZ KISIM: bölünmemiş 400'ün vadesi 15 Kasım, 250": { adim: [...KISMI("15.11"), mahsup("05.11", 250)], gec: [350, 350, 650], bak: 650, kart: [[200, 300]] },
  // Kart açılmadan önceki mahsup karttan düşmez: sonraki bağlı tahsilat (100) bugünkü gibi bölünmemiş kısımdan (150 → 50).
  "Mahsup Et 250 karttan önce, faturaya bağlı 100 sonra": { adim: [parcaliFatura("01.11", 900, "15.01"), mahsup("01.11", 250), elleKart("02.11", 650, [["01.12", 200], ["01.02", 300]]), faturaya("05.11", 0, 100)], gec: [200, 200, 550], ocak20: 250, bak: 550, kart: [[200, 300]] },
  // Bir faturaya iki kart: mahsup iki karttan vadesi önce gelene (S-258-100 = A): 5 Aralık 200 (ikinci kart), kalan 50 20 Aralık'tan (birinci kart).
  "bir faturanın iki kartı": { adim: [parcaliFatura("01.11", 900, "01.12"), elleKart("02.11", 400, [["20.12", 200], ["20.01", 200]]), elleKart("03.11", 500, [["05.12", 200], ["01.02", 300]]), mahsup("08.11", 250)], gec: [0, 150, 650], bak: 650, kart: [[150, 200], [0, 300]] },
  // İADE: 300'lük iade ilk taksitlerden keser (200, 400 kalır); 250 sonra da önce de bir kez düşer.
  "iade 300 sonra": { adim: [...S, mahsup("08.12", 250), iade("10.12", 0, 300)], gec: [200, 0, 350], bak: 350, kart: [[0, 350]] },
  "iade 300 önce": { adim: [...S, iade("05.12", 0, 300), mahsup("08.12", 250)], gec: [0, 0, 350], bak: 350, kart: [[0, 350]] },
  "İADE SONRA (KISMİ): 20 mahsup, 40 iade": { adim: [tahsilat("31.10", 90), parcaliFatura("01.11", 860, "01.03"), elleKart("02.11", 770, [["01.12", 40], ["01.01", 190]]), mahsup("10.11", 20), iade("20.11", 0, 40)], gec: [0, 170, 170], bak: 710, kart: [[0, 170]] },
  "Borç Yaz'ın kartı": { adim: [borcYaz("01.11", 900, "01.12"), elleKart("02.11", 900, TAM), mahsup("05.11", 250, -1)], ...DORT },
  // İKİ FATURA: mahsup yalnız kendi faturasının kartından düşer (birinci kart: 10 Aralık 150, 10 Ocak 450).
  "iki faturanın iki kartı": { adim: [parcaliFatura("01.11", 600, "01.12"), elleKart("02.11", 600, [["10.12", 150], ["10.01", 450]]), parcaliFatura("03.11", 900, "01.12"), elleKart("04.11", 900, TAM), mahsup("05.11", 250, 1)], gec: [0, 400, 1250], bak: 1250, kart: [[150, 450], [0, 250, 400]] },
  // İki fatura önce, kartlar sonra: hangisi hangisinin belli değil. 70, ikinci kartın 20 Aralık taksitinden (160 → 90).
  "borcu belli olmayan iki kart": { adim: [parcaliFatura("01.11", 170, "01.03"), parcaliFatura("02.11", 410, "20.02"), elleKart("03.11", 170, [["01.12", 50], ["10.01", 50]]), elleKart("04.11", 410, [["20.12", 160]]), mahsup("08.12", 70, 1)], gec: [50, 140, 190], bak: 510, kart: [[50, 50], [90]] },
  // İKİ İŞ: birinci işe mahsup ve iade birlikte; ikinci işin 1 Aralık taksiti öndedir, pay yanlış karta kayarsa görünür. Hepsinde birinci iş 900 − 300 − 250 = 350, ikinci iş 500.
  "iki iş: mahsup 250, iade 300": { adim: [...IKI_IS(), mahsup("08.11", 250), iade("10.11", 0, 300)], ...IKI, kart: [[0, 50, 300], [250, 250]], ust: [0, 250], ust2: [0, 0] },
  "iki iş: iade 300, mahsup 250": { adim: [...IKI_IS(), iade("08.11", 0, 300), mahsup("10.11", 250)], ...IKI, kart: [[50, 300], [250, 250]], ust: [0, 250], ust2: [0, 0] },
  "iki iş: iade 200, mahsup 250, iade 100": { adim: [...IKI_IS(), iade("06.11", 0, 200), mahsup("08.11", 250), iade("10.11", 0, 100)], ...IKI, kart: [[0, 50, 300], [250, 250]], ust: [0, 250], ust2: [0, 0] },
  "iki iş: mahsup 150, iade 300, mahsup 100": { adim: [...IKI_IS(), mahsup("06.11", 150), iade("08.11", 0, 300), mahsup("10.11", 100)], ...IKI, kart: [[0, 50, 300], [250, 250]], ust: [0, 250], ust2: [0, 0] },
  "iki iş, kısmen bölünmüş: mahsup 250, iade 300": { adim: [...IKI_IS(2), mahsup("08.11", 250), iade("10.11", 0, 300)], ...IKI, kart: [[0, 50], [250, 250]], ust: [0, 250], ust2: [0, 0] },
  "iki iş, kısmen bölünmüş: iade 300, mahsup 250": { adim: [...IKI_IS(2), iade("08.11", 0, 300), mahsup("10.11", 250)], ...IKI, kart: [[50], [250, 250]], ust: [0, 250], ust2: [0, 0] },
  // Birinci işte karşılığı kalmayan 50 (250 + 700 − 900) ikinci işin ilk taksitinden düşer.
  "iki iş: mahsup 250, iade 700": { adim: [...IKI_IS(), mahsup("08.11", 250), iade("10.11", 0, 700)], gec: [200, 200, 450], bak: 450, kart: [[0], [200, 250]] },
  // Mahsup Et'le tamamı kapanmış birinci fatura iptal edilir: onun kartı kapanır, 500'lük alış ikinci işin borcundan düşer (600 → 100).
  "iki iş: birinciye 500 mahsup, birinci fatura iptal": { adim: [parcaliFatura("01.11", 500, "01.12"), elleKart("02.11", 500, [["01.12", 500]]), parcaliFatura("03.11", 600, "01.02"), elleKart("04.11", 600, [["10.12", 300], ["01.02", 300]]), mahsup("08.11", 500), elle("10.11", (p, o) => p.iptal(o.f[0].id))], gec: [0, 0, 100], bak: 100, kart: [[], [0, 100]], ust: [0, 0], ust2: [0, 500] },
  // Birinci işe ödenen 110 yalnız birinci kartta Tahsil Edilen'dir; ikinci işin 300'lük mahsubu ikinci kartta Alış'tır.
  "iki iş, kısmen bölünmüş: birinciye tahsilat 110, ikinciye mahsup 300": { adim: [borcYaz("01.11", 300, "10.01"), elleKart("02.11", 300, [["20.12", 100]]), tahsilat("03.11", 110), parcaliFatura("04.11", 400, "20.12"), elleKart("05.11", 400, [["01.12", 250]]), mahsup("08.11", 300)], gec: [0, 100, 290], bak: 290, kart: [[0], [0]], ust: [110, 0], ust2: [0, 300] },
  // Şüpheli 300 açık borcun önce vadesi geleninden ayrılır: Ocak 250 + Şubat 50.
  "şüpheli 300 sonra": { adim: [...S, mahsup("05.11", 250), supheli("10.11", 300)], gec: [0, 0, 350], bak: 650, kart: [[0, 250, 400]] },
  "Kartı Kapat, Borçta Kalsın": { adim: [...S, mahsup("05.11", 250), kartiKapat("10.12", 0)], gec: [0, 650, 650], bak: 650, kart: [[0, 250, 400]] },
};

describe("2.5.8 ET-17 — Mahsup Et kartın ilk açık taksitinden düşer (devirli = devirsiz)", { timeout: 300_000 }, () => {
  const r = {};
  before(async () => {
    const sonra = async ({ p, O }) => Object.fromEntries(await Promise.all(Object.entries(O).map(async ([ad, o]) => [ad, await Promise.all(o.k.map(async id => p.ok("kart", p.api.get(p.w(`plans/${id}`)))))])));
    for (const devirli of [false, true]) r[devirli] = await kos({ devirli, hucreler: H, okumalar: [ARALIK5, OCAK5, OCAK, SUBAT5], raporlu: false, sonra });
  });
  for (const devirli of [false, true]) for (const [ad, h] of Object.entries(H)) it(`${ad} — ${devirli ? "05.01.2027 günü devredilmiş" : "devredilmemiş"}`, () => {
    const oku = r[devirli];
    assert.deepEqual([ARALIK5, OCAK5, SUBAT5].map(gun => oku[gun][ad].gecikmis / 100), h.gec, "5 Aralık, 5 Ocak, 5 Şubat Gecikmiş Borç");
    if (h.ocak20 !== undefined) assert.equal(oku[OCAK][ad].gecikmis / 100, h.ocak20, "20 Ocak Gecikmiş Borç");
    assert.equal(oku[SUBAT5][ad].liste.gecikmis, oku[SUBAT5][ad].gecikmis, "Cari Listesi = cari kartı");
    assert.equal(oku[SUBAT5][ad].bakiye / 100, h.bak, "bakiye");
    const kartlar = oku.ek[ad];
    assert.deepEqual(kartlar.map(kart => kart.items.map(item => Number(item.remaining))), h.kart, "taksitlerin kalanı");
    assert.equal(kartlar.reduce((sum, kart) => sum + Number(kart.totals.remaining), 0), h.kalan ?? h.bak, "kartların Kalan'ı = borç (S-255-9 = A)");
    if (h.ust) assert.deepEqual([Number(kartlar[0].totals.paid), Number(kartlar[0].totals.nettedBuy)], h.ust, "kartın üstünde Tahsil Edilen, Alış");
    if (h.ust2) assert.deepEqual([Number(kartlar[1].totals.paid), Number(kartlar[1].totals.nettedBuy)], h.ust2, "ikinci kartın üstünde Tahsil Edilen, Alış");
    if (h.dokum) assert.deepEqual(kartlar[0].items.map(item => [Number(item.paid), Number(item.nettedBuy)]), h.dokum, "taksitlerin [Alınan, Mahsup / alış] payı");
  });
  it("dört yol bütün ekranlarda aynı (kart, cari, liste, Kalan)", () => {
    for (const devirli of [false, true]) for (const ad of ["Mahsup Et 250", "cariden tahsilat 250", "Alacak Yaz 250"]) {
      for (const gun of [ARALIK5, OCAK5, OCAK, SUBAT5]) {
        const [a, b] = [ad, "düğmesiz alış 250"].map(no => { const { bakiye, gecikmis, geciken, liste } = r[devirli][gun][no]; return { bakiye, gecikmis, geciken, liste }; });
        assert.deepEqual(a, b, `${ad} ${gun}`);
      }
      assert.equal(Number(r[devirli].ek[ad][0].totals.remaining), 650, `${ad}: Kalan`);
    }
  });
});

// Ocak'ta, yıl kilitliyken: alış bu yılın, satış geçen yılın. Devredilmiş dosyada borcun tamamı kartta olduğundan Mahsup Et'te aday çıkmaz; alış yine ilk taksitten düşer — iki dosya aynı.
describe("2.5.8 ET-17 — yıl kilitliyken Mahsup Et", { timeout: 200_000 }, () => {
  it("8 Ocak'ta 250: 20 Ocak'ta 250, 5 Şubat'ta 650", async () => {
    for (const devirli of [false, true]) {
      const { [OCAK]: o, [SUBAT5]: s } = await kos({ devirli, okumalar: [OCAK, SUBAT5], raporlu: false, hucreler: { X: { adim: [...S, devirli ? alis("08.01", 250) : mahsup("08.01", 250)] } } });
      assert.deepEqual([o.X.gecikmis, s.X.gecikmis, s.X.bakiye], [25000, 65000, 65000], devirli ? "devredilmiş" : "kilitli");
    }
  });
});

// v2.5.7'nin GERÇEK koduyla yazılmış ve orada devredilmiş dosya: mahsup edilmiş eski kart bu sürümde ilk taksitten düşmüş görünür (kullanıcı kararı: gecikmiş buna göre değişir, borç değişmez).
describe("2.5.8 ET-17 — v2.5.7 ile yazılmış dosya", { timeout: 300_000, skip: tagsAvailable(["v2.5.7"]) ? false : "v2.5.7 etiketi yok" }, () => {
  let sunucu;
  after(() => sunucu?.close());
  for (const devirli of [false, true]) it(devirli ? "2.5.7'de devredilmiş" : "devredilmemiş", async () => {
    const root = mkdtempSync(path.join(tmpdir(), "destekofis-test-mahsup258-"));
    const s = saat("2026-11-01");
    let p, api;
    const ac = async surum => {
      await sunucu?.close();
      sunucu = await bootVersion(surum, { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), now: s.now });
      api = await sunucu.login();
      p = islemler(api, "sirket-001");
    };
    await ac("v2.5.7");
    const o = { C: await p.cari("Eski Mahsup"), k: [], f: [] };
    for (const [gun, f] of [...S, mahsup("08.12", 250)]) {
      s.gun(gun);
      await f(p, o);
    }
    s.gun(OCAK5);
    if (devirli) await devret(api, "sirket-001");
    const oku = async () => {
      const [{ totals }, kart] = [await p.ok("cari", p.api.get(p.w(`accounts/${o.C}`))), await p.ok("kart", p.api.get(p.w(`plans/${o.k[0]}`)))];
      return [totals.balance, totals.overdueDebt, kart.totals.remaining, ...kart.items.map(item => item.remaining)].map(Number);
    };
    assert.deepEqual(await oku(), [650, 500, 650, 200, 300, 150], "v2.5.7: son taksitten");
    await ac(CURRENT);
    assert.deepEqual(await oku(), [650, 250, 650, 0, 250, 400], "bu sürüm: ilk taksitten");
    await p.mutabakat("eski dosya");
    await sunucu.close();
    sunucu = null;
  });
});

// Rastgele dizi: her faturanın kendi kartı (tam ya da kısmen bölünmüş), işlemler Mahsup Et ve karttan tahsilat. Beklenen ELLE model: kartın parçaları (taksitler + bölünmemiş kısım) vade sırasıyla kapanır.
describe("2.5.8 ET-17 — rastgele diziler, elle modelle", { timeout: 200_000 }, () => {
  it("tohum 1: 20 müşteri, beş gün", async () => {
    const s = saat("2026-09-01");
    const side = await boot({ now: s.now });
    try {
      const company = (await side.api.post("/api/companies", { name: "Rastgele" })).data.company.id;
      const p = islemler(side.api, company);
      const { api, w, ok } = p;
      const gun = n => new Date(Date.UTC(2026, 8, 1) + n * 86_400_000).toISOString().slice(0, 10);
      const R = rng(1);
      const C = [];
      for (let n = 0; n < 20; n += 1) {
        const kullanilan = new Set();
        const vade = () => {
          let v;
          do v = R.int(20, 200); while (kullanilan.has(v));
          kullanilan.add(v);
          return v;
        };
        const borclar = [];
        for (let i = R.int(1, 3); i > 0; i -= 1) {
          const tutar = R.int(20, 90) * 10;
          const bolunmus = R.chance(0.5) ? tutar : Math.floor((tutar * R.int(2, 9)) / 100) * 10;
          const parca = [];
          let kalan = bolunmus;
          for (let j = R.int(1, 3); j > 0; j -= 1) {
            const x = j === 1 ? kalan : Math.floor((kalan * R.int(2, 6)) / 100) * 10;
            if (x > 0) parca.push({ vade: vade(), acik: x, taksit: true });
            kalan -= x;
          }
          const son = vade();
          if (tutar > bolunmus) parca.push({ vade: son, acik: tutar - bolunmus });
          borclar.push({ tutar, vade: son, acik: tutar, parca: parca.sort((a, b) => a.vade - b.vade) });
        }
        C.push({ C: await p.cari(`Cari ${n}`), borclar });
      }
      s.gun(gun(1));
      for (const o of C) for (const b of o.borclar) {
        b.id = (await p.fatura(o.C, gun(1), 1, { rest: "open" }, { fiyat: b.tutar, vade: gun(b.vade) })).id;
        b.k = (await ok("kart", api.post(w("plans"), { name: "Kart", registeredOn: gun(1), total: String(b.tutar), accountId: o.C, mode: "manual", coversBalance: true }))).id;
        for (const q of b.parca) if (q.taksit) await ok("taksit", api.post(w(`plans/${b.k}/items`), { dueDate: gun(q.vade), amount: String(q.acik) }));
      }
      let mahsuplar = 0;
      for (let t = 3; t < 60; t += R.int(2, 8)) {
        s.gun(gun(t));
        for (const o of C) {
          const b = R.pick(o.borclar);
          let y = Math.min(b.acik, R.int(1, 25) * 10);
          if (!(y > 0) || R.chance(0.3)) continue;
          b.acik -= y;
          if (R.chance(0.6)) {
            const alisId = (await p.fatura(o.C, gun(t), 1, { rest: "open" }, { kind: "purchase", fiyat: y })).id;
            await p.mahsup(b.id, "invoice", alisId, y, gun(t));
            mahsuplar += 1;
          } else await ok("karttan", api.post(w(`plans/${b.k}/entries`), { kind: "in", amount: String(y), method: "cash", date: gun(t), similarOk: true, cashForce: true }));
          for (const q of b.parca) {
            const x = Math.min(q.acik, y);
            q.acik -= x;
            y -= x;
          }
        }
      }
      assert.ok(mahsuplar > 40, `mahsup sayısı ${mahsuplar}`);
      for (const t of [62, 90, 120, 160, 205]) {
        s.gun(gun(t));
        for (const [n, o] of C.entries()) {
          const beklenen = o.borclar.flatMap(b => b.parca).filter(q => q.vade < t).reduce((sum, q) => sum + q.acik, 0);
          assert.equal(Number((await ok("cari", api.get(w(`accounts/${o.C}`)))).totals.overdueDebt), beklenen, `cari ${n}, ${gun(t)} Gecikmiş`);
        }
      }
      for (const [n, o] of C.entries()) for (const b of o.borclar) assert.deepEqual((await ok("kart", api.get(w(`plans/${b.k}`)))).items.map(item => Number(item.remaining)), b.parca.filter(q => q.taksit).map(q => q.acik), `cari ${n} taksitlerin kalanı`);
      await p.mutabakat("rastgele");
    } finally {
      await side.server.close();
    }
  });
});
