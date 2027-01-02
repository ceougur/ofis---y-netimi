// 2.5.8 (S-257-8 = A; 1-İ S-258-14 = A; 1-K S-258-10 = A) — iki kartı da kısmen bölünmüş müşteri: para, Alacak Yaz, alış, iade ve borç silme kartların Kalan'ına ve Gecikmiş Borç'a işler; bütün borç
// kartlardaysa kartların Kalan toplamı bakiyedir. Devredilmemiş dosya ile devredilmiş ikizi; beklenen sayılar ELLE.
// DERS 59: yalnız gösterimi düzelten kod Mayıs Gecikmiş'inde, yalnız kapsam ölçüsünü düzelten kod iki faturalı hücrede, payları eşit sayan 200 / 450'de, iadeyi öbür karta da düşen "stoktan iade" hücrelerinde,
// dökümü yanlış borçtan okuyan "bütünüyle iade" hücresinde, karttan alınan parayı öbür karta yazan "B kartından" hücrelerinde düşer.
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { settleLedger } from "../server/lib/invoice-settle.mjs";
import { DEVIR_GUNU, MAYIS, OCAK, SUBAT, alis, elle, g, iade, kartiKapat, karttan, kos, parcaliFatura, supheli, tahsilat } from "./fixtures/ikiz-255-ortak.mjs";

const iptal = (gun, sira) => elle(gun, (p, o) => p.iptal(o.f[sira].id));
const elleKart = (gun, toplam, taksitler, ek = {}) => elle(gun, async (p, o) => {
  const id = (await p.ok("kart", p.api.post(p.w("plans"), { name: "Elle", registeredOn: g(gun), total: String(toplam), accountId: o.C, mode: "manual", coversBalance: true, ...ek }))).id;
  o.k.push(id);
  for (const [vade, tutar] of taksitler) await p.ok("taksit", p.api.post(p.w(`plans/${id}/items`), { dueDate: g(vade), amount: String(tutar) }));
});
const borc = (gun, tutar, vade) => elle(gun, async (p, o) => { (o.b ||= []).push({ id: (await p.kayit(o.C, "debt", tutar, g(gun), { dueDate: g(vade) })).entryId }); });
const borcSil = (gun, sira) => elle(gun, (p, o) => p.ok("borç sil", p.api.del(p.w(`accounts/${o.C}/entries/${o.b[sira].id}`))));
const silinenden = (gun, kimlik) => elle(gun, async (p, o) => {
  const cop = url => p.w("x").replace("/api/workspace/x", `/api/admin/trash${url}`);
  const satir = (await p.ok("Silinenler", p.api.get(cop("")))).find(row => row.ref === kimlik(o) || row.id.endsWith(`:${kimlik(o)}`));
  await p.ok("geri yükle", p.api.post(cop("/restore"), { id: satir.id, force: true, cashForce: true }));
});
const borcGeri = (gun, sira) => silinenden(gun, o => o.b[sira].id);
const stokGovde = (p, o, gun, tutar) => ({ kind: "in", reason: "return", qty: String(tutar / 20), unitPrice: "20", pay: "account", accountId: o.C, date: g(gun) });
const stokIade = (gun, tutar) => elle(gun, async (p, o) => {
  p.urun ||= (await p.ok("ürün", p.api.post(p.w("stock"), { name: "Defter", unit: "Adet", unitPrice: "20", openingQty: "1000", openingCash: false, openingDate: "2026-09-01" }))).id;
  o.m = (await p.ok("stoktan iade", p.api.post(p.w(`stock/${p.urun}/moves`), stokGovde(p, o, gun, tutar)))).moveId;
});
const stokSil = gun => elle(gun, (p, o) => p.ok("iade sil", p.api.del(p.w(`stock/${p.urun}/moves/${o.m}?cashForce=1&force=1`))));
const stokDuzelt = (gun, tutar) => elle(gun, (p, o) => p.ok("iade düzelt", p.api.put(p.w(`stock/${p.urun}/moves/${o.m}`), { ...stokGovde(p, o, gun, tutar), force: true, cashForce: true })));
const stokGeri = gun => silinenden(gun, o => o.m);
const tahsilatSil = gun => elle(gun, async (p, o) => {
  const satir = (await p.ok("cari", p.api.get(p.w(`accounts/${o.C}`)))).ledger.find(row => row.kind === "in");
  await p.ok("tahsilat sil", p.api.del(p.w(`accounts/${o.C}/entries/${satir.id}?cashForce=1`)));
});
const karttanAvans = (gun, sira, tutar) => elle(gun, (p, o) => p.ok("karttan, fazlası avans", p.api.post(p.w(`plans/${o.k[sira]}/entries`), { kind: "in", amount: String(tutar), method: "cash", date: g(gun), overpay: true, similarOk: true, cashForce: true })));
const iadeIptal = gun => elle(gun, (p, o) => p.iptal(o.i[0].id ?? o.i[0]));

