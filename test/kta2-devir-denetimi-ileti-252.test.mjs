// 2.5.2 KTA-2 (f) — 'Devir Denetimi Tutmadı' iletisi (DEVİR NEDEN DURDU — kullanıcı 27.11.2026 11:39 UTC; İş listesi D BM-D4A5-1 (3) (b); BAŞ MİMAR NETLEŞTİRMESİ 10.12.2026):
//   (1) Ne Oldu kullanıcı dilinde: hangi dosyada (arşiv / yeni yıl) hangi hesap / alt hesap / cari (ADIYLA), beklenen ve bulunan (en çok ilk 3 fark); denetimin teknik adı GÖRÜNMEZ — kısa cümle.
//   (2) Ne Yapmalı: canlıda da Mutabakat kırmızıysa o maddeyi düzeltme + Mutabakat Testi'ni çalıştırma; canlı yeşilse "bu bir program hatasıdır" açıkça (destek tek çıkış, nedeniyle);
//       ölçülemediyse Mutabakat adımı (ders 4).
//   (3) iç kod / İngilizce / undefined / NaN yok (iletiDenetimi); (4) değişmezlerin hesabı DEĞİŞMEZ (programın kendi takasında durma noktası ve tutmayan değişmez aynı).
// DERS 59 — HANGİ YANLIŞ KOD BU TESTİ GEÇERDİ?
//   - Teknik adı yine yazan kod: her bilinen değişmez adı için neOldu'da ad ARANIR (bulunmamalı) — tek ad değil, kaynaktaki BÜTÜN adlar (apply.mjs taraması; yeni değişmez eklenip kısa adı
//     unutulursa kırmızı).
//   - Cari kimliğini (account-…) yazan ya da adı hiç yazmayan kod: cari farkında “Ad” carisi beklenir, kimlik iletiDenetimi'nde 'iç kimlik' olarak düşer.
//   - Canlı yeşilken Mutabakat adımı yazan / program hatası demeyen kod: canlı yeşil satırı ayrı; kırmızı satırda düzeltme adımı ayrı.
//   - Arşiv ve yeni yıl farkını ayırt etmeyen kod: iki dosyada aynı hesabın farkı "Arşivde" / "Yeni yılda" ile ayrı yazılmalı.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, describe, it } from "node:test";
import { DatabaseSync } from "node:sqlite";
import { boot, must } from "./banka-210-ortak.mjs";
import { NOW } from "./fixtures/devir-d4b1-ortak.mjs";
import { takas } from "./fixtures/devir-d4b2-ortak.mjs";
import * as iletiler from "../server/lib/devir/iletiler.mjs";
import * as worker from "../server/lib/devir/devir-worker.mjs";
import * as routes from "../server/routes/devir.mjs";

