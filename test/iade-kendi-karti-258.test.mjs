// 2.5.8 (S-258-62 = A, S-258-64 = A) — iade, borç silme ve borç azaltma yalnız KENDİ işinin kartından düşer; karşılığı kalmayan ödenmiş para müşterinin öbür açık borçlarına, vadesi önce gelenden başlayarak
// geçer; kartın bölünmemiş kısmı, borcun kendi vadesinde duran bir taksit gibidir. Kart açılmadan alınan peşinat kuralı değiştirmez. Devredilmemiş dosya ile devredilmiş ikizi; beklenen sayılar ELLE (kararların örnekleri ve onların türevleri).
// DERS 59: iadeyi en eski borca yazan kod "ikinci işten 400" hücrelerinde (kartlar 400 / 200), parayı iki kartta gösteren kod "kartından 300" hücrelerinde (Alınan 300 / 300), bölünmemiş kısmı sona bırakan kod
// "vadesi önce" hücrelerinde (Gecikmiş 300), serbest kalan parayı ilk işe yazan kod "üç iş" hücrelerinde (KA 400, KB 500), peşinatı kart dışında açık borç sayan kod "peşinat" hücrelerinde (Gecikmiş 300; öbür kart 300) düşer.
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { DEVIR_GUNU, MAYIS, OCAK, SUBAT, elle, g, iade, karttan, kos, parcaliFatura, tahsilat, taksite } from "./fixtures/ikiz-255-ortak.mjs";

const EKIM = "2026-10-26";
const KASIM = "2026-11-25";
const OKUMALAR = [EKIM, KASIM, OCAK, SUBAT, MAYIS];
const borcGovde = (gun, tutar, vade) => ({ kind: "debt", amount: String(tutar), date: g(gun), dueDate: g(vade), method: "cash", similarOk: true, cashForce: true });
const borc = (gun, tutar, vade) => elle(gun, async (p, o) => { (o.b ||= []).push({ id: (await p.kayit(o.C, "debt", tutar, g(gun), { dueDate: g(vade) })).entryId, gun, vade }); });
const borcSil = (gun, sira) => elle(gun, (p, o) => p.ok("borç sil", p.api.del(p.w(`accounts/${o.C}/entries/${o.b[sira].id}`))));
const borcAzalt = (gun, sira, tutar) => elle(gun, (p, o) => p.ok("borç düzenle", p.api.put(p.w(`accounts/${o.C}/entries/${o.b[sira].id}`), borcGovde(o.b[sira].gun, tutar, o.b[sira].vade))));
const borcGeri = (gun, sira) => elle(gun, async (p, o) => {
  const cop = url => p.w("x").replace("/api/workspace/x", `/api/admin/trash${url}`);
  const satir = (await p.ok("Silinenler", p.api.get(cop("")))).find(row => row.ref === o.b[sira].id || row.id.endsWith(`:${o.b[sira].id}`));
  await p.ok("geri yükle", p.api.post(cop("/restore"), { id: satir.id, force: true, cashForce: true }));
});
const kart = (gun, toplam, taksitler) => elle(gun, async (p, o) => {
  const id = (await p.ok("kart", p.api.post(p.w("plans"), { name: "Elle", registeredOn: g(gun), total: String(toplam), accountId: o.C, mode: "manual", coversBalance: true }))).id;
  o.k.push(id);
  for (const [vade, tutar] of taksitler) await p.ok("taksit", p.api.post(p.w(`plans/${id}/items`), { dueDate: g(vade), amount: String(tutar) }));
});
const faturaAzalt = (gun, sira, faturaGunu, tutar, vade) => elle(gun, (p, o) => p.vadeDegistir(o.C, { ...o.f[sira], fiyat: 10 }, g(faturaGunu), tutar / 10, { rest: "open" }, g(vade)));
const faturaIptal = (gun, sira) => elle(gun, (p, o) => p.iptal(o.f[sira].id));
const iadeIptal = (gun, sira = 0) => elle(gun, (p, o) => p.iptal(o.i[sira]));
const fazlasiAvans = (gun, sira, tutar) => elle(gun, (p, o) => p.ok("fazlasını avans yaz", p.api.post(p.w(`plans/${o.k[sira]}/entries`), { kind: "in", amount: String(tutar), method: "cash", date: g(gun), similarOk: true, cashForce: true, overpay: true })));

