// 2.5.2 D4b TUR 2 — DEVİR NEDEN DURDU (kullanıcı 27.11.2026 11:39 UTC, AYNEN: "devir yapılırken bir sebeple duruyorya, nedenini kullanıcıya açıkça türkçe yazsın program, önerilerine ek
// olarak bunuda uygula."): takasın her nedeni (başlatma redleri, takas şartı, takas sırasındaki kesinti / kilitli dosya, yeniden başlatma, açılışta uygulanamayan hazırlık) ve bakım kapısının
// (D2'nin 503'ü) iletisi dört alanlı (ne oldu — gerçek değerlerle; neden; ne yapmalı — adım adım; nereye), iç kod / İngilizce / alan adı / tablo adı / ISO tarih yok.
import assert from "node:assert/strict";
import { describe, it } from "node:test";

const iletiler = await import("../server/lib/devir/iletiler.mjs");
const reader = await import("../server/lib/devir/plan-reader.mjs");
const tables = new RegExp(`\\b(${Object.keys(reader.DEVIR_TABLE_CLASSES).join("|")})\\b`);
const K = "2026-12-31";
const SAMPLES = {
  "atanmamis-banka": { kesim: K, kalemler: [{ hesap: "102", alt: "102.00", ad: "Hesabı Atanmamış Eski Hareketler", minor: 108640965 }] },
  "pos-bekleyen-kismi": { kesim: K, kalemler: [{ alt: "108.01", ad: "Ziraat POS", posId: "pos-1", minor: 25000, izMinor: 25000, nedenler: [{ posId: "pos-1", satis: "s1", tarih: "2026-10-15", tutarMinor: 120000, neden: "kismi-aktarim" }, { posId: "pos-1", satis: "s2", tarih: "2026-12-30", tutarMinor: 60000, neden: "fatura-pesini" }] }] },
  "bekleyen-geri-yukleme": { hazirlayan: "Ofis Yöneticisi", an: "2027-01-05T10:15:00.000Z" },
  "yazilamayan-kalem": { kalemler: [{ ad: "KDV ve Vergi Açılışı", adet: 3, minor: 123400 }] },
  "kilitli-dosya": {},
  "takas-kesildi": {},
  "yeniden-baslatma": { sirket: "001 · Merkez", yil: "2026", istendi: true },
  "kayit-diskten": { yil: "2026" },
  "rapor-yazilamadi": {},
  "hazirlik-uygulanmadi": { yil: "2026" },
};
const WARNINGS = ["yeniden-baslatma", "kayit-diskten", "rapor-yazilamadi"];

