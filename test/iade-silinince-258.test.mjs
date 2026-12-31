// 2.5.8 (S-258-68 = A) — bir iade silinince, iptal edilince, düzeltilince ya da geri yüklenince ondan SONRA yazılmış iadeler taksitlere yeniden paylaştırılır: geri alınan iade hiç yazılmamış gibi olur.
// Silinmişken üzerine iade yazılmış kart ve borç geri yüklenince de öyle. Beklenen sayılar ELLE; her hücre ayrıca o işlemlerin hiç yapılmadığı ikiziyle karşılaştırılır (devirli ve devirsiz).
// DERS 59: silinen iadenin tutarını yalnız kendi kestiği taksitlere geri yazan kod ilk hücrede Gecikmiş 280, sonraki iadeyi BUGÜNKÜ deftere göre kesen kod "sonra 60 alınır" hücresinde 170 / 50, iadeyi arada
// alınan paradan önceki deftere göre kesen kod "arada 60 alınır" hücresinde 120 / 100, indirimi yerinde bırakan kod "arada indirim" hücresinde 85 / 80 yazar.
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
import { islemler, saat } from "./fixtures/para-254-ortak.mjs";
import { DEVIR_GUNU, MAYIS, OCAK, dagit, elle, g, iade, karttan, kos, parcaliFatura, tahsilat, taksitliFatura } from "./fixtures/ikiz-255-ortak.mjs";

