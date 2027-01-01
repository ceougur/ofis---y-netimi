// 2.5.7 P2 — ürün kartının Alış Fiyatı (S-255-18 = A, S-256-2 = A, S-256-3a = A, S-256-3b): iptal edilen, silinen ya da düzeltilen alışın fiyatı kartta, Dönem Kilidi'nde ve yıl sonu devrinde kalmaz.
//
// NASIL BOZULUR (sıralar bu listeden): iptal yerine Sil · toplu iptal · yanlış ürün Düzenle ile değiştirilir · kalem bedelsize döner · arada başka alış, elle ya da Excel'den fiyat · aynı fiyat iki
// kaynaktan · giriş silinip geri yüklenir · girişi kartı düzeltme yetkisi olmayan yapar · fiyatsız kart · kuruşun altı fiyat · döviz · kilit önce / sonra / yeniden · devirden önce / sonra · Aralık
// belgesi Ocak'ta girilir · araya başka ürünün Excel'i girer · Devri Yenile · eski sürümün verisi (fiyatları yazmayan iz, fiyat geçmişi tutulmadan önceki belge).
// Beklenen sayılar elle: "yanlış belge hiç yazılmasa kart ne derdi". Rastgele karşılaştırma: test/alis-fiyati-ikiz-257.test.mjs.
// DERS 59 — HANGİ YANLIŞ KOD BU TESTİ GEÇERDİ? Fiyatı geçmişin bir önceki satırından alan kod "arada 120" satırında, bedelsiz kalemi sayan "10 + 1" satırında, yenilemeyi ortak removeFor'a koyan
// "1.000 → 110" satırında, bütün ürünlere uygulayan Excel satırlarında (130 yerine 100), 31 Aralık'ı geçmişten okuyan kilit "elle düzelt, sonra kilitle" satırında kırmızı olur.
import assert from "node:assert/strict";
import path from "node:path";
import { after, describe, it } from "node:test";
import { archiveFileOf } from "../server/lib/devir/archives.mjs";
import { integrityOk, must } from "./banka-210-ortak.mjs";
import { at } from "./fixtures/devir-d4b2-ortak.mjs";
import { liveOf } from "./fixtures/devir-d4c1-ortak.mjs";
import { read } from "./fixtures/d4c2-yenile-ortak.mjs";
import { ofis } from "./fixtures/alis-fiyati-257.mjs";
import { devret as yiliDevret } from "./fixtures/supheli-devir-254-ortak.mjs";
import { tagsAvailable } from "./guvenilirlik/surumler.mjs";

const acik = new Set();
after(async () => {
  for (const o of acik) await o.kapat().catch(() => null);
});
const ac = async secenek => {
  const o = await ofis(secenek);
  acik.add(o);
  return o;
};
const ARALIK = "2026-12-28";
const dosya = o => liveOf({ server: o.srv }, o.co);
const acilis = o => new Map(read(dosya(o), "SELECT item_id AS id, ROUND(SUM(amount), 2) AS tutar FROM stock_moves WHERE devir_run <> '' GROUP BY item_id").map(row => [row.id, row.tutar]));
const donmus = (o, urun) => read(dosya(o), "SELECT unit_price AS p FROM ledger_valuation_cards WHERE item_id = ? ORDER BY run DESC LIMIT 1", urun)[0]?.p;

/** Kartı 100 TL, 20 Adet faturasız girişle açılmış ürün (değeri karttan gelir: açılış = adet × kart). */
const halilar = o => {
  let no = 0;
  return async (fiyat = 100, adet = 20) => {
    const u = await o.urun(`Halı ${(no += 1)}`, fiyat);
    if (adet) await o.giris(u, fiyat, "2026-12-05", { qty: adet });
    return { u, ad: `Halı ${no}` };
  };
};

