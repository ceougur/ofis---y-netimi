// 2.5.2 D4a TUR 6 — İş 4 (BM-D4A5-1 (3) — TUR 5 §16 AÇIK KALAN (a) ve (b); DEVİR NEDEN DURDU — kullanıcı 27.11.2026 11:39 UTC): iki ileti gerçeği söyler.
//   (a) 'Hesabı Atanmamış Banka Bakiyesi Var': S-D4B2-1 = A'dan beri 102.00 / 108.00 açılışla taşınıyor; ret yalnız TANIMI BULUNAMAYAN alt hesapta (300 / 309 …) — ileti onu söyler,
//       ne yapmalı: hesabı yeniden tanımlayıp bakiyeyi ona aktarın ya da kapatın. Eski metin "Hesabı Atanmamış Eski Hareketler'de … Bu Hesaba Ata" diyordu (309 / 300 için geçersiz yol).
//   (b) 'Devir Denetimi Tutmadı': NE OLDU'da hesap + beklenen + bulunan (en çok ilk 3 fark); 'Mutabakat Testi'ni çalıştırın' adımı YALNIZ canlı dosyada da kırmızı varsa.
// Saf ileti sınaması + programın KENDİ takası (YALNIZ TEST kancası boz = "kasa" — kopyada yeni yılın kasa açılışı bozulur; canlı dosya yeşil).
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { applyDry, NOW } from "./fixtures/devir-d4b1-ortak.mjs";
import { takas } from "./fixtures/devir-d4b2-ortak.mjs";
import * as iletiler from "../server/lib/devir/iletiler.mjs";
import * as routes from "../server/routes/devir.mjs";

const K = "2026-12-31";
const words = ileti => [ileti.baslik, ileti.neOldu, ileti.neden, ...(ileti.neYapmali || []), ileti.nereye?.ekran].join(" | ");

describe("D4a TUR 6 — İş 4 (a): 'Hesabı Atanmamış Banka Bakiyesi Var' yalnız tanımı bulunamayan alt hesabın gerçeğini söyler", () => {
  const kalemler = [{ hesap: "309", alt: "309.04", ad: "Kurumsal Kart (Silinmiş)", minor: -1234550 }, { hesap: "300", alt: "300.02", ad: "", minor: -5000000 }];
  const ileti = iletiler.devirTakasIletisi("atanmamis-banka", { kalemler, kesim: K });

  it("NE OLDU: kesim günü, alt hesaplar, yönlü tutar; 'POS' / 'Eski Hareketler' yok", () => {
    assert.equal(ileti.neOldu, "Devir için son işlem tarihinde (31.12.2026) tanımı bulunamayan banka alt hesaplarında bakiye var: 309.04 Kurumsal Kart (Silinmiş) alacak yönünde 12.345,50 TL ve 300.02 alacak yönünde 50.000,00 TL.");
    assert.doesNotMatch(words(ileti), /Eski Hareketler|POS|Bu Hesaba Ata/);
  });

  it("NEDEN ve NE YAPMALI: tanım bulunamıyor; yeniden tanımlayıp bakiyeyi aktarın ya da kapatın; gidilecek yer Banka › Hesaplar", () => {
    assert.match(ileti.neden, /tanımı programda bulunamıyor/);
    assert.match(ileti.neYapmali[0], /yeniden tanımlayıp bakiyeyi ona aktarın/);
    assert.match(ileti.neYapmali[0], /hesabı kapatın/);
    assert.equal(ileti.nereye.ekran, "Banka › Hesaplar");
    assert.deepEqual(iletiler.iletiDenetimi(ileti), []);
  });

  it("tek alt hesapta tekil cümle", () => {
    assert.match(iletiler.devirTakasIletisi("atanmamis-banka", { kalemler: kalemler.slice(0, 1), kesim: K }).neOldu, /tanımı bulunamayan bir banka alt hesabında bakiye var: 309\.04/);
  });
});