const read = rel => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");
// apply.mjs measureInvariants: push("kod", "Ad", …) — sabit adlar + Mutabakat'ın iki adı (şablonla üretilir).
const invariantNames = () => {
  const names = [...read("server/lib/devir/apply.mjs").split(/\r?\n/).join("\n").matchAll(/push\("([a-z0-9-]+)", "([^"]+)"/g)].map(match => match[2]);
  return [...new Set([...names, "Mutabakat Testi (Arşiv)", "Mutabakat Testi (Yeni Yıl)"])];
};
const chart = { 100: "Kasa", 120: "Alıcılar", 519: "Eşleştirilecek Açılış Bakiyeleri", 600: "Yurt İçi Satışlar" };

describe("KTA-2 (f) — 'Devir Denetimi Tutmadı' Ne Oldu kullanıcı dilinde", () => {
  it("kaynaktaki HER değişmez adının kısa kullanıcı cümlesi var; ileti teknik adı yazmaz", () => {
    const names = invariantNames();
    assert.ok(names.length >= 15, `değişmez adı bulunamadı: ${names.length}`);
    assert.equal(typeof iletiler.degismezKisaAdi, "function", "kısa ad yardımcısı yok (eski kod)");
    for (const ad of names) {
      const kisa = iletiler.degismezKisaAdi(ad);
      assert.ok(kisa, `kısa ad yok: ${ad}`);
      const ileti = iletiler.devirUygulamaIletisi("degismez", { adlar: [ad], farklar: [], canliKirmizi: [] });
      assert.ok(!ileti.neOldu.includes(ad), `teknik ad iletide: ${ad}`);
      assert.ok(ileti.neOldu.includes(kisa), `kısa cümle iletide değil: ${kisa}`);
      assert.doesNotMatch(ileti.metin, /=|≤|>K|\bK\b/, `teknik işaret: ${ileti.neOldu}`);
      assert.deepEqual(iletiler.iletiDenetimi(ileti), [], ad);
    }
  });

  it("fark satırı: dosya (Arşivde / Yeni yılda), hesap, cari ADIYLA; sıfır yönsüz; tutarsız Mutabakat maddesi kayıt sayısıyla; ilk 3 + 've N fark daha'", () => {
    const degismezler = [
      { ok: false, dosya: "arsiv", ad: "Arşiv Kapanıştan Sonra 6 / 7 Sınıfı Sıfır", ayrinti: { hesaplar: [{ anahtar: "600||", minor: -50000 }] } },
      { ok: false, dosya: "arsiv", ad: "Arşiv Hesap Bakiyeleri = Planın Kapanış Bakiyeleri (Hesap, Alt Hesap, Cari)", ayrinti: { farklar: [{ anahtar: "519||", beklenenMinor: -180000, bulunanMinor: -420000 }] } },
      { ok: false, dosya: "yeni-yil", ad: "Hesap Bazında Devirli = Devirsiz (Cari, 519, KDV, 6 / 7 Sınıfı)", ayrinti: { farklar: [{ anahtar: "519||", beklenenMinor: -420000, bulunanMinor: -180000 }, { anahtar: "120||account-1a2b3c4d5e", cariAd: "Deneme Ltd", beklenenMinor: 180000, bulunanMinor: 420000 }] } },
      { ok: false, dosya: "yeni-yil", ad: "Mutabakat Testi (Yeni Yıl)", ayrinti: { kirmizi: [{ ad: "Fatura kapama bağı ve mahsup fişleri", adet: 1 }] } },
      { ok: true, dosya: "yeni-yil", ad: "Yeni Yıl Kilidi, Kapsamı ve Devir Tabanı" },
    ];
    const farklar = iletiler.degismezFarklari(degismezler, chart);
    assert.deepEqual(farklar.map(row => [row.yer, row.hesapAdi]), [
      ["Arşivde", "600 Yurt İçi Satışlar"],
      ["Arşivde", "519 Eşleştirilecek Açılış Bakiyeleri"],
      ["Yeni yılda", "519 Eşleştirilecek Açılış Bakiyeleri"],
      ["Yeni yılda", "120 Alıcılar — “Deneme Ltd” carisi"],
      ["Yeni yılda", "Mutabakat Testi'nin “Fatura kapama bağı ve mahsup fişleri” maddesi"],
    ]);
    const ileti = iletiler.devirUygulamaIletisi("degismez", { adlar: degismezler.filter(row => !row.ok).map(row => row.ad), farklar, canliKirmizi: [] });
    assert.equal(
      ileti.neOldu,
      "Devrin hazırladığı arşiv ve yeni yıl kopyaları son denetimden geçmedi: arşivde yıl kapanışından sonra gelir / gider hesaplarında bakiye kaldı, arşivin kapanış bakiyeleri devrin hazırladığı bakiyelerle tutmadı, yeni yılın cari, açılış, KDV ya da gelir / gider bakiyeleri devir yapılmamış hâliyle tutmadı ve 1 denetim daha. İlk 3 fark: Arşivde 600 Yurt İçi Satışlar: beklenen 0,00 TL, bulunan alacak yönünde 500,00 TL; Arşivde 519 Eşleştirilecek Açılış Bakiyeleri: beklenen alacak yönünde 1.800,00 TL, bulunan alacak yönünde 4.200,00 TL; Yeni yılda 519 Eşleştirilecek Açılış Bakiyeleri: beklenen alacak yönünde 4.200,00 TL, bulunan alacak yönünde 1.800,00 TL (ve 2 fark daha).",
    );
    const cari = iletiler.devirUygulamaIletisi("degismez", { adlar: [degismezler[2].ad], farklar: farklar.slice(3, 5), canliKirmizi: [] });
    assert.match(cari.neOldu, /İlk 2 fark: Yeni yılda 120 Alıcılar — “Deneme Ltd” carisi: beklenen borç yönünde 1\.800,00 TL, bulunan borç yönünde 4\.200,00 TL; Yeni yılda Mutabakat Testi'nin “Fatura kapama bağı ve mahsup fişleri” maddesi 1 kayıtta tutmadı\.$/);
    for (const one of [ileti, cari]) assert.deepEqual(iletiler.iletiDenetimi(one), []);
    // Adsız cari: kimlik yazılmaz.
    const adsiz = iletiler.degismezFarklari([{ ok: false, dosya: "yeni-yil", ad: "x", ayrinti: { farklar: [{ anahtar: "120||account-1a2b3c4d5e", beklenenMinor: 1, bulunanMinor: 2 }] } }], chart);
    assert.equal(adsiz[0].hesapAdi, "120 Alıcılar (cari)");
  });

  it("Ne Yapmalı / Neden: canlı yeşil = program hatası (destek, nedeniyle); canlı kırmızı = maddeyi düzelt + Mutabakat; ölçülemedi = Mutabakat adımı", () => {
    const adlar = ["Hesap Bazında Devirli = Devirsiz (Cari, 519, KDV, 6 / 7 Sınıfı)"];
    const yesil = iletiler.devirUygulamaIletisi("degismez", { adlar, canliKirmizi: [] });
    assert.match(yesil.neden, /Canlı dosyanızın Mutabakat Testi yeşil: verilerinizde düzeltilecek bir tutarsızlık yok, fark devrin kendi hesabında — bu bir program hatasıdır\.$/);
    assert.match(yesil.neYapmali[0], /^Devir Raporu'nu \(PDF\) indirip destek ekibine iletin; program hatası düzeltilmeden/);
    assert.ok(!yesil.neYapmali.some(step => /Mutabakat Testi/.test(step)));
    assert.equal(yesil.nereye.ekran, "Devir Raporu");
    assert.match(yesil.metin, /Verileriniz değişmedi/);
    const kirmizi = iletiler.devirUygulamaIletisi("degismez", { adlar, canliKirmizi: ["120 Alıcılar (Cari ↔ Ana Defter)", "Kasa", "Banka", "Stok"] });
    assert.equal(kirmizi.neYapmali[0], "Mutabakat Testi'nde kırmızı maddeyi (“120 Alıcılar (Cari ↔ Ana Defter)”, “Kasa”, “Banka” ve 1 madde daha) açın ve gösterdiği kayıtları düzeltin.");
    assert.equal(kirmizi.neYapmali[1], "Mutabakat Testi'ni yeniden çalıştırın; kırmızı madde kalmasın.");
    assert.equal(kirmizi.nereye.ekran, "Yönetim › Sistem › Mutabakat Testi");
    assert.doesNotMatch(kirmizi.neden, /program hatası/);
    const bilinmiyor = iletiler.devirUygulamaIletisi("degismez", { adlar });
    assert.equal(bilinmiyor.neYapmali[0], "Mutabakat Testi'ni çalıştırın; kırmızı madde varsa gösterdiği kayıtları düzeltin.");
    assert.doesNotMatch(bilinmiyor.neden, /program hatası|yeşil/);
    for (const one of [yesil, kirmizi, bilinmiyor]) assert.deepEqual(iletiler.iletiDenetimi(one), []);
  });

  it("devir işçisi fark satırına carinin / ürünün ADINI ekler (yalnız ileti verisi; değişmezin sonucu aynı)", () => {
    assert.equal(typeof worker.degismezAdlariEkle, "function", "ad ekleyici yok (eski kod)");
    const db = new DatabaseSync(":memory:");
    db.exec("CREATE TABLE accounts (id TEXT PRIMARY KEY, name TEXT); CREATE TABLE stock_items (id TEXT PRIMARY KEY, name TEXT);");
    db.exec("INSERT INTO accounts VALUES ('acc-1', 'Ayırt Edici Cari A.Ş.'); INSERT INTO stock_items VALUES ('stk-1', 'Vida 8 mm');");
    const store = { get: (sql, ...args) => db.prepare(sql).get(...args) };
    const rows = [
      { ok: false, dosya: "yeni-yil", ayrinti: { farklar: [{ anahtar: "120||acc-1", beklenenMinor: 1, bulunanMinor: 2 }, { anahtar: "100||", beklenenMinor: 1, bulunanMinor: 2 }] } },
      { ok: false, dosya: "arsiv", ayrinti: { hesaplar: [{ anahtar: "600||acc-yok", minor: 5 }] } },
      { ok: false, dosya: "iki-dosya", ayrinti: { urunler: [{ urun: "stk-1", planDegerMinor: 1, acilisDegerMinor: 2 }, { urun: "*", planUrun: 1, acilisUrun: 2 }] } },
    ];
    const once = JSON.stringify(rows.map(row => row.ok));
    worker.degismezAdlariEkle(rows, store);
    assert.equal(rows[0].ayrinti.farklar[0].cariAd, "Ayırt Edici Cari A.Ş.");
    assert.equal(rows[0].ayrinti.farklar[1].cariAd, undefined, "carisiz satıra ad eklenmez");
    assert.equal(rows[1].ayrinti.hesaplar[0].cariAd, "", "bulunamayan cari boş kalır");
    assert.equal(rows[2].ayrinti.urunler[0].urunAd, "Vida 8 mm");
    assert.equal(rows[2].ayrinti.urunler[1].urunAd, undefined);
    assert.equal(JSON.stringify(rows.map(row => row.ok)), once);
    const farklar = iletiler.degismezFarklari(rows, chart);
    assert.deepEqual(farklar.map(row => row.hesapAdi), ["120 Alıcılar — “Ayırt Edici Cari A.Ş.” carisi", "100 Kasa", "600 Yurt İçi Satışlar (cari)", "153 Ticari Mallar — “Vida 8 mm” ürününün açılış değeri"]);
  });
});

describe("KTA-2 (f) — programın KENDİ takası değişmez tutmayınca (kopyada yeni yılın kasa açılışı +1; canlı yeşil) ileti kullanıcı dilinde", { timeout: 300_000 }, () => {
  const opened = [];
  after(async () => {
    routes.__devirUygulamaTest.boz = "";
    for (const side of opened) await side.server.close().catch(() => {});
  });
  it("Ne Oldu: yeni yılda 100 Kasa beklenen 50,00 / bulunan 51,00; teknik ad yok; neden program hatası; Devir Raporu", async () => {
    const side = await boot({ now: NOW });
    opened.push(side);
    const api = side.api;
    await api.post("/api/workspace/bank/setup/dismiss", {});
    await must("Kasa", api.post("/api/workspace/cash", { kind: "in", amount: "50", date: "2026-12-01", description: "Kasa", cashForce: true }));
    routes.__devirUygulamaTest.boz = "kasa";
    let job;
    try {
      ({ job } = await takas(api));
    } finally {
      routes.__devirUygulamaTest.boz = "";
    }
    assert.equal(job.state, "stopped");
    const ileti = job.nedenler[0];
    assert.equal(ileti.kod, "degismez");
    const failed = job.sonuc.degismezler.filter(row => !row.ok);
    assert.ok(failed.length >= 1);
    for (const row of failed) assert.ok(!ileti.neOldu.includes(row.ad), `teknik ad iletide: ${row.ad}`);
    assert.match(ileti.neOldu, /^Devrin hazırladığı arşiv ve yeni yıl kopyaları son denetimden geçmedi: /);
    assert.match(ileti.neOldu, /Yeni yılda 100 Kasa[^:]*: beklenen borç yönünde 50,00 TL, bulunan borç yönünde 51,00 TL/);
    assert.match(ileti.neden, /bu bir program hatasıdır\.$/);
    assert.equal(ileti.nereye.ekran, "Devir Raporu");
    assert.deepEqual(job.sonuc?.canliMutabakat, { kirmizi: [] });
    assert.deepEqual(iletiler.iletiDenetimi(ileti), []);
    console.log(`İLETİ ${JSON.stringify({ baslik: ileti.baslik, neOldu: ileti.neOldu, neden: ileti.neden, neYapmali: ileti.neYapmali, nereye: ileti.nereye.ekran })}`);
  });
});
