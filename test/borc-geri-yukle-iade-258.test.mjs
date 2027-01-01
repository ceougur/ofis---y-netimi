// 2.5.8 (S-258-14 = A, ET-14; S-258-37 = A) — silinip geri yüklenen Borç Yaz ve silinen iade, taksit kartında HİÇ OLMAMIŞ gibidir: arada iade girilmişse, iki borç hangi sırayla dönerse dönsün,
// kartın borcu Silinenler'deyken iade silinse de. Beklenen sayılar ELLE; her hücre ayrıca o işlemler hiç yapılmamış ikiziyle, bir de tohumlu rastgele ikizlerle karşılaştırılır.
// DERS 59: geri gelen tutarı son taksite yazan kod ilk hücrenin Gecikmiş'inde, iadeyi iki kez kesen kod Kalan'da, kart boşken yazılmış iadeyi atlayan kod "borç silikken kart boş" hücresinde, büyümeyi
// geri almayan kod "borcu silinmiş kart" hücresinde, geri alınanı borcun kaydına yazmayan kod "… borç da döner" hücresinde, haklı büyümeyi de geri alan kod "kartta başka fatura" hücresinde düşer.
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { DEVIR_GUNU, MAYIS, OCAK, alis, borcKarti, elle, g, kartiKapat, karttan, kos, parcaliFatura, supheli, tahsilat } from "./fixtures/ikiz-255-ortak.mjs";
import { geriAlmaIkizi } from "./fixtures/borc-geri-ikiz-258.mjs";

const cop = (p, url = "") => p.w("x").replace("/api/workspace/x", `/api/admin/trash${url}`);
const borc = (gun, tutar) => elle(gun, async (p, o) => { (o.b ||= []).push((await p.kayit(o.C, "debt", tutar, g(gun))).entryId); });
const stokIade = (gun, tutar) => elle(gun, async (p, o) => {
  o.urun ||= (await p.ok("ürün", p.api.post(p.w("stock"), { name: `Mal ${o.ad}`, unit: "Adet", unitPrice: "10", openingQty: "1000", openingCash: false, openingDate: g("01.11") }))).id;
  (o.m ||= []).push((await p.ok("stoktan iade", p.api.post(p.w(`stock/${o.urun}/moves`), { kind: "in", reason: "return", qty: String(tutar / 10), unitPrice: "10", pay: "account", accountId: o.C, date: g(gun) }))).moveId);
});
const iadeFaturasi = (gun, tutar, sira = 0) => elle(gun, async (p, o) => { (o.i ||= []).push(await p.iade(o.C, o.f[sira], g(gun), tutar / 10)); });
// Geri alınan işlemler (ikizde yok).
const geriAlinan = adim => Object.assign(adim, { cift: true });
const kalici = adim => Object.assign(adim, { cift: false });
const borcSil = (gun, sira) => geriAlinan(elle(gun, (p, o) => p.ok("borç sil", p.api.del(p.w(`accounts/${o.C}/entries/${o.b[sira]}`)))));
const geriYukle = (gun, sira) => geriAlinan(elle(gun, async (p, o) => {
  const satir = (await p.ok("Silinenler", p.api.get(cop(p)))).find(row => row.ref === o.b[sira] || row.id.endsWith(`:${o.b[sira]}`));
  await p.ok("geri yükle", p.api.post(cop(p, "/restore"), { id: satir.id, force: true, cashForce: true }));
}));
const iadeSil = (gun, sira) => geriAlinan(elle(gun, (p, o) => p.ok("iade sil", p.api.del(p.w(`stock/${o.urun}/moves/${o.m[sira]}?cashForce=1&force=1`)))));
const iadeIptal = (gun, sira) => geriAlinan(elle(gun, (p, o) => p.iptal(o.i[sira])));
const IKI = [borc("01.11", 200), borc("02.11", 120), borcKarti("05.11", "05.11", 320, 2, "05.12")];
const TEK = [borc("01.11", 300), borcKarti("05.11", "05.11", 300, 3, "05.12")];

