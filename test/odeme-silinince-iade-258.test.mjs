// 2.5.8 (S-258-77 = A) — yanlış girilen ödeme (tahsilat, Alacak Yaz, karttan tahsilat, çek), mahsup, borç ya da fatura geri alınınca ondan SONRA yazılmış mal iadeleri taksitlere yeniden paylaştırılır: geri
// alınan kayıt hiç yazılmamış gibi olur (silinen iadeyle aynı kural, S-258-68 = A). Beklenen sayılar ELLE; her hücre ayrıca o kaydın hiç yazılmadığı ikiziyle karşılaştırılır (devirli ve devirsiz).
// Karttaki borcun kendisi silinince, azalınca ya da taşınınca da iade önce geri alınır, kart borcun payı kadar küçülür, iade yeniden kesilir: önce iade sonra silme = önce silme sonra iade.
// DERS 59: önceki kod ilk hücrede taksitleri 230 · 130 · 250, 10 Kasım Gecikmiş'i 230 yazar; iadeyi BUGÜNKÜ deftere göre kesen kod "arada 60 alınır" hücresinde 70 yerine 130 / 170, çeki geri yüklenirken
// satırı o ana yazan kod "silinen çek geri yüklenir" hücresinde 1 Aralık yerine 3 Kasım taksitini keser.
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
import { islemler, saat } from "./fixtures/para-254-ortak.mjs";
import { DEVIR_GUNU, MAYIS, OCAK, alis, cek, dagit, elle, g, iade, karsiliksiz, kos, parcaliFatura, tahsilat } from "./fixtures/ikiz-255-ortak.mjs";