const [KASIM, ARALIK] = ["2026-11-10", "2026-12-10"];
const geriAlinan = adim => Object.assign(adim, { cift: true });
const borc = (gun, tutar, vade = "") => elle(gun, async (p, o) => { (o.b ||= []).push((await p.kayit(o.C, "debt", tutar, g(gun), vade ? { dueDate: g(vade) } : {})).entryId); });
const kart = (gun, toplam, taksitler) => elle(gun, async (p, o) => {
  const id = (await p.ok("kart", p.api.post(p.w("plans"), { name: "Elle", registeredOn: g(gun), total: String(toplam), accountId: o.C, mode: "manual", coversBalance: true }))).id;
  o.k.push(id);
  for (const [vade, tutar] of taksitler) await p.ok("taksit", p.api.post(p.w(`plans/${id}/items`), { dueDate: g(vade), amount: String(tutar) }));
});
const stokGovde = (o, gun, tutar) => ({ kind: "in", reason: "return", qty: String(tutar / 10), unitPrice: "10", pay: "account", accountId: o.C, date: g(gun) });
const stoktan = (gun, tutar) => elle(gun, async (p, o) => {
  o.urun ||= (await p.ok("ürün", p.api.post(p.w("stock"), { name: `Mal ${o.ad}`, unit: "Adet", unitPrice: "10", openingQty: "1000", openingCash: false, openingDate: g("01.09") }))).id;
  (o.m ||= []).push((await p.ok("stoktan iade", p.api.post(p.w(`stock/${o.urun}/moves`), stokGovde(o, gun, tutar)))).moveId);
});
const stokSil = (gun, sira) => geriAlinan(elle(gun, (p, o) => p.ok("iade sil", p.api.del(p.w(`stock/${o.urun}/moves/${o.m[sira]}?cashForce=1&force=1`)))));
const stokDuzelt = (gun, sira, yazildigi, tutar) => elle(gun, (p, o) => p.ok("iade düzelt", p.api.put(p.w(`stock/${o.urun}/moves/${o.m[sira]}`), { ...stokGovde(o, yazildigi, tutar), force: true, cashForce: true })));
const iptal = (gun, sira) => geriAlinan(elle(gun, (p, o) => p.iptal(o.i[sira])));
const iadeDuzelt = (gun, sira, yazildigi, tutar, fatura = 0) => elle(gun, async (p, o) => {
  const f = o.f[fatura];
  await p.ok("iade faturası düzelt", p.api.post(p.w(`invoices/${o.i[sira]}/edit`), { kind: "sale_return", accountId: o.C, originalId: f.id, issueDate: g(yazildigi), lines: [{ name: "Hizmet", qty: tutar / 10, unitPrice: 10, discountRate: 0, vatRate: 0, originLineId: f.line }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true }));
});
const cop = (p, url = "") => p.w("x").replace("/api/workspace/x", `/api/admin/trash${url}`);
const geriYukle = (gun, kim) => geriAlinan(elle(gun, async (p, o) => {
  const satir = (await p.ok("Silinenler", p.api.get(cop(p)))).find(row => row.ref === kim(o) || row.id.endsWith(`:${kim(o)}`));
  await p.ok("geri yükle", p.api.post(cop(p, "/restore"), { id: satir.id, force: true, cashForce: true }));
}));
const borcSil = (gun, sira) => geriAlinan(elle(gun, (p, o) => p.ok("borç sil", p.api.del(p.w(`accounts/${o.C}/entries/${o.b[sira]}`)))));
const kartSil = (gun, sira) => geriAlinan(elle(gun, (p, o) => p.ok("kart sil", p.api.del(p.w(`plans/${o.k[sira]}?cashForce=1&force=1`)))));
const kartDurum = (gun, sira, status) => elle(gun, (p, o) => p.ok(`kart ${status}`, p.api.put(p.w(`plans/${o.k[sira]}`), { status })));
const indirim = (gun, sira, tutar) => elle(gun, (p, o) => p.ok("indirim", p.api.post(p.w(`plans/${o.k[sira]}/discount`), { amount: String(tutar), spread: "equal" })));

const UC = [["03.11", 230], ["01.12", 230], ["07.01", 250]];
const IS = [borc("01.09", 710), kart("02.09", 710, UC)];
const ISF = [parcaliFatura("01.09", 710), kart("02.09", 710, UC)];
const altmis = tahsilat("15.09", 60);
const KART = [parcaliFatura("01.09", 900), kart("02.09", 900, [["05.10", 300], ["05.12", 300], ["05.02", 300]]), tahsilat("10.09", 300)];
const IKI = [borc("03.09", 510), borc("03.09", 340), kart("04.09", 850, [["10.11", 280], ["16.12", 280], ["03.01", 290]])];
// Biri önce, öbürü sonra vadeli iki iş; ikincinin kartından 250 alınmış.
// Düzeltilen iadeden sonra başka iade yok; arada para alınmış ya da indirim yapılmış.
const AB = [parcaliFatura("01.09", 600), kart("02.09", 600, [["05.11", 300], ["05.01", 300]]), parcaliFatura("03.09", 500), kart("04.09", 500, [["05.10", 250], ["01.12", 250]])];
const TEK = AB.slice(0, 2);
const CIFT = [parcaliFatura("01.09", 600), kart("02.09", 600, [["10.10", 200], ["10.11", 200], ["10.12", 200]]), parcaliFatura("05.09", 500), kart("06.09", 500, [["20.11", 250], ["20.12", 250]]), karttan("10.09", 1, 250)];

// bekle: [[10.11, 10.12, 20.01 Gecikmiş], bakiye], sonra her kart [Toplam, Kalan, taksitlerin kalanı]. ikiz: geri alınan işlemlerin yapılmadığı dizi (verilmezse işaretli adımlar çıkarılır).
const H = {
  // Kararın örneği: 9 Eylül'de yanlış 160, 11 Eylül'de doğru 180; yanlışı silinir, 60 alınır → 10 Aralık Gecikmiş 220.
  "stoktan iade silinir, sonra 60 alınır": { adim: [...IS, geriAlinan(stoktan("09.09", 160)), stoktan("11.09", 180), stokSil("12.09", 0), altmis], bekle: [[120, 220, 470], 470, [530, 470, [120, 100, 250]]] },
  "60 alındıktan sonra silinir": { adim: [...IS, geriAlinan(stoktan("09.09", 160)), stoktan("11.09", 180), altmis, stokSil("16.09", 0)], bekle: [[120, 220, 470], 470, [530, 470, [120, 100, 250]]] },
  "arada 60 alınır": { adim: [...IS, geriAlinan(stoktan("09.09", 160)), tahsilat("10.09", 60), stoktan("11.09", 180), stokSil("12.09", 0)], bekle: [[170, 220, 470], 470, [530, 470, [170, 50, 250]]] },
  "iade faturası iptal edilir": { adim: [...ISF, geriAlinan(iade("09.09", 0, 160)), iade("11.09", 0, 180), iptal("12.09", 0), altmis], bekle: [[0, 220, 470], 470, [530, 470, [0, 220, 250]]] },
  "stoktan iade silinir, sonraki iade faturası": { adim: [...ISF, geriAlinan(stoktan("09.09", 160)), iade("11.09", 0, 180), stokSil("12.09", 0), altmis], bekle: [[0, 220, 470], 470, [530, 470, [0, 220, 250]]] },
  "iade faturası iptal, sonraki stoktan iade": { adim: [...ISF, geriAlinan(iade("09.09", 0, 160)), stoktan("11.09", 180), iptal("12.09", 0), altmis], bekle: [[120, 220, 470], 470, [530, 470, [120, 100, 250]]] },
  "üç iade, ortadaki silinir": { adim: [...IS, stoktan("08.09", 40), geriAlinan(stoktan("09.09", 160)), stoktan("11.09", 180), stokSil("12.09", 1), altmis], bekle: [[120, 180, 430], 430, [490, 430, [120, 60, 250]]] },
  // Düzeltilen iade baştan doğru yazılmış gibidir.
  "stoktan iade 160 → 40": { adim: [...IS, stoktan("09.09", 160), stoktan("11.09", 180), stokDuzelt("12.09", 0, "09.09", 40), altmis], ikiz: [...IS, stoktan("09.09", 40), stoktan("11.09", 180), altmis], bekle: [[120, 180, 430], 430, [490, 430, [120, 60, 250]]] },
  "iade faturası 160 → 40": { adim: [...ISF, iade("09.09", 0, 160), iade("11.09", 0, 180), iadeDuzelt("12.09", 0, "09.09", 40), altmis], ikiz: [...ISF, iade("09.09", 0, 40), iade("11.09", 0, 180), altmis], bekle: [[0, 180, 430], 430, [490, 430, [0, 180, 250]]] },
  // Karttan alınmış 400, iade büyütülünce kartın yeni tutarına (370) sığmaz: kart alınanın altına inmez, fazlası (30) müşterinin avansıdır.
  "karttan 400 alındıktan sonra stoktan iade 40 → 160": { adim: [...IS, stoktan("09.09", 40), stoktan("11.09", 180), karttan("15.09", 0, 400), stokDuzelt("16.09", 0, "09.09", 160)], ikizsiz: true, bekle: [[0, 0, 0], -30, [400, 0, [0, 0, 0]]] },
  "karttan 400 alındıktan sonra iade faturası 40 → 160": { adim: [...ISF, iade("09.09", 0, 40), iade("11.09", 0, 180), karttan("15.09", 0, 400), iadeDuzelt("16.09", 0, "09.09", 160)], ikizsiz: true, bekle: [[0, 0, 0], -30, [400, 0, [0, 0, 0]]] },
  "400 alındıktan sonra stoktan iade 40 → 160": { adim: [...IS, stoktan("09.09", 40), stoktan("11.09", 180), tahsilat("15.09", 400), stokDuzelt("16.09", 0, "09.09", 160)], ikiz: [...IS, stoktan("09.09", 160), stoktan("11.09", 180), tahsilat("15.09", 400)], bekle: [[0, 0, 0], -30, [370, 0, [0, 0, 0]]] },
  "stoktan iade silinir, geri yüklenir": { adim: [...IS, stoktan("09.09", 160), stoktan("11.09", 180), stokSil("12.09", 0), geriYukle("13.09", o => o.m[0]), altmis], bekle: [[100, 120, 310], 310, [370, 310, [100, 20, 190]]] },
  // İkinci işin iadesi büyütülünce kartı biter (100, alınmış); serbest kalan 150 vadesi önce gelen taksite geçer. Küçültülünce geri döner. (Vadesi o gün olan taksit gecikmiş sayılmaz.)
  "ödenmiş karttan iade 100 → 400": { adim: [...CIFT, iade("15.09", 1, 100), iadeDuzelt("16.09", 0, "15.09", 400, 1)], ikiz: [...CIFT, iade("15.09", 1, 400)], bekle: [[50, 250, 450], 450, [600, 450, [50, 200, 200]], [100, 0, [0]]] },
  "ödenmiş karttan iade 400 → 100": { adim: [...CIFT, iade("15.09", 1, 400), iadeDuzelt("16.09", 0, "15.09", 100, 1)], ikiz: [...CIFT, iade("15.09", 1, 100)], bekle: [[200, 400, 750], 750, [600, 600, [200, 200, 200]], [400, 150, [0, 150]]] },
  // Düzeltilen iade, sonrasında başka iade yazılmamışsa da yazıldığı andaki deftere göre yeniden kesilir: arada alınan 230, 5 Kasım taksitine geçer.
  "iade faturası 300 → 400, arada 230 alınır": { adim: [...AB, iade("08.09", 1, 300), tahsilat("09.09", 230), iadeDuzelt("10.09", 0, "08.09", 400, 1)], ikiz: [...AB, iade("08.09", 1, 400), tahsilat("09.09", 230)], bekle: [[70, 170, 470], 470, [600, 370, [70, 300]], [100, 100, [100]]] },
  "iade faturası 400 → 300, arada 230 alınır": { adim: [...AB, iade("08.09", 1, 400), tahsilat("09.09", 230), iadeDuzelt("10.09", 0, "08.09", 300, 1)], ikiz: [...AB, iade("08.09", 1, 300), tahsilat("09.09", 230)], bekle: [[70, 270, 570], 570, [600, 370, [70, 300]], [200, 200, [200]]] },
  "stoktan iade 300 → 400, arada 230 alınır": { adim: [...AB, stoktan("08.09", 300), tahsilat("09.09", 230), stokDuzelt("10.09", 0, "08.09", 400)], ikiz: [...AB, stoktan("08.09", 400), tahsilat("09.09", 230)], bekle: [[170, 170, 470], 470, [600, 470, [170, 300]], [100, 0, [0]]] },
  // Kapatılmış kartta kalan hemen istenir; yeniden açılınca taksitler hiç yazılmamış iadedeki gibidir.
  "kart kapatılır, iade silinir": { adim: [...IS, geriAlinan(stoktan("09.09", 160)), kartDurum("10.09", 0, "closed"), stoktan("11.09", 180), stokSil("12.09", 0)], bekle: [[530, 530, 530], 530, [530, 530, [180, 100, 250]]] },
  "kart kapatılır, iade silinir, kart açılır": { adim: [...IS, geriAlinan(stoktan("09.09", 160)), stoktan("11.09", 180), kartDurum("12.09", 0, "closed"), stokSil("13.09", 0), kartDurum("14.09", 0, "active")], bekle: [[180, 280, 530], 530, [530, 530, [180, 100, 250]]] },
  // Faturanın KENDİ taksit kartı.
  "taksitli fatura, iade faturası iptal edilir": { adim: [taksitliFatura("01.09", 690, 3, "03.11"), geriAlinan(iade("09.09", 0, 160)), iade("11.09", 0, 180), iptal("12.09", 0), altmis], bekle: [[0, 220, 450], 450, [510, 450, [0, 220, 230]]] },
  // Sonradan yapılmış indirim de yeni taksitlere göre dağılır.
  "arada indirim": { adim: [...IS, geriAlinan(stoktan("09.09", 160)), stoktan("11.09", 180), indirim("12.09", 0, 90), stokSil("13.09", 0), altmis], bekle: [[90, 160, 380], 380, [530, 380, [90, 70, 220]]] },
  "arada indirim, sonra iade yok: iade faturası iptal edilir": { adim: [...TEK, iade("07.09", 0, 100), geriAlinan(iade("08.09", 0, 250)), indirim("09.09", 0, 30), iptal("10.09", 1)], bekle: [[185, 185, 470], 470, [500, 470, [185, 285]]] },
  "arada indirim, sonra iade yok: stoktan iade silinir": { adim: [...TEK, stoktan("07.09", 100), geriAlinan(stoktan("08.09", 250)), indirim("09.09", 0, 30), stokSil("10.09", 1)], bekle: [[185, 185, 470], 470, [500, 470, [185, 285]]] },
  "arada indirim, sonra iade yok: iade faturası 250 → 100": { adim: [...TEK, iade("07.09", 0, 250), indirim("09.09", 0, 30), iadeDuzelt("10.09", 0, "07.09", 100)], ikiz: [...TEK, iade("07.09", 0, 100), indirim("09.09", 0, 30)], bekle: [[185, 185, 470], 470, [500, 470, [185, 285]]] },
  // Kullanıcının elle yeniden böldüğü karta dokunulmaz: silinen iade yalnız kendi kestiği taksitleri geri verir.
  "kart arada yeniden dağıtılır": { adim: [...IS, stoktan("09.09", 160), stoktan("11.09", 180), dagit("12.09", 0, 2, "01.12"), stokSil("13.09", 0)], ikizsiz: true, bekle: [[70, 345, 530], 530, [530, 530, [70, 185, 90, 185]]] },
  // Silinmişken üzerine iade yazılmış kart ve borç.
  "silinen kart, arada iade faturası": { adim: [...KART, kartSil("12.09", 0), iade("15.09", 0, 200), geriYukle("20.09", o => o.k[0])], bekle: [[0, 100, 100], 400, [700, 400, [0, 100, 300]]] },
  "silinen kart, arada stoktan iade": { adim: [...KART, kartSil("12.09", 0), stoktan("15.09", 200), geriYukle("20.09", o => o.k[0])], bekle: [[0, 200, 200], 400, [700, 400, [0, 200, 200]]] },
  // Karttaki iki borç da silinince kart kapanır; önce hangisi dönerse dönsün açılır (kapalı kalan kartın bütün kalanı kapandığı günün ertesinde gecikmiş görünürdü).
  "iki borç silinir, önce ilki döner": { adim: [...IKI, borcSil("08.09", 0), borcSil("09.09", 1), geriYukle("11.09", o => o.b[0])], ikizsiz: true, bekle: [[0, 280, 510], 510, [510, 510, [280, 230]]] },
  // Borç silinmişken önceki iade silinir: 130'luk iade borçsuz (500'lük) karta göre yeniden kesilmişti (240 / 240); borç dönünce hiç silinmemiş gibi kesilir.
  "borç silinmişken önceki stoktan iade silinir, borç döner": { adim: [borc("01.09", 500, "10.01"), borc("02.09", 110, "10.02"), kart("03.09", 610, [["03.11", 300], ["01.12", 310]]), geriAlinan(stoktan("09.09", 230)), stoktan("10.09", 130), borcSil("11.09", 1), stokSil("12.09", 0), geriYukle("13.09", o => o.b[1])], bekle: [[170, 480, 480], 480, [480, 480, [170, 310]]] },
  // Borcun kendi kartı yokken de: 590 yerindeyken iade kartı küçültmez, vadesi önce gelen taksitten sayılır (Tutar 540, Kalan 480).
  "kartsız borç silinir, arada stoktan iade, borç döner": { adim: [borc("04.09", 590, "26.02"), borc("06.09", 540), kart("06.09", 540, [["21.11", 540]]), borcSil("07.09", 0), stoktan("08.09", 60), geriYukle("09.09", o => o.b[0])], bekle: [[0, 480, 480], 1070, [540, 480, [480]]] },
  "iki borç silinir, arada iade ve para, ikisi de döner": { adim: [...IKI, parcaliFatura("05.09", 310), kart("07.09", 310, [["04.10", 150], ["02.11", 160]]), borcSil("08.09", 0), borcSil("09.09", 1), stoktan("11.09", 130), geriYukle("12.09", o => o.b[1]), borcSil("13.09", 1), tahsilat("15.09", 160), geriYukle("17.09", o => o.b[0]), geriYukle("18.09", o => o.b[1]), stoktan("19.09", 110)], bekle: [[0, 190, 760], 760, [760, 760, [190, 280, 290]], [160, 0, [0, 0]]] },
};
const OKUMALAR = [KASIM, ARALIK, OCAK, MAYIS];
const sayi = r => [r.gecikmis, r.bakiye, ...r.kartlar.map(k => `${k.toplam}/${k.kalan}/${k.satirlar.join(" ")}`)];

describe("2.5.8 — silinen, iptal edilen, düzeltilen iade taksit kartında hiç yazılmamış gibi (devirli = devirsiz)", { timeout: 300_000 }, () => {
  const r = {};
  before(async () => {
    const hucreler = {};
    for (const [ad, { adim, ikiz, ikizsiz }] of Object.entries(H)) Object.assign(hucreler, { [ad]: { adim } }, ikizsiz ? {} : { [`${ad} — ikiz`]: { adim: ikiz || adim.filter(x => !x.cift) } });
    for (const devirli of [false, true]) r[devirli] = await kos({ devirli, hucreler, okumalar: OKUMALAR, raporlu: false });
  });
  for (const devirli of [false, true]) for (const [ad, { ikizsiz, bekle: [gecikmis, bakiye, ...kartlar] }] of Object.entries(H)) it(`${ad} — ${devirli ? `${DEVIR_GUNU} günü devredilmiş` : "devredilmemiş"}`, () => {
    const okunan = OKUMALAR.map(gun => r[devirli][gun][ad]);
    const kartOkunan = okunan.at(-1).kartlar.map(k => [k.toplam / 100, k.kalan / 100, k.satirlar.map(satir => Number(satir.split("→")[1]) / 100)]);
    assert.deepEqual({ gecikmis: okunan.slice(0, 3).map(o => o.gecikmis / 100), bakiye: okunan.at(-1).bakiye / 100, kartlar: kartOkunan }, { gecikmis, bakiye, kartlar });
    if (!ikizsiz) for (const gun of OKUMALAR) assert.deepEqual(sayi(r[devirli][gun][ad]), sayi(r[devirli][gun][`${ad} — ikiz`]), `ikizi, ${gun}`);
  });
});

it("Değişiklik Geçmişi ara adımları değil sonucu yazar: kart başına bir 'yeniden paylaştırıldı' satırı, iade başına bir kesim", async () => {
  const s = saat("2026-09-01");
  const side = await boot({ now: s.now });
  try {
    const p = islemler(side.api, "");
    const o = { ad: "Geçmiş", C: await p.cari("Geçmiş"), k: [], f: [], i: [] };
    const yap = async adimlar => {
      for (const [gun, is] of adimlar) {
        s.gun(gun);
        await is(p, o);
      }
    };
    await yap([...IS, stoktan("09.09", 160), stoktan("11.09", 180), stoktan("12.09", 40)]);
    const { store } = side.server.app.context;
    const { n } = store.get("SELECT MAX(rowid) AS n FROM audit_events");
    await yap([stokSil("13.09", 0)]);
    const satir = store.all("SELECT type, payload_json AS j FROM audit_events WHERE rowid > ? ORDER BY rowid", n).map(({ type, j }) => [type, JSON.parse(j)]);
    assert.deepEqual(satir.map(([type]) => type), ["plan.grown", "stock.return.cuts", "stock.return.cuts", "stock.return.cuts", "plan.recut", "stock.move.deleted"]);
    assert.deepEqual([satir[0][1].from, satir[0][1].to, satir[4][1].from, satir[4][1].to, satir[4][1].reason], [330, 490, 490, 490, "Stok iadesi silindi"]);
    assert.deepEqual([satir[1][1].undone, Object.values(satir[2][1].cuts), Object.values(satir[3][1].cuts)], [true, [180], [40]]);
  } finally {
    await side.server.close();
  }
});