const ayir = (a, b, yaz = borc) => [yaz("01.11", 600, "01.05"), elleKart("02.11", 600, a), yaz("03.11", 600, "01.06"), elleKart("04.11", 600, b)];
const AB = son => [...ayir([["01.12", 300]], [["01.01", 300]]), ...son];
const ABf = son => [...ayir([["01.12", 300]], [["01.01", 300]], parcaliFatura), ...son];
const UC = (ucuncu, ...son) => AB([borc("05.11", 600, "01.07"), elleKart("06.11", 600, ucuncu), ...son]);
const TAM = [[["01.12", 300], ["01.02", 300]], [["01.01", 300], ["01.03", 300]]];
const BIR = (...son) => [borc("01.11", 900, "28.03"), elleKart("02.11", 900, [["01.12", 300]]), ...son];
const alacakYaz = (gun, tutar) => elle(gun, (p, o) => p.kayit(o.C, "credit", tutar, g(gun)));
// Beklenen: [20.01 Gecikmiş, 20.02 Gecikmiş, bakiye, ...kart [Toplam, Tahsil Edilen, Kalan, [taksitlerin kalanı]]] — ELLE.
const H = {
  "iki kart kısmen, 700": { mayis: 200, adim: AB([tahsilat("10.11", 700)]), bekle: [0, 0, 500, [600, 400, 200, [0]], [600, 300, 300, [0]]] },
  "iki kart kısmen, 1.000": { mayis: 0, adim: AB([tahsilat("10.11", 1000)]), bekle: [0, 0, 200, [600, 600, 0, [0]], [600, 400, 200, [0]]] },
  "iki kart kısmen, 1.200 (tamamı)": { mayis: 0, adim: AB([tahsilat("10.11", 1200)]), bekle: [0, 0, 0, [600, 600, 0, [0]], [600, 600, 0, [0]]] },
  "iki kart kısmen, 300 + 400": { mayis: 200, adim: AB([tahsilat("10.11", 300), tahsilat("11.11", 400)]), bekle: [0, 0, 500, [600, 400, 200, [0]], [600, 300, 300, [0]]] },
  "iki kart kısmen, Alacak Yaz 700": { mayis: 200, adim: AB([alacakYaz("10.11", 700)]), bekle: [0, 0, 500, [600, 0, 200, [0]], [600, 0, 300, [0]]] },
  "iki fatura, iki kart kısmen, 700": { mayis: 200, adim: ABf([tahsilat("10.11", 700)]), bekle: [0, 0, 500, [600, 400, 200, [0]], [600, 300, 300, [0]]] },
  "iki kart kısmen, 700, stoktan iade 200": { mayis: 200, adim: AB([tahsilat("10.11", 700), stokIade("11.11", 200)]), bekle: [0, 0, 300, [600, 400, 200, [0]], [400, 300, 100, [0]]] },
  "iki kart kısmen, 400, ikinci borç silinir": { mayis: 200, adim: AB([tahsilat("10.11", 400), borcSil("11.11", 1)]), bekle: [0, 0, 200, [600, 400, 200, [0]], [null, null, 0, null]] },
  "iki kart kısmen, Ocak'ta 700": { mayis: 200, adim: AB([tahsilat("10.01", 700)]), bekle: [0, 0, 500, [600, 400, 200, [0]], [600, 300, 300, [0]]] },
  "iki kart kısmen, vadesiz borçlar, 700": { mayis: 500, adim: [...ayir([["01.12", 300]], [["01.01", 300]], (gun, tutar) => elle(gun, (p, o) => p.kayit(o.C, "debt", tutar, g(gun)))), tahsilat("10.11", 700)], bekle: [500, 500, 500, [600, 400, 200, [200]], [600, 300, 300, [300]]] },
  "iki kart kısmen, 1.500 (fazla)": { mayis: 0, adim: AB([tahsilat("10.11", 1500)]), bekle: [0, 0, -300, [600, 600, 0, [0]], [600, 600, 0, [0]]] },
  "önce 200 avans, kartlar 400 ve 600 kısmen, 500": { mayis: 200, adim: [tahsilat("30.10", 200), borc("01.11", 600, "01.05"), elleKart("02.11", 400, [["01.12", 300]]), borc("03.11", 600, "01.06"), elleKart("04.11", 600, [["01.01", 300]]), tahsilat("10.11", 500)], bekle: [100, 100, 500, [400, 300, 100, [0]], [600, 200, 400, [100]]] },
  // S-258-122 = A: tahsilat önce kendi tarafının borcunu, alış yokmuş gibi kapatır (ilk satırdaki 400 / 300; fatura listesi de öyle); kalan 200 ve 300'ün en eskisinden alış 300'ü düşer.
  "iki kart kısmen, alış 300, 700": { mayis: 0, adim: AB([alis("10.11", 300), tahsilat("11.11", 700)]), bekle: [0, 0, 200, [600, 400, 0, [0]], [600, 300, 200, [0]]] },
  "iki kart kısmen, 700 yazılıp silinir": { mayis: 900, adim: AB([tahsilat("10.11", 700), tahsilatSil("11.11")]), bekle: [600, 600, 1200, [600, 0, 600, [300]], [600, 0, 600, [300]]] },
  "iki kart kısmen, 700, 100'ü şüpheli": { mayis: null, adim: AB([tahsilat("10.11", 700), supheli("11.11", 100)]), bekle: [0, 0, 500, [600, 400, 200, [0]], [600, 300, 300, [0]]] },
  "iki kart kısmen, 700, ikincisi Borçta Kalsın": { mayis: 200, adim: AB([tahsilat("10.11", 700), kartiKapat("11.11", 1)]), bekle: [0, 0, 500, [600, 400, 200, [0]], [600, 300, 300, [0]]] },
  "iki kart kısmen, 700, birincisi Borçta Kalsın": { mayis: 200, adim: AB([tahsilat("10.11", 700), kartiKapat("11.11", 0)]), bekle: [0, 0, 500, [600, 400, 200, [0]], [600, 300, 300, [0]]] },
  "iki fatura, 700, ikincisi iptal": { mayis: 0, adim: ABf([tahsilat("10.11", 700), iptal("11.11", 1)]), bekle: [0, 0, -100, [600, 600, 0, [0]], [null, null, 0, null]] },
  "üç kart kısmen, 1.000": { mayis: 100, adim: AB([borc("05.11", 400, "01.07"), elleKart("06.11", 400, [["01.02", 200]]), tahsilat("10.11", 1000)]), bekle: [0, 0, 600, [600, 500, 100, [0]], [600, 300, 300, [0]], [400, 200, 200, [0]]] },
  // Silinen borcun kartı, önce açılmış kartın bölünmemiş 300'ünü kendi borcu sayıp ayakta kalmaz; kalan kartların taksitleri kesilmez.
  "üç kart kısmen, ortadaki borç silinir": { mayis: 900, adim: UC([["01.02", 300]], borcSil("10.11", 1)), bekle: [300, 600, 1200, [600, 0, 600, [300]], [null, null, 0, null], [600, 0, 600, [300]]] },
  "üç kart kısmen, ortadaki borç silinir, geri yüklenir": { mayis: 1200, adim: UC([["01.02", 300]], borcSil("10.11", 1), borcGeri("11.11", 1)), bekle: [600, 900, 1800, [600, 0, 600, [300]], [600, 0, 600, [300]], [600, 0, 600, [300]]] },
  // BEKLENTİ BİLEREK DEĞİŞTİ (2.5.8 S-258-77 = A): iade, silinen borç hiç yazılmamış gibi yeniden paylaştırılır; bir alttaki hücreyle aynı (önceden iade birinci kartın yalnız Kalan'ından düşüyordu).
  "üçüncü kart TAM, stoktan iade 200, sonra onun borcu silinir": { mayis: 700, adim: UC([["20.11", 600]], stokIade("10.11", 200), borcSil("11.11", 2)), bekle: [400, 400, 1000, [600, 0, 600, [300]], [400, 0, 400, [100]], [null, null, 0, null]] },
  "iki kart kısmen, stoktan iade 200": { mayis: 700, adim: AB([stokIade("10.11", 200)]), bekle: [400, 400, 1000, [600, 0, 600, [300]], [400, 0, 400, [100]]] },
  "paylar farklı (200 / 450), 800": { mayis: 250, adim: [...ayir([["01.12", 200]], [["01.01", 450]]), tahsilat("10.11", 800)], bekle: [0, 0, 400, [600, 350, 250, [0]], [600, 450, 150, [0]]] },
  // Birinci kartın bölünmemiş 300'ü, 300'lük ikinci kartla aynı tutardadır: ikinci kart onu değil kendi borcunu taşır (kuyruk; faturalı olanda kapama defteri).
  "ikinci kart birincinin bölünmemiş kısmı kadar (300), 500": { mayis: 400, adim: [borc("01.11", 600, "01.05"), elleKart("02.11", 600, [["01.12", 300]]), borc("03.11", 500, "01.06"), elleKart("04.11", 300, [["01.01", 300]]), tahsilat("10.11", 500)], bekle: [100, 100, 600, [600, 300, 300, [0]], [300, 200, 100, [100]]] },
  "aynısı, ikinci borç fatura; 400 iade": { mayis: null, adim: [borc("01.11", 600, "01.05"), elleKart("02.11", 600, [["01.12", 300]]), parcaliFatura("03.11", 500, "01.06"), elleKart("04.11", 300, [["01.01", 300]]), iade("10.11", 0, 400)], bekle: [400, 400, 700, [600, 0, 600, [300]], [100, 0, 100, [100]]] },
  "Borç Yaz ve fatura, iki kart kısmen, faturadan 200 iade": { mayis: null, adim: [borc("01.11", 600, "01.05"), elleKart("02.11", 600, [["01.12", 300]]), parcaliFatura("03.11", 600, "01.06"), elleKart("04.11", 600, [["01.01", 300]]), iade("10.11", 0, 200)], bekle: [null, null, 1000, [600, 0, 600, [300]], [400, 0, 400, null]] },
  "birinci fatura bütünüyle iade, ikinci kart kısmen, 200": { mayis: 0, adim: [parcaliFatura("01.11", 550, "01.05"), elleKart("02.11", 550, [["20.12", 550]]), borc("03.11", 330, "01.06"), elleKart("04.11", 330, [["01.12", 90]]), iade("10.11", 0, 550), tahsilat("20.11", 200)], bekle: [0, 0, 130, [0, 0, 0, null], [330, 200, 130, [0]]] },
  // 1-İ: stoktan iade ikinci kartı bitirir; artan 200 birinci karttan bir kez düşer (sondan küçülür: 300 + 100).
  "iki kart TAM, stoktan iade 800": { mayis: 400, adim: [...ayir(...TAM), stokIade("10.11", 800)], bekle: [300, 400, 400, [400, 0, 400, [300, 100]], [0, 0, 0, null]] },
  "ikinci kart hiç bölünmemiş, stoktan iade 100": { mayis: 600, adim: [...ayir([["01.12", 300]], []), stokIade("10.11", 100)], bekle: [300, 300, 1100, [600, 0, 600, [300]], [500, 0, 500, []]] },
  // 1-K: karttan alınan, taksitleri aşan para o kartta kalır.
  "ikinci kartından 500": { mayis: 600, adim: AB([karttan("10.11", 1, 500)]), bekle: [300, 300, 700, [600, 0, 600, [300]], [600, 500, 100, [0]]] },
  "ikinci kartından, açıldığı gün 500": { mayis: 600, adim: AB([karttan("04.11", 1, 500)]), bekle: [300, 300, 700, [600, 0, 600, [300]], [600, 500, 100, [0]]] },
  "iki fatura, ikinci kartından 500": { mayis: 600, adim: ABf([karttan("10.11", 1, 500)]), bekle: [300, 300, 700, [600, 0, 600, [300]], [600, 500, 100, [0]]] },
  "birinci kart TAM, ikinci kartından 500": { mayis: 600, adim: [...ayir(TAM[0], [["01.01", 300]]), karttan("10.11", 1, 500)], bekle: [300, 600, 700, [600, 0, 600, [300, 300]], [600, 500, 100, [0]]] },
  "kartsız borç 500, karttan 500": { mayis: 500, adim: [borc("01.11", 500, "01.12"), borc("03.11", 600, "01.06"), elleKart("04.11", 600, [["01.01", 300]]), karttan("10.11", 0, 500)], bekle: [500, 500, 600, [600, 500, 100, [0]]] },
  "ikinci kartından 500, sonra kart seçmeden 400": { mayis: 200, adim: AB([karttan("10.11", 1, 500), tahsilat("11.11", 400)]), bekle: [0, 0, 300, [600, 400, 200, [0]], [600, 500, 100, [0]]] },
  "ikinci kartından 500, stoktan iade 100": { mayis: 600, adim: AB([karttan("10.11", 1, 500), stokIade("11.11", 100)]), bekle: [300, 300, 600, [600, 0, 600, [300]], [500, 500, 0, [0]]] },
  "ikinci kartından 500, 300'ü şüpheli": { mayis: null, adim: AB([karttan("10.11", 1, 500), supheli("11.11", 300)]), bekle: [null, null, 700, [600, 0, 600, [300]], [600, 500, 100, [0]]] },
  "ikinci kartından 600 (tamamı)": { mayis: 600, adim: AB([karttan("10.11", 1, 600)]), bekle: [300, 300, 600, [600, 0, 600, [300]], [600, 600, 0, [0]]] },
  "tek borç 1.200, iki kart kısmen, ikinci kartından 800 (Fazlasını Avans Yaz)": { mayis: 400, adim: [borc("01.11", 1200, "01.05"), elleKart("02.11", 600, [["01.12", 300]]), elleKart("04.11", 600, [["01.01", 300]]), karttanAvans("10.11", 1, 800)], bekle: [100, 100, 400, [600, 200, 400, [100]], [600, 800, 0, [0]]] },
  // Kart seçmeden alınan paranın ardından (ya da ondan önce) bir kartın içinden, görünen Kalan'ını aşan para: artanı öbür kartın borcunu kapatır ve onun Alınan'ına yazılır.
  "iki fatura, 600, sonra birinci kartından 600 (borç biter)": { mayis: 0, adim: ABf([tahsilat("10.11", 600), karttan("11.11", 0, 600)]), bekle: [0, 0, 0, [600, 600, 0, [0]], [600, 600, 0, [0]]] },
  "iki fatura, birinci kartından 600, ertesi gün geriye tarihli 500": { mayis: 0, adim: ABf([karttan("11.11", 0, 600), elle("12.11", (p, o) => p.kayit(o.C, "in", 500, g("10.11")))]), bekle: [0, 0, 100, [600, 600, 0, [0]], [600, 500, 100, [0]]] },
  "stoktan iade 200, 400, sonra birinci kartından 600 (borç biter)": { mayis: 0, adim: AB([stokIade("10.11", 200), tahsilat("11.11", 400), karttan("12.11", 0, 600)]), bekle: [0, 0, 0, [600, 600, 0, [0]], [400, 400, 0, [0]]] },
  "kartlar 320 ve 760, iki stoktan iade, birinci kartından 280": { mayis: 0, adim: [borc("01.11", 320, "01.05"), elleKart("02.11", 320, [["01.12", 100]]), borc("03.11", 760, "01.06"), elleKart("04.11", 760, [["01.01", 140]]), stokIade("05.11", 240), tahsilat("06.11", 200), karttan("07.11", 0, 280), stokIade("08.11", 260)], bekle: [0, 0, 100, [320, 320, 0, [0]], [260, 160, 100, [0]]] },
  // Kartından para alınmış borç silinince para öbür karta geçer; o kart ve taksiti kesilmez.
  "ikinci kartından 400, ikinci borç silinir": { mayis: 200, adim: AB([karttan("10.11", 1, 400), borcSil("11.11", 1)]), bekle: [0, 0, 200, [600, 400, 200, [0]], [null, null, 0, null]] },
  "ikinci kart TAM, ondan 400, ikinci borç silinir": { mayis: 200, adim: [...ayir([["01.12", 300]], TAM[1]), karttan("10.11", 1, 400), borcSil("11.11", 1)], bekle: [0, 0, 200, [600, 400, 200, [0]], [null, null, 0, null]] },
  "ikinci kartından 600, ikinci borç silinir (borç biter)": { mayis: 0, adim: AB([karttan("10.11", 1, 600), borcSil("11.11", 1)]), bekle: [0, 0, 0, [600, 600, 0, [0]], [null, null, 0, null]] },
  "ikinci kartından 400, ikinci borç silinir, geri yüklenir": { mayis: 600, adim: AB([karttan("10.11", 1, 400), borcSil("11.11", 1), borcGeri("12.11", 1)]), bekle: [300, 300, 800, [600, 0, 600, [300]], [600, 400, 200, [0]]] },
  "ikinci kartından Ocak'ta 500": { mayis: 600, adim: AB([karttan("10.01", 1, 500)]), bekle: [300, 300, 700, [600, 0, 600, [300]], [600, 500, 100, [0]]] },
  // İş 2 (2.5.7'de düzelmiş): iade silinir, düzeltilir, iptal edilir — bölünmemiş kısımdan kesilen pay taksit yazılmaz.
  "M1 stoktan iade 700, silinir": { mayis: 900, adim: BIR(stokIade("10.11", 700), stokSil("11.11")), bekle: [300, 300, 900, [900, 0, 900, [300]]] },
  "M2 taksitsiz kart 480, stoktan iade 200, silinir": { mayis: 480, adim: [borc("01.11", 480, "28.03"), elleKart("02.11", 480, []), stokIade("10.11", 200), stokSil("11.11")], bekle: [0, 0, 480, [480, 0, 480, []]] },
  "M3 stoktan iade 700, 100'e düzeltilir": { mayis: 800, adim: BIR(stokIade("10.11", 700), stokDuzelt("11.11", 100)), bekle: [null, null, 800, [800, 0, 800, null]] },
  "M4 iade faturası 700, iptal": { mayis: 900, adim: [parcaliFatura("01.11", 900, "28.03"), elleKart("02.11", 900, [["01.12", 300]]), iade("10.11", 0, 700), iadeIptal("11.11")], bekle: [300, 300, 900, [900, 0, 900, [300]]] },
  "M5 stoktan iade 700, araya 100 tahsilat, silinir": { mayis: 800, adim: BIR(stokIade("10.11", 700), tahsilat("11.11", 100), stokSil("12.11")), bekle: [200, 200, 800, [900, 100, 800, [200]]] },
  "M6 iki kart kısmen, stoktan iade 700, silinir": { mayis: 900, adim: AB([stokIade("10.11", 700), stokSil("11.11")]), bekle: [600, 600, 1200, [600, 0, 600, [300]], [600, 0, 600, [300]]] },
  "M7 stoktan iade 700, silinir, geri yüklenir, silinir": { mayis: 900, adim: BIR(stokIade("10.11", 700), stokSil("11.11"), stokGeri("12.11"), stokSil("13.11")), bekle: [300, 300, 900, [900, 0, 900, [300]]] },
};