describe("D4b tur 2 — takasın iletileri ve bakım kapısı (DEVİR NEDEN DURDU)", () => {
  it("takas kataloğunun HER nedeni üretilir: dört alan temiz, tablo adı yok, durduranlarda en az iki adım ve verinin hâlini söyleyen güvence; uyarılar 'uyarir'", () => {
    assert.ok(iletiler.DEVIR_TAKAS_KODLARI, "takasın iletileri yok (eski kod)");
    assert.deepEqual([...iletiler.DEVIR_TAKAS_KODLARI].sort(), Object.keys(SAMPLES).sort(), "yeni neden eklendiyse burada da üretilmeli");
    for (const [kod, ayrinti] of Object.entries(SAMPLES)) {
      const ileti = iletiler.devirTakasIletisi(kod, ayrinti);
      assert.equal(ileti.kod, kod);
      assert.deepEqual(iletiler.iletiDenetimi(ileti), [], `${kod}: ${ileti.metin}`);
      for (const value of [ileti.baslik, ileti.neOldu, ileti.neden, ileti.metin, ...ileti.neYapmali]) assert.equal(tables.test(value), false, `${kod}: tablo adı — ${value}`);
      assert.ok(ileti.nereye?.ekran, `${kod}: gidilecek yer`);
      if (WARNINGS.includes(kod)) {
        assert.equal(ileti.seviye, "uyarir", kod);
        assert.ok(ileti.neYapmali.length >= 1, kod);
      } else {
        assert.equal(ileti.seviye, "durdurur", kod);
        assert.ok(ileti.neYapmali.length >= 2, `${kod}: adım adım`);
        assert.match(ileti.metin, /Verileriniz değişmedi|Şirketin verisi devirden önceki hâlinde/, `${kod}: güvence`);
      }
    }
    // 2.5.2 D4a TUR 6 (İş 4 (a); BM-D4A5-1 (3)) — BEKLENTİ BİLEREK DEĞİŞTİ: ileti yalnız tanımı bulunamayan alt hesabın gerçeğini söyler (eski "hesabı atanmamış banka / POS bakiyesi").
    assert.match(iletiler.devirTakasIletisi("atanmamis-banka", SAMPLES["atanmamis-banka"]).neOldu, /\(31\.12\.2026\) tanımı bulunamayan bir banka alt hesabında bakiye var: 102\.00 Hesabı Atanmamış Eski Hareketler borç yönünde 1\.086\.409,65 TL/);
    assert.match(iletiler.devirTakasIletisi("bekleyen-geri-yukleme", SAMPLES["bekleyen-geri-yukleme"]).neOldu, /\(hazırlayan Ofis Yöneticisi, 05\.01\.2027 saat \d{2}:15\)/);
    assert.match(iletiler.devirTakasIletisi("yazilamayan-kalem", SAMPLES["yazilamayan-kalem"]).neOldu, /KDV ve Vergi Açılışı \(3 kalem, 1\.234,00 TL\)/);
    assert.match(iletiler.devirTakasIletisi("yeniden-baslatma", { ...SAMPLES["yeniden-baslatma"], istendi: false }).metin, /Programı kapatıp yeniden açın/);
    assert.equal(iletiler.devirTakasIletisi("bilinmeyen").kod, "takas-kesildi", "bilinmeyen kod → takas kesildi (eski hâl iletisi)");
  });

  it("bakım kapısının iletisi dört alanlı: şirket ve neden (devir / yenileme / geri alma), 001'in yeniden başlatma beklemesi ayrı cümle; eski cümlenin başı korunur", () => {
    assert.ok(iletiler.bakimKapisiIletisi, "bakım kapısının dört alanlı iletisi yok (eski kod)");
    const devir = iletiler.bakimKapisiIletisi({ label: "001 · Görev", reason: "devir" });
    assert.equal(devir.neOldu, "“001 · Görev” şirketinde yıl sonu devri yapılıyor; bu sırada kayıt girilemez.");
    assert.equal(devir.metin, "“001 · Görev” şirketinde yıl sonu devri yapılıyor; bu sırada kayıt girilemez. Devir şirketin verisini arşiv ve yeni yıl olarak ayırırken araya giren kayıt iki dosyadan birinde kaybolurdu. Yapılacaklar: (1) Birkaç dakika sonra yeniden deneyin. (2) Devrin durumunu Yıl Sonu Devri'nde izleyebilirsiniz. Gidilecek yer: Yönetim › Yıl Sonu Devri. Bu istekle hiçbir kayıt yazılmadı.");
    assert.match(iletiler.bakimKapisiIletisi({ label: "002 · Örnek", reason: "devri-geri-al" }).neOldu, /devir geri alınıyor; bu sırada kayıt girilemez/);
    assert.match(iletiler.bakimKapisiIletisi({ reason: "devri-yenile" }).neOldu, /^Devir yenileniyor; bu sırada kayıt girilemez/);
    const restart = iletiler.bakimKapisiIletisi({ label: "001 · Görev", reason: "devir" }, { yenidenBaslatma: true });
    assert.match(restart.neOldu, /yıl sonu devri hazırlandı, program yeniden başlatılmayı bekliyor; bu sırada kayıt girilemez/);
    for (const ileti of [devir, restart]) assert.deepEqual(iletiler.iletiDenetimi(ileti), []);
  });
});
