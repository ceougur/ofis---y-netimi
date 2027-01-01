// 2.5.8 (S-258-100 = A) — bir işin borcu iki taksit kartına bölünmüşse kartlar tek kart gibi çalışır: iade ve Mahsup Et önce vadesi gelen taksitten düşer; yıl kilidi kalkınca iade, kilit hiç konmamış gibi baştan paylaştırılır.
// Her örnek iki kez yürür: aynı taksitler iki kartta ve TEK kartta. Beklenen sayılar ELLE; iki hâlde de aynıdır.
// DERS 59: kartı açılış sırasıyla kesen kod "tek iş, 300 iade"de (20 Şubat 200), kilit kalkınca iadenin eski notunu kesen kod aynı örneğin "kilit kalkar" hâlinde (Kalan toplamı 100) ve "yanlış ödeme" örneklerinde
// (20 Şubat 400), iadeyi iki ölçünün büyüğüyle not eden kod "stoktan 100" örneğinin devredilmiş hâlinde (20 Şubat 200), ön ödemeyi iade serbestken ölçen kod "bir kısmı bölünmemiş" örneklerinde (Ödenen toplamı 300),
// geri yüklenen tahsilatın sığıp sığmadığına iade dururken bakan kod "geri yüklenir" örneklerinde (409), her durumda iadesiz bakan kod "geri yüklenmez" örneklerinde (geri gelir, bakiye 300 eksilir), Mahsup Et'i önce açılan karttan düşen kod Mahsup Et örneklerinde (26 Ekim 500), kilitliyken işin yalnız bir
// kartını nota alan kod "270'lik iş" örneğinde (kartların Tutar'ı 250), kart seçilmeden alınan parayı öbür işe kaydıran kod "60 alınmış" örneğinde (26 Ekim 240), kartın açıldığı andaki borca yalnız sonradan satır
// yazılınca bakan kod "alış kartlardan önce" örneğinde (26 Ekim 500), kilit anındaki sınırı kartlara paylaştırmadan ölçen kod "ikinci işe 100 Mahsup Et, ocakta 200 iade" örneğinin kilitli hâllerinde (20 Ocak 200), kilitliyken iadeyi ondan
// önce yazılmış Mahsup Et'in önüne koyan kod "ocakta ikinci işe 200 Mahsup Et" örneğinin kilitli hâllerinde (20 Şubat 300), kilitliyken iadenin yerini iadeden önce alınmış paraya bakmadan bulan kod "ocakta 300 alınmış"
// örneklerinin kilitli hâllerinde (7 Şubat 0), o paraya kaydedildiği an yerine tarihiyle bakan kod "ödeme iadeden sonra girilmiş" örneğinde (7 Şubat 250) düşer (S-258-114 = A).
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { MAYIS, OCAK, SUBAT, elle, g, iade, karttan, kos, parcaliFatura, tahsilat } from "./fixtures/ikiz-255-ortak.mjs";