describe("Alış Fiyatı: yanlış belge kalkınca kart ve devir açılışı", () => {
  it("fatura, giriş, Düzenle, Excel, elle ve yetki sıraları: kart ve 1 Ocak açılışı", async () => {
    const o = await ac({ sirket: true });
    const hali = halilar(o);
    const bekle = []; // [ad, ürün, kart, açılış]
    const S = async (ad, kart, tutar, adim, ...kur) => {
      const h = await hali(...kur);
      await adim(h.u, h.ad);
      bekle.push([ad, h.u, kart, tutar]);
      return h.u;
    };
    const depocu = await o.depocu();
    const kilim = await o.urun("Kilim", 50);
    o.gun(ARALIK);
    const ocak = []; // 5 Ocak'ta yapılacaklar
    // İlk sıra: dosyada henüz fiyat değişikliği yokken.
    await S("belgesiz ürün: kartla aynı fiyatlı alış iptal, sonra yanlış alış iptal", 100, null, async u => { await o.iptal(await o.alis([[u, 100]], ARALIK)); await o.iptal(await o.alis([[u, 1000]], ARALIK)); }, 100, 0);
    await S("giriş iki kez düzeltilir, sonra yanlış", 120, null, async u => { const id = await o.giris(u, 100, ARALIK); for (const f of [110, 120]) await o.girisDuzelt(u, id, { unitPrice: String(f) }); await o.iptal(await o.alis([[u, 1000]], ARALIK)); }, 100, 0);
    await S("aynı gün iptal", 100, 2000, async u => o.iptal(await o.alis([[u, 1000]], ARALIK)));
    await S("iptal Ocak'ta", 100, 2000, async u => { const id = await o.alis([[u, 1000]], ARALIK); ocak.push(() => o.iptal(id)); });
    await S("iptal değil Sil", 100, 2000, async u => o.sil(await o.alis([[u, 1000]], ARALIK)));
    await S("Ocak'ta Sil", 100, 2000, async u => { const id = await o.alis([[u, 1000]], ARALIK); ocak.push(() => o.sil(id)); });
    await S("toplu iptal", 100, 2000, async u => { const ids = [await o.alis([[u, 1000]], ARALIK), await o.alis([[u, 900]], ARALIK)]; ocak.push(() => o.topluIptal(ids)); });
    await S("yanlış ürün, Düzenle ile Kilim'e", 100, 2000, async u => o.duzenle(await o.alis([[u, 1000]], ARALIK), [[kilim, 60]]));
    await S("kalem bedelsize döner", 100, 2000, async u => { const id = await o.alis([[u, 1000, 5], [kilim, 60]], ARALIK); await o.duzenle(id, [[kilim, 60]]); });
    await S("Düzenle 1.000 → 110: fatura duruyor", 110, 2310, async u => o.duzenle(await o.alis([[u, 1000]], ARALIK), [[u, 110]]));
    await S("döviz", 100, 2000, async u => o.iptal(await o.alis([[u, 12.37, 7]], ARALIK, { currency: "USD", rate: 41.2345 })));
    await S("arada 120'lik alış duruyor", 120, 2520, async u => { await o.alis([[u, 120]], ARALIK); await o.iptal(await o.alis([[u, 1000]], ARALIK)); });
    await S("yanlıştan SONRA 120'lik alış: kart zaten 120", 120, 2520, async u => { const id = await o.alis([[u, 1000]], ARALIK); await o.alis([[u, 120]], ARALIK); await o.iptal(id); });
    await S("duran alış 10 × 150 + 1 bedelsiz", 150, null, async u => { await o.alis([[u, 150, 10], [u, 0, 1]], ARALIK); await o.iptal(await o.alis([[u, 1000]], ARALIK)); });
    await S("yanlış fatura 5 × 1.000 + 1 bedelsiz", 100, 2000, async u => o.iptal(await o.alis([[u, 1000, 5], [u, 0, 1]], ARALIK)));
    await S("eski faturaya Düzenle ile sonradan eklenen 60: o gün alınmış sayılır", 60, null, async u => { const id = await o.alis([[kilim, 60]], ARALIK); await o.alis([[u, 55]], ARALIK); await o.duzenle(id, [[kilim, 60], [u, 60]]); await o.iptal(await o.alis([[u, 1000]], ARALIK)); });
    await S("elle 130, sonra alış 120", 120, null, async u => { await o.elle(u, 130); await o.alis([[u, 120]], ARALIK); });
    await S("yanlıştan sonra elle 130", 130, 2600, async u => { const id = await o.alis([[u, 1000]], ARALIK); await o.elle(u, 130); await o.iptal(id); });
    await S("elle 130, sonra yanlış", 130, 2600, async u => { await o.elle(u, 130); await o.iptal(await o.alis([[u, 1000]], ARALIK)); });
    await S("Excel 130, sonra yanlış", 130, 2600, async (u, ad) => { await o.excel([[ad, 130]]); await o.iptal(await o.alis([[u, 1000]], ARALIK)); });
    await S("alış 130, Excel listesi de 130, alış iptal", 130, 2600, async (u, ad) => { const id = await o.alis([[u, 130]], ARALIK); await o.excel([[ad, 130]]); await o.iptal(id); });
    await S("giriş 1.000 silinir", 100, 2000, async u => o.girisSil(u, await o.giris(u, 1000, ARALIK)));
    await S("giriş 1.000 → 110 düzeltilir (S-256-3a)", 110, 2310, async u => o.girisDuzelt(u, await o.giris(u, 1000, ARALIK), { unitPrice: "110" }));
    await S("giriş 1.000, sonra alış 120, sonra giriş 110 (S-256-3a: araya giren alış kalır)", 120, 2640, async u => { const id = await o.giris(u, 1000, ARALIK); await o.alis([[u, 120]], ARALIK); await o.girisDuzelt(u, id, { unitPrice: "110" }); });
    await S("Aralık girişi Ocak'ta 110 (S-256-3b)", 110, 2310, async u => { const id = await o.giris(u, 1000, ARALIK); ocak.push(() => o.girisDuzelt(u, id, { unitPrice: "110" })); });
    await S("Aralık girişi 1.000, Ocak'ta kart elle 110: 31 Aralık'ta kartta 1.000 yazıyordu (S-D4B1-1)", 110, 21000, async u => { await o.giris(u, 1000, ARALIK); ocak.push(() => o.elle(u, 110)); });
    await S("giriş 1.000 satıştan iadeye çevrilir", 100, 2100, async u => o.girisDuzelt(u, await o.giris(u, 1000, ARALIK), { reason: "return" }));
    await S("110'luk giriş silinip geri yüklenir", 110, 2310, async u => { await o.girisSil(u, await o.giris(u, 110, ARALIK)); await o.geriYukle(); });
    await S("110'luk giriş iadeye, sonra yeniden alışa çevrilir", 110, 2310, async u => { const id = await o.giris(u, 110, ARALIK); await o.girisDuzelt(u, id, { reason: "return" }); assert.equal(await o.kart(u), 100); await o.girisDuzelt(u, id, { reason: "" }); });
    await S("iade olarak girilen 110 alışa çevrilir: karta hiç yazmamıştı", 100, 2100, async u => { await o.girisDuzelt(u, await o.giris(u, 110, ARALIK, { reason: "return" }), { reason: "" }); await o.iptal(await o.alis([[u, 1000]], ARALIK)); });
    // 2.5.8 S-258-25 = A: aynı fiyattan iki alışın eskisi düzeltilince kart en son alışta kalır (2.5.7'de 130, 130 ve 150 bekleniyordu).
    await S("100'lük iki alıştan eskisi Düzenle ile 130: kart 100 (S-258-25), sonraki yanlışta da", 100, null, async u => { const id = await o.alis([[u, 100]], ARALIK); await o.alis([[u, 100]], ARALIK); await o.duzenle(id, [[u, 130]]); await o.iptal(await o.alis([[u, 1000]], ARALIK)); });
    await S("alış 110, alış 150, yanlış 130; ilki Düzenle ile 130: kartı yazan yanlıştır, Düzenle değil", 150, null, async u => { const id = await o.alis([[u, 110]], ARALIK); await o.alis([[u, 150]], ARALIK); const yanlis = await o.alis([[u, 130]], ARALIK); await o.duzenle(id, [[u, 130]]); await o.iptal(yanlis); });
    await S("alış 110, alış 110, yanlış 150; ilki Düzenle ile 130: kart ikinci alışın 110'unda (S-258-25)", 110, null, async u => { const id = await o.alis([[u, 110]], ARALIK); await o.alis([[u, 110]], ARALIK); const yanlis = await o.alis([[u, 150]], ARALIK); await o.duzenle(id, [[u, 130]]); await o.iptal(yanlis); });
    await S("alış 110, giriş 110, ilki Düzenle ile 150, sonra giriş 130 yapılır: son alış giriştir (S-258-25)", 130, null, async u => { const id = await o.alis([[u, 110]], ARALIK); const g = await o.giris(u, 110, ARALIK); await o.duzenle(id, [[u, 150]]); await o.girisDuzelt(u, g, { unitPrice: "130" }); await o.iptal(await o.alis([[u, 1000]], ARALIK)); });
    await S("110'luk iki alış, ilki bedelsize çevrilir, sonra 130 yazılır: kart ikincinin fiyatında", 110, null, async u => { const id = await o.alis([[u, 110]], ARALIK); await o.alis([[u, 110]], ARALIK); for (const f of [0, 130]) await o.duzenle(id, [[u, f], [kilim, 60]]); await o.iptal(await o.alis([[u, 1000]], ARALIK)); });
    // S-258-25'in sıraları. HANGİ YANLIŞ KOD GEÇERDİ? Düzenle'de karta hiç yazmayan "yenisi düzeltilir"de (100), yalnız kartın SON olayına bakan "sonra Excel 100"de (130), sonradan düşen alışı sayan
    // "ikincisi yanlışmış"ta (100), yalnız Düzenle anına bakıp iptalde yeniden okumayan "eski düzelir, ikincisi iptal"de kırmızı olur.
    await S("100'lük iki alıştan yenisi Düzenle ile 130: kart 130", 130, null, async u => { await o.alis([[u, 100]], ARALIK); await o.duzenle(await o.alis([[u, 100]], ARALIK), [[u, 130]]); await o.iptal(await o.alis([[u, 1000]], ARALIK)); });
    await S("100'lük üç alıştan ortadaki 130: kart 100", 100, null, async u => { await o.alis([[u, 100]], ARALIK); const id = await o.alis([[u, 100]], ARALIK); await o.alis([[u, 100]], ARALIK); await o.duzenle(id, [[u, 130]]); });
    await S("100'lük alış ve 100'lük giriş, alış 130: kart 100", 100, null, async u => { const id = await o.alis([[u, 100]], ARALIK); await o.giris(u, 100, ARALIK); await o.duzenle(id, [[u, 130]]); });
    await S("100'lük iki alış, sonra Excel 100, eskisi 130: kart 100", 100, null, async (u, ad) => { const id = await o.alis([[u, 100]], ARALIK); await o.alis([[u, 100]], ARALIK); await o.excel([[ad, 100]]); await o.duzenle(id, [[u, 130]]); });
    await S("100'lük tek alış, sonra Excel 100, alış 130: kart 130 (bugünkü)", 130, null, async (u, ad) => { const id = await o.alis([[u, 100]], ARALIK); await o.excel([[ad, 100]]); await o.duzenle(id, [[u, 130]]); });
    await S("100'lük iki alış, eskisi 130, sonra 140: kart 100", 100, null, async u => { const id = await o.alis([[u, 100]], ARALIK); await o.alis([[u, 100]], ARALIK); for (const f of [130, 140]) await o.duzenle(id, [[u, f]]); });
    await S("100'lük iki alış, eskisi 130, sonra ikincisi iptal: kart 130", 130, null, async u => { const id = await o.alis([[u, 100]], ARALIK); const iki = await o.alis([[u, 100]], ARALIK); await o.duzenle(id, [[u, 130]]); await o.iptal(iki); });
    await S("100'lük iki alış, ikincisi iptal edilir, sonra ilki 130: kart 130", 130, null, async u => { const id = await o.alis([[u, 100]], ARALIK); await o.iptal(await o.alis([[u, 100]], ARALIK)); await o.duzenle(id, [[u, 130]]); });
    await S("100'lük iki alış, ikincisi 120 yapılır, sonra ilki 130: kart 120", 120, null, async u => { const id = await o.alis([[u, 100]], ARALIK); await o.duzenle(await o.alis([[u, 100]], ARALIK), [[u, 120]]); await o.duzenle(id, [[u, 130]]); });
    await S("alış 100, alış 120, elle 100, ilki 130: kart 130 (bugünkü)", 130, null, async u => { const id = await o.alis([[u, 100]], ARALIK); await o.alis([[u, 120]], ARALIK); await o.elle(u, 100); await o.duzenle(id, [[u, 130]]); });
    await S("alış 100, alış 110, elle 100, ilki 110, sonra 130: kart 130 (bugünkü)", 130, null, async u => { const id = await o.alis([[u, 100]], ARALIK); await o.alis([[u, 110]], ARALIK); await o.elle(u, 100); for (const f of [110, 130]) await o.duzenle(id, [[u, f]]); });
    await S("alış 110, alış 130, yanlış 110, ilki 150, yanlış iptal: kart 130", 130, null, async u => { const id = await o.alis([[u, 110]], ARALIK); await o.alis([[u, 130]], ARALIK); const yanlis = await o.alis([[u, 110]], ARALIK); await o.duzenle(id, [[u, 150]]); await o.iptal(yanlis); });
    // S-258-25: "en son alış" belgenin GÜNÜNDEN okunur; geç girilen eski günlü alış yeni sayılmaz. HANGİ YANLIŞ KOD GEÇERDİ? Yazılış sırasına bakan kod ilk sekiz satırda, faturanın düzeltmeden önceki
    // gününe bakan kod günü değişen iki satırda, geç gelen her eski günlü alışı yok sayan kod son satırda (90) kırmızı olur.
    const [ESKI, YENI] = ["2026-12-03", "2026-12-08"];
    await S("8'inin 100'lüğünden sonra 3'ünün 100'lüğü girilir, 8'ininki 130: kart 130", 130, null, async u => { const id = await o.alis([[u, 100]], YENI); await o.alis([[u, 100]], ESKI); await o.duzenle(id, [[u, 130]]); }, 80, 0);
    await S("aynı sıra, 3'ününki 130: kart 100 (en son alış 8'inde)", 100, null, async u => { await o.alis([[u, 100]], YENI); const id = await o.alis([[u, 100]], ESKI); await o.duzenle(id, [[u, 130]]); }, 80, 0);
    await S("8'inin 100'lüğünden sonra 3'ünün 100'lük girişi, fatura 130; yanlış alış iptal: kart 130", 130, null, async u => { const id = await o.alis([[u, 100]], YENI); await o.giris(u, 100, ESKI); await o.duzenle(id, [[u, 130]]); await o.iptal(await o.alis([[u, 1000]], YENI)); }, 80, 0);
    await S("aynı sıra, 3'ününki 130, yanlış alış iptal: kart 100", 100, null, async u => { await o.alis([[u, 100]], YENI); const id = await o.alis([[u, 100]], ESKI); await o.duzenle(id, [[u, 130]]); await o.iptal(await o.alis([[u, 1000]], YENI)); }, 80, 0);
    await S("3'ünün ve 5'inin 100'lüğü; ilki 8'ine alınıp 130 yapılır: kart 130", 130, null, async u => { const id = await o.alis([[u, 100]], ESKI); await o.alis([[u, 100]], "2026-12-05"); await o.duzenle(id, [[u, 130]], YENI); }, 80, 0);
    await S("5'inin ve 8'inin 100'lüğü; ikincisi 3'üne alınıp 130 yapılır: kart 100", 100, null, async u => { await o.alis([[u, 100]], "2026-12-05"); const id = await o.alis([[u, 100]], YENI); await o.duzenle(id, [[u, 130]], ESKI); }, 80, 0);
    await S("8'inin 100'lük girişinden sonra 3'ünün 100'lük girişi; 8'ininki 130: kart 130", 130, null, async u => { const id = await o.giris(u, 100, YENI); await o.giris(u, 100, ESKI); await o.girisDuzelt(u, id, { unitPrice: "130" }); }, 80, 0);
    await S("aynı sıra, 3'ününki 130: kart 100", 100, null, async u => { await o.giris(u, 100, YENI); const id = await o.giris(u, 100, ESKI); await o.girisDuzelt(u, id, { unitPrice: "130" }); }, 80, 0);
    // Yalnız günü değişen alış: kart o anda yeni sıranın fiyatını alır, sonradan iptal edilen ilgisiz bir alış fiyatı değiştirmez. HANGİ YANLIŞ KOD GEÇERDİ? Günü hiç okumayan kod ilk iki satırın ve
    // girişlerin ara denetiminde; yalnız günü düzeltilen belgenin fiyatına bakan kod öbür belgenin günü değişen satırda; kartı her gün düzeltmesinde yeniden yazan kod son iki satırda kırmızı olur.
    const gunle = async (yaz, duzelt, gun, sonra, u) => {
      await yaz();
      await duzelt(gun);
      assert.equal(await o.kart(u), sonra, `günü ${gun}`);
      await o.iptal(await o.alis([[u, 1000]], YENI));
    };
    const FATURA = { al: (u, f, g) => o.alis([[u, f]], g), duz: (u, id, f, g) => o.duzenle(id, [[u, f]], g) };
    const GIRIS = { al: (u, f, g) => o.giris(u, f, g), duz: (u, id, f, g) => o.girisDuzelt(u, id, { unitPrice: String(f), ...(g && { date: g }) }) };
    for (const [ad, { al, duz }] of [["alışı", FATURA], ["girişi", GIRIS]]) {
      await S(`3'ünün ve 5'inin 100'lük ${ad}; ilki 130, sonra günü 8: kart 130`, 130, null, async u => { const id = await al(u, 100, ESKI); await al(u, 100, "2026-12-05"); await gunle(() => duz(u, id, 130), g => duz(u, id, 130, g), YENI, 130, u); }, 80, 0);
      await S(`8'inin ve geç yazılan 5'inin 100'lük ${ad}; ilki 130, sonra günü 3: kart 100`, 100, null, async u => { const id = await al(u, 100, YENI); await al(u, 100, "2026-12-05"); await gunle(() => duz(u, id, 130), g => duz(u, id, 130, g), ESKI, 100, u); }, 80, 0);
      await S(`3'ünün ve 5'inin 100'lük ${ad}; ilki 130, ikincinin günü 2: kart 130`, 130, null, async u => { const id = await al(u, 100, ESKI); const iki = await al(u, 100, "2026-12-05"); await gunle(() => duz(u, id, 130), g => duz(u, iki, 100, g), "2026-12-02", 130, u); }, 80, 0);
      await S(`3'ünün ve 5'inin 100'lük ${ad}; ilki 130, sonra aynı anda 140 ve günü 8: kart 140`, 140, null, async u => { const id = await al(u, 100, ESKI); await al(u, 100, "2026-12-05"); await gunle(() => duz(u, id, 130), g => duz(u, id, 140, g), YENI, 140, u); }, 80, 0);
      await S(`100'lük ${ad}, kart elle 120, sonra günü değişir: kart 120`, 120, null, async u => { const id = await al(u, 100, ESKI); await gunle(() => o.elle(u, 120), g => duz(u, id, 100, g), YENI, 120, u); }, 80, 0);
      await S(`8'inin 100'lük, sonra 3'ünün 90'lık ${ad} (kart 90); ilkinin günü değişir: kart 90`, 90, null, async u => { const id = await al(u, 100, YENI); await gunle(() => al(u, 90, ESKI), g => duz(u, id, 100, g), "2026-12-07", 90, u); }, 80, 0);
    }
    await S("8'inin 100'lüğünden sonra 3'ününki; 3'ününki 130, 8'ininki iptal: kart 130", 130, null, async u => { const yeni = await o.alis([[u, 100]], YENI); const id = await o.alis([[u, 100]], ESKI); await o.duzenle(id, [[u, 130]]); await o.iptal(yeni); }, 80, 0);
    await S("8'inin 100'lüğünden sonra 3'ünün 90'lığı: kart 90 (her alış üstüne yazar), 90'lık iptal: 100", 100, null, async u => { await o.alis([[u, 100]], YENI); const id = await o.alis([[u, 90]], ESKI); assert.equal(await o.kart(u), 90); await o.iptal(id); }, 80, 0);
    await S("depocunun 500'lük girişi karta geçmez", 100, 2100, async u => { await o.giris(u, 500, ARALIK, { kim: depocu }); assert.equal(await o.kart(u), 100); await o.iptal(await o.alis([[u, 1000]], ARALIK)); });
    await S("depocunun kartla aynı fiyatlı girişi sonradan 5 yapılır: karta geçmez", 100, 2100, async u => { const id = await o.giris(u, 100, ARALIK, { kim: depocu }); await o.girisDuzelt(u, id, { unitPrice: "5" }); await o.iptal(await o.alis([[u, 1000]], ARALIK)); });
    await S("fiyatsız girişe sonradan yazılan 110 fiyatlı karta geçmez", 100, 2100, async u => { await o.girisDuzelt(u, await o.giris(u, "", ARALIK), { unitPrice: "110" }); await o.iptal(await o.alis([[u, 1000]], ARALIK)); });
    await S("fiyatsız kart ve giriş, fiyat sonradan 110", 110, 550, async u => o.girisDuzelt(u, await o.giris(u, "", ARALIK, { qty: 5 }), { unitPrice: "110" }), "", 0);
    await S("kuruşun altı: 0,016 yanlış, doğrusu 0,012", 0.012, 1200, async u => o.iptal(await o.alis([[u, 0.016, 10000]], ARALIK)), 0.012, 100000);
    o.gun("2027-01-05");
    for (const adim of ocak) await adim();
    const kartlar = [];
    for (const [ad, u] of bekle) kartlar.push([ad, await o.kart(u)]);
    assert.deepEqual(kartlar, bekle.map(([ad, , kart]) => [ad, kart]));
    assert.equal(await o.kart(kilim), 60, "Kilim'in fiyatı ona taşınan kalemden");
    await integrityOk({ get: url => o.api.get(`${url}?hofCompany=${o.co}`) }, "iptaller");
    o.gun("2027-01-08");
    await o.devret();
    const tutar = acilis(o);
    assert.deepEqual(bekle.filter(row => row[3] !== null).map(([ad, u]) => [ad, tutar.get(u)]), bekle.filter(row => row[3] !== null).map(([ad, , , t]) => [ad, t]));
    // Arşivin donmuş kartları 31 Aralık'ın fiyatıdır; yeni yılda elle yazılan 110 arşive girmez.
    const arsiv = archiveFileOf(path.dirname(dosya(o)), "2026");
    const arsivKarti = ad => read(arsiv, "SELECT unit_price AS p FROM ledger_valuation_cards WHERE item_id = ? ORDER BY run DESC LIMIT 1", bekle.find(row => row[0].startsWith(ad))[1])[0].p;
    assert.deepEqual([arsivKarti("Aralık girişi 1.000"), arsivKarti("iptal Ocak'ta")], [1000, 100]);
    // Yeni yıl: devirden sonra girilen yanlış alış iptal edilince kart 31 Aralık'ın (düzeltilmiş) fiyatına döner; arşivdeki belgeler okunmaz.
    for (const ad of ["iptal Ocak'ta", "Excel 130, sonra yanlış", "elle 130, sonra alış 120", "giriş 1.000, sonra alış 120, sonra giriş 110 (S-256-3a: araya giren alış kalır)"]) {
      const [, u, kart] = bekle.find(row => row[0] === ad);
      await o.iptal(await o.alis([[u, 777]], "2027-01-08"));
      assert.equal(await o.kart(u), kart, `devirden sonra · ${ad}`);
    }
    await o.kapat();
  });

  it("Dönem Kilidi 31 Aralık'ın fiyatını saklar (S-256-2 = A); sonradan ELLE ya da Excel'den yazılan fiyat geçerlidir", async () => {
    const o = await ac({ sirket: true });
    const hali = halilar(o);
    const u = {};
    for (const ad of ["alis", "yanlis", "elleDuzelt", "zam", "excel", "once", "giris"]) u[ad] = await hali();
    o.gun(ARALIK);
    const yanlis = await o.alis([[u.yanlis.u, 1000]], ARALIK);
    await o.elle(u.elleDuzelt.u, 1000);
    await o.giris(u.giris.u, 1000, ARALIK);
    o.gun("2027-01-02");
    await o.kilit("2026-11-30");
    o.gun("2027-01-04");
    for (const ad of ["alis", "once"]) await o.alis([[u[ad].u, 180]], "2027-01-04");
    await o.iptal(yanlis);
    await o.elle(u.elleDuzelt.u, 100);
    await o.elle(u.giris.u, 100);
    await o.elle(u.zam.u, 130);
    await o.excel([[u.excel.ad, 140]]);
    const bekle = { alis: 100, yanlis: 100, elleDuzelt: 100, zam: 130, excel: 140, once: 100, giris: 100 };
    const bak = ad => assert.deepEqual(Object.fromEntries(Object.keys(bekle).map(k => [k, donmus(o, u[k].u)])), bekle, ad);
    await o.kilit("2026-12-31");
    bak("Ocak alışından sonra kilit");
    await o.kilit("");
    await o.kilit("2026-12-31");
    bak("kilit kaldırılıp yeniden konur");
    assert.deepEqual([await o.kart(u.alis.u), await o.kart(u.yanlis.u)], [180, 100], "bugünkü kart kilitten etkilenmez");
    o.gun("2027-01-08");
    await o.devret();
    const tutar = acilis(o);
    assert.deepEqual(Object.fromEntries(Object.keys(bekle).map(k => [k, tutar.get(u[k].u)])), { alis: 2000, yanlis: 2000, elleDuzelt: 2000, zam: 2600, excel: 2800, once: 2000, giris: 2100 });
    await o.kapat();
  });
});