// A — iki iş, ikisinin de borcu bütünüyle taksitli (kararın birinci ve üçüncü satırı).
const K1 = [["21.10", 300], ["22.11", 300]];
const K2 = [["05.10", 300], ["07.11", 200]];
const birinci = [parcaliFatura("01.09", 600, "01.10"), kart("02.09", 600, K1)];
const ikinci = [parcaliFatura("10.09", 500, "02.10"), kart("11.09", 500, K2)];
const ikinciBorc = [borc("10.09", 500, "02.10"), kart("11.09", 500, K2)];
// İkinci iş iki karta bölünmüş (S-258-87): 300 (5 Ekim) ve 200 (7 Kasım); sonuç tek kartlı hâliyle aynıdır.
const IKI_KART = [kart("11.09", 300, [["05.10", 300]]), kart("12.09", 200, [["07.11", 200]])];
const ikinciIki = [parcaliFatura("10.09", 500, "02.10"), ...IKI_KART];
const ikinciBorcIki = [borc("10.09", 500, "02.10"), ...IKI_KART];
const yuz = gun => tahsilat(gun, 100);
// O — aynı iki iş, taksitleri yeni yılda (iade devirden sonra).
const O1 = [parcaliFatura("01.09", 600, "01.10"), kart("02.09", 600, [["10.02", 300], ["10.04", 300]])];
const O2 = [parcaliFatura("10.09", 500, "02.10"), kart("11.09", 500, [["05.02", 300], ["07.03", 200]])];
// E — ilgisiz eski iş (300, 200'ü ödenmiş), sonra taksitli yeni iş (kararın ikinci satırı).
const eskiFatura = [parcaliFatura("01.09", 300, "01.10"), tahsilat("05.09", 200)];
const eskiBorc = [borc("01.09", 300, "01.10"), tahsilat("05.09", 200)];
const yeniIs = (vade, taksitler) => [borc("10.09", 600, vade), kart("11.09", 600, taksitler)];
// Ü — ilgisiz eski iş, sonra iki taksitli iş; ikincisinin taksiti daha erken.
const uc = (ka, kb) => [borc("10.09", 600, "01.10"), kart("11.09", 600, ka), borc("15.09", 500, "02.10"), kart("16.09", 500, kb)];
const UC_ERKEN = [[["01.02", 300], ["01.04", 300]], [["05.10", 250], ["07.11", 250]]];
// S — S-258-64: bölünmemiş 300'ün vadesi 5 Kasım, taksitler Aralık – Şubat.
const S = (...son) => [parcaliFatura("10.09", 600, "05.11"), kart("11.09", 600, [["01.12", 100], ["01.01", 100], ["01.02", 100]]), ...son];
const S_BORC = (...son) => [borc("10.09", 600, "05.11"), kart("11.09", 600, [["01.12", 100], ["01.01", 100], ["01.02", 100]]), ...son];
// P — peşinatı cari kartından alınmış, kalanı kart açılıp taksitlenmiş iş (100 peşinat, kart 600 ya da 500): peşinat kart dışında ödenmiştir, kesim kuralı aynıdır.
const P = is => [is("01.09", 700, "05.11"), tahsilat("02.09", 100), kart("03.09", 600, [["01.12", 100], ["01.01", 100], ["01.02", 100]])];
const P2 = is => [is("01.09", 600, "01.10"), tahsilat("02.09", 100), kart("03.09", 500, [["10.11", 250], ["10.12", 250]]), parcaliFatura("04.09", 400, "03.10"), kart("05.09", 400, [["20.10", 400]])];
// T — kartı açılmış, taksitleri daha yazılmamış iş; ardından taksitli iş.
const TAKSITSIZ = [parcaliFatura("01.09", 560, "19.12"), kart("02.09", 560, [])];
const SONRAKI = [parcaliFatura("10.09", 370, "28.12"), kart("11.09", 370, [["20.10", 370]])];
const ayni = tutar => [tutar, tutar, tutar];