const OKUMALAR = ["2026-10-26", OCAK, "2027-02-07", SUBAT, MAYIS];
const kart = (gun, toplam, taksitler) => elle(gun, async (p, o) => {
  const { id } = await p.ok("kart", p.api.post(p.w("plans"), { name: "Elle", registeredOn: g(gun), total: String(toplam), accountId: o.C, mode: "manual", coversBalance: true }));
  o.k.push(id);
  for (const [vade, tutar] of taksitler) await p.ok("taksit", p.api.post(p.w(`plans/${id}/items`), { dueDate: g(vade), amount: String(tutar) }));
});
/** Aynı taksitler iki kartta (verilen açılış sırasıyla) ya da tek kartta. */
const kartlar = (gun, ...parcalar) => ({ parcalar, gun });
const ac = ({ gun, parcalar }, tek) => {
  const sirali = tek ? [parcalar.flat().sort((a, b) => (g(a[0]) < g(b[0]) ? -1 : 1))] : parcalar;
  return sirali.map(taksitler => kart(gun, taksitler.reduce((sum, [, tutar]) => sum + tutar, 0), taksitler));
};
const yanlisOdeme = (gun, tutar) => elle(gun, async (p, o) => { o.yanlis = (await p.kayit(o.C, "in", tutar, g(gun))).entryId; });
const odemeSil = gun => elle(gun, (p, o) => p.ok("ödeme silinir", p.api.del(p.w(`accounts/${o.C}/entries/${o.yanlis}?cashForce=1`))));
const kartOdemesiSil = (gun, sira) => elle(gun, async (p, o) => {
  const { entries } = await p.ok("kart", p.api.get(p.w(`plans/${o.k[sira]}`)));
  o.silinen = entries.find(entry => entry.kind === "in" && !entry.opening).id;
  await p.ok("kart ödemesi silinir", p.api.del(p.w(`plans/${o.k[sira]}/entries/${o.silinen}?cashForce=1`)));
});
const GELDI = "geri geldi";
const geriYukle = gun => elle(gun, async (p, o) => {
  const cop = url => p.w("x").replace("/api/workspace/x", `/api/admin/trash${url}`);
  const satir = (await p.ok("Silinenler", p.api.get(cop("")))).find(row => row.ref === o.silinen || row.id.endsWith(`:${o.silinen}`));
  const { status, data, error } = await p.api.post(cop("/restore"), { id: satir.id, cashForce: true });
  o.geri = status === 200 ? GELDI : `${status} ${data?.code || data?.error || error}`;
});
const iadeDuzelt = (gun, tutar) => elle(gun, (p, o) => p.ok("iade düzenlenir", p.api.post(p.w(`invoices/${o.i[0]}/edit`), { kind: "sale_return", accountId: o.C, originalId: o.f[1].arsiv || o.f[1].id, issueDate: g("10.01"), lines: [{ originLineId: o.f[1].line, name: "Hizmet", qty: String(tutar / 10), unit: "Adet", unitPrice: "10", vatRate: "0" }], payment: {} })));
const alis = (gun, tutar) => elle(gun, async (p, o) => { o.alis = await p.fatura(o.C, g(gun), tutar / 10, { rest: "open" }, { kind: "purchase", fiyat: 10 }); });
/** Alış faturası o gün kesilir; adımlarda alis(…) varsa o fatura kullanılır. */
const mahsup = (gun, sira, tutar) => elle(gun, async (p, o) => {
  const alisi = o.alis || (await p.fatura(o.C, g(gun), tutar / 10, { rest: "open" }, { kind: "purchase", fiyat: 10 }));
  o.mahsup = { fatura: o.f[sira].id, no: (await p.mahsup(o.f[sira].id, "invoice", alisi.id, tutar, g(gun))).offsetId };
});
const mahsupSil = gun => elle(gun, (p, o) => p.ok("Mahsup Et silinir", p.api.del(p.w(`invoices/${o.mahsup.fatura}/offsets/${o.mahsup.no}`))));
const iadeIptal = (gun, sira) => elle(gun, (p, o) => p.iptal(o.i[sira]));
const stoktanIade = (gun, tutar) => elle(gun, async (p, o) => {
  const { id } = await p.ok("ürün", p.api.post(p.w("stock"), { name: `Mal ${o.ad}`, unit: "Adet", unitPrice: "10", openingQty: "1000", openingCash: false, openingDate: g(gun) }));
  await p.ok("stoktan iade", p.api.post(p.w(`stock/${id}/moves`), { kind: "in", reason: "return", qty: String(tutar / 10), unitPrice: "10", pay: "account", accountId: o.C, date: g(gun) }));
});