// 2.5.8 (7; S236 = A, S-256-2 = A). HANGİ YANLIŞ KOD GEÇERDİ? Arşive bugünkü kartı yazan "kilitten sonra zam" ürününde (130), yalnız fiyatı saklanan karttan alan "sonra Hizmet" ve "sonra geri
// yüklenen" ürünlerinde, saklanan 0'ı fiyat saymayan "fiyatı silinen" üründe, kaldırılmış kilidin kartını okuyan ikinci sınavda, silinme gününe bakmayan "Ocak'ta silinip geri yüklenen" üründe kırmızı olur.
describe("Kilitten sonra devredilen arşivin stok değeri yeni yılın açılışıdır", () => {
  const W = url => `/api/workspace/${url}`;
  const arsivde = async (o, yil) => {
    const oku = async url => {
      const { status, data } = await o.api.get(`${at(W(url), o.co)}&hofArchive=${yil}`);
      assert.equal(status, 200, url);
      return data;
    };
    const stok = await oku("stock?limit=100");
    const mizan = (await oku("ledger")).trial.accounts.find(row => row.code === "153")?.balance;
    assert.equal((await oku("ledger/integrity")).ok, true, "arşivin Mutabakat Testi");
    return { urunler: Object.fromEntries(stok.items.map(item => [item.id, item.value])), stokSayfasi: stok.totals.value, degerleme: (await oku(`financial-statements/stock-valuation?date=${yil}-12-31`)).totals.dssMinor / 100, mizan };
  };
  const toplam = tutar => [...tutar.values()].reduce((sum, value) => sum + value, 0);
  const sil = async (o, u) => assert.equal((await o.api.del(at(W(`stock/${u}?force=1`), o.co))).status, 200);
  const geriYukle = async (o, u) => {
    const satir = (await o.api.get(at("/api/admin/trash", o.co))).data.find(row => row.id.endsWith(u));
    assert.equal((await o.api.post(at("/api/admin/trash/restore", o.co), { id: satir.id, force: true })).status, 200);
  };

  it("Ocak'ta elle / Excel'den değişen fiyat, tür değişikliği ve silinip geri yüklenen ürün; Devri Yenile'den sonra da", async () => {
    const o = await ac({ sirket: true });
    const hali = halilar(o);
    const u = {};
    for (const ad of ["yanlis", "zam", "excel", "sonraZam", "fiyatiSilinen", "sonraHizmet", "onceHizmet", "sonraGeri", "yenidenSilinen", "ocaktaGeri"]) u[ad] = await hali();
    o.gun(ARALIK);
    await o.elle(u.yanlis.u, 1000);
    for (const ad of ["sonraGeri", "yenidenSilinen"]) await sil(o, u[ad].u);
    o.gun("2027-01-05");
    await o.elle(u.yanlis.u, 100);
    await o.elle(u.zam.u, 130);
    await o.excel([[u.excel.ad, 140]]);
    await o.kartYaz(u.fiyatiSilinen.u, { unitPrice: "" });
    await o.kartYaz(u.onceHizmet.u, { kind: "service" });
    await sil(o, u.ocaktaGeri.u);
    await o.kilit("2026-12-31");
    await o.elle(u.sonraZam.u, 130);
    await o.kartYaz(u.sonraHizmet.u, { kind: "service" });
    await o.kartYaz(u.onceHizmet.u, { kind: "product" });
    for (const ad of ["sonraGeri", "yenidenSilinen", "ocaktaGeri"]) await geriYukle(o, u[ad].u);
    await sil(o, u.yenidenSilinen.u);
    o.gun("2027-01-08");
    await o.devret();
    const bekle = { yanlis: 2000, zam: 2600, excel: 2800, sonraZam: 2000, fiyatiSilinen: 0, sonraHizmet: 2000, ocaktaGeri: 2000 };
    const bak = async asama => {
      const [tutar, arsiv] = [acilis(o), await arsivde(o, "2026")];
      for (const [ad, deger] of Object.entries(bekle)) assert.deepEqual([tutar.get(u[ad].u) ?? 0, arsiv.urunler[u[ad].u]], [deger, deger], `${asama} · ${ad}: açılış ve arşivin Stok Değeri`);
      assert.deepEqual([toplam(tutar), arsiv.stokSayfasi, arsiv.degerleme, arsiv.mizan], [13400, 13400, 13400, 13400], asama);
    };
    await bak("devir");
    assert.equal((await o.yenile(async () => {})).state, "done");
    await bak("Devri Yenile");
    assert.deepEqual([await o.kart(u.yanlis.u), await o.kart(u.sonraZam.u)], [100, 130], "yeni yılın kartı arşivden etkilenmez");
    await o.kapat();
  });

  it("kilit 31 Aralık'tan sonraki günde, yeniden konmuş ya da geri alınmış; ikinci devir", async () => {
    const o = await ac({ sirket: true });
    const hali = halilar(o);
    const [yanlis, alis] = [(await hali()).u, (await hali()).u];
    o.gun(ARALIK);
    await o.elle(yanlis, 1000);
    o.gun("2027-01-03");
    await o.elle(yanlis, 120);
    await o.kilit("2026-12-31");
    await o.kilit("");
    o.gun("2027-01-04");
    await o.elle(yanlis, 100);
    await o.alis([[alis, 180]], "2027-01-04");
    o.gun("2027-01-06");
    await o.kilit("2027-01-05");
    o.gun("2027-01-08");
    await o.devret();
    const bak = async (yil, tutar) => {
      const { degerleme, mizan } = await arsivde(o, yil);
      assert.deepEqual([toplam(acilis(o)), degerleme, mizan], [tutar, tutar, tutar], yil);
    };
    // 5 Ocak'ta kilitlenen kart Ocak alışının 180'idir; açılış onu okur (20 × 180), arşiv de.
    await bak("2026", 5600);
    o.gun("2027-06-01");
    const paspas = await o.urun("Paspas", 50);
    await o.giris(paspas, 50, "2027-06-01", { qty: 10 });
    o.gun("2027-12-28");
    await o.elle(paspas, 500);
    o.gun("2028-01-05");
    await o.elle(paspas, 55);
    await o.kilit("2027-12-31");
    await o.kilit("2027-11-30");
    await yiliDevret(o.api, o.co, "2027-12-31");
    // Kilit geri alındı: saklanan 55 okunmaz, 31 Aralık'ın fiyatı 500 geçerlidir (S-D4B1-1 = A).
    await bak("2027", 5600 + 180 + 5000);
    await o.kapat();
  });

  // Bu ürünlerin açılışı alışların ortalamasıdır, kart fiyatı ona girmez. HANGİ YANLIŞ KOD GEÇERDİ? Kilitteki fiyatı her ürüne yazan (arşiv 6.000 ve 0), hiçbirine yazmayan (kartlı ürün 2.000)
  // ve yalnız faturaya bakıp önceki yıldan devreden stoğu atlayan (ikinci devirde 6.000) kod kırmızı olur.
  it("içinde faturalı alış olan ürün: kilitten önce elle / Excel'den zam, fiyatı silinen kart, faturalı ve faturasız giriş bir arada; ikinci devir", async () => {
    const o = await ac({ sirket: true });
    const u = {};
    for (const ad of ["elle", "excel", "silinen", "karisik", "zamsiz"]) u[ad] = await o.urun(ad, 250);
    u.kartli = await o.urun("kartli", 100);
    o.gun(ARALIK);
    await o.giris(u.kartli, 100, ARALIK, { qty: 20 });
    await o.giris(u.karisik, 100, ARALIK, { qty: 10 });
    for (const ad of ["elle", "excel", "silinen", "karisik", "zamsiz"]) await o.alis([[u[ad], 250, ad === "karisik" ? 10 : 20]], ARALIK);
    o.gun("2027-01-04");
    for (const ad of ["elle", "karisik"]) await o.elle(u[ad], 300);
    await o.excel([["excel", 300]]);
    await o.kartYaz(u.silinen, { unitPrice: "" });
    await o.elle(u.kartli, 130);
    await o.kilit("2026-12-31");
    o.gun("2027-01-08");
    await o.devret();
    const bak = async (asama, yil, bekle) => {
      const [tutar, arsiv] = [acilis(o), await arsivde(o, yil)];
      const kalem = Object.fromEntries(Object.keys(bekle).map(ad => [ad, [tutar.get(u[ad]), arsiv.urunler[u[ad]]]]));
      assert.deepEqual(kalem, Object.fromEntries(Object.entries(bekle).map(([ad, deger]) => [ad, [deger, deger]])), `${asama}: açılış ve arşivin Stok Değeri`);
      return [toplam(tutar), arsiv.degerleme, arsiv.mizan, arsiv.stokSayfasi];
    };
    const ilk = { elle: 5000, excel: 5000, silinen: 5000, karisik: 5000, zamsiz: 5000, kartli: 2600 };
    assert.deepEqual(await bak("devir", "2026", ilk), [27600, 27600, 27600, 27600]);
    assert.equal((await o.yenile(async () => {})).state, "done");
    assert.deepEqual(await bak("Devri Yenile", "2026", ilk), [27600, 27600, 27600, 27600]);
    o.gun("2027-06-01");
    u.yeni = await o.urun("yeni", 50);
    await o.giris(u.yeni, 50, "2027-06-01", { qty: 10 });
    o.gun("2028-01-05");
    await o.elle(u.zamsiz, 300);
    await o.elle(u.yeni, 55);
    await o.kilit("2027-12-31");
    await yiliDevret(o.api, o.co, "2027-12-31");
    const toplamlar = await bak("ikinci devir", "2027", { zamsiz: 5000, kartli: 2600, yeni: 550 });
    // Stok sayfası miktar × karttır: kartı yıl içinde alış ortalamasından ayrılan ürün orada ayrı görünür (eskiden de öyle), değerleme ve mizan açılışla aynıdır.
    assert.deepEqual(toplamlar.slice(0, 3), [28150, 28150, 28150]);
    await o.kapat();
  });
});