// S-258-66 = A — borçlar kartlardan ÖNCE girilmiş, kartlar taksitlere tam bölünmemiş: hangi kartın hangi borcun olduğu belli değilse hesap 2.5.7'deki gibidir; bütün borç kartlardaysa kartların Kalan
// toplamı bakiyedir, geçmiş taksit ve vade eksiksiz gecikir. Beklenenler ELLE (ilk satırda iki eş karttan hangisinin 500, hangisinin 0 göründüğü 2.5.7'nin gerçek kodundan); düzeltmeden önce Kalan toplamı 1.000 (borç 500) ve Gecikmiş 120 (borç 150) çıkıyordu.
const fatura = (gun, tutar, vade) => parcaliFatura(gun, tutar, vade);
const ONCE = {
  "600 ve 600 borç, kartlar hiç bölünmemiş, 700": { mayis: 0, adim: [borc("01.11", 600, "01.05"), borc("02.11", 600, "01.06"), elleKart("03.11", 600, []), elleKart("04.11", 600, []), tahsilat("10.11", 700)], bekle: [0, 0, 500, [600, 100, 500, []], [600, 600, 0, []]] },
  "fatura 380 bölünmemiş, borç 30 iki taksit, 30 alınır, 230 Alacak Yaz": { mayis: 150, adim: [fatura("01.11", 380, "10.01"), borc("02.11", 30, "10.03"), elleKart("03.11", 380, []), elleKart("04.11", 30, [["01.12", 10], ["08.12", 20]]), tahsilat("10.11", 30), alacakYaz("13.11", 230)], bekle: [150, 150, 150, [380, 0, 150, []], [30, 30, 0, [0, 0]]] },
  "faturalar 340 ve 180, birinci kart kısmen, 330": { mayis: 190, adim: [fatura("01.11", 340, "01.05"), fatura("02.11", 180, "10.03"), elleKart("03.11", 340, [["01.12", 80], ["05.01", 90]]), elleKart("04.11", 180, [["01.01", 180]]), tahsilat("10.11", 330)], bekle: [20, 20, 190, [340, 150, 190, [0, 20]], [180, 180, 0, [0]]] },
  "faturalar 450 ve 560, iki kart kısmen, 240 + 130 + 70": { mayis: 570, adim: [fatura("01.11", 450, "05.01"), fatura("02.11", 560, "28.04"), elleKart("03.11", 450, [["01.12", 40], ["05.12", 50]]), elleKart("04.11", 560, [["03.12", 80], ["01.03", 80]]), tahsilat("10.11", 240), tahsilat("15.11", 130), tahsilat("20.11", 70)], bekle: [90, 90, 570, [450, 360, 90, [0, 0]], [560, 80, 480, [0, 80]]] },
  "270 × 3, birinci kart bölünmemiş, 170, sonra üçüncü kartından 230": { mayis: 140, adim: [borc("01.11", 270, "01.06"), fatura("02.11", 270, "10.03"), borc("03.11", 270, "10.01"), elleKart("04.11", 270, []), elleKart("05.11", 270, [["12.12", 110]]), elleKart("06.11", 270, [["01.12", 20]]), tahsilat("10.11", 170), karttan("11.11", 2, 230)], bekle: [0, 0, 410, [270, 0, 270, []], [270, 130, 140, [0]], [270, 270, 0, [0]]] },
  "faturalar 580 ve 480 (kart hemen açılmış), ikinci kartından 70 + 270, 350, stoktan iade 160": { mayis: 210, adim: [fatura("01.11", 580, "28.01"), elleKart("02.11", 580, [["01.01", 520]]), fatura("03.11", 480, "10.01"), elleKart("04.11", 480, [["01.12", 120], ["28.12", 120]]), karttan("10.11", 1, 70), tahsilat("12.11", 350), karttan("20.11", 1, 270), stokIade("25.11", 160)], bekle: [null, 210, 210, [560, 350, 210, null], [340, 340, 0, null]] },
};
for (const hucre of Object.values(ONCE)) hucre.hepsiKartta = true;
Object.assign(H, ONCE);