// Birinci iş 600 (10 Şubat 300, 10 Nisan 300). İkinci iş 500: 5 Şubat 300 ve 7 Mart 200. Tek iş 600: önce açılan kart 7 Mart 400, sonra açılan 5 Şubat 200.
const birinci = [parcaliFatura("01.09", 600, "10.02"), kart("02.09", 600, [["10.02", 300], ["10.04", 300]])];
const ikinci = [parcaliFatura("10.09", 500, "05.02"), kartlar("11.09", [["05.02", 300]], [["07.03", 200]])];
const ikinciTers = [parcaliFatura("10.09", 500, "05.02"), kartlar("11.09", [["07.03", 200]], [["05.02", 300]])];
const tekIs = [parcaliFatura("01.09", 600, "20.11"), kartlar("02.09", [["07.03", 400]], [["05.02", 200]])];
// Birinci işin 200'ü taksitlere bölünmemiş (faturanın vadesi 20 Kasım), 150 alınmış: o kısımdan 50 kalır.
const bolunmemis = [parcaliFatura("01.09", 600, "20.11"), kart("02.09", 600, [["10.02", 200], ["10.04", 200]]), tahsilat("05.09", 150), parcaliFatura("10.09", 300, "25.01"), kartlar("11.09", [["25.01", 200]], [["07.03", 100]])];
// Mahsup Et: birinci iş 600 (10 Ekim 300, 10 Nisan 300), ikinci iş 500: önce açılan kart 5 Şubat 300, sonra açılan 20 Ekim 200.
const ekimli = [parcaliFatura("01.09", 600, "10.10"), kart("02.09", 600, [["10.10", 300], ["10.04", 300]]), parcaliFatura("10.09", 500, "20.10"), kartlar("11.09", [["05.02", 300]], [["20.10", 200]])];
const MAHSUPLU = { ekim: 300, kalan: { "10.10": 300, "10.04": 300, "05.02": 250 }, gec: [300, 550, 550, 850] };
// Birinci iş 600 (20 Ekim 300, 10 Nisan 300), ikinci iş 500: önce açılan kart 5 Şubat 300, sonra açılan 10 Ekim 200. Kart seçilmeden alınan 60, 10 Ekim'e sayılır.
const ekimOnce = [parcaliFatura("01.09", 600, "20.10"), kart("02.09", 600, [["20.10", 300], ["10.04", 300]]), parcaliFatura("10.09", 500, "10.10"), kartlar("11.09", [["05.02", 300]], [["10.10", 200]])];
// Alış faturası ikinci işten ve kartlarından önce kesilmiş; Mahsup Et'ten sonra başka kayıt yok. Önce açılan kart 20 Ekim 200, sonra açılan 5 Şubat 300.
const alisOnce = [parcaliFatura("01.09", 600, "10.10"), kart("02.09", 600, [["10.10", 300], ["10.04", 300]]), alis("05.09", 250), parcaliFatura("10.09", 500, "20.10"), kartlar("11.09", [["20.10", 200]], [["05.02", 300]])];
// 270'lik iş: önce açılan kart 7 Mart 150, sonra açılan 20 Aralık 120. Mahsup Et 200 aralığı bitirir, marttan 80 düşer; 20'lik iade marttan.
const is270 = [parcaliFatura("10.09", 270, "20.12"), kartlar("11.09", [["07.03", 150]], [["20.12", 120]])];
// Birinci iş 300 (10 Şubat), ikinci iş 500: önce açılan kart 7 Mart 300, sonra açılan 20 Aralık 200.
const aralikli = [parcaliFatura("01.09", 300, "10.02"), kart("02.09", 300, [["10.02", 300]]), parcaliFatura("10.09", 500, "20.12"), kartlar("11.09", [["07.03", 300]], [["20.12", 200]])];