describe("D4a TUR 6 — İş 4 (b): 'Devir Denetimi Tutmadı' — ilk 3 fark (hesap, beklenen, bulunan); Mutabakat adımı yalnız canlıda kırmızı varsa", () => {
  const degismezler = [
    { kod: "devirli-devirsiz", ad: "Hesap Bazında Devirli = Devirsiz (Tek Borç Sırasına Bağlı Olmayan Hesaplar)", ok: false, ayrinti: { farklar: [{ anahtar: "100||", hesap: "100", beklenenMinor: 5000, bulunanMinor: 5100 }, { anahtar: "102|102.01|", hesap: "102", beklenenMinor: 120000, bulunanMinor: 0 }] } },
    { kod: "devirli-devirsiz-bekleyen", ad: "Hesap Bazında Devirli = Devirsiz (Cari, 519, KDV, 6 / 7 Sınıfı)", ok: false, ayrinti: { farklar: [{ anahtar: "336|336.90|", hesap: "336", beklenenMinor: -3867559036, bulunanMinor: 0 }, { anahtar: "519||", hesap: "519", beklenenMinor: 1, bulunanMinor: 2 }] } },
    { kod: "tablo-kurali", ad: "Şemadaki Her Tablonun Devir Kuralı Var", ok: true },
  ];
  const chart = { 100: "Kasa", 102: "Bankalar", 336: "Diğer Çeşitli Borçlar", 519: "Diğer Kısa Vadeli Yabancı Kaynaklar" };
  const farklar = iletiler.degismezFarklari(degismezler, chart);

  it("fark listesi: tutmayan değişmezlerin farkları sırayla (tutanınki yok)", () => {
    assert.deepEqual(farklar.map(row => [row.hesapAdi, row.beklenenMinor, row.bulunanMinor]), [
      ["100 Kasa", 5000, 5100],
      ["102.01 Bankalar", 120000, 0],
      ["336.90 Diğer Çeşitli Borçlar", -3867559036, 0],
      ["519 Diğer Kısa Vadeli Yabancı Kaynaklar", 1, 2],
    ]);
  });

  it("canlı YEŞİL: NE OLDU'da ilk 3 fark (+ 've 1 fark daha'); Mutabakat Testi adımı YOK; gidilecek yer Devir Raporu", () => {
    const ileti = iletiler.devirUygulamaIletisi("degismez", { adlar: degismezler.filter(row => !row.ok).map(row => row.ad), farklar, canliKirmizi: [] });
    assert.match(ileti.neOldu, /İlk 3 fark: 100 Kasa: beklenen borç yönünde 50,00 TL, bulunan borç yönünde 51,00 TL; 102\.01 Bankalar: beklenen borç yönünde 1\.200,00 TL, bulunan 0,00 TL; 336\.90 Diğer Çeşitli Borçlar: beklenen alacak yönünde 38\.675\.590,36 TL, bulunan 0,00 TL \(ve 1 fark daha\)/);
    assert.ok(!ileti.neYapmali.some(step => /Mutabakat Testi/.test(step)), JSON.stringify(ileti.neYapmali));
    assert.match(ileti.neden, /Canlı dosyanızın Mutabakat Testi yeşil/);
    assert.equal(ileti.nereye.ekran, "Devir Raporu");
    assert.deepEqual(iletiler.iletiDenetimi(ileti), []);
  });

  it("canlı KIRMIZI: Mutabakat Testi adımı canlının kırmızı maddeleriyle; gidilecek yer Mutabakat Testi", () => {
    const ileti = iletiler.devirUygulamaIletisi("degismez", { adlar: ["Hesap Bazında Devirli = Devirsiz (Cari, 519, KDV, 6 / 7 Sınıfı)"], farklar: farklar.slice(2, 3), canliKirmizi: ["100 Kasa (Nakit)"] });
    assert.match(ileti.neOldu, /Fark: 336\.90 Diğer Çeşitli Borçlar: beklenen alacak yönünde 38\.675\.590,36 TL, bulunan 0,00 TL\.$/);
    // KTA-2 (f): canlıdaki kırmızı maddeyi düzeltme adımı önce, sonra Mutabakat Testi'ni yeniden çalıştırma.
    assert.equal(ileti.neYapmali[0], "Mutabakat Testi'nde kırmızı maddeyi (“100 Kasa (Nakit)”) açın ve gösterdiği kayıtları düzeltin.");
    assert.equal(ileti.neYapmali[1], "Mutabakat Testi'ni yeniden çalıştırın; kırmızı madde kalmasın.");
    assert.match(ileti.neden, /Canlı dosyanızın Mutabakat Testi'nde de kırmızı madde var \(“100 Kasa \(Nakit\)”\)/);
    assert.equal(ileti.nereye.ekran, "Yönetim › Sistem › Mutabakat Testi");
    assert.deepEqual(iletiler.iletiDenetimi(ileti), []);
  });

  it("canlı ÖLÇÜLEMEDİ (null): adım eskisi gibi (ders 4 — okunamayan 'yeşil' sayılmaz)", () => {
    const ileti = iletiler.devirUygulamaIletisi("degismez", { adlar: ["Tablo Sayıları (Arşiv ≤K + Yeni Yıl >K = Devir Öncesi; Dokunulmazlar Aynı)"] });
    assert.equal(ileti.neYapmali[0], "Mutabakat Testi'ni çalıştırın; kırmızı madde varsa gösterdiği kayıtları düzeltin.");
    // KTA-2 (f): teknik denetim adı yerine kısa kullanıcı cümlesi.
    assert.equal(ileti.neOldu, "Devrin hazırladığı arşiv ve yeni yıl kopyaları son denetimden geçmedi: arşiv ve yeni yılın kayıt sayıları devirden önceki sayılarla tutmadı.");
  });
});

describe("D4a TUR 6 — İş 4 (b): programın KENDİ takası değişmez tutmayınca (kopyada kasa açılışı bozuk; canlı yeşil) ileti farkı ve canlının yeşilini söyler", () => {
  const opened = [];
  after(async () => {
    routes.__devirUygulamaTest.boz = "";
    for (const side of opened) await side.server.close().catch(() => {});
  });
  it("NE OLDU: 100 Kasa beklenen 50,00 / bulunan 51,00; Mutabakat Testi adımı yok; canlının Mutabakat'ı ölçüldü (kırmızısız)", async () => {
    const side = await boot({ now: NOW });
    opened.push(side);
    const api = side.api;
    await api.post("/api/workspace/bank/setup/dismiss", {});
    await must("Kasa", api.post("/api/workspace/cash", { kind: "in", amount: "50", date: "2026-12-01", description: "Kasa", cashForce: true }));
    const live = await must("canlı Mutabakat", api.get("/api/workspace/ledger/integrity"));
    assert.deepEqual(live.checks.filter(check => !check.ok).map(check => check.code), [], "ön koşul: canlı yeşil");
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
    assert.match(ileti.neOldu, /100 Kasa[^:]*: beklenen borç yönünde 50,00 TL, bulunan borç yönünde 51,00 TL/);
    assert.ok(!ileti.neYapmali.some(step => /Mutabakat Testi/.test(step)), JSON.stringify(ileti.neYapmali));
    assert.equal(ileti.nereye.ekran, "Devir Raporu");
    assert.deepEqual(job.sonuc?.canliMutabakat, { kirmizi: [] });
    assert.deepEqual(iletiler.iletiDenetimi(ileti), []);
    // Rapor için cümleler AYNEN (ileti kataloğu).
    console.log(`İLETİ ${JSON.stringify({ baslik: ileti.baslik, neOldu: ileti.neOldu, neden: ileti.neden, neYapmali: ileti.neYapmali, nereye: ileti.nereye.ekran })}`);
  });
  // Mutasyon M25'te bulundu (yaşayan mutant = eksik test): takas yolunda rota da değişmezlere bakıp aynı iletiyle durdurduğundan işçinin kendi durması yalnız KURU KOŞUDA
  // gözlenir — işçi tutmayan değişmezde durmazsa kuru koşu 'done' görünür, kullanıcı "kuru koşu tamam" sanar.
  it("KURU KOŞU da aynı nedenle durur ('stopped', 'degismez'; 'done' DEĞİL)", async () => {
    const side = await boot({ now: NOW });
    opened.push(side);
    const api = side.api;
    await api.post("/api/workspace/bank/setup/dismiss", {});
    await must("Kasa", api.post("/api/workspace/cash", { kind: "in", amount: "50", date: "2026-12-01", description: "Kasa", cashForce: true }));
    routes.__devirUygulamaTest.boz = "kasa";
    let job;
    try {
      ({ job } = await applyDry(api, { option: "borc-alacak" }));
    } finally {
      routes.__devirUygulamaTest.boz = "";
    }
    assert.equal(job.state, "stopped", JSON.stringify(job).slice(0, 600));
    assert.equal(job.nedenler?.[0]?.kod, "degismez");
    assert.match(job.nedenler[0].neOldu, /100 Kasa[^:]*: beklenen borç yönünde 50,00 TL, bulunan borç yönünde 51,00 TL/);
  });
});