// Beklenen: [Gecikmiş Borç (26.10, 25.11, 20.01, 20.02, 12.05), bakiye, ...kart [Tutar, Alınan, Kalan]] — ELLE.
const H = {
  "100 ikinci işten önce, ikinci işten 400 iade": { adim: [...birinci, yuz("05.09"), ...ikinci, iade("20.09", 1, 400)], bekle: [[200, 600, ...ayni(600)], 600, [600, 100, 500], [100, 0, 100]] },
  "100 ikinci işten sonra, 400 iade": { adim: [...birinci, ...ikinci, yuz("15.09"), iade("20.09", 1, 400)], bekle: [[300, 600, ...ayni(600)], 600, [600, 0, 600], [100, 100, 0]] },
  "100 önce, 400 iade, iade iptal": { adim: [...birinci, yuz("05.09"), ...ikinci, iade("20.09", 1, 400), iadeIptal("21.09")], bekle: [[500, 1000, ...ayni(1000)], 1000, [600, 100, 500], [500, 0, 500]] },
  "ikinci kartından 300, malın tamamı iade": { adim: [...birinci, ...ikinci, karttan("15.09", 1, 300), iade("20.09", 1, 500)], bekle: [[0, 300, ...ayni(300)], 300, [600, 300, 300], [0, 0, 0]] },
  "ikinci kartından 300, 400 iade": { adim: [...birinci, ...ikinci, karttan("15.09", 1, 300), iade("20.09", 1, 400)], bekle: [[100, 400, ...ayni(400)], 400, [600, 200, 400], [100, 100, 0]] },
  "ikinci kartından 300, tamamı iade, iade iptal": { adim: [...birinci, ...ikinci, karttan("15.09", 1, 300), iade("20.09", 1, 500), iadeIptal("21.09")], bekle: [[300, 800, ...ayni(800)], 800, [600, 0, 600], [500, 300, 200]] },
  "ikinci kartından 300, cariden 100, tamamı iade": { adim: [...birinci, ...ikinci, karttan("15.09", 1, 300), yuz("16.09"), iade("20.09", 1, 500)], bekle: [[0, 200, ...ayni(200)], 200, [600, 400, 200], [0, 0, 0]] },
  "ikinci kartından 300, önce 300 sonra 200 iade": { adim: [...birinci, ...ikinci, karttan("15.09", 1, 300), iade("20.09", 1, 300), iade("22.09", 1, 200)], bekle: [[0, 300, ...ayni(300)], 300, [600, 300, 300], [0, 0, 0]] },
  "aynısı, ilk iade iptal": { adim: [...birinci, ...ikinci, karttan("15.09", 1, 300), iade("20.09", 1, 300), iade("22.09", 1, 200), iadeIptal("23.09")], bekle: [[300, 600, ...ayni(600)], 600, [600, 0, 600], [300, 300, 0]] },
  // Borç Yaz ile yazılmış ikinci iş: Düzenle ile azaltma iadeyle, silme bütünüyle iadeyle aynı.
  "100 önce, ikinci borç Düzenle ile 100": { adim: [...birinci, yuz("05.09"), ...ikinciBorc, borcAzalt("20.09", 0, 100)], bekle: [[200, 600, ...ayni(600)], 600, [600, 100, 500], [100, 0, 100]] },
  "100 sonra, ikinci borç Düzenle ile 100": { adim: [...birinci, ...ikinciBorc, yuz("15.09"), borcAzalt("20.09", 0, 100)], bekle: [[300, 600, ...ayni(600)], 600, [600, 0, 600], [100, 100, 0]] },
  "ikinci kartından 300, borç Düzenle ile 100": { adim: [...birinci, ...ikinciBorc, karttan("15.09", 1, 300), borcAzalt("20.09", 0, 100)], bekle: [[100, 400, ...ayni(400)], 400, [600, 200, 400], [100, 100, 0]] },
  "ikinci kartından 300, borç silinir": { adim: [...birinci, ...ikinciBorc, karttan("15.09", 1, 300), borcSil("20.09", 0)], bekle: [[0, 300, ...ayni(300)], 300, [600, 300, 300], null] },
  "ikinci kartından 300, borç silinir, geri yüklenir": { adim: [...birinci, ...ikinciBorc, karttan("15.09", 1, 300), borcSil("20.09", 0), borcGeri("21.09", 0)], bekle: [[300, 800, ...ayni(800)], 800, [600, 0, 600], [500, 300, 200]] },
  // Ödenmiş eski borç silinince parası yeni işe geçer (kart 410, bölünmemiş 210'u ödenmiş); yeni işin borcu da 100'e inince kart borçtan büyük kalmaz.
  "ödenmiş eski borç silinir, yeni borç 100'e iner": { adim: [borc("01.09", 560, "07.11"), tahsilat("02.09", 340), borc("03.09", 410, "18.12"), kart("04.09", 410, [["27.11", 100], ["01.02", 100]]), borcSil("05.09", 0), borcAzalt("07.09", 1, 100)], bekle: [[0, 0, ...ayni(0)], -240, [100, 100, 0]] },
  // Kesilmiş fatura Düzenle ile azaltılır ya da iptal edilir.
  "100 önce, ikinci fatura Düzenle ile 100": { adim: [...birinci, yuz("05.09"), ...ikinci, faturaAzalt("20.09", 1, "10.09", 100, "02.10")], bekle: [[200, 600, ...ayni(600)], 600, [600, 100, 500], [100, 0, 100]] },
  "ikinci kartından 300, fatura Düzenle ile 100": { adim: [...birinci, ...ikinci, karttan("15.09", 1, 300), faturaAzalt("20.09", 1, "10.09", 100, "02.10")], bekle: [[100, 400, ...ayni(400)], 400, [600, 200, 400], [100, 100, 0]] },
  "ikinci kartından 300, fatura iptal": { adim: [...birinci, ...ikinci, karttan("15.09", 1, 300), faturaIptal("20.09", 1)], bekle: [[0, 300, ...ayni(300)], 300, [600, 300, 300], null] },
  // İkinci iş iki kartta: kesim kartların taksitlerini tek liste gibi, vadesi önce gelenden dolaşır.
  "iki kart: 100 ödenir, 400 iade": { adim: [...birinci, ...ikinciIki, karttan("15.09", 1, 100), iade("20.09", 1, 400)], bekle: [[300, 600, ...ayni(600)], 600, [600, 0, 600], [100, 100, 0], [0, 0, 0]] },
  "iki kart: 300 ödenir, malın tamamı iade": { adim: [...birinci, ...ikinciIki, karttan("15.09", 1, 300), iade("20.09", 1, 500)], bekle: [[0, 300, ...ayni(300)], 300, [600, 300, 300], [0, 0, 0], [0, 0, 0]] },
  "iki kart: 300 ödenir, 400 iade": { adim: [...birinci, ...ikinciIki, karttan("15.09", 1, 300), iade("20.09", 1, 400)], bekle: [[100, 400, ...ayni(400)], 400, [600, 200, 400], [100, 100, 0], [0, 0, 0]] },
  "iki kart: 300 ödenir, tamamı iade, iade iptal": { adim: [...birinci, ...ikinciIki, karttan("15.09", 1, 300), iade("20.09", 1, 500), iadeIptal("21.09")], bekle: [[300, 800, ...ayni(800)], 800, [600, 0, 600], [300, 300, 0], [200, 0, 200]] },
  "iki kart: 2. karttan 100, 200 iade": { adim: [...birinci, ...ikinciIki, karttan("15.09", 2, 100), iade("20.09", 1, 200)], bekle: [[400, 800, ...ayni(800)], 800, [600, 0, 600], [100, 0, 100], [200, 100, 100]] },
  "iki kart: 300 ödenir, fatura Düzenle ile 100": { adim: [...birinci, ...ikinciIki, karttan("15.09", 1, 300), faturaAzalt("20.09", 1, "10.09", 100, "02.10")], bekle: [[100, 400, ...ayni(400)], 400, [600, 200, 400], [100, 100, 0], [0, 0, 0]] },
  "iki kart: 300 ödenir, borç Düzenle ile 100": { adim: [...birinci, ...ikinciBorcIki, karttan("15.09", 1, 300), borcAzalt("20.09", 0, 100)], bekle: [[100, 400, ...ayni(400)], 400, [600, 200, 400], [100, 100, 0], [0, 0, 0]] },
  "iki kart: 300 ödenir, borç silinir": { adim: [...birinci, ...ikinciBorcIki, karttan("15.09", 1, 300), borcSil("20.09", 0)], bekle: [[0, 300, ...ayni(300)], 300, [600, 300, 300], null, null] },
  "iki kart: 300 ödenir, borç silinir, geri yüklenir": { adim: [...birinci, ...ikinciBorcIki, karttan("15.09", 1, 300), borcSil("20.09", 0), borcGeri("21.09", 0)], bekle: [[300, 800, ...ayni(800)], 800, [600, 0, 600], [300, 300, 0], [200, 0, 200]] },
  "iki kart, ilkinin 200'ü bölünmemiş: 250 iade": { adim: [parcaliFatura("10.09", 500, "02.10"), kart("11.09", 300, [["01.12", 100]]), kart("12.09", 200, [["07.11", 200]]), iade("20.09", 0, 250)], bekle: [[0, 150, 250, 250, 250], 250, [100, 0, 100], [150, 0, 150]] },
  // İlgisiz eski iş geri gelir, silinir, azaltılır: yeni işin kartının taksiti kesilmez, serbest kalan para vadesi önce gelene geçer.
  "eski işin malı iade, bölünmemiş 300'ün vadesi önce": { adim: [...eskiFatura, ...yeniIs("01.11", [["01.02", 300]]), iade("20.09", 0, 300)], bekle: [[0, 100, 100, 400, 400], 400, [600, 200, 400]] },
  "eski işin malı iade, bölünmemiş 300'ün vadesi sonra": { adim: [...eskiFatura, ...yeniIs("01.05", [["01.12", 300]]), iade("20.09", 0, 300)], bekle: [[0, 0, 100, 100, 400], 400, [600, 200, 400]] },
  "eski işin malı iade, yeni işin tamamı taksitli": { adim: [...eskiFatura, ...yeniIs("01.11", [["01.12", 600]]), iade("20.09", 0, 300)], bekle: [[0, 0, ...ayni(400)], 400, [600, 200, 400]] },
  "eski borç silinir, bölünmemiş 300'ün vadesi önce": { adim: [...eskiBorc, ...yeniIs("01.11", [["01.02", 300]]), borcSil("20.09", 0)], bekle: [[0, 100, 100, 400, 400], 400, [600, 200, 400]] },
  "eski borç silinir, bölünmemiş 300'ün vadesi sonra": { adim: [...eskiBorc, ...yeniIs("01.05", [["01.12", 300]]), borcSil("20.09", 0)], bekle: [[0, 0, 100, 100, 400], 400, [600, 200, 400]] },
  "eski borç Düzenle ile 100, bölünmemiş 300'ün vadesi önce": { adim: [...eskiBorc, ...yeniIs("01.11", [["01.02", 300]]), borcAzalt("20.09", 0, 100)], bekle: [[0, 200, 200, 500, 500], 500, [600, 100, 500]] },
  "eski işin malı iade, iade iptal": { adim: [...eskiFatura, ...yeniIs("01.11", [["01.02", 300]]), iade("20.09", 0, 300), iadeIptal("21.09")], bekle: [[100, 400, 400, 700, 700], 700, [600, 0, 600]] },
  "üç iş: eski işin malı iade, 200 vadesi önce gelen karta": { adim: [...eskiFatura, ...uc(...UC_ERKEN), iade("20.09", 0, 300)], bekle: [[50, 300, 300, 600, 900], 900, [600, 0, 600], [500, 200, 300]] },
  "üç iş: aynısı, iade iptal": { adim: [...eskiFatura, ...uc(...UC_ERKEN), iade("20.09", 0, 300), iadeIptal("21.09")], bekle: [[350, 600, 600, 900, 1200], 1200, [600, 0, 600], [500, 0, 500]] },
  // S-258-64: bölünmemiş kısım, vadesi önceyse karttan alınan paradan ve o işin iadesinden önce düşer.
  "vadesi önce: karttan 200": { adim: S(karttan("10.10", 0, 200)), bekle: [[0, 100, 300, 400, 400], 400, [600, 200, 400]] },
  "vadesi önce: borç, karttan 200": { adim: S_BORC(karttan("10.10", 0, 200)), bekle: [[0, 100, 300, 400, 400], 400, [600, 200, 400]] },
  "vadesi önce: faturadan 200 iade": { adim: S(iade("10.10", 0, 200)), bekle: [[0, 100, 300, 400, 400], 400, [400, 0, 400]] },
  "vadesi önce: karttan 200, 200 iade": { adim: S(karttan("10.10", 0, 200), iade("12.10", 0, 200)), bekle: [[0, 0, 100, 200, 200], 200, [400, 200, 200]] },
  "vadesi önce: karttan 400": { adim: S(karttan("10.10", 0, 400)), bekle: [[0, 0, 100, 200, 200], 200, [600, 400, 200]] },
  "vadesi önce: karttan 200, cariden 100, karttan 100": { adim: S(karttan("10.10", 0, 200), yuz("12.10"), karttan("14.10", 0, 100)), bekle: [[0, 0, 100, 200, 200], 200, [600, 400, 200]] },
  "vadesi önce: Hangi Taksite 2., 100": { adim: S(taksite("10.10", 0, 2, 100)), bekle: [[0, 300, 400, 500, 500], 500, [600, 100, 500]] },
  "100 peşinat cariden, 200 iade": { adim: [...P(parcaliFatura), iade("10.09", 0, 200)], bekle: [[0, 100, 300, 400, 400], 400, [400, 0, 400]] },
  "100 peşinat cariden, borç Düzenle ile 200 azalır": { adim: [...P(borc), borcAzalt("10.09", 0, 500)], bekle: [[0, 100, 300, 400, 400], 400, [400, 0, 400]] },
  "100 peşinat cariden, iki iş, birinciden 500 iade": { adim: [...P2(parcaliFatura), iade("06.09", 0, 500)], bekle: [[400, 400, ...ayni(400)], 400, [0, 0, 0], [400, 0, 400]] },
  "100 peşinat cariden, iki iş, birinciden 550 iade": { adim: [...P2(parcaliFatura), iade("06.09", 0, 550)], bekle: [[350, 350, ...ayni(350)], 350, [0, 0, 0], [400, 50, 350]] },
  // Geri alınan iade ya da borç silme, sonradan karttan alınan fazla parayı "Alınan"dan düşürmez.
  "ikinci kartından 300, tamamı iade, iade iptal, karttan 300 (100'ü avans)": { adim: [...birinci, ...ikinci, karttan("15.09", 1, 300), iade("20.09", 1, 500), iadeIptal("21.09"), fazlasiAvans("22.09", 1, 300)], bekle: [[200, 500, ...ayni(500)], 500, [600, 100, 500], [500, 600, 0]] },
  "ikinci kartından 300, borç silinir, geri yüklenir, karttan 300 (100'ü avans)": { adim: [...birinci, ...ikinciBorc, karttan("15.09", 1, 300), borcSil("20.09", 0), borcGeri("21.09", 0), fazlasiAvans("22.09", 1, 300)], bekle: [[200, 500, ...ayni(500)], 500, [600, 100, 500], [500, 600, 0]] },
  // Fatura iptal edilince serbest kalan 160'ın 40'ı, birinci işin kartından para alındıkça öbür işin kartına geçer; o kartın bölünmemiş 250'si açık kalır.
  "fatura iptal, sonra öbür karttan 30 ve 110": { adim: [borc("03.09", 400, "18.01"), kart("04.09", 400, [["05.10", 20], ["16.10", 20]]), tahsilat("05.09", 250), parcaliFatura("06.09", 370, "06.01"), kart("07.09", 370, [["03.10", 70], ["18.10", 70]]), tahsilat("08.09", 160), borc("09.09", 500, "16.12"), kart("10.09", 500, [["16.09", 120], ["03.10", 130]]), faturaIptal("14.09", 0), karttan("20.09", 0, 30), karttan("30.09", 0, 110)], bekle: [[100, 100, 350, 350, 350], 350, [400, 400, 0], null, [500, 150, 350]] },
  // İade kilitten / devirden sonra: geçen yılın ödemesi sayıldığı borçta kalır, kartın Tutar'ı küçülmez (S-KLDK-2 = A), Kalan'ı düşer.
  // İlk işin kartı açılmış ama taksitleri daha yazılmamış, sonraki işin kartı 20 Ekim'e taksitli: ilk işin faturası iptal edilince yalnız ONUN kartı kapanır (kapama defteri o faturayı sonraki
  // kartın taksitinde görür; ona bakan kod iki kartı da kapatır: Gecikmiş 0, borcun kartı yok).
  "taksiti yazılmamış ilk iş iptal": { adim: [...TAKSITSIZ, ...SONRAKI, faturaIptal("15.09", 0)], bekle: [[370, 370, ...ayni(370)], 370, null, [370, 0, 370]] },
  "taksiti yazılmamış ilk iş iptal, sonraki karttan 170 alınmış": { adim: [...TAKSITSIZ, ...SONRAKI, karttan("12.09", 1, 170), faturaIptal("15.09", 0)], bekle: [[200, 200, ...ayni(200)], 200, null, [370, 170, 200]] },
  "taksiti yazılmamış ilk iş iptal, cariden 500 alınmış": { adim: [...TAKSITSIZ, ...SONRAKI, tahsilat("12.09", 500), faturaIptal("15.09", 0)], bekle: [[0, 0, ...ayni(0)], -130, null, [370, 370, 0]] },
  "taksiti yazılmamış ilk iş iptal, sonraki kart iki borçlu": { adim: [...TAKSITSIZ, parcaliFatura("10.09", 370, "28.12"), borc("10.09", 130, "30.12"), kart("11.09", 500, [["20.10", 500]]), faturaIptal("15.09", 0)], bekle: [[500, 500, ...ayni(500)], 500, null, [500, 0, 500]] },
  "taksiti yazılmamış ilk iş, sonraki iş iptal": { adim: [...TAKSITSIZ, ...SONRAKI, faturaIptal("15.09", 1)], bekle: [[0, 0, ...ayni(560)], 560, [560, 0, 560], null] },
  "üç iş, ortadakinin taksiti yazılmamış, ortadaki iptal": { adim: [parcaliFatura("01.09", 470, "07.02"), kart("02.09", 470, [["14.10", 140], ["11.11", 140]]), tahsilat("03.09", 140), parcaliFatura("04.09", 560, "19.12"), kart("05.09", 560, []), tahsilat("06.09", 110), parcaliFatura("10.09", 370, "28.12"), kart("11.09", 370, [["20.10", 370]]), faturaIptal("15.09", 1)], bekle: [[370, 400, 400, 590, 590], 590, [470, 250, 220], null, [370, 0, 370]] },
  "Ocak'ta: ikinci kartından 300, tamamı iade, iade iptal": { adim: [...O1, ...O2, karttan("15.09", 1, 300), iade("10.01", 1, 500), iadeIptal("12.01")], bekle: [[0, 0, 0, 300, 800], 800, [600, 0, 600], [500, 300, 200]] },
  "Ocak'ta: eski işin malı iade, bölünmemiş 300'ün vadesi önce": { adim: [...eskiFatura, ...yeniIs("01.11", [["01.02", 300]]), iade("10.01", 0, 300)], bekle: [[100, 400, 100, 400, 400], 400, [600, 0, 400]] },
  "Ocak'ta: vadesi önce, karttan 200, 200 iade": { adim: S(karttan("10.10", 0, 200), iade("10.01", 0, 200)), bekle: [[0, 100, 100, 200, 200], 200, [600, 200, 200]] },
};