// Birinci iş 600 (5 Aralık 300, 15 Şubat 300; iki kart), ikinci iş 500 (5 Şubat 250, 10 Nisan 250).
const ocakli = [parcaliFatura("01.09", 600, "05.12"), kartlar("02.09", [["05.12", 300]], [["15.02", 300]]), parcaliFatura("10.09", 500, "05.02"), kart("11.09", 500, [["05.02", 250], ["10.04", 250]])];
const UC_YUZ = { gec: [0, 250, 250, 500], kalan: { "05.02": 250, "10.04": 250 }, odenen: 300, kilitliTutar: 1100 };
const YUZ = { gec: [0, 250, 450, 700], kalan: { "15.02": 200, "05.02": 250, "10.04": 250 }, kilitliTutar: 1100 };
// Birinci iş 400 (5 Aralık), ikinci iş 500 (10 Aralık 200, 15 Şubat 300; iki kart), üçüncü iş 300 (20 Aralık).
const ucIs = [parcaliFatura("01.09", 400, "05.12"), kart("02.09", 400, [["05.12", 400]]), parcaliFatura("10.09", 500, "10.12"), kartlar("11.09", [["10.12", 200]], [["15.02", 300]]), parcaliFatura("12.09", 300, "20.12"), kart("13.09", 300, [["20.12", 300]])];
// Birinci iş 400 (10 Ekim), ikinci iş 500 (6 Ekim 200, 10 Şubat 300; iki kart). Stoktan iade yeni yılın kaydıdır, kartı hemen küçültür.
const ikiIs = [parcaliFatura("01.09", 400, "10.10"), kart("02.09", 400, [["10.10", 400]]), parcaliFatura("10.09", 500, "06.10"), kartlar("11.09", [["06.10", 200]], [["10.02", 300]])];
const sonradanGirilen = (gun, tarih, tutar) => elle(gun, (p, o) => p.kayit(o.C, "in", tutar, g(tarih)));