// bekle: [20.01 Gecikmiş, bakiye], sonra her kart [Toplam, Kalan, taksitlerin kalanı]
const H = {
  // Kullanıcının sorusundaki örnek (S-258-14): aralık taksiti 160 değil 100. Stoktan iade ilk taksitten 60, ikinciden 40; iade faturası 100'ün tamamını ilk taksitten keser (bugünkü kurallar).
  "arada stoktan iade": { adim: [...IKI, borcSil("06.11", 1), stokIade("07.11", 100), geriYukle("08.11", 1)], aralik: 100, bekle: [[220, 220], [220, 220, [100, 120]]] },
  "arada iade faturası": { adim: [parcaliFatura("01.11", 200), borc("02.11", 120), borcKarti("05.11", "05.11", 320, 2, "05.12"), borcSil("06.11", 0), iadeFaturasi("07.11", 100), geriYukle("08.11", 0)], aralik: 60, bekle: [[220, 220], [220, 220, [60, 160]]] },
  "arada iki iade": { adim: [...IKI, borcSil("06.11", 1), stokIade("07.11", 40), stokIade("08.11", 60), geriYukle("09.11", 1)], aralik: 60, bekle: [[220, 220], [220, 220, [60, 160]]] },
  "borç silikken kart boş": { adim: [...TEK, borcSil("06.11", 0), stokIade("07.11", 100), geriYukle("08.11", 0)], aralik: 100, bekle: [[100, 200], [200, 200, [100, 100]]] },
  "arada girilen iade sonra silinir": { adim: [...IKI, borcSil("06.11", 1), geriAlinan(stokIade("07.11", 100)), geriYukle("08.11", 1), iadeSil("09.11", 0)], aralik: 160, bekle: [[320, 320], [320, 320, [160, 160]]] },
  "Borçta Kalsın ile kapatılmış kart": { adim: [...IKI, kartiKapat("06.11", 0), borcSil("07.11", 1), stokIade("08.11", 100), geriYukle("09.11", 1)], bekle: [[220, 220], [220, 220, null]] },
  "önce 50 avans": { adim: [tahsilat("31.10", 50), ...IKI.slice(0, 2), borcKarti("05.11", "05.11", 270, 2, "05.12"), borcSil("06.11", 1), stokIade("07.11", 100), geriYukle("08.11", 1)], bekle: [[170, 170], [null, 170, null]] },
  "60'ı şüpheli": { adim: [...IKI, supheli("05.11", 60), borcSil("06.11", 1), stokIade("07.11", 100), geriYukle("08.11", 1)], bekle: [[null, 220], null] },
  // S-258-37: iki kart, alış, iki borç silinir, ilk silinen önce döner (2.5.7'de ikinci kart 100 / 0, Gecikmiş 200).
  "iki kart, alış, iki borç": { adim: [borc("01.11", 800), borcKarti("01.11", "01.11", 800, 1, "10.02"), alis("02.11", 300, "02.11"), borc("03.11", 300), borcKarti("03.11", "03.11", 300, 1, "15.02"), karttan("04.11", 0, 300), karttan("04.11", 1, 100), borcSil("06.11", 0), borcSil("07.11", 1), geriYukle("08.11", 0), geriYukle("09.11", 1)], bekle: [[0, 400], [800, 200, null], [300, 200, null]] },
  // Alış iki borcu da kapatmış: ilk dönen borcun kartı, öbür borç Silinenler'deyken fazla büyümez; fazlası öbür borçla döner.
  "iki kart, iki alış, arada iade": { adim: [borc("01.11", 500), borcKarti("01.11", "01.11", 500, 1, "10.02"), alis("02.11", 10, "02.11"), borc("02.11", 30), borcKarti("03.11", "03.11", 30, 1, "15.02"), alis("03.11", 150, "03.11"), karttan("04.11", 1, 30), borcSil("05.11", 0), borcSil("05.11", 1), stokIade("06.11", 150), geriYukle("07.11", 0), geriYukle("08.11", 1)], bekle: [[0, 190], null] },
  // S-258-37: borcu silinip kapanmış kart, iade silinince büyümez; borç da dönerse tam döner.
  "borcu silinmiş kart, iade silinir": { adim: [...TEK, geriAlinan(stokIade("06.11", 100)), kalici(borcSil("07.11", 0)), iadeSil("08.11", 0)], bekle: [[0, 0], [0, 0, []]] },
  "… borç da döner": { adim: [...TEK, geriAlinan(stokIade("06.11", 100)), borcSil("07.11", 0), iadeSil("08.11", 0), geriYukle("09.11", 0)], aralik: 100, bekle: [[200, 300], [300, 300, [100, 100, 100]]] },
  "kartta başka fatura, iade iptal": { adim: [parcaliFatura("01.11", 200), borc("02.11", 300), borcKarti("05.11", "05.11", 500, 5, "05.12"), geriAlinan(iadeFaturasi("06.11", 100)), kalici(borcSil("07.11", 0)), iadeIptal("08.11", 0)], bekle: [[null, 200], [200, 200, null]], ikizsiz: true },
};
const ARALIK = "2026-12-20";
const sayi = r => [r.gecikmis, r.bakiye, ...r.kartlar.map(k => `${k.toplam}/${k.kalan}/${k.satirlar.map(satir => satir.split("→")[1]).filter(Number).join(" ")}`)];