const geriAlinan = adim => Object.assign(adim, { cift: true });
/** Kimliği saklanan cari hareketi (o.t). */
const kayit = (gun, kind, tutar) => elle(gun, async (p, o) => { (o.t ||= []).push((await p.kayit(o.C, kind, tutar, g(gun))).entryId); });
const borc = (gun, tutar) => kayit(gun, "debt", tutar);
const kart = (gun, toplam, taksitler) => elle(gun, async (p, o) => {
  const { id } = await p.ok("kart", p.api.post(p.w("plans"), { name: "Elle", registeredOn: g(gun), total: String(toplam), accountId: o.C, mode: "manual", coversBalance: true }));
  o.k.push(id);
  for (const [vade, tutar] of taksitler) await p.ok("taksit", p.api.post(p.w(`plans/${id}/items`), { dueDate: g(vade), amount: String(tutar) }));
});
const stok = (gun, tutar, hareket) => elle(gun, async (p, o) => {
  o.urun ||= (await p.ok("ürün", p.api.post(p.w("stock"), { name: `Mal ${o.ad}`, unit: "Adet", unitPrice: "10", openingQty: "1000", openingCash: false, openingDate: g(gun) }))).id;
  const { moves } = await p.ok("stok hareketi", p.api.post(p.w(`stock/${o.urun}/moves`), { ...hareket, qty: String(tutar / 10), unitPrice: "10", pay: "account", accountId: o.C, date: g(gun) }));
  (o.m ||= []).push(moves.find(move => !o.m?.includes(move.id) && move.pay === "account").id);
});
const stoktan = (gun, tutar) => stok(gun, tutar, { kind: "in", reason: "return" });
const stokSatis = (gun, tutar) => stok(gun, tutar, { kind: "out" });
const hareket = (p, o) => p.w(`stock/${o.urun}/moves/${o.m[0]}`);
const stokSil = gun => geriAlinan(elle(gun, (p, o) => p.ok("stok hareketi sil", p.api.del(hareket(p, o)))));
const stokDuzelt = (gun, yazildigi, tutar) => elle(gun, (p, o) => p.ok("stok hareketi düzelt", p.api.put(hareket(p, o), { kind: "out", qty: String(tutar / 10), unitPrice: "10", pay: "account", accountId: o.C, date: g(yazildigi) })));
const satir = (p, o, url = "") => p.w(`accounts/${o.C}/entries/${o.t.at(-1)}${url}`);
const sil = gun => geriAlinan(elle(gun, (p, o) => p.ok("hareket sil", p.api.del(satir(p, o, "?cashForce=1")))));
const duzelt = (gun, tutar, ek = {}) => elle(gun, (p, o) => p.ok("hareket düzelt", p.api.put(satir(p, o), { amount: String(tutar), cashForce: true, similarOk: true, ...ek })));
const tasi = (gun, tutar) => geriAlinan(elle(gun, async (p, o) => p.ok("başka müşteriye taşı", p.api.put(satir(p, o), { amount: String(tutar), accountId: await p.cari(`Başkası ${o.ad}`), cashForce: true, similarOk: true }))));
const karttan = (gun, tutar) => elle(gun, async (p, o) => { (o.t ||= []).push((await p.karttan(o.C, tutar, g(gun), o.k[0])).entryId); });
const kartSatiri = (p, o) => p.w(`plans/${o.k[0]}/entries/${o.t.at(-1)}?cashForce=1`);
const karttanSil = gun => geriAlinan(elle(gun, (p, o) => p.ok("karttan tahsilat sil", p.api.del(kartSatiri(p, o)))));
const karttanDuzelt = (gun, yazildigi, tutar) => elle(gun, (p, o) => p.ok("karttan tahsilat düzelt", p.api.put(kartSatiri(p, o), { amount: String(tutar), date: g(yazildigi), method: "cash", cashForce: true })));
const cekSil = gun => geriAlinan(elle(gun, (p, o) => p.ok("çek sil", p.api.del(p.w(`cheques/${o.c[0]}?cashForce=1`)))));
const cekDuzelt = (gun, tutar) => elle(gun, (p, o) => p.ok("çek düzelt", p.api.put(p.w(`cheques/${o.c[0]}`), { amount: String(tutar) })));
const cekGeriAl = gun => geriAlinan(elle(gun, (p, o) => p.ok("karşılıksızı geri al", p.api.post(p.w(`cheques/${o.c[0]}/undo`), { cashForce: true, negativeOk: true }))));
const mahsup = (gun, tutar) => geriAlinan(elle(gun, async (p, o) => { await p.mahsup(o.f[0].id, "invoice", o.f[2].id, tutar, g(gun)); }));
const mahsupKaldir = gun => geriAlinan(elle(gun, async (p, o) => {
  const { offsets } = await p.ok("mahsuplar", p.api.get(p.w(`invoices/${o.f[0].id}/offsets`)));
  await p.ok("mahsubu kaldır", p.api.del(p.w(`invoices/${o.f[0].id}/offsets/${offsets[0].id}`)));
}));
const iptal = gun => geriAlinan(elle(gun, (p, o) => p.iptal(o.f.at(-1).id)));
// Karttaki iki borçtan (ya da faturadan) ilki.
const ilkBorc = (p, o) => p.w(`accounts/${o.C}/entries/${o.t[0]}`);
const ilkiniSil = gun => elle(gun, (p, o) => p.ok("borç sil", p.api.del(ilkBorc(p, o))));
const ilkiniDuzelt = (gun, tutar) => elle(gun, (p, o) => p.ok("borç düzelt", p.api.put(ilkBorc(p, o), { amount: String(tutar), similarOk: true })));
const ilkiniTasi = gun => elle(gun, async (p, o) => p.ok("borcu başka müşteriye taşı", p.api.put(ilkBorc(p, o), { amount: "300", accountId: await p.cari(`Başkası ${o.ad}`), similarOk: true })));
const ilkFaturayiIptal = gun => elle(gun, (p, o) => p.iptal(o.f[0].id));
const ilkFaturayiDuzelt = (gun, tutar) => elle(gun, (p, o) => p.ok("fatura düzelt", p.api.post(p.w(`invoices/${o.f[0].id}/edit`), { kind: "sale", accountId: o.C, issueDate: g("01.09"), lines: [{ name: "Hizmet", qty: tutar / 10, unitPrice: 10, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true })));
const cop = (p, url = "") => p.w("x").replace("/api/workspace/x", `/api/admin/trash${url}`);
const geriYukle = (gun, kim) => geriAlinan(elle(gun, async (p, o) => {
  const { id } = (await p.ok("Silinenler", p.api.get(cop(p)))).find(row => row.ref === kim(o) || row.id.endsWith(`:${kim(o)}`));
  await p.ok("geri yükle", p.api.post(cop(p, "/restore"), { id, force: true, cashForce: true }));
}));

const UC = [["03.11", 230], ["01.12", 230], ["07.01", 250]];
const IS = [borc("01.09", 710), kart("02.09", 710, UC)];
const ISF = [parcaliFatura("01.09", 710), kart("02.09", 710, UC)];
const YANLIS = geriAlinan(kayit("05.09", "in", 230));
const IADE = stoktan("09.09", 100);
// Yanlış ödeme hiç girilmemiş olsaydı: 100'lük iade ilk taksitten düşer. Yerinde dursaydı ilk taksiti kapatır, iade 1 Aralık taksitinden düşer.
const HIC = [[130, 360, 610], 610, [610, 610, [130, 230, 250]]];
const DURUYOR = [[0, 130, 380], 380, [610, 380, [0, 130, 250]]];
const OTUZ = [[100, 330, 580], 580, [610, 580, [100, 230, 250]]];
// İki borcu (300 + 600) birden taşıyan kart.
const BOL = [["03.11", 300], ["01.12", 300], ["07.01", 300]];
const IKI = [borc("01.09", 300), borc("02.09", 600), kart("03.09", 900, BOL)];
const IKIF = [parcaliFatura("01.09", 300), parcaliFatura("02.09", 600), kart("03.09", 900, BOL)];
// Birinci borç 120 kalır, 100'lük faturasız iade karttan 20 + 80 düşer (S162 / S166 = B; 2.5.7'nin sırayla yapılan işlemdeki sonucu).
const YUZYIRMI = [[100, 320, 620], 620, [620, 620, [100, 220, 300]]];

// bekle: [[10.11, 10.12, 20.01 Gecikmiş], bakiye], sonra her kart [Toplam, Kalan, taksitlerin kalanı]. ikiz: geri alınan kaydın hiç yazılmadığı dizi (verilmezse işaretli adımlar çıkarılır).
const H = {
  "yanlış tahsilat silinir": { adim: [...IS, YANLIS, IADE, sil("12.09")], bekle: HIC },
  "yanlış tahsilat aynı gün silinir": { adim: [...IS, geriAlinan(kayit("09.09", "in", 230)), IADE, sil("09.09")], bekle: HIC },
  "yanlış tahsilat 230 → 30": { adim: [...IS, YANLIS, IADE, duzelt("12.09", 30)], ikiz: [...IS, kayit("05.09", "in", 30), IADE], bekle: OTUZ },
  "yanlış tahsilat asıl sahibine taşınır": { adim: [...IS, YANLIS, IADE, tasi("12.09", 230)], bekle: HIC },
  "yanlış Alacak Yaz silinir": { adim: [...IS, geriAlinan(kayit("05.09", "credit", 230)), IADE, sil("12.09")], bekle: HIC },
  "karttan alınan yanlış tahsilat silinir": { adim: [...IS, geriAlinan(karttan("05.09", 230)), IADE, karttanSil("12.09")], bekle: HIC },
  "karttan alınan tahsilat 230 → 30": { adim: [...IS, karttan("05.09", 230), IADE, karttanDuzelt("12.09", "05.09", 30)], ikiz: [...IS, karttan("05.09", 30), IADE], bekle: OTUZ },
  "yanlış çek silinir": { adim: [...IS, geriAlinan(cek("05.09", 230, "05.10")), IADE, cekSil("12.09")], bekle: HIC },
  "çek 230 → 30": { adim: [...IS, cek("05.09", 230, "05.10"), IADE, cekDuzelt("12.09", 30)], ikiz: [...IS, cek("05.09", 30, "05.10"), IADE], bekle: OTUZ },
  "karşılıksız yazılan çek geri alınır": { adim: [...IS, cek("05.09", 230, "06.09"), geriAlinan(karsiliksiz("07.09", 0)), IADE, cekGeriAl("12.09")], bekle: DURUYOR },
  // Mahsup yerindeyken alış karttan düşer, iade vadesi önce gelen 300'lük açık faturadan. Mahsup kalkınca alış o faturaya (70 kalır), iadenin 70'i ona, 30'u ilk taksite gider.
  "Mahsup Et kaldırılır": { adim: [...ISF, parcaliFatura("03.09", 300), alis("04.09", 230), mahsup("05.09", 230), IADE, mahsupKaldir("12.09")], bekle: [[200, 430, 680], 680, [680, 680, [200, 230, 250]]] },
  // Yanlış borç ve yanlış açık fatura yerindeyken iade onlardan düşer, kart küçülmez.
  "yanlış Borç Yaz silinir": { adim: [...IS, geriAlinan(borc("03.09", 300)), IADE, sil("12.09")], bekle: HIC },
  "yanlış açık fatura iptal edilir": { adim: [...IS, geriAlinan(parcaliFatura("03.09", 300)), IADE, iptal("12.09")], bekle: HIC },
  "yanlış veresiye stok satışı silinir": { adim: [...IS, geriAlinan(stokSatis("03.09", 300)), IADE, stokSil("12.09")], bekle: HIC },
  // 40'lık satış iadenin 40'ını karşılar; 60'ı ilk taksitten düşer.
  "veresiye stok satışı 300 → 40": { adim: [...IS, stokSatis("03.09", 300), IADE, stokDuzelt("12.09", "03.09", 40)], ikiz: [...IS, stokSatis("03.09", 40), IADE], bekle: [[170, 400, 650], 650, [650, 650, [170, 230, 250]]] },
  "silinen veresiye stok satışı geri yüklenir": { adim: [...IS, stokSatis("03.09", 300), IADE, stokSil("12.09"), geriYukle("13.09", o => o.m[0])], bekle: [[430, 660, 910], 910, [710, 710, [230, 230, 250]]] },
  // Arada yazılanlar yerinde kalır.
  "arada 60 alınır": { adim: [...IS, YANLIS, IADE, tahsilat("10.09", 60), sil("12.09")], bekle: [[70, 300, 550], 550, [610, 550, [70, 230, 250]]] },
  "iki iadenin arasındaki yanlış tahsilat": { adim: [...IS, stoktan("04.09", 20), YANLIS, IADE, sil("12.09")], bekle: [[110, 340, 590], 590, [590, 590, [110, 230, 250]]] },
  "fatura üzerinden iade": { adim: [...ISF, YANLIS, iade("09.09", 0, 100), sil("12.09")], bekle: HIC },
  // İki işin kartı: yanlış ödeme ikinci işin 5 Ekim taksitini kapatmıştı; iade öbür işin kartından düşmüştü.
  "iki kartlı müşteride yanlış tahsilat": {
    adim: [parcaliFatura("01.09", 600), kart("02.09", 600, [["05.11", 300], ["05.01", 300]]), parcaliFatura("03.09", 500), kart("04.09", 500, [["05.10", 250], ["01.12", 250]]), geriAlinan(kayit("05.09", "in", 250)), IADE, sil("12.09")],
    bekle: [[450, 700, 1000], 1000, [600, 600, [300, 300]], [400, 400, [150, 250]]],
  },
  // Silinip geri yüklenen ödeme hiç silinmemiş gibidir.
  "silinen tahsilat geri yüklenir": { adim: [...IS, kayit("05.09", "in", 230), IADE, sil("12.09"), geriYukle("13.09", o => o.t[1])], bekle: DURUYOR },
  "silinen karttan tahsilat geri yüklenir": { adim: [...IS, karttan("05.09", 230), IADE, karttanSil("12.09"), geriYukle("13.09", o => o.t[1])], bekle: DURUYOR },
  "silinen çek geri yüklenir": { adim: [...IS, cek("05.09", 230, "05.10"), IADE, cekSil("12.09"), geriYukle("13.09", o => o.c[0])], bekle: DURUYOR },
  "silinen borç geri yüklenir": { adim: [...IS, borc("03.09", 300), IADE, sil("12.09"), geriYukle("13.09", o => o.t[1])], bekle: [[430, 660, 910], 910, [710, 710, [230, 230, 250]]] },
  // Karttaki borcun kendisi geri alınır: kart önce borcun payı kadar küçülür (iade hiç yazılmamış gibi), iade sonra kesilir. Önce iade sonra silme = önce silme sonra iade.
  "karttaki iki borçtan biri silinir": { adim: [...IKI, IADE, ilkiniSil("12.09")], ikiz: [...IKI, ilkiniSil("09.09"), IADE], bekle: [[0, 200, 500], 500, [500, 500, [200, 300]]] },
  "karttaki borç 300 → 120": { adim: [...IKI, IADE, ilkiniDuzelt("12.09", 120)], ikiz: [...IKI, ilkiniDuzelt("09.09", 120), IADE], bekle: YUZYIRMI },
  "karttaki borç başka müşteriye taşınır": { adim: [...IKI, IADE, ilkiniTasi("12.09")], ikiz: [...IKI, ilkiniTasi("09.09"), IADE], bekle: [[0, 200, 500], 500, [500, 500, [200, 300]]] },
  // İçine aldığı fatura iptal edilen kart kapanır, kalan borç faturanın kendi vadesindedir (S206 / S210 = A).
  "karttaki iki faturadan biri iptal edilir": { adim: [...IKIF, iade("09.09", 1, 100), ilkFaturayiIptal("12.09")], ikiz: [...IKIF, ilkFaturayiIptal("09.09"), iade("09.09", 1, 100)], bekle: [[500, 500, 500], 500, [0, 0, []]] },
  "karttaki fatura 300 → 120": { adim: [...IKIF, IADE, ilkFaturayiDuzelt("12.09", 120)], ikiz: [...IKIF, ilkFaturayiDuzelt("09.09", 120), IADE], bekle: YUZYIRMI },
  "karttaki borç silinir, iki iadenin arasında 60 alınmış": { adim: [...IKI, IADE, tahsilat("10.09", 60), stoktan("11.09", 40), ilkiniSil("12.09")], ikiz: [...IKI, ilkiniSil("09.09"), IADE, tahsilat("10.09", 60), stoktan("11.09", 40)], bekle: [[0, 100, 400], 400, [460, 400, [100, 300]]] },
  "karttaki borç silinip geri yüklenir": { adim: [...IKI, IADE, geriAlinan(ilkiniSil("12.09")), geriYukle("13.09", o => o.t[0])], bekle: [[200, 500, 800], 800, [800, 800, [200, 300, 300]]] },
  // Kullanıcının elle yeniden böldüğü karta (610 = 2 × 305) dokunulmaz.
  "kart arada yeniden dağıtılır": { adim: [...IS, YANLIS, IADE, dagit("10.09", 0, 2, "01.12"), sil("12.09")], ikizsiz: true, bekle: [[0, 305, 610], 610, [610, 610, [305, 305]]] },
  // Ödeme de iade de yeni yılda yazılmış; kart geçen yıldan.
  "yeni yılda yanlış tahsilat silinir": { adim: [...IS, geriAlinan(kayit("06.01", "in", 230)), stoktan("08.01", 100), sil("09.01")], bekle: [[230, 460, 610], 610, [610, 610, [130, 230, 250]]] },
};
const OKUMALAR = ["2026-11-10", "2026-12-10", OCAK, MAYIS];
const sayi = r => [r.gecikmis, r.bakiye, ...r.kartlar.map(k => `${k.toplam}/${k.kalan}/${k.satirlar.join(" ")}`)];

describe("2.5.8 — geri alınan ödeme, çek, mahsup, borç ve faturadan sonraki mal iadesi yeniden paylaştırılır (devirli = devirsiz)", { timeout: 300_000 }, () => {
  const r = {};
  before(async () => {
    const hucreler = {};
    for (const [ad, { adim, ikiz, ikizsiz }] of Object.entries(H)) Object.assign(hucreler, { [ad]: { adim } }, ikizsiz ? {} : { [`${ad} — ikiz`]: { adim: ikiz || adim.filter(x => !x.cift) } });
    for (const devirli of [false, true]) r[devirli] = await kos({ devirli, hucreler, okumalar: OKUMALAR, raporlu: false });
  });
  for (const devirli of [false, true]) for (const [ad, { ikizsiz, bekle: [gecikmis, bakiye, ...kartlar] }] of Object.entries(H)) it(`${ad} — ${devirli ? `${DEVIR_GUNU} günü devredilmiş` : "devredilmemiş"}`, () => {
    const okunan = OKUMALAR.map(gun => r[devirli][gun][ad]);
    const kartOkunan = okunan.at(-1).kartlar.map(k => [k.toplam / 100, k.kalan / 100, k.satirlar.map(s => Number(s.split("→")[1]) / 100)]);
    assert.deepEqual({ gecikmis: okunan.slice(0, 3).map(o => o.gecikmis / 100), bakiye: okunan.at(-1).bakiye / 100, kartlar: kartOkunan }, { gecikmis, bakiye, kartlar });
    if (!ikizsiz) for (const gun of OKUMALAR) assert.deepEqual(sayi(r[devirli][gun][ad]), sayi(r[devirli][gun][`${ad} — ikiz`]), `ikizi, ${gun}`);
  });
});

it("yeniden paylaştırma Değişiklik Geçmişi'ne nedeniyle bir satır yazar, açık kart pencerelerine haber verir; sonraki iadesi olmayan silmede hiçbiri olmaz", async () => {
  const s = saat("2026-09-01");
  const side = await boot({ now: s.now });
  try {
    const p = islemler(side.api, "");
    const { store, events } = side.server.app.context;
    const haber = [];
    const yayin = events.publish;
    events.publish = (tur, veri, ...ek) => (haber.push(veri), yayin.call(events, tur, veri, ...ek));
    const [iadeli, iadesiz] = [[...IS, YANLIS, IADE], [...IS, YANLIS]].map((adim, i) => ({ adim, o: { ad: `Geçmiş ${i}`, k: [], f: [] } }));
    for (const { o } of [iadeli, iadesiz]) o.C = await p.cari(o.ad);
    for (const gun of ["2026-09-01", "2026-09-02", "2026-09-05", "2026-09-09"]) {
      s.gun(gun);
      for (const { adim, o } of [iadeli, iadesiz]) for (const [adimGunu, is] of adim) if (adimGunu === gun) await is(p, o);
    }
    s.gun("2026-09-12");
    const silindi = async ({ o }) => {
      const { n } = store.get("SELECT MAX(rowid) AS n FROM audit_events");
      haber.length = 0;
      await sil("12.09")[1](p, o);
      return {
        izler: store.all("SELECT payload_json AS j FROM audit_events WHERE rowid > ? AND type = 'plan.recut'", n).map(({ j }) => JSON.parse(j).reason),
        kartHaberi: haber.some(x => x.kind === "plans" && x.planId === o.k[0]),
      };
    };
    assert.deepEqual(await silindi(iadeli), { izler: ["Tahsilat silindi"], kartHaberi: true });
    assert.deepEqual(await silindi(iadesiz), { izler: [], kartHaberi: false });
  } finally {
    await side.server.close();
  }
});