// gec: Gecikmiş Borç (20.01, 07.02, 20.02, 12.05; ekim: 26.10) · kalan: vade → taksitten kalan · acik: kartın bölünmemiş kısmından kalan · odenen: kartların Ödenen toplamı ·
// devirsiz: devredilmiş dosyada yürümez (kartı olan devreden fatura yeni yılın Mahsup Et listesinde yoktur).
const H = {
  "tek iş, 300 iade": { adim: () => [...tekIs, iade("10.01", 0, 300)], gec: [0, 0, 0, 300], kalan: { "07.03": 300 }, odenen: 0 },
  "tek iş, 5 Şubat kartından 50 alınmış, 300 iade": { adim: tek => [...tekIs, karttan("15.09", tek ? 0 : 1, 50), iade("10.01", 0, 300)], gec: [0, 0, 0, 250], kalan: { "07.03": 250 }, odenen: 50 },
  "tek iş, 100 iade, 50 daha iade": { adim: () => [...tekIs, iade("10.01", 0, 100), iade("12.01", 0, 50)], gec: [0, 50, 50, 450], kalan: { "05.02": 50, "07.03": 400 }, odenen: 0 },
  "tek iş, 200 alınmış, 500 iade (müşteri 100 alacaklı)": { adim: () => [...tekIs, tahsilat("15.09", 200), iade("10.01", 0, 500)], gec: [0, 0, 0, 0], kalan: {}, bakiye: -100 },
  "ikinci işten 400 iade, yanlış ödeme ertesi gün silinir": { adim: () => [...birinci, ...ikinci, yanlisOdeme("06.01", 300), iade("10.01", 1, 400), odemeSil("11.01")], gec: [0, 0, 300, 700], kalan: { "10.02": 300, "10.04": 300, "07.03": 100 }, odenen: 0 },
  "ikinci işten 400 iade, yanlış ödeme kilit kalktıktan sonra silinir": { adim: () => [...birinci, ...ikinci, yanlisOdeme("06.01", 300), iade("10.01", 1, 400), odemeSil("22.01")], gec: [0, 0, 300, 700], kalan: { "10.02": 300, "10.04": 300, "07.03": 100 }, odenen: 0 },
  "karttan 100 alınır, 400 iade, ödeme silinir, geri yüklenir": { geri: GELDI, adim: () => [...birinci, ...ikinci, karttan("06.01", 1, 100), iade("10.01", 1, 400), kartOdemesiSil("11.01", 1), geriYukle("12.01")], gec: [0, 0, 300, 600], kalan: { "10.02": 300, "10.04": 300 }, odenen: 100 },
  "karttan 300 alınır, silinir, 300 iade, karttan yeniden 300 alınır: silinen geri yüklenmez": { geri: "409 plan-paid", adim: () => [...birinci, ...ikinci, karttan("06.01", 0, 300), kartOdemesiSil("07.01", 0), iade("08.01", 0, 300), karttan("09.01", 0, 300), geriYukle("10.01")], gec: [0, 300, 300, 500], kalan: { "05.02": 300, "07.03": 200 }, odenen: 300 },
  "aynısı eylülde, silinen geri yüklenmez": { geri: "409 plan-paid", adim: () => [...birinci, ...ikinci, karttan("12.09", 0, 300), kartOdemesiSil("13.09", 0), iade("14.09", 0, 300), karttan("15.09", 0, 300), geriYukle("16.09")], gec: [0, 300, 300, 500], kalan: { "05.02": 300, "07.03": 200 }, odenen: 300 },
  "aynısı eylülde": { geri: GELDI, adim: () => [...birinci, ...ikinci, karttan("12.09", 1, 100), iade("20.09", 1, 400), kartOdemesiSil("21.09", 1), geriYukle("22.09")], gec: [0, 0, 300, 600], kalan: { "10.02": 300, "10.04": 300 }, odenen: 100 },
  "birinci işin bir kısmı bölünmemiş, ikinci işten 150 iade": { adim: () => [...bolunmemis, iade("10.01", 1, 150)], gec: [50, 100, 300, 600], kalan: { "10.02": 200, "10.04": 200, "25.01": 50, "07.03": 100 }, acik: 50, odenen: 150 },
  "birinci işin bir kısmı bölünmemiş, ikinci işin tamamı iade": { adim: () => [...bolunmemis, iade("10.01", 1, 300)], gec: [50, 50, 250, 450], kalan: { "10.02": 200, "10.04": 200 }, acik: 50, odenen: 150 },
  "ikinci işten 300 iade, sonra stoktan 100": { adim: () => [...birinci, ...ikinciTers, iade("10.01", 1, 300), stoktanIade("12.01", 100)], gec: [0, 0, 300, 700], kalan: { "10.02": 300, "10.04": 300, "07.03": 100 }, odenen: 0 },
  "ikinci işten 400 iade, 250'ye düzeltilir": { adim: () => [...birinci, ...ikinciTers, iade("10.01", 1, 400), iadeDuzelt("11.01", 250)], gec: [0, 50, 350, 850], kalan: { "10.02": 300, "10.04": 300, "05.02": 50, "07.03": 200 }, odenen: 0 },
  "ikinci işten 300 ve 100 iade, ilki iptal": { adim: () => [...birinci, ...ikinciTers, iade("10.01", 1, 300), iade("12.01", 1, 100), iadeIptal("13.01", 0)], gec: [0, 200, 500, 1000], kalan: { "10.02": 300, "10.04": 300, "05.02": 200, "07.03": 200 }, odenen: 0 },
  "ikinci işe 250 Mahsup Et": { adim: () => [...ekimli, mahsup("15.09", 1, 250)], ...MAHSUPLU },
  "250 Mahsup Et, 200 iade": { adim: () => [...ekimli, mahsup("15.09", 1, 250), iade("18.09", 1, 200)], ekim: 300, gec: [300, 350, 350, 650], kalan: { "10.10": 300, "10.04": 300, "05.02": 50 } },
  "200 iade, 250 Mahsup Et": { adim: () => [...ekimli, iade("15.09", 1, 200), mahsup("18.09", 1, 250)], ekim: 300, gec: [300, 350, 350, 650], kalan: { "10.10": 300, "10.04": 300, "05.02": 50 } },
  "100 alınmış, 250 Mahsup Et, ocakta 200 iade": { adim: () => [...ekimli, tahsilat("14.09", 100), mahsup("15.09", 1, 250), iade("10.01", 1, 200)], ekim: 200, gec: [200, 250, 250, 550], kalan: { "10.10": 200, "10.04": 300, "05.02": 50 } },
  "60 alınmış, ikinci işe 400 Mahsup Et": { adim: () => [...ekimOnce, tahsilat("14.09", 60), mahsup("15.09", 1, 400)], ekim: 300, gec: [300, 340, 340, 640], kalan: { "20.10": 300, "10.04": 300, "05.02": 40 } },
  "100 alınmış, ikinci işe 100 Mahsup Et, ocakta 200 iade": { adim: () => [...ekimOnce, tahsilat("14.09", 100), mahsup("15.09", 1, 100), iade("10.01", 1, 200)], ekim: 300, gec: [300, 400, 400, 700], kalan: { "20.10": 300, "10.04": 300, "05.02": 100 } },
  "alış kartlardan önce kesilmiş, ikinci işe 250 Mahsup Et": { adim: () => [...alisOnce, mahsup("15.09", 1, 250)], ...MAHSUPLU },
  // Alış faturası durur: bağı kalkan 250 en eski borca (10 Ekim) sayılır.
  "ikinci işe 250 Mahsup Et, sonra silinir": { adim: () => [...ekimli, mahsup("15.09", 1, 250), mahsupSil("18.09")], ekim: 250, gec: [250, 550, 550, 850], kalan: { "10.10": 50, "10.04": 300, "20.10": 200, "05.02": 300 } },
  "270'lik iş: 200 Mahsup Et, ocakta 20 iade": { adim: () => [...is270, mahsup("15.09", 0, 200), iade("10.01", 0, 20)], gec: [0, 0, 0, 50], kalan: { "07.03": 50 }, kilitliTutar: 270 },
  // 200 aralık taksitini kapatmıştı; ikinci işin tamamı geri gelince birinci işin şubat taksitine kalır.
  "ocakta ikinci işe 200 Mahsup Et, sonra ikinci işin tamamı iade": { devirsiz: true, adim: () => [...aralikli, mahsup("10.01", 1, 200), iade("12.01", 1, 500)], gec: [0, 0, 100, 100], kalan: { "10.02": 100 }, kilitliTutar: 800 },
  "ocakta 300 alınmış, birinci işten 300 iade": { adim: () => [...ocakli, tahsilat("10.01", 300), iade("15.01", 0, 300)], ...UC_YUZ },
  "ocakta 100 alınmış, birinci işten 300 iade": { adim: () => [...ocakli, tahsilat("10.01", 100), iade("15.01", 0, 300)], ...YUZ, odenen: 100 },
  "ocakta 100 Alacak Yaz, birinci işten 300 iade": { adim: () => [...ocakli, elle("10.01", (p, o) => p.kayit(o.C, "credit", 100, g("10.01"))), iade("15.01", 0, 300)], ...YUZ, odenen: 0 },
  // Araya giren stok iadesi (parayla birlikte 6 Ekim'i) ve başka iadenin artanı (10 Aralık'ı) ikinci işin ilk taksitini kapatmıştır: sonraki iade son taksitten düşer, artanı öbür işe gider.
  "ocakta stoktan 100 iade, 100 alınmış, ikinci işten 400 iade": { adim: () => [...ikiIs, stoktanIade("10.01", 100), tahsilat("12.01", 100), iade("15.01", 1, 400)], ekim: 600, gec: [300, 300, 300, 300], kalan: { "10.10": 300 }, odenen: 100, kilitliTutar: 800 },
  "ocakta birinci işin iadesinden 200 artar, sonra ikinci işten 400 iade": { adim: () => [...ucIs, tahsilat("10.01", 300), iade("12.01", 0, 300), iade("15.01", 1, 400)], gec: [200, 200, 200, 200], kalan: { "20.12": 200 }, kilitliTutar: 1200 },
  "ocakta 100 Mahsup Et silinir, birinci işten 300 iade": { devirsiz: true, adim: () => [...ocakli, mahsup("10.01", 1, 100), mahsupSil("12.01"), iade("15.01", 0, 300)], ...YUZ, odenen: 0 },
  "ocakta 350 alınmış, ikinci işten 250 iade": { adim: () => [...ocakli, tahsilat("10.01", 350), iade("15.01", 1, 250)], gec: [0, 0, 300, 500], kalan: { "15.02": 300, "10.04": 200 }, odenen: 350, kilitliTutar: 1100 },
  "ocakta birinci işten 100 iade, 300 alınmış, birinci işten 200 iade": { adim: () => [...ocakli, iade("06.01", 0, 100), tahsilat("10.01", 300), iade("15.01", 0, 200)], gec: [0, 150, 250, 500], kalan: { "15.02": 100, "05.02": 150, "10.04": 250 }, odenen: 300, kilitliTutar: 1100 },
  "ocakta ikinci işin kartından 100 ve cariden 300 alınmış, birinci işten 300 iade": { adim: tek => [...ocakli, karttan("08.01", tek ? 1 : 2, 100), tahsilat("10.01", 300), iade("15.01", 0, 300)], gec: [0, 150, 150, 400], kalan: { "05.02": 150, "10.04": 250 }, odenen: 400, kilitliTutar: 1100 },
  "ocakta birinci işten 300 iade, sonra 100 alınmış": { adim: () => [...ocakli, iade("10.01", 0, 300), tahsilat("15.01", 100)], gec: [0, 150, 450, 700], kalan: { "15.02": 300, "05.02": 150, "10.04": 250 }, odenen: 100, kilitliTutar: 1100 },
  "ocakta birinci işten 300 iade, 300'lük ödeme iadeden sonra girilmiş": { adim: () => [...ocakli, iade("15.01", 0, 300), sonradanGirilen("18.01", "10.01", 300)], gec: [0, 0, 250, 500], kalan: { "15.02": 250, "10.04": 250 }, odenen: 300, kilitliTutar: 1100 },
  "aralıkta 100 alınmış, ocakta birinci işten 300 iade": { adim: () => [...ocakli, tahsilat("28.12", 100), iade("15.01", 0, 300)], ...YUZ, odenen: 100 },
  "ocakta alınan 300 iadeden sonra silinir": { adim: () => [...ocakli, yanlisOdeme("10.01", 300), iade("15.01", 0, 300), odemeSil("16.01")], gec: [0, 250, 550, 800], kalan: { "15.02": 300, "05.02": 250, "10.04": 250 }, odenen: 0, kilitliTutar: 1100 },
  "ocakta 300 alınmış, birinci işten 300 iade, iade iptal": { adim: () => [...ocakli, tahsilat("10.01", 300), iade("15.01", 0, 300), iadeIptal("16.01", 0)], gec: [0, 250, 550, 800], kalan: { "15.02": 300, "05.02": 250, "10.04": 250 }, odenen: 300, kilitliTutar: 1100 },
  "ocakta ikinci işten 300 iade, sonra ikinci işe 200 Mahsup Et": { devirsiz: true, adim: () => [...aralikli, iade("10.01", 1, 300), mahsup("12.01", 1, 200)], gec: [0, 0, 300, 300], kalan: { "10.02": 300 }, kilitliTutar: 800 },
};
const SEKIL = { "iki kart": false, "tek kart": true };
const hucreler = Object.fromEntries(Object.entries(H).flatMap(([ad, { adim }]) => Object.entries(SEKIL).map(([sekil, tek]) => [`${ad} · ${sekil}`, { adim: adim(tek).flatMap(x => (x.parcalar ? ac(x, tek) : [x])) }])));
const kilitAdimi = (...gunler) => ({ "· kilit": { adim: gunler.map(([gun, kadar]) => elle(gun, p => p.kilit(kadar))) } });
const KIPLER = {
  "yıl kapanmamış": { devirli: false, kilit: false, hucreler },
  "yıl kilitli": { devirli: false, kilit: true, hucreler },
  "yıl devredilmiş": { devirli: true, kilit: true, hucreler: Object.fromEntries(Object.entries(hucreler).filter(([no]) => !H[no.split(" · ")[0]].devirsiz)) },
  "kilit kalkar": { devirli: false, kilit: true, hucreler: { ...kilitAdimi(["21.01", ""]), ...hucreler } },
  "kilit kalkar, yeniden konur": { devirli: false, kilit: true, hucreler: { ...kilitAdimi(["23.01", ""], ["24.01", "2026-12-31"]), ...hucreler } },
};