describe("2.5.8 — silinip geri yüklenen borç ve silinen iade, kartta hiç olmamış gibi (devirli = devirsiz)", { timeout: 600_000 }, () => {
  const r = {};
  before(async () => {
    const hucreler = {};
    for (const [ad, h] of Object.entries(H)) Object.assign(hucreler, { [ad]: h, [`${ad} — ikiz`]: { adim: h.adim.filter(x => !x.cift) } });
    for (const devirli of [false, true]) r[devirli] = await kos({ devirli, hucreler, okumalar: [ARALIK, OCAK, MAYIS], raporlu: false });
  });
  for (const devirli of [false, true]) for (const [ad, { aralik, ikizsiz, bekle: [genel, ...kartlar] }] of Object.entries(H)) it(`${ad} — ${devirli ? `${DEVIR_GUNU} günü devredilmiş` : "devredilmemiş"}`, () => {
    const [ara, ocak, mayis] = [ARALIK, OCAK, MAYIS].map(gun => r[devirli][gun][ad]);
    if (aralik !== undefined) assert.equal(ara.gecikmis / 100, aralik, "20.12 Gecikmiş Borç");
    assert.deepEqual([ocak.gecikmis, mayis.bakiye].map((x, i) => (genel[i] === null ? null : x / 100)), genel, "20.01 Gecikmiş Borç, bakiye");
    kartlar.forEach((beklenen, i) => {
      if (!beklenen) return;
      const kart = mayis.kartlar[i];
      const [toplam, kalan, taksitler] = beklenen;
      assert.deepEqual([toplam === null ? null : kart.toplam / 100, kart.kalan / 100, taksitler && kart.satirlar.map(satir => Number(satir.split("→")[1]) / 100)], [toplam, kalan, taksitler], "kart [Toplam, Kalan, taksitler]");
    });
    if (!ikizsiz) for (const gun of [ARALIK, OCAK, MAYIS]) assert.deepEqual(sayi(r[devirli][gun][ad]), sayi(r[devirli][gun][`${ad} — ikiz`]), `ikizi, ${gun}`);
  });
  for (const [tohum, kapsam] of [[4, "borc"], [15, "borc"]]) it(`rastgele ikizler (tohum ${tohum}, ${kapsam}): Gecikmiş, bakiye ve her taksit aynı`, async t => {
    const { olculen, atlanan, farklar } = await geriAlmaIkizi({ tohum, adet: 25, kapsam });
    t.diagnostic(`${olculen} ikiz ölçüldü, ${atlanan} dizi kurulamadı`);
    assert.ok(olculen >= 20, `ölçülen ${olculen}`);
    assert.deepEqual(farklar, []);
  });
});