// 2.5.8 (S-258-26 = A). HANGİ YANLIŞ KOD GEÇERDİ? Geri gelen her girişin fiyatını yazan "sonra alış" ve "sonra elle" ürünlerinde (150), yalnız kartı düzelten açılışta (2.100), yeniden
// silineni sayan "yenidenSilinen" ürününde, girişin silinmeden önceki fiyatını okuyan "duzeltilen" ürününde kırmızı olur.
describe("Aralık'ta silinip Ocak'ta Silinenler'den geri yüklenen giriş hiç silinmemiş gibidir", () => {
  const kur = async (o, hali, aralik = async () => {}) => {
    const { u } = await hali();
    const g = await o.giris(u, 150, ARALIK);
    await o.girisSil(u, g);
    await aralik(u);
    return { u, g };
  };
  const arsivDegeri = async (o, urun) => (await must("arşivin stoku", o.api.get(`${at("/api/workspace/stock?limit=100", o.co)}&hofArchive=2026`))).items.find(item => item.id === urun)?.value;
  for (const kilitli of [false, true]) {
    it(`20 × 100 + 1 × 150: açılış ve arşiv 3.150${kilitli ? " (31 Aralık kilitli)" : ""}; araya giren Ocak alışı iptal edilince kart 150`, async () => {
      const o = await ac({ sirket: true });
      const hali = halilar(o);
      o.gun(ARALIK);
      const s = {
        yalin: await kur(o, hali),
        ocakAlisi: await kur(o, hali),
        sonraElle: await kur(o, hali, u => o.elle(u, 120)),
        sonraAlis: await kur(o, hali, u => o.alis([[u, 130]], ARALIK)),
        yenidenSilinen: await kur(o, hali),
        duzeltilen: await kur(o, hali),
      };
      o.gun("2027-01-04");
      const ocak = await o.alis([[s.ocakAlisi.u, 180]], "2027-01-04");
      for (const { g } of Object.values(s)) await o.geriYukle(g);
      await o.girisSil(s.yenidenSilinen.u, s.yenidenSilinen.g);
      await o.girisDuzelt(s.duzeltilen.u, s.duzeltilen.g, { unitPrice: "160" });
      if (kilitli) {
        await o.kilit("2026-12-31");
        assert.deepEqual(Object.values(s).map(({ u }) => donmus(o, u)), [150, 150, 120, 130, 100, 160], "kilidin sakladığı fiyat");
      }
      const kart = async () => Promise.all(Object.values(s).map(({ u }) => o.kart(u)));
      assert.deepEqual(await kart(), [150, 180, 120, 130, 100, 160], "devirden önce");
      o.gun("2027-01-08");
      await o.devret();
      const bekle = [3150, 3150, 2520, 2860, 2000, 3360];
      const bak = async asama => {
        const tutar = acilis(o);
        assert.deepEqual(Object.values(s).map(({ u }) => tutar.get(u)), bekle, `${asama}: açılış`);
        assert.deepEqual(await Promise.all(Object.values(s).map(({ u }) => arsivDegeri(o, u))), bekle, `${asama}: arşiv`);
      };
      await bak("devir");
      const kilim = await o.urun("Kilim", 50);
      assert.equal((await o.yenile(async () => {})).state, "done");
      await bak("Devri Yenile");
      await o.iptal(ocak);
      for (const { u } of [...Object.values(s), { u: kilim }]) await o.iptal(await o.alis([[u, 1000]], "2027-01-08"));
      assert.deepEqual(await kart(), [150, 150, 120, 130, 100, 160], "Ocak alışı ve yanlış alışlar iptal");
      await o.kapat();
    });
  }

  it("Stok Yönetimi yetkisi olmayan kullanıcı geri yükleyince de kart 150, açılış 3.150; onun karta yazmamış girişi geri gelince kart 100 kalır", async () => {
    const o = await ac({ sirket: true });
    const kim = await o.yetkisiz();
    const hali = halilar(o);
    o.gun(ARALIK);
    const { u, g } = await kur(o, hali);
    const kendi = (await hali()).u;
    const giris = await o.giris(kendi, 150, ARALIK, { kim });
    assert.equal(await o.kart(kendi), 100, "yetkisiz kullanıcının girişi karta yazmaz");
    await o.girisSil(kendi, giris);
    o.gun("2027-01-04");
    await o.geriYukle(g, kim);
    await o.geriYukle(giris);
    assert.deepEqual([await o.kart(u), await o.kart(kendi)], [150, 100]);
    o.gun("2027-01-08");
    await o.devret();
    const tutar = acilis(o);
    assert.deepEqual([tutar.get(u), tutar.get(kendi)], [3150, 2100]);
    assert.deepEqual([await arsivDegeri(o, u), await arsivDegeri(o, kendi)], [3150, 2100], "arşiv");
    await o.kapat();
  });

  it("kilitli yıl değişmez: kilitten sonra geri yüklenemez, saklanan fiyat aynı kalır; kilit açılıp yeniden konunca 150", async () => {
    const o = await ac({ sirket: true });
    const hali = halilar(o);
    o.gun(ARALIK);
    const { u, g } = await kur(o, hali);
    o.gun("2027-01-04");
    await o.kilit("2026-12-31");
    await assert.rejects(o.geriYukle(g), /kapatılmış \(kilitli\) dönemdir/);
    assert.deepEqual([donmus(o, u), await o.kart(u)], [100, 100]);
    await o.kilit("");
    await o.geriYukle(g);
    await o.kilit("2026-12-31");
    assert.equal(donmus(o, u), 150);
    await o.kapat();
  });

  it("2.5.7 ile devredilmiş dosya kendiliğinden değişmez; Devri Yenile açılışı 3.150 yapar", { skip: tagsAvailable(["v2.5.7"]) ? false : "v2.5.7 etiketi yok" }, async () => {
    let o = await ac({ sirket: true, surum: "v2.5.7" });
    const hali = halilar(o);
    o.gun(ARALIK);
    const { u } = await kur(o, hali);
    // Araya giren Ocak alışı devirden sonra iptal edilmiş: kart 31 Aralık'ın yanlış 100'ündedir, düşmüş bir belgenin fiyatı değildir (yöneticiye sorulmaz); Devri Yenile düzeltir.
    const araya = await kur(o, hali);
    const kilim = await o.urun("Kilim", 50);
    o.gun("2027-01-04");
    const ocak = await o.alis([[araya.u, 180]], "2027-01-04");
    for (let n = 0; n < 2; n += 1) await o.geriYukle();
    o.gun("2027-01-08");
    await o.devret();
    await o.iptal(ocak);
    await o.kapat();
    o = await ac({ onceki: o, gun: "2027-01-10" });
    assert.deepEqual([acilis(o).get(u), await o.kart(u)], [2100, 150], "açılış olduğu gibi");
    assert.deepEqual([acilis(o).get(araya.u), await o.kart(araya.u)], [2100, 100], "açılış ve kart olduğu gibi");
    assert.equal((await o.yenile(y => y.alis([[kilim, 60]], ARALIK))).state, "done");
    assert.deepEqual([acilis(o).get(u), await o.kart(u)], [3150, 150]);
    assert.deepEqual([acilis(o).get(araya.u), await o.kart(araya.u)], [3150, 150]);
    await o.kapat();
  });
});

