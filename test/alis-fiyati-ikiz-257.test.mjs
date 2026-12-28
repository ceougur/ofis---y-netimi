// 2.5.7 P2 — Alış Fiyatı'nın İKİZ KARŞILAŞTIRMASI (prensip §2 2c): aynı rastgele dizi iki üründe yürür; birinde ayrıca yanlış alışlar ve girişler yazılıp geri alınır (İptal, Sil, Düzenle ile başka
// ürüne, giriş silme), ikizinde hiç yazılmaz. Sonunda kart, Dönem Kilidi'nin sakladığı fiyat, 1 Ocak açılışı ve devirden sonra iptal edilen Ocak alışının ardından kart kuruşu kuruşuna aynıdır.
// Yeni bir fiyat kaynağı ya da geri alma yolu ekleyen paket kendi adımını buraya ekler.
// İSTİSNA (sayılır, ders 62): karta ELLE, o anda zaten yazan fiyat yeniden yazılırsa program iz bırakmaz (değişiklik yok); iki karttan yalnız birinde öyleyse ikizler ayrılabilir. Alışın Düzenle'si karta
// yalnız kart o an belgenin eski fiyatını taşıyorsa yazar (editedCardPrice): yanlış belge bu eşitliği rastlantıyla KURARSA kart doğru belgenin yeni fiyatını alır ve çift sayılmaz (bozarsa sayılır).
// Eski kodda (v2.5.6) KIRMIZI: aynı tohumlarda ölçümlerin üçte bire yakını ayrılır. 25751, 25754 ve 25970: Ocak'ta girilen Aralık belgesini devirde unutan ya da kartın yenilenmesini Excel sanan kod da ayrılır; 25949: kart yeni
// fiyata eşit diye onu Düzenle'nin yazdığını sanan kod.
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { liveOf } from "./fixtures/devir-d4c1-ortak.mjs";
import { read } from "./fixtures/d4c2-yenile-ortak.mjs";
import { ofis } from "./fixtures/alis-fiyati-257.mjs";

const acik = new Set();
after(async () => {
  for (const o of acik) await o.kapat().catch(() => null);
});
const ayni = (a, b) => Math.abs((Number(a) || 0) - (Number(b) || 0)) < 0.00005;
// Az sayıda fiyat: aynı fiyatın birden çok kaynaktan gelmesi (alış 130, Excel 130) sık çıkar.
const HAVUZ = [90, 100, 110, 130, 150, 1000, 0.012, 0.016];