describe("2.5.8 — iade kendi işinin kartından düşer, serbest kalan para vadesi önce gelene geçer (devirli = devirsiz)", { timeout: 300_000 }, () => {
  const r = {};
  before(async () => {
    const sonra = async ({ p, O }) => {
      const out = {};
      for (const [ad, o] of Object.entries(O)) out[ad] = await Promise.all(o.k.map(async id => {
        const { totals: t } = await p.ok("kart", p.api.get(p.w(`plans/${id}`)));
        return [Number(t.total), Number(t.paid), Number(t.remaining)];
      }));
      return out;
    };
    for (const devirli of [false, true]) r[devirli] = await kos({ devirli, hucreler: H, okumalar: OKUMALAR, raporlu: false, sonra });
  });
  for (const devirli of [false, true]) for (const [ad, { bekle: [gecikmis, bakiye, ...kartlar] }] of Object.entries(H)) it(`${ad} — ${devirli ? `${DEVIR_GUNU} günü devredilmiş` : "devredilmemiş"}`, () => {
    const okunan = OKUMALAR.map(gun => r[devirli][gun][ad]);
    // null: borcu bütünüyle kalkan (kapanan) kart; yalnız Kalan'ı 0 olmalı.
    const kartOkunan = r[devirli].ek[ad].map((row, i) => (kartlar[i] === null && row[2] === 0 ? null : row));
    assert.deepEqual({ gecikmis: okunan.map(o => o.gecikmis / 100), bakiye: okunan.at(-1).bakiye / 100, kartlar: kartOkunan }, { gecikmis, bakiye, kartlar });
    assert.equal(kartlar.reduce((sum, row) => sum + (row?.[2] || 0), 0) <= Math.max(0, bakiye), true, "elle yazılan kart toplamı borcu aşmaz");
  });
});