describe("2.5.8 — iki kartı da kısmen bölünmüş müşteri (devirli = devirsiz)", { timeout: 300_000 }, () => {
  const r = {};
  before(async () => {
    const sonra = async ({ p, O }) => {
      const out = {};
      for (const [ad, o] of Object.entries(O)) out[ad] = await Promise.all(o.k.map(async id => {
        const { totals: t, items } = await p.ok("kart", p.api.get(p.w(`plans/${id}`)));
        return [Number(t.total), Number(t.paid), Number(t.remaining), items.map(item => Number(item.remaining))];
      }));
      return out;
    };
    for (const devirli of [false, true]) r[devirli] = await kos({ devirli, hucreler: H, okumalar: [OCAK, SUBAT, MAYIS], raporlu: false, sonra });
  });
  for (const devirli of [false, true]) for (const [ad, { mayis, hepsiKartta, bekle: [ocak, subat, bakiye, ...kartlar] }] of Object.entries(H)) it(`${ad} — ${devirli ? `${DEVIR_GUNU} günü devredilmiş` : "devredilmemiş"}`, () => {
    const { [OCAK]: o, [SUBAT]: s, [MAYIS]: m } = r[devirli];
    const olculen = (deger, beklenen) => (beklenen === null ? null : deger / 100);
    assert.deepEqual([olculen(o[ad].gecikmis, ocak), olculen(s[ad].gecikmis, subat), olculen(m[ad].gecikmis, mayis), m[ad].bakiye / 100], [ocak, subat, mayis, bakiye], "20.01, 20.02, 12.05 Gecikmiş Borç, bakiye");
    // null = o alan bu satırda denetlenmez (iptal edilmiş kartın Toplam'ı gibi)
    assert.deepEqual(r[devirli].ek[ad].map((kart, i) => kart.map((deger, j) => (kartlar[i][j] === null ? null : deger))), kartlar);
    if (hepsiKartta) assert.equal(r[devirli].ek[ad].reduce((toplam, [, , kalan]) => Math.round((toplam + kalan) * 100) / 100, 0), bakiye, "kartların Kalan toplamı = bakiye");
  });
});