async function dizi(tohum, { cift = 12, havuz = false } = {}) {
  let s = tohum;
  const r = n => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return Math.floor(s / 65536) % n;
  };
  const fiyat = () => (havuz ? HAVUZ[r(HAVUZ.length)] : Math.round((50 + r(90000) / 100) * (r(6) ? 1 : 0.0001) * 10000) / 10000);
  const o = await ofis({ sirket: true, gun: "2026-12-05" });
  acik.add(o);
  let gun = "2026-12-05";
  const depocu = await o.depocu();
  const baska = await o.urun("Başka", 5);
  const ciftler = [];
  for (let i = 0; i < cift; i += 1) {
    const acilis = r(2) ? "2000" : "";
    const ilk = r(5) ? fiyat() : "";
    ciftler.push({ U: await o.urun(`U${i}`, ilk, { openingQty: acilis }), T: await o.urun(`T${i}`, ilk, { openingQty: acilis }), i, dogru: [], yanlis: [], adim: [`kart ${ilk}${acilis && " açılışlı"}`], istisna: false });
  }
  const geriAl = async (c, d) => {
    if (d.tur === "giriş") await o.girisSil(c.U, d.id);
    else {
      const yol = r(4);
      if (yol === 0) await o.sil(d.id);
      else if (yol === 1) await o.duzenle(d.id, [[baska, 7, 100]]);
      else await o.iptal(d.id);
    }
    c.adim.push(`GERİ ${d.tur} ${d.f}`);
  };
  const adim = async c => {
    let f = fiyat();
    const k = r(13);
    // Ocak'ta girilen belgelerin üçte biri Aralık tarihlidir (fatura geç gelir): devirle budanır, yazdığı fiyat yeni yılın kartında kalır.
    const tarih = gun > "2027" && r(3) === 0 ? "2026-12-20" : gun;
    const ikisi = async is => [await is(c.U), await is(c.T)];
    if (k < 2) {
      const once = r(4) === 0 ? fiyat() : 0;
      const bedelsiz = r(3) === 0;
      c.dogru.push({ tur: "alış", f, tek: !once, id: await ikisi(u => o.alis([...(once ? [[u, once, 100]] : []), [u, f, 100], ...(bedelsiz ? [[u, 0, 1]] : [])], tarih)) });
    } else if (k === 2) c.dogru.push({ tur: "giriş", f, id: await ikisi(u => o.giris(u, f, tarih, { qty: 100 })) });
    else if (k === 3) {
      if (ayni(await o.kart(c.U), f) || ayni(await o.kart(c.T), f)) c.istisna = true;
      await ikisi(u => o.elle(u, f));
    } else if (k < 7) c.yanlis.push(r(3) ? { tur: "alış", f, gun: tarih, id: await o.alis([[c.U, f, 100]], tarih) } : { tur: "giriş", f, gun: tarih, id: await o.giris(c.U, f, tarih, { qty: 100 }) });
    else if (k === 7) {
      const d = c.dogru[r(c.dogru.length || 1)];
      if (!d || (d.tur === "alış" && !d.tek)) return;
      // Az sayıda fiyatlı dizide Düzenle'nin yarısı, kartta duran yanlış belgenin fiyatını yazar (kart yeni fiyata eşittir ama onu yazan Düzenle değildir).
      if (havuz && d.tur === "alış" && c.yanlis.length && r(2)) f = c.yanlis.at(-1).f;
      if (havuz && d.tur === "alış" && ayni(await o.kart(c.U), d.f) && !ayni(await o.kart(c.T), d.f)) c.istisna = true;
      d.f = f;
      for (const [n, u] of [c.U, c.T].entries()) {
        if (d.tur === "alış") await o.duzenle(d.id[n], [[u, f, 100]]);
        else await o.girisDuzelt(u, d.id[n], { unitPrice: String(f).replace(".", ",") });
      }
    } else if (k === 8) await ikisi(u => o.giris(u, f, tarih, { qty: 100, kim: depocu }));
    else if (k === 9) await o.excel([[`U${c.i}`, f], [`T${c.i}`, f]]);
    else if (k === 10) {
      const d = c.dogru.find(item => item.tur === "giriş");
      if (!d) return;
      await o.girisSil(c.U, d.id[0]);
      await o.geriYukle();
    } else if (k === 11) await o.excel([["Başka", fiyat()]]);
    else {
      if (c.yanlis.length) await geriAl(c, c.yanlis.splice(r(c.yanlis.length), 1)[0]);
      return;
    }
    c.adim.push(`${["alış", "alış", "giriş", "elle", "YANLIŞ", "YANLIŞ", "YANLIŞ", "düzelt", "depocu", "Excel", "sil + geri yükle", "başka ürünün Excel'i"][k]} ${f}${tarih === gun ? "" : " (Aralık tarihli)"}`);
  };
  const olcum = [];
  const olc = (c, ad, a, b) => olcum.push({ ad, c, a, b, ayni: ayni(a, b) });
  for (let n = 0; n < 5; n += 1) for (const c of ciftler) await adim(c);
  o.gun((gun = "2027-01-04"));
  for (let n = 0; n < 2; n += 1) for (const c of ciftler) await adim(c);
  // Ocak'ta yazılan yanlışların yarısı devirden SONRA geri alınır.
  for (const c of ciftler) {
    const kalan = [];
    for (const d of c.yanlis) {
      if (d.gun > "2027" && r(2)) kalan.push(d);
      else await geriAl(c, d);
    }
    c.yanlis = kalan;
    if (!kalan.length) olc(c, "kart", await o.kart(c.U), await o.kart(c.T));
  }
  const dosya = liveOf({ server: o.srv }, o.co);
  const tek = (sql, u) => read(dosya, sql, u)[0]?.d;
  await o.kilit("2026-12-31");
  for (const c of ciftler) olc(c, "kilit", ...[c.U, c.T].map(u => tek("SELECT unit_price AS d FROM ledger_valuation_cards WHERE item_id = ? ORDER BY run DESC LIMIT 1", u)));
  if (r(2)) await o.kilit("");
  await o.devret();
  for (const c of ciftler) olc(c, "açılış", ...[c.U, c.T].map(u => tek("SELECT ROUND(SUM(amount), 2) AS d FROM stock_moves WHERE devir_run <> '' AND item_id = ?", u)));
  o.gun("2027-01-20");
  for (const c of ciftler) {
    for (const d of c.yanlis) await geriAl(c, d);
    olc(c, "devirden sonra kart", await o.kart(c.U), await o.kart(c.T));
  }
  await o.kapat();
  acik.delete(o);
  return olcum;
}

describe("Alış Fiyatı: geri alınan alış hiç yapılmamış gibi", () => {
  for (const [ad, tohumlar, secenek] of [["ayrı fiyatlar", [25751, 25754], {}], ["az sayıda, sık yinelenen fiyat", [25949, 25970], { havuz: true }]]) {
    it(ad, async () => {
      const olcum = [];
      for (const tohum of tohumlar) olcum.push(...(await dizi(tohum, secenek)));
      const sinanan = olcum.filter(row => !row.c.istisna);
      assert.ok(sinanan.length >= 70, `sınanan ${sinanan.length}, istisna ${olcum.length - sinanan.length}`);
      assert.deepEqual(sinanan.filter(row => !row.ayni).map(row => `${row.ad}: ${row.a} ≠ ${row.b} · ${row.c.adim.join(" · ")}`), []);
    });
  }
});