describe("Ocak'ta girilen Aralık belgesi", () => {
  it("devirli dosya devirsizle aynı: belge budansa da yazdığı fiyat yeni yılın kartında kalır; Devri Yenile onu korur, oturumun fiyatı kesim gününündür", async () => {
    const o = await ac({ sirket: true });
    const hali = halilar(o);
    const u = {};
    for (const ad of ["alis", "giris", "eklenen", "arada", "elle", "geriGelen", "oturum", "oturumIptal", "oturumElle", "aradaOturum", "aradaDuzelt", "geriAlinan", "gecOnce", "yalnizElle", "gecIptal"]) u[ad] = (await hali()).u;
    const kilim = await o.urun("Kilim", 50);
    o.gun(ARALIK);
    const eski = await o.alis([[kilim, 60]], ARALIK);
    await o.girisSil(u.geriGelen, await o.giris(u.geriGelen, 110, ARALIK));
    const fiyatsiz = await o.urun("Fiyatsız Halı", "");
    const hareket = await o.giris(fiyatsiz, "", ARALIK, { qty: 5 });
    o.gun("2027-01-04");
    await o.alis([[u.alis, 120]], ARALIK);
    await o.giris(u.giris, 120, ARALIK);
    await o.duzenle(eski, [[kilim, 60], [u.eklenen, 120]]);
    await o.alis([[u.arada, 180]], "2027-01-04");
    const ocak = await o.alis([[u.oturumIptal, 180]], "2027-01-04");
    const ocakAlislari = [];
    for (const ad of ["aradaOturum", "aradaDuzelt", "geriAlinan", "gecIptal"]) ocakAlislari.push(await o.alis([[u[ad], 180]], "2027-01-04"));
    const gec = {};
    for (const ad of ["arada", "elle", "oturum", "oturumIptal", "oturumElle", "aradaOturum", "aradaDuzelt", "gecOnce", "gecIptal"]) gec[ad] = await o.alis([[u[ad], 120]], ARALIK);
    ocakAlislari.push(await o.alis([[u.gecOnce, 180]], "2027-01-04"));
    await o.elle(u.elle, 150);
    await o.geriYukle();
    await o.girisDuzelt(fiyatsiz, hareket, { unitPrice: "110" });
    Object.assign(u, { fiyatsiz });
    const yanlis = async (ad, bekle) => {
      const kart = async () => Object.fromEntries(await Promise.all(Object.keys(bekle).map(async k => [k, await o.kart(u[k])])));
      assert.deepEqual(await kart(), bekle, ad);
      for (const k of Object.keys(bekle)) await o.iptal(await o.alis([[u[k], 1000]], "2027-01-04"));
      assert.deepEqual(await kart(), bekle, `${ad}: yanlış alış iptal`);
    };
    const bekle = { alis: 120, giris: 120, eklenen: 120, arada: 120, elle: 150, geriGelen: 110, oturum: 120, oturumIptal: 120, oturumElle: 120, fiyatsiz: 110, aradaOturum: 120, aradaDuzelt: 120, geriAlinan: 180, gecOnce: 180, yalnizElle: 100, gecIptal: 120 };
    await yanlis("devirden önce", bekle);
    o.gun("2027-01-08");
    await o.devret();
    await yanlis("devirden sonra", bekle);
    o.gun("2027-01-10");
    let eklenen;
    const sonuc = await o.yenile(async y => {
      await y.alis([[u.oturum, 95]], ARALIK);
      for (const ad of ["aradaOturum", "gecOnce", "gecIptal"]) await y.alis([[u[ad], 95]], ARALIK);
      await y.duzenle(gec.aradaDuzelt, [[u.aradaDuzelt, 95]]);
      eklenen = await y.alis([[u.geriAlinan, 95]], ARALIK);
      await y.iptal(gec.oturumIptal);
      for (const ad of ["oturumElle", "yalnizElle"]) await y.elle(u[ad], 130);
    });
    assert.equal(sonuc.state, "done", JSON.stringify(sonuc.nedenler || []).slice(0, 500));
    // aradaOturum: Ocak'ın 180'inin üstüne yazılmış 120 yeni yılın sırasındadır, oturumda girilen 95 ondan öncedir.
    await yanlis("Devri Yenile'den sonra", { ...bekle, oturum: 95, oturumIptal: 180, oturumElle: 130, aradaDuzelt: 95, yalnizElle: 130 });
    await o.iptal(ocak);
    assert.equal(await o.kart(u.oturumIptal), 100, "Ocak alışı da iptal: iki belge de kalmadı");
    o.gun("2027-01-12");
    const iki = await o.yenile(async y => {
      await y.alis([[kilim, 65]], ARALIK);
      await y.iptal(eklenen);
      await y.iptal(gec.gecIptal);
    });
    assert.equal(iki.state, "done", JSON.stringify(iki.nedenler || []).slice(0, 500));
    await yanlis("ikinci Devri Yenile'den sonra", { ...bekle, oturum: 95, oturumIptal: 100, oturumElle: 130, aradaDuzelt: 95, yalnizElle: 130, gecIptal: 180 });
    for (const id of ocakAlislari) await o.iptal(id);
    assert.deepEqual([await o.kart(u.aradaOturum), await o.kart(u.aradaDuzelt), await o.kart(u.geriAlinan), await o.kart(u.gecOnce), await o.kart(u.gecIptal)], [120, 95, 100, 95, 95], "Ocak alışları da iptal: birinci oturumda girilip ikincide iptal edilen 95 kalmaz; üstüne alış yazılmamış geç belgenin yerine oturumun fiyatı geçer");
    await o.kapat();
  });
});