describe("2.5.8 — bir işin iki taksit kartı tek kart gibi çalışır", { timeout: 600_000 }, () => {
  const r = {};
  before(async () => {
    const sonra = async ({ p, O }) => Object.fromEntries(await Promise.all(Object.entries(O).map(async ([ad, o]) => [ad, { geri: o.geri || "", kartlar: await Promise.all(o.k.map(async id => {
      const { totals: t, items } = await p.ok("kart", p.api.get(p.w(`plans/${id}`)));
      return { tutar: Number(t.total), alinan: Number(t.paid), iade: Number(t.returned || 0), kalan: Number(t.remaining), taksitler: items.map(item => [item.dueDate, Number(item.amount), Number(item.remaining)]) };
    })) }])));
    await Promise.all(Object.entries(KIPLER).map(async ([kip, ayar]) => { r[kip] = await kos({ ...ayar, okumalar: OKUMALAR, raporlu: false, sonra }); }));
  });
  for (const [ad, { gec, ekim = 0, kalan, acik = 0, odenen = null, bakiye = null, geri = "", kilitliTutar = 0, devirsiz = false }] of Object.entries(H)) for (const sekil of Object.keys(SEKIL)) {
    const no = `${ad} · ${sekil}`;
    const toplam = Object.values(kalan).reduce((sum, tutar) => sum + tutar, 0) + acik;
    for (const kip of Object.keys(KIPLER).filter(kip => !(devirsiz && KIPLER[kip].devirli))) it(`${no} — ${kip}`, () => {
      const { kartlar: kartlari, geri: yanit } = r[kip].ek[no];
      assert.deepEqual(
        { geri: yanit, gec: OKUMALAR.map(gun => r[kip][gun][no].gecikmis / 100), bakiye: r[kip][MAYIS][no].bakiye / 100, kalan: kartlari.reduce((sum, k) => sum + k.kalan, 0), taksitler: Object.fromEntries(kartlari.flatMap(k => k.taksitler).filter(([, , n]) => n).map(([vade, , n]) => [`${vade.slice(8)}.${vade.slice(5, 7)}`, n]).sort()) },
        { geri, gec: [ekim, ...gec], bakiye: bakiye ?? toplam, kalan: toplam, taksitler: Object.fromEntries(Object.entries(kalan).sort()) },
      );
      if (odenen !== null) assert.equal(kartlari.reduce((sum, k) => sum + k.alinan, 0), odenen, "kartların Ödenen toplamı");
      if (kilitliTutar && !["yıl kapanmamış", "kilit kalkar"].includes(kip)) assert.equal(kartlari.reduce((sum, k) => sum + k.tutar, 0), kilitliTutar, "kilit dururken kartların Tutar'ı küçülmez");
    });
    it(`${no} — kilit kalkınca kartlar hiç kilitlenmemiş gibi, yeniden konunca eski hâlinde`, () => {
      assert.deepEqual(r["kilit kalkar"].ek[no], r["yıl kapanmamış"].ek[no]);
      // Ödeme kilit kalkıkken silindiyse kart o günkü hâliyle kalır: bu örnekte kilit, silmeden sonra kalkar ve geri konur.
      assert.deepEqual(r["kilit kalkar, yeniden konur"].ek[no], r["yıl kilitli"].ek[no]);
    });
  }
});