// Kapama defteri (iade, iptal ve Düzenle'nin okuduğu kart payları) borcu kuyrukla aynı karta bağlar: kart önce kendi borcunu taşır, başka kartın bölünmemiş kısmını değil. Satırlar ve beklenenler ELLE.
describe("2.5.8 — kapama defterinde kısmen bölünmüş kartların payları", () => {
  const paylar = (...satirlar) => {
    let n = 0;
    const [lines, invoices, dueDates] = [[], [], new Map()];
    for (const [tur, id, tutar, ek, satis = ""] of satirlar) {
      const ortak = { id, date: `2026-11-0${(n += 1)}`, at: `2026-11-0${n}T09:00:00.000Z`, debit: tutar, credit: 0 };
      if (tur === "kart") lines.push({ ...ortak, origin: "plan", planId: id, kind: "plan", covers: true, coverTotal: ek, coverGross: tutar, coverSale: satis, debit: 0 });
      else if (tur === "stoktan satış") lines.push({ ...ortak, origin: "stock", sourceId: id, kind: "debt" });
      else if (tur === "fatura") {
        invoices.push({ id, kind: "sale", status: "issued", payable: tutar, dueDate: ek });
        lines.push({ ...ortak, origin: "invoice", sourceId: id, kind: "sale" });
      } else {
        dueDates.set(id, ek);
        lines.push({ ...ortak, origin: "account", kind: "debt" });
      }
    }
    const { invoices: faturalar, entries } = settleLedger({ lines, invoices, links: new Map(), dueDates, today: "2026-11-20" });
    return Object.fromEntries([...invoices.map(({ id }) => [id, faturalar.get(id).coveredBy]), ...[...dueDates.keys()].map(id => [id, entries.get(id).covered])]);
  };
  it("iki fatura, iki kart kısmen: her kart kendi faturasında", () => assert.deepEqual(paylar(["fatura", "A", 600, "2027-05-01"], ["kart", "KA", 600, 300], ["fatura", "B", 600, "2027-06-01"], ["kart", "KB", 600, 300]), { A: { KA: 300 }, B: { KB: 300 } }));
  it("birinci kartın bölünmemiş 300'ü ikinci kartın tutarıyla aynı: ikinci kart faturayı taşır", () => assert.deepEqual(paylar(["borç", "A", 600, "2027-05-01"], ["kart", "KA", 600, 300], ["fatura", "B", 500, "2027-06-01"], ["kart", "KB", 300, 300]), { B: { KB: 300 }, A: 300 }));
  it("kartsız borç kartın bölünmüş kısmıyla aynı tutarda: ölçü kartın tutarıdır (S110 = A)", () => assert.deepEqual(paylar(["borç", "C", 300, "2027-04-01"], ["borç", "D", 600, "2027-06-01"], ["kart", "KD", 600, 300]), { C: 0, D: 300 }));
  it("satıştan büyütülmüş kart: bölünmemiş 300'ün satışa sığmayan 200'ü A'da durur, ikinci kart A'yı almaz", () => assert.deepEqual(paylar(["stoktan satış", "S", 400], ["borç", "A", 200, "2027-05-01"], ["borç", "C", 100, "2027-08-01"], ["kart", "KS", 600, 300, "S"], ["fatura", "B", 500, "2027-06-01"], ["kart", "KB", 300, 300]), { B: { KB: 200 }, A: 0, C: 100 }));
});