describe("Kartın kendi yenilenmesi Excel yüklemesinin sanılmaz", () => {
  it("giriş silinir / düzeltilir, Düzenle yapılır, ardından BAŞKA ürünün Excel'i yüklenir: kart, kilit ve Devri Yenile", async () => {
    const o = await ac({ sirket: true });
    const hali = halilar(o);
    const u = {};
    for (const ad of ["sil", "duzelt", "duzenle", "geri", "kilit", "ikiExcel"]) u[ad] = await hali();
    const baska = await hali();
    const [kilim, excel] = [await o.urun("Kilim", 50), fiyat => o.excel([[baska.ad, fiyat]])];
    o.gun(ARALIK);
    const alis = await o.alis([[u.sil.u, 120]], ARALIK);
    await o.girisSil(u.sil.u, await o.giris(u.sil.u, 1000, ARALIK));
    await excel(71);
    await o.iptal(alis);
    const giris = await o.giris(u.duzelt.u, 1000, ARALIK);
    await o.girisDuzelt(u.duzelt.u, giris, { unitPrice: "110" });
    await excel(72);
    await o.girisDuzelt(u.duzelt.u, giris, { unitPrice: "115" });
    const dogru = await o.alis([[u.duzenle.u, 120]], ARALIK);
    await o.duzenle(await o.alis([[u.duzenle.u, 1000]], ARALIK), [[kilim, 60]]);
    await excel(73);
    await o.iptal(dogru);
    const donen = await o.giris(u.geri.u, 110, ARALIK);
    await o.girisSil(u.geri.u, donen);
    await o.geriYukle();
    await excel(74);
    await o.girisSil(u.geri.u, donen);
    assert.deepEqual([await o.kart(u.sil.u), await o.kart(u.duzelt.u), await o.kart(u.duzenle.u), await o.kart(u.geri.u)], [100, 115, 100, 100]);
    o.gun("2027-01-04");
    await o.alis([[u.kilit.u, 180]], "2027-01-04");
    await o.girisSil(u.kilit.u, await o.giris(u.kilit.u, 1000, "2027-01-04"));
    for (const fiyat of [130, 140]) await o.excel([[u.ikiExcel.ad, fiyat]]);
    await o.alis([[u.ikiExcel.u, 180]], "2027-01-04");
    await excel(75);
    await o.kilit("2026-12-31");
    assert.deepEqual([donmus(o, u.kilit.u), donmus(o, u.ikiExcel.u), donmus(o, baska.u)], [100, 140, 75], "kilit: yalnız ürünün KENDİ Excel fiyatı (sonuncusu) geçerlidir");
    await o.kilit("");
    o.gun("2027-01-08");
    await o.devret();
    assert.equal(acilis(o).get(u.kilit.u), 2000);
    await o.alis([[u.sil.u, 150]], "2027-01-08");
    await o.girisSil(u.sil.u, await o.giris(u.sil.u, 1000, "2027-01-08"));
    await excel(76);
    o.gun("2027-01-10");
    const sonuc = await o.yenile(y => y.alis([[u.sil.u, 95]], ARALIK));
    assert.equal(sonuc.state, "done", JSON.stringify(sonuc.nedenler || []).slice(0, 500));
    assert.equal(await o.kart(u.sil.u), 150);
    await o.kapat();
  });
});

