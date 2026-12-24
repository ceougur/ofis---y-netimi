// 2.5.5 G4 (S-255-18 = A: silinen ya da iptal edilen alışın fiyatı, belge HİÇ YAZILMAMIŞ GİBİ geri alınır) — ürün kartının Alış Fiyatı ve geçmişi. Kural server/lib/stock-price.mjs.
//
// NASIL BOZULUR (testler bu listeden):
//   · yanlış alış birden çok kez Düzenle'nir (fiyatı eski değerine de döner), sonra silinir · doğru alış, yanlış alış dururken Düzenle'nir (karta geçmez), sonra yanlış silinir
//   · aynı fiyatla ikinci alış; ürün belgeden çıkarılır, yeniden eklenir; iki kalemde aynı ürün; fiyatsız alış; ürün yetkisi olmayanın stok girişi; silinen girişin geri yüklenmesi
//   · elle fiyat araya girer · 2.5.4 ve öncesinin geçmişinde satırın sahibi yok, fiyatı değiştirmeyen alışın satırı yok (2.5.3 Düzenle'de koşulsuz yazıyordu)
//   · Devri Yenile: geçen yılın alışı oturumda iptal edilir / düzeltilir, aynı ürün yeni yılda da alınmıştır; sonra yeni yılın alışı da silinir; fiyat iki yerde ELLE değişir, oturumdaki geri alınır
//   · bedelsiz (0 TL) son kalem · 2.5.4'te aynı anda iki kalemle yazılmış alış (geçmişte tek satır), sonra girilen giriş silinip geri yüklenir (dk-gunluk-2 B1–B3)
//   · oturumda geri alınan elle fiyat arşivde kalır, SONRAKİ yenilemede girer; alış iptaliyle birlikte yazılan elle fiyat geri alınır (dk-gunluk-3 B1, B2) · 2.5.4'te iptal edilmiş / silinmiş /
//     belgeden çıkarılmış alışın fiyatı, doğrusu da iptal edilince geri gelir (E2) · 2.5.1'in alışları: ilk ürünün geri alınması sonrakilerin sınırını kaydırır (E1; iki ürünlü tek faturada da)
// KÂHİN (ders 5): işlemleri yazılış sırasıyla okuyan birkaç satırlık kart (silinen belgenin işlemlerini hiç okumaz); programın geçmişini bilmez.
// DERS 59 — hangi yanlış kod geçerdi? "Silinen belgeden önceki satıra dön" diyen kod: iki kez Düzenle'nen yanlış alışta ve arada Düzenle'nen doğru alışta kırmızı. Oturumda düzeltilen fiyatı hiç taşımayan
// yenileme: ocak alışı olmayan üründe kırmızı; ocak fiyatını ezen: ocak alışı olan üründe; geçmişi taşımayan: ocak alışı sonradan silinince.
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { apiOf, boot, integrityOk } from "./banka-210-ortak.mjs";
import { must } from "./banka-210-hesap-ortak.mjs";
import { at, readAll, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { liveOf } from "./fixtures/devir-d4c1-ortak.mjs";
import { bitir, oturum, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { bootVersion, tagsAvailable } from "./guvenilirlik/surumler.mjs";
import { createUser, removeTestDir } from "./helpers.mjs";

// Eski kodda modül (ya da iki yeni adı) yok: programdaki denemeler orada da koşar (kırmızının nedeni okunur), dosyasızlar kendi satırında düşer.
const { NEVER, VOID = -2, mergePrices, ownOldRows, removalOf = (rows, belge) => new Set(rows.filter(row => row.sourceId === belge).map(row => row.id)), replayPrices, takesPrice } =
  await import("../server/lib/stock-price.mjs").catch(() => ({}));
const near = (a, b) => Math.abs((Number(a) || 0) - (Number(b) || 0)) < 0.005;

const W = "/api/workspace";
const ESKI = tagsAvailable(["v2.5.4"]) ? "v2.5.4" : "ace3aad17";
const ENV = { HUKUK_LICENSE_URL: "http://127.0.0.1:9" };

// ---------- Kural (dosyasız) ----------
function rastgele(seed) {
  let x = seed >>> 0;
  return () => {
    x = (x + 0x6d2b79f5) >>> 0;
    let t = Math.imul(x ^ (x >>> 15), 1 | x);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const an = (n, ms = 0) => new Date(Date.UTC(2026, 11, 1) + n * 3600_000 + ms).toISOString();
/** Kâhin. isler: { tur: "ilk" | "duzelt" | "elle" | "bos", belge?, fiyat, yetkisiz?, kosulsuz? }; yok: silinmiş belgeler. Dönüş: her işlemden sonra kartın fiyatı. */
function kahin(ilk, isler, yok) {
  let kart = ilk;
  const fiyat = new Map();
  return isler.map(is => {
    if (is.belge && yok.has(is.belge)) return kart;
    if (is.tur === "elle") kart = is.fiyat;
    else if (is.tur === "ilk" && is.fiyat > 0 && !is.yetkisiz) kart = is.fiyat;
    else if (is.tur === "duzelt" && is.fiyat > 0 && (is.kosulsuz || (is.fiyat !== fiyat.get(is.belge) && Math.abs(kart - fiyat.get(is.belge)) < 0.005))) kart = is.fiyat;
    if (is.belge) fiyat.set(is.belge, is.fiyat);
    return kart;
  });
}
const sirala = rows => rows.sort((a, b) => (a.changedAt < b.changedAt ? -1 : a.changedAt > b.changedAt ? 1 : a.id - b.id));
/** Programın dosyasız eşi: routes/stock.mjs invoiceStock'un kart ve geçmiş yazımı. */
class Urun {
  constructor(kart, rows = [], begin = "") {
    Object.assign(this, { kart, rows: rows.map(row => ({ ...row })), cop: [], no: rows.length, belgeler: new Map(), eller: [], gidenler: new Set(), begin });
  }
  satir(row) {
    this.rows.push({ id: (this.no += 1), ...row });
    sirala(this.rows);
  }
  /** 2.5.4 ve öncesi: satırı yalnız tetikleyici yazar (fiyat değişince; sahipsiz). yazan: satırı yazan belge — program onu izden bulur. */
  eskiYaz(i, fiyat, sourceId = null, yazan = "") {
    if (fiyat !== this.kart) this.satir({ oldPrice: this.kart, newPrice: fiyat, changedAt: an(i, 3), sourceId, sourcePrice: null, sourceWas: null, yazan });
    this.kart = fiyat;
  }
  elle(i, fiyat, eski = false) {
    this.eskiYaz(i, fiyat, eski ? null : "");
    this.eller.push(an(i, 5));
  }
  yaz(i, belge, fiyat, was = null) {
    const kural = was === null && !(fiyat > 0) ? NEVER : was;
    const yeni = takesPrice(this.kart, kural) ? fiyat : this.kart;
    this.satir({ oldPrice: this.kart, newPrice: yeni, changedAt: an(i, 3), sourceId: belge, sourcePrice: fiyat, sourceWas: kural });
    this.kart = yeni;
  }
  sahip(belge) {
    const ilkSatir = row => row.sourceWas === null || row.sourceWas < 0;
    const sahipsiz = this.rows.some(row => row.sourceId === null);
    if (!sahipsiz && this.rows.some(row => row.sourceId === belge && ilkSatir(row))) return;
    const bilinen = new Set(this.rows.filter(row => row.sourceId && ilkSatir(row)).map(row => row.sourceId));
    const docs = [...this.belgeler.values()].filter(doc => !bilinen.has(doc.id));
    if (!docs.length && !sahipsiz) return;
    const { owned, added } = ownOldRows({ rows: this.rows, docs, hands: this.eller, card: this.kart, begin: this.begin });
    for (const row of owned) {
      const satir = this.rows.find(item => item.id === row.id);
      Object.assign(satir, row, !row.sourceId && this.gidenler.has(satir.yazan) ? { sourceId: satir.yazan, sourcePrice: row.newPrice, sourceWas: VOID } : {});
    }
    for (const row of added) this.satir(row);
  }
  yurut(degisen) {
    const { updates, card } = replayPrices(this.rows, { ...degisen, card: this.kart });
    for (const row of updates) Object.assign(this.rows.find(item => item.id === row.id), row);
    this.kart = card;
  }
  sil(belge) {
    this.sahip(belge);
    const removed = removalOf(this.rows, belge);
    if (!removed.size) return;
    this.yurut({ removed });
    this.cop.push(...this.rows.filter(row => removed.has(row.id)));
    this.rows = this.rows.filter(row => !removed.has(row.id));
  }
  geriYukle(belge) {
    const donen = this.cop.filter(row => row.sourceId === belge);
    this.cop = this.cop.filter(row => row.sourceId !== belge);
    this.rows = sirala([...this.rows, ...donen]);
    this.yurut({ returned: new Set(donen.map(row => row.id)) });
  }
  /** Yıl sonu devrinin okuduğu fiyat (plan-reader.mjs cutPricesOf): o andan sonraki ilk satırın eski fiyatı. */
  andaki(i) {
    return this.rows.find(row => row.changedAt > an(i, 1800_000))?.oldPrice ?? this.kart;
  }
}
const HAVUZ = [100, 100, 110, 120, 1000, 61.4, 43.25];
/** Tek dizi. surum "255": her adım bu kodla; "254" / "253": ilk adımlar o sürümün yazdığı gibi, sonrası bu kodla (silme yalnız bu kodla: eski silme fiyatı geri almıyordu). */
function dizi(r, surum) {
  const yeni = surum === "255";
  // Eski sürümün verisinde fiyatlar ayrık, fiyatsız alış ve yetkisiz giriş yok: o hâllerde geçmişte iz kalmıyordu (BİLİNEN SINIR).
  const para = () => (yeni && r() < 0.55 ? HAVUZ[Math.floor(r() * HAVUZ.length)] : Math.round((10 + r() * 990) * 100) / 100);
  const sec = list => list[Math.floor(r() * list.length)];
  const ilk = yeni && r() < 0.1 ? 0 : para();
  const urun = new Urun(ilk, [], yeni ? "" : an(-1));
  const adet = 4 + Math.floor(r() * 8);
  const guncelleme = yeni ? 0 : 1 + Math.floor(r() * adet);
  const [isler, log, silinen, yok, canli] = [[], [`ilk ${ilk}`], [], new Set(), new Map()];
  let no = 0;
  let geriAlindi = false; // bu kodla bir alış silindi: o ana kadar eski sürümde silinmiş alışların fiyatı kartta durur
  for (let i = 0; i < adet; i += 1) {
    const eski = i < guncelleme;
    const zar = r();
    const liste = [...canli.keys()];
    isler[i] = { tur: "bos" }; // silme, geri yükleme ve seçilecek belgesi olmayan adım
    if (zar < 0.36 || !liste.length) {
      const belge = `B${(no += 1)}`;
      const giris = r() < 0.3;
      const yetkisiz = yeni && giris && r() < 0.2;
      const fiyat = yeni && r() < 0.08 ? 0 : para();
      canli.set(belge, { fiyat, giris });
      isler[i] = { tur: "ilk", belge, fiyat, yetkisiz };
      urun.belgeler.set(belge, { id: belge, price: fiyat, first: { from: an(i), to: an(i, 5) }, edits: [] });
      if (eski) urun.eskiYaz(i, fiyat, null, belge);
      else urun.yaz(i, belge, yetkisiz ? 0 : fiyat);
      log.push(`${eski ? "eski " : ""}${giris ? "giriş" : "alış"} ${belge} ${fiyat}${yetkisiz ? " yetkisiz" : ""}`);
    } else if (zar < 0.62) {
      const belge = sec(liste.filter(id => !canli.get(id).giris));
      if (!belge) continue;
      const once = canli.get(belge).fiyat;
      const fiyat = r() < 0.15 ? once : yeni && r() < 0.06 ? 0 : para();
      const kosulsuz = eski && surum === "253";
      isler[i] = { tur: "duzelt", belge, fiyat, kosulsuz };
      canli.get(belge).fiyat = fiyat;
      if (!eski) {
        urun.sahip(belge);
        if (fiyat > 0 && fiyat !== once) urun.yaz(i, belge, fiyat, once);
      } else if (kosulsuz || (fiyat !== once && near(urun.kart, once))) urun.eskiYaz(i, fiyat, null, belge);
      const doc = urun.belgeler.get(belge);
      doc.edits.push({ at: an(i, 5), changed: fiyat !== once });
      doc.price = fiyat;
      log.push(`${eski ? "eski " : ""}düzelt ${belge} ${once}→${fiyat}`);
    } else if (zar < 0.74) {
      const fiyat = para();
      const ayni = fiyat === urun.kart; // kartı aynı fiyatla kaydetmek fiyat değişikliği değildir
      if (!ayni) isler[i] = { tur: "elle", fiyat };
      if (ayni) urun.eller.push(an(i, 5));
      else urun.elle(i, fiyat, eski);
      log.push(`${eski ? "eski " : ""}elle ${fiyat}`);
    } else if (eski && zar < 0.84) {
      const belge = sec(liste); // 2.5.4 ve öncesi: hareketi gider, kartın fiyatı kalır
      yok.add(belge);
      urun.gidenler.add(belge);
      urun.belgeler.delete(belge);
      canli.delete(belge);
      log.push(`eski SİL ${belge}`);
    } else if (!eski && zar < 0.92) {
      const belge = sec(liste);
      yok.add(belge);
      geriAlindi = true;
      urun.sil(belge);
      urun.belgeler.delete(belge);
      if (canli.get(belge).giris) silinen.push([belge, canli.get(belge)]);
      canli.delete(belge);
      log.push(`SİL ${belge}`);
    } else if (!eski && silinen.length) {
      const [belge, bilgi] = silinen.pop();
      yok.delete(belge);
      urun.geriYukle(belge);
      canli.set(belge, bilgi);
      log.push(`GERİ YÜKLE ${belge}`);
    }
  }
  if (canli.size) {
    const belge = sec([...canli.keys()]);
    yok.add(belge);
    geriAlindi = true;
    urun.sil(belge);
    log.push(`SİL ${belge}`);
  }
  if (!geriAlindi) for (const belge of urun.gidenler) yok.delete(belge);
  const dogru = kahin(ilk, isler, yok);
  return { urun, dogru, beklenen: dogru.at(-1) ?? ilk, log: log.join(" | ") };
}
function tara(surum, adet, seed, gunler) {
  const r = rastgele(seed);
  const farklar = [];
  let silme = 0;
  for (let i = 0; i < adet; i += 1) {
    const { urun, dogru, beklenen, log } = dizi(r, surum);
    silme += log.includes("SİL") ? 1 : 0;
    const gun = gunler ? dogru.findIndex((fiyat, n) => !near(urun.andaki(n), fiyat)) : -1;
    if (!near(urun.kart, beklenen)) farklar.push(`${log} → kart ${urun.kart}, beklenen ${beklenen}`);
    else if (gun >= 0) farklar.push(`${log} → ${gun}. adımdan sonra ${urun.andaki(gun)}, beklenen ${dogru[gun]}`);
  }
  assert.ok(silme > adet * 0.9, `silme içeren dizi ${silme}`);
  assert.equal(farklar.length, 0, `${farklar.length} / ${adet} dizide fark; en kısası: ${farklar.sort((a, b) => a.length - b.length)[0]}`);
}

describe("Alış Fiyatı'nın kuralı (dosyasız rastgele ikiz)", () => {
  it("bütün adımlar rastgele sırayla (20.000 dizi): kart ve her adımdan sonraki fiyat ikizle aynı", () => tara("255", 20_000, 2550804, true));
  it("2.5.4'ün yazdığı sahipsiz geçmiş (alışların bir kısmı orada silinmiş) + bu kodla silme (10.000 dizi): kart ikizle aynı", () => tara("254", 10_000, 254, false));
  it("2.5.3'ün yazdığı geçmiş (Düzenle koşulsuz yazıyordu; 10.000 dizi): kart ikizle aynı", () => tara("253", 10_000, 253, false));

  it("Devri Yenile (10.000 dizi): oturumda ve yeni yılda ayrı ayrı yürüyen adımlar tek dosyadaki ikizle aynı; sonra silinen ocak alışında da", () => {
    const r = rastgele(2551);
    const farklar = [];
    const sec = list => list[Math.floor(r() * list.length)];
    const para = () => (r() < 0.5 ? HAVUZ[Math.floor(r() * HAVUZ.length)] : Math.round((10 + r() * 990) * 100) / 100);
    const isaretli = rows => rows.map((row, i) => ({ ...row, gap: i > 0 && !near(row.oldPrice, rows[i - 1].newPrice) }));
    for (let d = 0; d < 10_000; d += 1) {
      const ilk = para();
      const [isler, yok, log] = [[], new Set(), [`ilk ${ilk}`]];
      let i = 0;
      let no = 0;
      const adim = (dosya, canli, ad) => {
        const zar = r();
        const liste = [...canli.keys()];
        const fiyat = para();
        if (zar < 0.45 || !liste.length) {
          const belge = `${ad}${(no += 1)}`;
          canli.set(belge, fiyat);
          isler.push({ tur: "ilk", belge, fiyat });
          dosya.yaz(i, belge, fiyat);
          log.push(`${belge} ${fiyat}`);
        } else if (zar < 0.7) {
          const belge = sec(liste);
          const once = canli.get(belge);
          if (once === fiyat) return;
          canli.set(belge, fiyat);
          isler.push({ tur: "duzelt", belge, fiyat });
          dosya.yaz(i, belge, fiyat, once);
          log.push(`${ad} düzelt ${belge} ${once}→${fiyat}`);
        } else if (zar < 0.85) {
          if (ad === "oturum" || fiyat === dosya.kart) return; // oturumda elle fiyat ayrı kuraldır (iki yerde değişti)
          isler.push({ tur: "elle", fiyat });
          dosya.elle(i, fiyat);
          log.push(`${ad} elle ${fiyat}`);
        } else if (ad !== "aralık") {
          const belge = sec(liste);
          yok.add(belge);
          canli.delete(belge);
          dosya.sil(belge);
          log.push(`${ad} SİL ${belge}`);
        } else return;
        i += 1;
      };
      const kaynak = new Urun(ilk);
      const [eskiler, ocak] = [new Map(), new Map()];
      for (let n = Math.floor(r() * 5); n > 0; n -= 1) adim(kaynak, eskiler, "aralık");
      const oturumda = new Urun(kaynak.kart, kaynak.rows);
      const yeniYil = new Urun(kaynak.kart, kaynak.rows);
      for (let n = 1 + Math.floor(r() * 7); n > 0; n -= 1) r() < 0.5 ? adim(oturumda, eskiler, "oturum") : adim(yeniYil, ocak, "ocak");
      const ortak = new Set([...kaynak.rows, ...oturumda.rows].map(row => row.changedAt));
      const birlesik = mergePrices({ session: isaretli(oturumda.rows), january: isaretli(yeniYil.rows).filter(row => !ortak.has(row.changedAt)), start: oturumda.rows[0]?.oldPrice ?? oturumda.kart });
      const son = new Urun(birlesik.card, birlesik.rows.map((row, n) => ({ ...row, id: n + 1 })));
      const denetle = ne => near(son.kart, kahin(ilk, isler, yok).at(-1) ?? ilk) || farklar.push(`${log.join(" | ")} | ${ne} → ${son.kart}, beklenen ${kahin(ilk, isler, yok).at(-1) ?? ilk}`);
      denetle("BİTİR");
      if (!ocak.size) continue;
      const belge = sec([...ocak.keys()]);
      yok.add(belge);
      son.sil(belge);
      denetle(`BİTİR | SİL ${belge}`);
    }
    assert.equal(farklar.length, 0, `${farklar.length} fark; en kısası: ${farklar.sort((a, b) => a.length - b.length)[0]}`);
  });

  it("geçmişe satır düşürmemiş değişiklik: kart ona göre sürer, geçmişin sonunu taşımayan karta dokunulmaz", () => {
    const row = (id, oldPrice, newPrice, sourceId) => ({ id, oldPrice, newPrice, changedAt: an(id), sourceId, sourcePrice: newPrice, sourceWas: null });
    const yanlis = row(1, 10, 1000, "A");
    assert.deepEqual(replayPrices([yanlis], { removed: new Set([1]), card: 15 }), { updates: [], card: 15 });
    assert.deepEqual(replayPrices([yanlis, row(2, 30, 40, "B")], { removed: new Set([1]), card: 40 }), { updates: [], card: 40 }); // 1.000 → 30 geçmişte yok: B'nin eski fiyatı 30 kalır
    assert.deepEqual(replayPrices([yanlis, row(2, 1000, 40, "B")], { removed: new Set([1]), card: 40 }), { updates: [{ id: 2, oldPrice: 10, newPrice: 40 }], card: 40 });
    // Birleşimde de: 150 → 200 geçmişte yok (gap); sonraki Düzenle karta geçmez, kart 200'den sürer (150'den değil).
    const birlesik = mergePrices({ session: [row(1, 100, 150, "A")], january: [{ ...row(2, 200, 200, "B"), sourcePrice: 60, sourceWas: 50, gap: true }], start: 100 });
    assert.deepEqual([birlesik.rows.map(item => [item.oldPrice, item.newPrice]), birlesik.card], [[[100, 150], [200, 200]], 200]);
  });
});

// ---------- Program ----------
const acik = new Set();
const klasorler = [];
after(async () => {
  for (const server of acik) await server.close().catch(() => null);
  for (const dir of klasorler) await removeTestDir(dir);
});
/** Ofisin alış işleri: her yazımda saat 7 sn ilerler. url: şirket / oturum adresi. */
function isler(ham, clock, url = x => x) {
  const yaz = yol => (adres, ...rest) => {
    clock.advance({ seconds: 7 });
    return ham[yol](url(adres), ...rest);
  };
  const [post, put, del] = ["post", "put", "del"].map(yaz);
  const get = adres => ham.get(url(adres));
  const satir = ([item, qty, unitPrice]) => ({ itemId: item.id, name: item.name, qty, unitPrice, vatRate: 0 });
  const o = {
    cari: name => must(`cari ${name}`, post(`${W}/accounts`, { name, type: "supplier" })),
    urun: (name, qty = 20, fiyat = 100) => must(`ürün ${name}`, post(`${W}/stock`, { name, unit: "Adet", openingQty: String(qty), unitPrice: String(fiyat).replace(".", ",") })),
    al: (accountId, number, issueDate, kalemler) =>
      must(`alış ${number}`, post(`${W}/invoices`, { scenario: "goods_purchase", accountId, number, issueDate, pricesIncludeVat: false, lines: kalemler.map(satir), payment: { rest: "open" } })),
    duzelt: async (id, kalemler) => {
      const doc = await must("fatura", get(`${W}/invoices/${id}`));
      return must("düzenle", post(`${W}/invoices/${id}/edit`, { scenario: doc.scenario, accountId: doc.accountId, issueDate: doc.issueDate, number: doc.number, pricesIncludeVat: false, note: doc.note, lines: kalemler.map(satir), payment: { rest: "open" }, updatedAt: doc.updatedAt, force: true }));
    },
    iptal: id => must("iptal", post(`${W}/invoices/${id}/cancel`, { reason: "Yanlış giriş", force: true, cashForce: true, stockForce: true })),
    sil: id => must("sil", del(`${W}/invoices/${id}?force=1`)),
    elle: (item, fiyat) => must("elle fiyat", put(`${W}/stock/${item.id}`, { unitPrice: String(fiyat).replace(".", ",") })),
    ad: (item, name) => must("ad", put(`${W}/stock/${item.id}`, { name })),
    giris: async (item, qty, fiyat, date) => {
      const once = new Set((await must("ürün", get(`${W}/stock/${item.id}`))).moves.map(move => move.id));
      await must("giriş", post(`${W}/stock/${item.id}/moves`, { kind: "in", qty: String(qty), ...(fiyat ? { unitPrice: String(fiyat).replace(".", ",") } : {}), pay: "none", date }));
      return (await must("ürün", get(`${W}/stock/${item.id}`))).moves.find(move => !once.has(move.id)).id;
    },
    girisSil: (item, id) => must("girişi sil", del(`${W}/stock/${item.id}/moves/${id}?force=1`)),
    geriYukle: async ref => must("geri yükle", post("/api/admin/trash/restore", { id: (await must("silinenler", get("/api/admin/trash"))).find(row => row.ref === ref || row.id.endsWith(ref))?.id || ref })),
    kart: async item => (await must("ürün", get(`${W}/stock/${item.id}`))).unitPrice,
    oku: async item => must("ürün", get(`${W}/stock/${item.id}`)),
  };
  return o;
}
async function ofis(now = "2026-12-08T10:00:00+03:00") {
  const side = await boot({ now, env: ENV });
  acik.add(side.server);
  const o = isler(side.api, side.server.clock);
  return Object.assign(o, side, { gun: iso => side.server.clock.set(`${iso}T10:00:00+03:00`), kapat: async () => {
    acik.delete(side.server);
    await side.server.close();
  } });
}

/** Dosya sırayla eski sürümlerin gerçek koduyla yazılır, sonra bu kodla açılır. hazirla(işler, sürüm, önceki dönüş) → { u, … }; kapanis: son eski sürüm kapanırken kartların fiyatı. */
async function eskiyleBasla(surumler, hazirla) {
  const kok = mkdtempSync(path.join(tmpdir(), "alis-fiyati-"));
  klasorler.push(kok);
  const dizin = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups") };
  let anlik = Date.parse("2026-12-08T10:00:00+03:00");
  const now = () => new Date(anlik);
  const clock = { advance: ({ seconds }) => (anlik += seconds * 1000) };
  let v;
  let kapanis;
  for (const surum of surumler) {
    const eski = await bootVersion(surum, { ...dizin, now, env: ENV });
    try {
      const o = isler(await eski.login(), clock);
      v = await hazirla(o, surum, v);
      kapanis = Object.fromEntries(await Promise.all(Object.keys(v.u).map(async ad => [ad, await o.kart(v.u[ad])])));
    } finally {
      await eski.close();
    }
    clock.advance({ seconds: 3600 });
  }
  const side = await boot({ ...dizin, now, env: ENV });
  acik.add(side.server);
  return { ...v, kapanis, o: isler(side.api, clock), kapat: async () => {
    acik.delete(side.server);
    await side.server.close();
  } };
}

describe("Alış Fiyatı (programda)", () => {
  it("elle yazılmış beklenenler: Düzenle ile gidip gelen fiyat, arada düzeltilen doğru alış, çıkarılıp yeniden eklenen ürün", async () => {
    const o = await ofis();
    const t = await o.cari("Toptancı");
    const dolgu = await o.urun("Dolgu", 1, 5);
    let no = 0;
    const al = kalemler => o.al(t.id, `AL-${(no += 1)}`, "2026-12-08", kalemler);
    const dene = async (ad, beklenen, islem, ilk = 100) => {
      const item = await o.urun(`Halı ${(no += 1)}`, 20, ilk);
      await islem(item);
      const son = await o.oku(item);
      assert.deepEqual([son.unitPrice, son.value], [beklenen, Math.round(beklenen * son.qty * 100) / 100], ad);
    };
    await dene("alış 100, yanlışlıkla 1.000'e, geri 100'e düzeltildi, sonra iptal", 100, async m => {
      const a = await al([[m, 1, 100]]);
      await o.duzelt(a.id, [[m, 1, 1000]]);
      await o.duzelt(a.id, [[m, 1, 100]]);
      await o.iptal(a.id);
    });
    await dene("yanlış alış 1.000 dururken doğru alış 110'a düzeltildi; yanlış iptal edildi", 110, async m => {
      const dogru = await al([[m, 1, 100]]);
      const yanlis = await al([[m, 1, 1000]]);
      await o.duzelt(dogru.id, [[m, 1, 110]]);
      assert.equal(await o.kart(m), 1000, "Düzenle yeni alış değildir");
      await o.iptal(yanlis.id);
    }, 90);
    await dene("yanlış 1.000, elle 120, alış 130'a düzeltildi (kart 120 kalır), iptal", 120, async m => {
      const a = await al([[m, 1, 1000]]);
      await o.elle(m, 120);
      await o.duzelt(a.id, [[m, 1, 130]]);
      await o.iptal(a.id);
    });
    await dene("ürün belgeden çıkarıldı, 950'den yeniden eklendi, 940'a düzeltildi; belge silindi", 100, async m => {
      const a = await al([[m, 1, 1000], [dolgu, 1, 6]]);
      await o.duzelt(a.id, [[dolgu, 1, 6]]);
      assert.equal(await o.kart(m), 100, "çıkarılan ürün");
      await o.duzelt(a.id, [[dolgu, 1, 6], [m, 1, 950]]);
      await o.duzelt(a.id, [[dolgu, 1, 6], [m, 1, 940]]);
      assert.equal(await o.kart(m), 940);
      await o.sil(a.id);
    });
    await dene("kart 0 TL iken alış", 0, async m => o.iptal((await al([[m, 1, 1000]])).id), 0);
    await dene("10 × 150 + 1 bedelsiz", 150, m => al([[m, 10, 150], [m, 1, 0]]));
    await dene("1 bedelsiz + 10 × 150 + 1 bedelsiz; 160'a düzeltildi", 160, async m => o.duzelt((await al([[m, 1, 0], [m, 10, 150], [m, 1, 0]])).id, [[m, 1, 0], [m, 10, 160], [m, 1, 0]]));
    await dene("bedelsiz son kalemli alış, elle 130; fiyatı değişmeyen Düzenle karta geçmez", 130, async m => {
      const a = await al([[m, 10, 150], [m, 1, 0]]);
      await o.elle(m, 130);
      await o.duzelt(a.id, [[m, 12, 150], [m, 1, 0]]);
    });
    await dene("bedelsiz son kalemli alış iptal", 100, async m => o.iptal((await al([[m, 10, 150], [m, 1, 0]])).id));
    await dene("iki kalemin sonuncusu", 160, m => al([[m, 10, 150], [m, 2, 160]]));
    await integrityOk(o.api, "beklenenler");
    await o.kapat();
  });

  it("ürün yetkisi olmayanın girişi ve fiyatsız giriş karta geçmez; silinmeleri de fiyatı değiştirmez", async () => {
    const o = await ofis();
    const t = await o.cari("Toptancı");
    const depocu = isler(apiOf(await createUser(o.server, o.api.client, { username: "depocu" })), o.server.clock); // personel: stok hareketi girer, ürün kartını yönetmez
    const m = await o.urun("Halı");
    const g1 = await depocu.giris(m, 3, 500, "2026-12-08");
    const g2 = await o.giris(m, 2, 0, "2026-12-08");
    assert.equal(await o.kart(m), 100);
    const yanlis = await o.al(t.id, "AL-1", "2026-12-08", [[m, 1, 1000]]);
    await o.girisSil(m, g1);
    assert.equal(await o.kart(m), 1000);
    await o.iptal(yanlis.id);
    await o.girisSil(m, g2);
    assert.equal(await o.kart(m), 100);
    await o.kapat();
  });

  it(`2.5.4'ün gerçek koduyla (${ESKI}) iptal edilmiş, silinmiş, belgeden çıkarılmış alışlar: açılışta hiçbir fiyat değişmez; sonra bir alış silinince onların fiyatına dönülmez`, async () => {
    const { u, id, kapanis, o, kapat } = await eskiyleBasla([ESKI], async o => {
      const t = await o.cari("Toptancı");
      const u = {};
      for (const ad of ["iptal", "yalniz", "elle", "silinen", "cikan", "giris", "duzenlenen", "fiyatsiz", "dolgu"]) u[ad] = await o.urun(`Halı ${ad}`);
      let no = 0;
      const al = (...kalemler) => o.al(t.id, `AL-${(no += 1)}`, "2026-12-08", kalemler.map(([ad, fiyat]) => [u[ad], 1, fiyat]));
      const id = { t: t.id };
      for (const ad of ["iptal", "yalniz", "elle", "duzenlenen", "fiyatsiz"]) await o.iptal((await al([ad, 1000])).id);
      await o.sil((await al(["silinen", 1000])).id);
      await o.duzelt((await al(["cikan", 1000], ["dolgu", 6])).id, [[u.dolgu, 1, 6]]);
      id.girisi = await o.giris(u.giris, 2, 1000, "2026-12-08");
      await o.girisSil(u.giris, id.girisi);
      await o.elle(u.elle, 105);
      for (const [ad, fiyat] of [["iptal", 110], ["elle", 120], ["silinen", 110], ["cikan", 110], ["giris", 110], ["duzenlenen", 110]]) id[ad] = (await al([ad, fiyat])).id;
      return { u, id };
    });
    const kartlar = async () => Object.fromEntries(await Promise.all(Object.keys(u).map(async ad => [ad, await o.kart(u[ad])])));
    assert.deepEqual(kapanis, { iptal: 110, yalniz: 1000, elle: 120, silinen: 110, cikan: 110, giris: 110, duzenlenen: 110, fiyatsiz: 1000, dolgu: 6 }, "ön koşul: 2.5.4 iptalde fiyatı kartta bırakıyordu");
    assert.deepEqual(await kartlar(), kapanis, "açılış hiçbir fiyatı değiştirmez");
    const al = (ad, fiyat) => o.al(id.t, `YE-${ad}-${fiyat}`, "2026-12-08", [[u[ad], 1, fiyat]]);
    await o.iptal((await al("yalniz", 140)).id);
    assert.equal(await o.kart(u.yalniz), 100, "yalnız iptal edilmiş alış: sonraki alış da iptal");
    await o.iptal((await al("silinen", 130)).id);
    assert.equal(await o.kart(u.silinen), 110, "doğru alış duruyor");
    await o.duzelt(id.duzenlenen, [[u.duzenlenen, 1, 115]]);
    assert.equal(await o.kart(u.duzenlenen), 115);
    await o.girisSil(u.fiyatsiz, await o.giris(u.fiyatsiz, 3, 0, "2026-12-08"));
    assert.equal(await o.kart(u.fiyatsiz), 1000, "fiyatı karta geçmemiş giriş silinince kart yerinde");
    for (const ad of ["iptal", "elle", "silinen", "cikan", "giris", "duzenlenen"]) await o.iptal(id[ad]);
    assert.deepEqual(await kartlar(), { iptal: 100, yalniz: 100, elle: 105, silinen: 100, cikan: 100, giris: 100, duzenlenen: 100, fiyatsiz: 1000, dolgu: 6 }, "doğru alışlar da iptal: hiçbiri yazılmamış gibi");
    // 2.5.4'te silinmiş giriş Silinenler'den dönünce yeniden duran bir alıştır: fiyatı gelir, sonraki silmede çıkmaz.
    await o.geriYukle(id.girisi);
    assert.equal(await o.kart(u.giris), 1000, "geri yüklenen giriş");
    await o.iptal((await al("giris", 150)).id);
    assert.equal(await o.kart(u.giris), 1000, "geri yüklenen giriş artık silinmiş sayılmaz");
    await kapat();
  });

  it("2.5.1'in gerçek koduyla yazılmış alışlar (fiyat geçmişi yok): iki ürünlü yanlış fatura iptal edilince ikisinin de, sonra öbür ürünün fiyatı döner", { skip: tagsAvailable(["v2.5.1"]) ? false : "v2.5.1 etiketi yok" }, async () => {
    for (const baskaDegisti of [false, true]) {
      const { u, id, o, kapat } = await eskiyleBasla(["v2.5.1", ESKI], async (o, surum, v) => {
        if (surum === ESKI) {
          if (baskaDegisti) await o.elle(v.u.baska, 90); // geçmişin ilk satırı başka bir ürünün
          return v;
        }
        const t = await o.cari("Toptancı");
        const u = {};
        for (const ad of ["hali", "kilim", "yolluk", "baska"]) u[ad] = await o.urun(`Ürün ${ad}`, 20, 80);
        for (const ad of ["hali", "kilim", "yolluk"]) await o.al(t.id, `AL-${ad}`, "2026-12-08", [[u[ad], 1, 100]]);
        const id = { ikili: (await o.al(t.id, "Y-1", "2026-12-08", [[u.hali, 1, 1000], [u.kilim, 1, 900]])).id, tek: (await o.al(t.id, "Y-2", "2026-12-08", [[u.yolluk, 1, 800]])).id };
        return { u, id };
      });
      await o.iptal(id.ikili);
      await o.iptal(id.tek);
      assert.deepEqual([await o.kart(u.hali), await o.kart(u.kilim), await o.kart(u.yolluk)], [100, 100, 100], `2.5.4'te başka ürünün fiyatı ${baskaDegisti ? "değişmiş" : "hiç değişmemiş"}`);
      await kapat();
    }
  });

  it("rastgele dizi (30 dizi, iki ürün): yanlış belgeler sonradan silinen ürün ile hiç yazılmayan ürün aynı kartı ve aynı 31.12 fiyatını taşır", async () => {
    const r = rastgele(71);
    const sec = list => list[Math.floor(r() * list.length)];
    const para = () => (r() < 0.4 ? sec([100, 110, 1000]) : Math.round((20 + r() * 900) * 100) / 100);
    const o = await ofis("2026-12-28T09:00:00+03:00");
    const t = await o.cari("Toptancı");
    const diziler = [];
    for (let d = 0; d < 30; d += 1) {
      const ilk = para();
      diziler.push({ ilk, log: [`ilk ${ilk}`], cift: [await o.urun(`A${d}`, 21, ilk), await o.urun(`B${d}`, 21, ilk)], belgeler: [] });
    }
    let no = 0;
    const sil = async (z, b) => {
      b.silindi = true;
      z.log.push(`SİL ${b.ad}`);
      if (b.giris) await o.girisSil(z.cift[0], b.id[0]);
      else await o[sec(["sil", "iptal"])](b.id[0]);
    };
    const adim = async (z, gun) => {
      const canli = z.belgeler.filter(b => !b.silindi);
      const zar = r();
      const hedef = b => (b.yanlis ? [0] : [0, 1]);
      if (zar < 0.45 || !canli.length) {
        const b = { yanlis: r() < 0.5, giris: r() < 0.3, fiyat: para(), id: [], ad: `B${z.belgeler.length + 1}` };
        for (const i of hedef(b)) b.id[i] = b.giris ? await o.giris(z.cift[i], 2, b.fiyat, gun) : (await o.al(t.id, `AL-${(no += 1)}`, gun, [[z.cift[i], 2, b.fiyat]])).id;
        z.belgeler.push(b);
        z.log.push(`${b.yanlis ? "YANLIŞ " : ""}${b.giris ? "giriş" : "alış"} ${b.ad} ${b.fiyat}`);
      } else if (zar < 0.72) {
        const b = sec(canli.filter(item => !item.giris));
        if (!b) return;
        const fiyat = para();
        for (const i of hedef(b)) await o.duzelt(b.id[i], [[z.cift[i], 2, fiyat]]);
        z.log.push(`düzelt ${b.ad} ${b.fiyat}→${fiyat}`);
        b.fiyat = fiyat;
      } else if (zar < 0.82) {
        const fiyat = para();
        if ((await o.kart(z.cift[0])) === fiyat || (await o.kart(z.cift[1])) === fiyat) return;
        for (const item of z.cift) await o.elle(item, fiyat);
        z.log.push(`elle ${fiyat}`);
      } else {
        const b = sec(canli.filter(item => item.yanlis));
        if (b) await sil(z, b);
      }
    };
    for (const gun of ["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-02", "2027-01-03"]) {
      o.gun(gun);
      for (const z of diziler) await adim(z, gun);
    }
    o.gun("2027-01-04");
    for (const z of diziler) for (const b of z.belgeler.filter(item => item.yanlis && !item.silindi)) await sil(z, b);
    const yilSonu = item => o.store.get("SELECT old_price AS p FROM stock_price_history WHERE item_id = ? AND changed_at > '2026-12-31T21:00:00.000Z' ORDER BY changed_at, id LIMIT 1", item.id)?.p;
    const farklar = [];
    let silinen = 0;
    for (const z of diziler) {
      silinen += z.belgeler.filter(b => b.yanlis).length;
      const [a, b] = await Promise.all(z.cift.map(item => o.kart(item)));
      const [ya, yb] = [yilSonu(z.cift[0]) ?? a, yilSonu(z.cift[1]) ?? b];
      if (!near(a, b) || !near(ya, yb)) farklar.push(`${z.log.join(" | ")} → kart ${a} / ${b}, 31.12 ${ya} / ${yb}`);
    }
    assert.ok(silinen >= 30, `silinen yanlış belge ${silinen}`);
    assert.deepEqual(farklar, []);
    await integrityOk(o.api, "rastgele dizi");
    await o.kapat();
  });
});

// ---------- Devri Yenile ----------
const AD = ["yalin", "ocakli", "duzeltilen", "elleFiyat", "adi", "ocakIlk"];
/**
 * İkinci şirkette (takas yeniden açılış istemez) aralık işleri: her ürünün yanlış (ya da düzeltilecek) alışı 28.12'de. Yanlış alışı iptal edilecek üç ürünün 20 Adet'i FİYATSIZ girişle gelir:
 * faturalı alışı kalmayınca açılış değeri 31.12'deki kart fiyatıyla kurulur (S-D4B1-1) — iptal edilen 1.000'i sayan kod 20.000 yazar. Öbürleri açılış stokuyla (kendi fiyatı 100).
 */
async function aralik(o) {
  const t = await o.cari("Toptancı");
  const u = {};
  for (const ad of AD) {
    const fiyatsiz = ["yalin", "ocakli", "ocakIlk"].includes(ad);
    u[ad] = await o.urun(`Halı ${ad}`, fiyatsiz ? 0 : 20);
    if (fiyatsiz) await o.giris(u[ad], 20, 0, "2026-12-28");
  }
  const al = (no, ad, fiyat, gun) => o.al(t.id, no, gun, [[u[ad], 1, fiyat]]);
  const b = {};
  for (const ad of ["yalin", "ocakli", "duzeltilen", "ocakIlk"]) b[ad] = await al(`AL-${ad}`, ad, 1000, "2026-12-28");
  return { t, u, b, al };
}
/** Oturum: yalın / ocaklı / ocakIlk'in yanlış alışı iptal, düzeltilenin fiyatı 110'a, elleFiyat'ın kartı 90'a, adi'nin adı. */
async function oturumdaDuzelt(o, { u, b }) {
  for (const ad of ["yalin", "ocakli", "ocakIlk"]) await o.iptal(b[ad].id);
  await o.duzelt(b.duzeltilen.id, [[u.duzeltilen, 1, 110]]);
  await o.elle(u.elleFiyat, 90);
  await o.ad(u.adi, "Halı Yeni Adı");
}
const kartlar = async (o, u) => Object.fromEntries(await Promise.all(AD.map(async ad => [ad, await o.kart(u[ad])])));
const acilis = (file, item) => readAll(file, "SELECT qty, amount FROM stock_moves WHERE item_id = ? AND is_opening = 1", item.id).map(row => row.amount)[0];

describe("Alış Fiyatı ve Devri Yenile", () => {
  it("geçen yılın alışı oturumda iptal / Düzenle; aynı ürün yeni yılda da alınmış; sonra ocak alışı da iptal", async () => {
    const side = await ofis("2026-12-28T10:00:00+03:00");
    const sirket = (await must("şirket", side.api.post("/api/companies", { name: "Fiyat İki" }))).company.id;
    const o = isler(side.api, side.server.clock, url => at(url, sirket));
    const v = await aralik(o);
    side.gun("2027-01-03");
    const erken = await v.al("OC-0", "ocakIlk", 150, "2027-01-03"); // devirden ÖNCE girilmiş ocak alışı
    side.gun("2027-01-05");
    const { job } = await takas(side.api, { company: sirket });
    assert.equal(job.state, "done", JSON.stringify(job.nedenler || {}).slice(0, 600));
    const ocak = {};
    for (const [ad, fiyat] of [["ocakli", 120], ["duzeltilen", 130], ["adi", 140]]) ocak[ad] = await v.al(`OC-${ad}`, ad, fiyat, "2027-01-05");
    await o.iptal(erken.id);
    side.gun("2027-01-06");
    const is = await yenileBaslat(side.api, sirket);
    const s = isler(side.api, side.server.clock, url => oturum(url, sirket, is));
    await oturumdaDuzelt(s, v);
    assert.deepEqual(await kartlar(s, v.u), { yalin: 100, ocakli: 100, duzeltilen: 110, elleFiyat: 90, adi: 100, ocakIlk: 150 }, "oturumda");
    const son = await bitir(side.api, is);
    assert.equal(son.state, "done", JSON.stringify(son.nedenler || {}).slice(0, 900));
    assert.deepEqual(await kartlar(o, v.u), { yalin: 100, ocakli: 120, duzeltilen: 130, elleFiyat: 90, adi: 140, ocakIlk: 100 }, "yeni yıl");
    assert.equal((await o.oku(v.u.adi)).name, "Halı Yeni Adı");
    const live = liveOf(side, sirket);
    assert.deepEqual(AD.map(ad => acilis(live, v.u[ad])), [2000, 2000, 2110, 2000, 2000, 2000], "açılış değeri: iptal edilen alış yok, düzeltilen 20 × 100 + 110");
    // Ocak alışları da silinir: kart, düzeltilmiş aralığın fiyatına döner (iptal edilmiş 1.000'e değil).
    for (const doc of Object.values(ocak)) await o.iptal(doc.id);
    assert.deepEqual(await kartlar(o, v.u), { yalin: 100, ocakli: 100, duzeltilen: 110, elleFiyat: 90, adi: 100, ocakIlk: 100 }, "ocak alışları silinince");

    // İkinci Yenile: ELLE fiyat hem oturumda hem yeni yılda değişti → öbür kart alanları gibi durur, ürünün adıyla.
    await v.al("OC-9", "yalin", 160, "2027-01-06");
    const is2 = await yenileBaslat(side.api, sirket);
    await isler(side.api, side.server.clock, url => oturum(url, sirket, is2)).elle(v.u.yalin, 95);
    const duran = await bitir(side.api, is2);
    assert.notEqual(duran.state, "done", "iki yerde değişti");
    assert.match(JSON.stringify(duran.nedenler), /Halı yalin/);
    const durunca = { yalin: 160, ocakli: 100, duzeltilen: 110, elleFiyat: 90, adi: 100, ocakIlk: 100 };
    assert.deepEqual(await kartlar(o, v.u), durunca, "duran yenileme hiçbir şey yazmadı");
    await must("vazgeç", side.api.post(`/api/admin/devir/yenile/${is2.id}/vazgec`, {}));

    // Duran cümlenin yazdığı yol: oturumda değişiklik geri alınır, Bitir'e yeniden basılır → biter; yeni yılın fiyatı kalır.
    const geri = await yenileBaslat(side.api, sirket);
    const g = isler(side.api, side.server.clock, url => oturum(url, sirket, geri));
    await g.elle(v.u.yalin, 95);
    assert.notEqual((await bitir(side.api, geri)).state, "done");
    await g.elle(v.u.yalin, 100);
    const biten = await bitir(side.api, geri);
    assert.equal(biten.state, "done", JSON.stringify(biten.nedenler || {}).slice(0, 900));
    assert.deepEqual(await kartlar(o, v.u), durunca, "geri alınan elle fiyat yeni yılın fiyatını değiştirmez");

    // Kartın fiyatı geçmişe düşmeden değişmişse (satırı yok) birleşim ona dokunmaz.
    const db = new DatabaseSync(live);
    db.prepare("UPDATE stock_items SET unit_price = 175 WHERE id = ?").run(v.u.elleFiyat.id);
    db.close();

    // Vazgeçilen oturumdan sonra yeniden: aynı alış artık iptal edilebilir; ikinci kez yenilenen dosyada ocak satırı bir kez.
    const is3 = await yenileBaslat(side.api, sirket);
    const s3 = isler(side.api, side.server.clock, url => oturum(url, sirket, is3));
    await s3.duzelt(v.b.duzeltilen.id, [[v.u.duzeltilen, 1, 115]]);
    await s3.al(v.t.id, "AL-gec", "2026-12-29", [[v.u.elleFiyat, 1, 95]]);
    assert.equal((await bitir(side.api, is3)).state, "done");
    assert.deepEqual(await kartlar(o, v.u), { yalin: 160, ocakli: 100, duzeltilen: 115, elleFiyat: 175, adi: 100, ocakIlk: 100 }, "ikinci yenileme");
    const satirlar = readAll(live, "SELECT changed_at AS an, COUNT(*) AS n FROM stock_price_history WHERE item_id = ? GROUP BY changed_at HAVING COUNT(*) > 1", v.u.yalin.id);
    assert.deepEqual(satirlar, [], "aynı satır iki kez yok");
    await side.kapat();
  });

  it("oturumda elle yazılıp geri alınan fiyat: alış iptaliyle birlikteyken de durdurmaz; o yenilemede de sonrakinde de yeni yılın fiyatını ezmez", async () => {
    const side = await ofis("2026-12-28T10:00:00+03:00");
    const sirket = (await must("şirket", side.api.post("/api/companies", { name: "Fiyat Geri" }))).company.id;
    const o = isler(side.api, side.server.clock, url => at(url, sirket));
    const t = await o.cari("Toptancı");
    const u = {};
    for (const ad of ["Halı", "Kilim", "Yolluk"]) u[ad] = await o.urun(ad);
    const al = (no, ad, fiyat, gun = "2026-12-28") => o.al(t.id, no, gun, [[u[ad], 1, fiyat]]);
    await al("H-1", "Halı", 100);
    const yanlis = await al("H-2", "Halı", 1000);
    const kucuk = await al("K-1", "Kilim", 120);
    await al("K-2", "Kilim", 100);
    const tek = await al("Y-1", "Yolluk", 1000);
    side.gun("2027-01-05");
    const { job } = await takas(side.api, { company: sirket });
    assert.equal(job.state, "done", JSON.stringify(job.nedenler || {}).slice(0, 600));
    await o.elle(u.Halı, 170);
    const ocak = [await al("OC-1", "Kilim", 150, "2027-01-05"), await al("OC-2", "Yolluk", 160, "2027-01-05")];
    const kartlari = async q => [await q.kart(u.Halı), await q.kart(u.Kilim), await q.kart(u.Yolluk)];
    side.gun("2027-01-06");
    const bir = await yenileBaslat(side.api, sirket);
    const q = isler(side.api, side.server.clock, url => oturum(url, sirket, bir));
    await q.iptal(tek.id);
    const once = await kartlari(q);
    assert.deepEqual(once, [1000, 100, 100], "oturumda: Yolluk'un yanlış alışı iptal");
    for (const ad of Object.keys(u)) await q.elle(u[ad], 95);
    const duran = await bitir(side.api, bir);
    assert.notEqual(duran.state, "done", "üçü de iki yerde değişti");
    for (const ad of Object.keys(u)) assert.match(JSON.stringify(duran.nedenler), new RegExp(ad));
    for (const [i, ad] of Object.keys(u).entries()) await q.elle(u[ad], once[i]); // cümlenin yazdığı yol: oturumdaki değişiklik geri alınır
    const biten = await bitir(side.api, bir);
    assert.equal(biten.state, "done", JSON.stringify(biten.nedenler || {}).slice(0, 900));
    assert.deepEqual(await kartlari(o), [170, 150, 160], "birinci yenileme");
    side.gun("2027-01-08");
    const iki = await yenileBaslat(side.api, sirket);
    const s = isler(side.api, side.server.clock, url => oturum(url, sirket, iki));
    await s.iptal(yanlis.id);
    await s.iptal(kucuk.id);
    assert.equal((await bitir(side.api, iki)).state, "done");
    assert.deepEqual(await kartlari(o), [170, 150, 160], "ikinci yenileme: birincide geri alınmış elle fiyat girmez");
    assert.deepEqual(Object.values(u).map(item => acilis(liveOf(side, sirket), item)), [2100, 2100, 2000]);
    for (const doc of ocak) await o.iptal(doc.id);
    assert.deepEqual(await kartlari(o), [170, 100, 100], "ocak alışları silinince");
    await side.kapat();
  });

  it(`2.5.4'ün gerçek koduyla (${ESKI}) aynı anda iki kalemle yazılmış alış: sonraki giriş silinip geri yüklenir; bedelsiz son kalemli alış, ondan önceki silinince fiyatını korur`, async () => {
    const kok = mkdtempSync(path.join(tmpdir(), "alis-fiyati-"));
    klasorler.push(kok);
    const dizin = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups") };
    let anlik = Date.parse("2026-12-28T10:00:00+03:00");
    const clock = { advance: ({ seconds }) => (anlik += seconds * 1000) };
    const eski = await bootVersion(ESKI, { ...dizin, now: () => new Date(anlik), env: ENV });
    const u = {};
    let ilk;
    try {
      const o = isler(await eski.login(), clock);
      const t = await o.cari("Toptancı");
      for (const ad of ["iki", "bedelsiz"]) u[ad] = await o.urun(`Halı ${ad}`);
      await o.al(t.id, "AL-1", "2026-12-28", [[u.iki, 2, 450], [u.iki, 1, 900]]);
      ilk = await o.al(t.id, "AL-2", "2026-12-28", [[u.bedelsiz, 1, 150]]);
      await o.al(t.id, "AL-3", "2026-12-28", [[u.bedelsiz, 10, 150], [u.bedelsiz, 1, 0]]);
      assert.deepEqual(eski.app.store.all("SELECT old_price AS o, new_price AS n FROM stock_price_history WHERE item_id = ?", u.iki.id).map(row => [row.o, row.n]), [[100, 450]], "ön koşul: ikinci kalem geçmişe satır düşürmedi");
    } finally {
      await eski.close();
    }
    const side = await boot({ ...dizin, now: () => new Date(anlik), env: ENV });
    acik.add(side.server);
    const o = isler(side.api, clock);
    assert.deepEqual([await o.kart(u.iki), await o.kart(u.bedelsiz)], [900, 150]);
    const g = await o.giris(u.iki, 5, 335, "2026-12-28");
    await o.girisSil(u.iki, g);
    assert.equal(await o.kart(u.iki), 900, "giriş silinince");
    await o.geriYukle(g);
    const son = await o.oku(u.iki);
    assert.deepEqual([son.unitPrice, son.qty, son.value], [335, 28, 9380], "geri yüklenince");
    await o.iptal(ilk.id);
    assert.equal(await o.kart(u.bedelsiz), 150, "AL-3 de 150 yazmıştı");
    acik.delete(side.server);
    await side.server.close();
  });

  it(`2.5.4'ün gerçek koduyla (${ESKI}) yazılmış ve devredilmiş dosya: sahipsiz geçmiş`, async () => {
    const kok = mkdtempSync(path.join(tmpdir(), "alis-fiyati-"));
    klasorler.push(kok);
    const dizin = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups") };
    let anlik = Date.parse("2026-12-28T10:00:00+03:00");
    const clock = { advance: ({ seconds }) => (anlik += seconds * 1000), set: iso => (anlik = Date.parse(iso)) };
    const now = () => new Date(anlik);
    const eski = await bootVersion(ESKI, { ...dizin, now, env: ENV });
    let sirket;
    let v;
    const ocak = {};
    try {
      const api = await eski.login();
      sirket = (await must("şirket", api.post("/api/companies", { name: "Fiyat Eski" }))).company.id;
      const o = isler(api, clock, url => at(url, sirket));
      v = await aralik(o);
      v.giden = await o.urun("Halı giden");
      await o.iptal((await o.al(v.t.id, "AL-giden", "2026-12-28", [[v.giden, 1, 1000]])).id); // 2.5.4'te iptal: kartta 1.000 kalır, yeni yıla da öyle geçer
      clock.set("2027-01-03T10:00:00+03:00");
      ocak.erken = await v.al("OC-0", "ocakIlk", 150, "2027-01-03");
      clock.set("2027-01-05T10:00:00+03:00");
      const { job } = await takas(api, { company: sirket });
      assert.equal(job.state, "done", JSON.stringify(job.nedenler || {}).slice(0, 600));
      ocak.ocakli = await v.al("OC-ocakli", "ocakli", 120, "2027-01-05"); // 2.5.4 ile
    } finally {
      await eski.close();
    }
    const side = await boot({ ...dizin, now, env: ENV });
    acik.add(side.server);
    const o = isler(side.api, clock, url => at(url, sirket));
    for (const [ad, fiyat] of [["duzeltilen", 130], ["adi", 140]]) ocak[ad] = await o.al(v.t.id, `OC-${ad}`, "2027-01-05", [[v.u[ad], 1, fiyat]]); // bu kodla
    await o.iptal(ocak.erken.id);
    assert.equal(await o.kart(v.u.ocakIlk), 1000, "geçen yılın alışı arşivde duruyor: yeni yılda belgesi olmaması silinmiş demek değildir");
    clock.set("2027-01-06T10:00:00+03:00");
    const is = await yenileBaslat(side.api, sirket);
    await oturumdaDuzelt(isler(side.api, clock, url => oturum(url, sirket, is)), v);
    const son = await bitir(side.api, is);
    assert.equal(son.state, "done", JSON.stringify(son.nedenler || {}).slice(0, 900));
    assert.deepEqual(await kartlar(o, v.u), { yalin: 100, ocakli: 120, duzeltilen: 130, elleFiyat: 90, adi: 140, ocakIlk: 100 }, "yeni yıl");
    assert.deepEqual(AD.map(ad => acilis(liveOf(side, sirket), v.u[ad])), [2000, 2000, 2110, 2000, 2000, 2000]);
    for (const ad of ["ocakli", "duzeltilen", "adi"]) await o.iptal(ocak[ad].id);
    assert.deepEqual(await kartlar(o, v.u), { yalin: 100, ocakli: 100, duzeltilen: 110, elleFiyat: 90, adi: 100, ocakIlk: 100 }, "ocak alışları silinince");
    assert.equal(await o.kart(v.giden), 1000);
    await o.iptal((await o.al(v.t.id, "OC-giden", "2027-01-06", [[v.giden, 1, 150]])).id);
    assert.equal(await o.kart(v.giden), 100, "geçen yıl 2.5.4'te iptal edilmiş alışın fiyatına dönülmez");
    acik.delete(side.server);
    await side.server.close();
  });
});