describe("Devri Yenile ve Alış Fiyatı (S-YEN-1 = A yalnız elle / Excel'den değişen fiyatı durdurur)", () => {
  it("Ocak alışı durağa düşmez; duran alış yoksa Aralık'ın yeni fiyatı gelir ve sonraki iptalde kart ona döner; elle değişen fiyat durdurur", async () => {
    const o = await ac({ sirket: true, gun: "2026-12-20" });
    const u = {};
    for (const ad of ["durur", "iptal", "sonra", "elle"]) {
      u[ad] = await o.urun(`Ürün ${ad}`, 80);
      await o.giris(u[ad], 80, "2026-12-20", { qty: 20 });
      await o.alis([[u[ad], 90]], "2026-12-20");
    }
    o.gun("2027-01-05");
    await o.devret();
    const ocak = await o.alis([[u.durur, 150]], "2027-01-05");
    await o.iptal(await o.alis([[u.iptal, 150]], "2027-01-05"));
    assert.deepEqual([await o.kart(u.durur), await o.kart(u.iptal)], [150, 90]);
    o.gun("2027-01-06");
    const bir = await o.yenile(async y => {
      for (const ad of ["durur", "iptal", "sonra"]) await y.alis([[u[ad], 95]], "2026-12-31");
    });
    assert.equal(bir.state, "done", JSON.stringify(bir.nedenler || []).slice(0, 500));
    assert.deepEqual([await o.kart(u.durur), await o.kart(u.iptal), await o.kart(u.sonra)], [150, 95, 95]);
    await o.iptal(ocak);
    await o.iptal(await o.alis([[u.sonra, 160]], "2027-01-06"));
    assert.deepEqual([await o.kart(u.durur), await o.kart(u.sonra)], [95, 95], "yenilemeden sonraki iptal: taban Aralık'ın düzeltilmiş fiyatı");
    await o.elle(u.elle, 130);
    o.gun("2027-01-07");
    const iki = await o.yenile(y => y.alis([[u.elle, 95]], "2026-12-31"));
    assert.deepEqual([iki.state, (iki.nedenler || []).map(row => row.kod)], ["oturum", ["yenile:iki-yerde"]]);
    await o.kapat();
  });

  // 2.5.8 (13/3-p2.8). HANGİ YANLIŞ KOD GEÇERDİ? Oturumun kartını okuyan "geç belge" ve "yalnız not" ürünlerinde (180), yeni yılın kartına hiç dokunmayan "yeni alış" ve "giriş düzeltilir" ürünlerinde,
  // yalnız Ocak'ta girilen Aralık belgesine bakan "Aralık alışı" ürününde (140), önceki oturumun fiyatını kaynak sayan ikinci yenilemede (95) kırmızı olur.
  it("Ocak alışı yeni yılda, Aralık belgesi oturumda iptal edilir: kart iptal edilmiş alışın fiyatına dönmez", async () => {
    const o = await ac({ sirket: true });
    const hali = halilar(o);
    const [u, gec, ocak] = [{}, {}, []];
    for (const ad of ["gecBelge", "notlu", "aralikAlisi", "yalnizNot", "yeniAlis", "girisDuzelir", "duranAlis"]) u[ad] = (await hali()).u;
    o.gun(ARALIK);
    gec.aralikAlisi = await o.alis([[u.aralikAlisi, 140]], ARALIK);
    gec.girisDuzelir = await o.giris(u.girisDuzelir, 140, ARALIK);
    o.gun("2027-01-04");
    for (const ad of Object.keys(u)) {
      const id = await o.alis([[u[ad], 180]], "2027-01-04");
      if (ad !== "duranAlis") ocak.push(id);
    }
    for (const ad of ["gecBelge", "notlu", "duranAlis"]) gec[ad] = await o.alis([[u[ad], 140]], "2026-12-20");
    const ocakElle = (await hali()).u;
    await o.elle(ocakElle, 150);
    ocak.push(await o.alis([[ocakElle, 180]], "2027-01-04"));
    o.gun("2027-01-08");
    await o.devret();
    for (const id of ocak) await o.iptal(id);
    const kartlar = async () => Object.fromEntries(await Promise.all(Object.keys(u).map(async ad => [ad, await o.kart(u[ad])])));
    assert.deepEqual(await kartlar(), { gecBelge: 140, notlu: 140, aralikAlisi: 140, yalnizNot: 100, yeniAlis: 100, girisDuzelir: 140, duranAlis: 140 });
    o.gun("2027-01-10");
    let eklenen;
    const bir = await o.yenile(async y => {
      for (const ad of ["gecBelge", "notlu", "aralikAlisi", "duranAlis"]) await y.iptal(gec[ad]);
      for (const ad of ["notlu", "yalnizNot"]) await y.kartYaz(u[ad], { note: "Sayıldı" });
      eklenen = await y.alis([[u.yeniAlis, 95]], ARALIK);
      await y.elle(ocakElle, 130);
      await y.girisDuzelt(u.girisDuzelir, gec.girisDuzelir, { unitPrice: "95" });
    });
    assert.equal(bir.state, "done", JSON.stringify(bir.nedenler || []).slice(0, 500));
    const bekle = { gecBelge: 100, notlu: 100, aralikAlisi: 100, yalnizNot: 100, yeniAlis: 95, girisDuzelir: 95, duranAlis: 180 };
    assert.deepEqual(await kartlar(), bekle);
    assert.equal(await o.kart(ocakElle), 130, "oturumda elle yazılan fiyat");
    assert.deepEqual([(await o.oku(u.notlu)).note, acilis(o).get(u.gecBelge), acilis(o).get(u.aralikAlisi)], ["Sayıldı", 2000, 2000]);
    for (const ad of Object.keys(u)) await o.iptal(await o.alis([[u[ad], 1000]], "2027-01-10"));
    assert.deepEqual(await kartlar(), bekle, "yanlış alış iptal");
    o.gun("2027-01-12");
    assert.equal((await o.yenile(y => y.iptal(eklenen))).state, "done");
    assert.deepEqual(await kartlar(), { ...bekle, yeniAlis: 100 }, "ikinci Devri Yenile: önceki oturumun alışı da iptal");
    await o.kapat();
  });

  // HANGİ YANLIŞ KOD GEÇERDİ? Aralık'ta düşmüş belgesi olan her ürünü "yöneticiye sorulacak" sayan kod ikisinde de (180), düşen fiyatı yalnız sayıca karşılaştıran "aynı fiyat" ürününde kırmızı olur.
  it("Aralık'ta düşmüş alışı olan ama kartı doğru olan ürün: önceki oturumun alışı ikinci Devri Yenile'de iptal edilince kart 31 Aralık'ın 120'sine döner", async () => {
    const o = await ac({ sirket: true });
    const hali = halilar(o);
    const [yanlis, ocak, eklenen, u] = [[], [], [], [(await hali()).u, (await hali()).u]];
    o.gun(ARALIK);
    for (const urun of u) {
      await o.elle(urun, 120);
      yanlis.push(await o.alis([[urun, 140]], ARALIK));
    }
    o.gun("2027-01-03");
    for (const id of yanlis) await o.iptal(id);
    for (const urun of u) ocak.push(await o.alis([[urun, 180]], "2027-01-03"));
    o.gun("2027-01-08");
    await o.devret();
    for (const id of ocak) await o.iptal(id);
    const kartlar = async () => [await o.kart(u[0]), await o.kart(u[1])];
    assert.deepEqual(await kartlar(), [120, 120]);
    o.gun("2027-01-10");
    // İkincinin yeni alışı, düşmüş alışla aynı fiyattadır.
    assert.equal((await o.yenile(async y => { for (const [n, fiyat] of [95, 140].entries()) eklenen.push(await y.alis([[u[n], fiyat]], ARALIK)); })).state, "done");
    assert.deepEqual(await kartlar(), [95, 140]);
    o.gun("2027-01-12");
    assert.equal((await o.yenile(async y => { for (const id of eklenen) await y.iptal(id); })).state, "done");
    assert.deepEqual([await kartlar(), u.map(urun => acilis(o).get(urun))], [[120, 120], [2400, 2400]]);
    await o.kapat();
  });
});

describe("Eski sürümün verisi", () => {
  const ETIKETLER = ["v2.5.1", "v2.5.6"];
  it("2.5.1'de iptal edilmiş 1.000 varken 110 iptal: 100; 2.5.6'nın Excel'i, sildiği fatura ve yanlış alışı bu sürümde okunur", { skip: tagsAvailable(ETIKETLER) ? false : `${ETIKETLER.join(", ")} etiketi yok` }, async () => {
    let o = await ac({ surum: "v2.5.1" });
    const eski = await o.urun("Eski Halı", 90, { openingQty: "20" });
    await o.alis([[eski, 100]], "2026-12-05");
    await o.iptal(await o.alis([[eski, 1000]], "2026-12-05"));
    const excelli = await o.urun("Eski Excel Halı", 90);
    await o.alis([[excelli, 100]], "2026-12-05");
    await o.excel([["Eski Excel Halı", 130]]);
    const ikiExcel = await o.urun("İki Excel Halı", 90);
    await o.alis([[ikiExcel, 130]], "2026-12-05");
    await o.excel([["İki Excel Halı", 150]]);
    const yalniz = await o.urun("Belgesiz Halı", 90);
    await o.iptal(await o.alis([[yalniz, 1000]], "2026-12-05"));
    await o.kapat();
    o = await ac({ onceki: o, surum: "v2.5.6", gun: "2026-12-10" });
    await o.iptal(await o.alis([[ikiExcel, 150]], "2026-12-10")); // dosyada henüz fiyat geçmişi yokken
    const excel = await o.urun("Excel Halı", 100);
    const silinen = await o.urun("Silinen Halı", 100);
    const kilit = await o.urun("Kilit Halı", 100);
    for (const u of [excel, silinen, kilit]) await o.giris(u, 100, "2026-12-10", { qty: 20 });
    await o.excel([["Excel Halı", 130]]);
    const yanlis = await o.alis([[excel, 1000]], "2026-12-10");
    await o.sil(await o.alis([[silinen, 1000]], "2026-12-10"));
    await o.iptal(await o.alis([[kilit, 1000]], "2026-12-10"));
    const ayni = await o.urun("Aynı Fiyat Halı", 100);
    await o.iptal(await o.alis([[ayni, 100]], "2026-12-10"));
    await o.kapat();
    o = await ac({ onceki: o, gun: "2026-12-20" });
    await o.iptal(await o.alis([[eski, 110]], "2026-12-20"));
    await o.iptal(await o.alis([[yalniz, 110]], "2026-12-20"));
    await o.iptal(await o.alis([[excelli, 1000]], "2026-12-20"));
    await o.iptal(yanlis);
    for (const u of [ikiExcel, ayni]) await o.iptal(await o.alis([[u, 1000]], "2026-12-20"));
    assert.deepEqual([await o.kart(ikiExcel), await o.kart(ayni)], [150, 100], "fiyatı karttakiyle aynı olan alış kartı değiştirmemişti");
    assert.deepEqual([await o.kart(eski), await o.kart(yalniz), await o.kart(excel), await o.kart(excelli)], [100, 110, 130, 130], "önceki fiyatı bilinmeyen kart olduğu gibi kalır");
    o.gun("2027-01-04");
    await o.kilit("2026-12-31");
    const saklanan = urun => o.srv.app.db.prepare("SELECT unit_price AS p FROM ledger_valuation_cards WHERE item_id = ? ORDER BY run DESC LIMIT 1").get(urun).p;
    assert.deepEqual([saklanan(silinen), saklanan(kilit)], [100, 100], "2.5.6'da silinen / iptal edilen alışın fiyatı 31 Aralık'a yazılmaz");
    await o.kapat();
  });

  it("2.5.1'den doğrudan geçiş: eski yanlış alış iptal edilince önceki alışın fiyatı döner; araya eski Excel girmişse kart olduğu gibi kalır", { skip: tagsAvailable(["v2.5.1"]) ? false : "v2.5.1 etiketi yok" }, async () => {
    let o = await ac({ surum: "v2.5.1" });
    const [excelli, faturali, girisli, urunu] = [await o.urun("Excel Halı", 100), await o.urun("Halı", 100), await o.urun("Kilim", 100), await o.urun("Yanlış Ürün", 100)];
    await o.alis([[excelli, 130]], "2026-12-05");
    await o.excel([["Excel Halı", 150]]);
    for (const u of [faturali, urunu]) await o.alis([[u, 130]], "2026-12-05");
    await o.giris(girisli, 130, "2026-12-05");
    const baska = await o.alis([[urunu, 1000]], "2026-12-05");
    const esit = await o.urun("Eşit Halı", 100);
    const [ilk] = [await o.alis([[esit, 130]], "2026-12-05"), await o.alis([[esit, 130]], "2026-12-05")];
    const yanlis = [await o.alis([[faturali, 1000]], "2026-12-05"), await o.alis([[girisli, 1000]], "2026-12-05")];
    await o.kapat();
    o = await ac({ onceki: o, gun: "2026-12-20" });
    await o.iptal(await o.alis([[excelli, 150]], "2026-12-20"));
    await o.duzenle(baska, [[girisli, 1000]]);
    for (const id of [baska, ...yanlis]) await o.iptal(id);
    assert.deepEqual([await o.kart(excelli), await o.kart(faturali), await o.kart(girisli), await o.kart(urunu)], [150, 130, 130, 130]);
    await o.duzenle(ilk, [[esit, 140]]);
    await o.iptal(await o.alis([[esit, 1000]], "2026-12-20"));
    assert.equal(await o.kart(esit), 130, "S-258-25: eski sürümün aynı fiyatlı iki alışından eskisi düzeltilir");
    await o.iptal(await o.alis([[excelli, 150]], "2026-12-20"));
    await o.iptal(await o.alis([[excelli, 1000]], "2026-12-20"));
    assert.equal(await o.kart(excelli), 150, "fiyatı karttakiyle aynı olan alış kartı değiştirmemişti");
    await o.kapat();
  });

  it("2.5.6 ile devredilmiş dosya: Ocak alışı iptal edilince 31 Aralık'ın fiyatı; Devri Yenile durmaz, Aralık'ın yeni fiyatı gelir", { skip: tagsAvailable(["v2.5.6"]) ? false : "v2.5.6 etiketi yok" }, async () => {
    let o = await ac({ surum: "v2.5.6", sirket: true, gun: "2026-12-20" });
    const [iptal, durur] = [await o.urun("Halı", 80), await o.urun("Kilim", 80)];
    for (const u of [iptal, durur]) {
      await o.giris(u, 80, "2026-12-20", { qty: 20 });
      await o.alis([[u, 90]], "2026-12-20");
    }
    o.gun("2027-01-03");
    const once = await o.alis([[iptal, 150]], "2027-01-03");
    o.gun("2027-01-05");
    await o.devret();
    const sonra = await o.alis([[durur, 150]], "2027-01-05");
    await o.kapat();
    o = await ac({ onceki: o, gun: "2027-01-06" });
    await o.iptal(once);
    assert.deepEqual([await o.kart(iptal), await o.kart(durur)], [90, 150]);
    const sonuc = await o.yenile(async s => {
      for (const u of [iptal, durur]) await s.alis([[u, 95]], "2026-12-31");
    });
    assert.equal(sonuc.state, "done", JSON.stringify(sonuc.nedenler || []).slice(0, 500));
    assert.deepEqual([await o.kart(iptal), await o.kart(durur)], [95, 150]);
    await o.iptal(sonra);
    assert.equal(await o.kart(durur), 95);
    await o.kapat();
  });
});

describe("Excel yüklemesinin izi", () => {
  it("fiyatı karttakiyle aynı gelen ürün yalnız fiyat duran bir alıştan geliyorsa ve bir kez anılır: her gün yüklenen liste geçmişi şişirmez", async () => {
    const o = await ac();
    const [alisli, alissiz] = [await o.urun("Halı", 100), await o.urun("Kilim", 100)];
    const alis = await o.alis([[alisli, 130]], "2026-12-05");
    for (let n = 0; n < 3; n += 1) await o.excel([["Halı", 130], ["Kilim", 100]]);
    await o.alis([[alissiz, 100]], "2026-12-05");
    await o.excel([["Halı", 130], ["Kilim", 100]]);
    const izler = o.srv.app.db.prepare("SELECT payload_json AS p FROM audit_events WHERE type = 'stock.imported' ORDER BY rowid").all().map(row => JSON.parse(row.p).samePrice || []);
    assert.deepEqual(izler, [[alisli], [], [], [alissiz]]);
    await o.iptal(alis);
    assert.equal(await o.kart(alisli), 130, "fiyat artık Excel'indir");
    await o.kapat();
  });
});

describe("Şirket Verisini Sıfırla", () => {
  it("Tüm Hareketleri Sil'den sonra yanlış alış iptal: kart sıfırlama anındaki fiyatına döner, silinen dönemin fiyatına değil", async () => {
    const o = await ac({ sirket: true });
    const u = await o.urun("Halı", 100);
    await o.alis([[u, 120]], "2026-12-05");
    await o.elle(u, 150);
    await o.sifirla();
    assert.equal(await o.kart(u), 150);
    await o.iptal(await o.alis([[u, 1000]], "2026-12-05"));
    assert.equal(await o.kart(u), 150);
    await o.kapat();
  });
});

describe("G13 açılış stokunun düzeltilmesi", () => {
  it("açılışa tutar yazılmaz: Toplam Giriş açılış kadar büyümez; peşine çevrilince tutarı yazılır", async () => {
    const o = await ac();
    const u = await o.urun("Çay", 80, { openingQty: "6" });
    const [hareket] = (await o.oku(u)).moves;
    assert.deepEqual([hareket.amount, (await o.oku(u)).inAmount], [0, 0]);
    await o.girisDuzelt(u, hareket.id, { qty: "7", note: "Sayım" });
    const sonra = await o.oku(u);
    assert.deepEqual([sonra.qty, sonra.inAmount, sonra.value, sonra.moves[0].amount], [7, 0, 560, 0]);
    await o.girisDuzelt(u, hareket.id, { pay: "cash", cashForce: true, note: "Alım" });
    assert.equal((await o.oku(u)).inAmount, 560);
    await integrityOk(o.api, "G13");
    await o.kapat();
  });
});
