// 2.5.7 P1 — devrin küçük maddeleri (2.5.7-KOD-GOREVI §4 P1):
//   D1  düzeltme oturumunun Yönetim adresleri düzeltilen şirketi taşır (sunucuda seçili şirket başka olabilir).
//   D18 KDV'si ve devreden KDV'si olmayan Aralık'ta "Önce Aralık Mahsubunu Yapın" uyarısı çıkmaz: KDV Mahsup Fişi de o ayı "mahsup edilecek tutar yok" diye reddeder. Mahsup yapılabilen Aralık'ta uyarı kalır.
//   D8  asıl faturası arşivde olan iade listede ve İade Faturaları raporunda asıl belgenin numarasını gösterir (ikinci devirden sonra da).
//   G8  geçen yıl Değersiz Alacak yazılmış cariyi alacaklıya götüren iade devirli dosyada da reddedilir (ikizle aynı kod, bakiye değişmez); alacaklıya götürmeyen iade ikisinde de kabul.
// ESKİ KODDA KIRMIZI: D1 yonetimAdresi yok; D18 uyarı KDV'siz şirkette de çıkar; D8 "İade Edilen" boş; G8 devirli dosya 100'lük iadeyi kabul eder (bakiye −100).
// DERS 59 — hangi yanlış kod bu testi geçerdi? D18'de uyarıyı büsbütün kaldıran ya da yalnız Aralık'ın hareketine bakan → "devreden" şirketi; D8'de yalnız ilk devrin başvurusunu okuyan → ikinci devir;
// G8'de Değersiz satırı olan caride her iadeyi reddeden → (küçük iade) sınaması.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, describe, it } from "node:test";
import vm from "node:vm";
import { boot } from "./banka-210-ortak.mjs";
import { previewOf } from "./fixtures/devir-d4b1-ortak.mjs";
import { devret } from "./fixtures/ikiz-255-ortak.mjs";
import { acik, islemler, saat } from "./fixtures/para-254-ortak.mjs";

const KAYNAK = readFileSync(new URL("../client/assets/hof-devir.js", import.meta.url), "utf8");

describe("D1 — düzeltme oturumundan Yönetim'e dönüş şirketi taşır", () => {
  const kutu = { Intl, URLSearchParams };
  vm.runInNewContext(`${KAYNAK.slice(KAYNAK.indexOf("/* D5-SAF-BASLA */"), KAYNAK.indexOf("/* D5-SAF-BITIS */"))}\nthis.D5 = D5;`, kutu);
  it("adres şirketi taşır; şirket bilinmiyorsa yalnız bölüm", () => {
    assert.equal(typeof kutu.D5.yonetimAdresi, "function", "D5.yonetimAdresi");
    assert.equal(kutu.D5.yonetimAdresi("sirket-002"), "/admin.html?sirket=sirket-002#devir");
    assert.equal(kutu.D5.yonetimAdresi(""), "/admin.html#devir");
  });
  it("oturumun Bitir / Vazgeç yolunda şirketsiz Yönetim adresi yok", () => {
    const oturum = KAYNAK.slice(KAYNAK.indexOf("/* D5-SAF-BITIS */"));
    assert.deepEqual(oturum.match(/location\.href = "\/admin\.html[^"]*"|data-devir-oturum-kapandi=[^\n]*href="\/admin\.html[^"]*"/g) || [], []);
  });
});

describe("D18 — Aralık mahsubu uyarısı yalnız mahsup yapılabiliyorken", () => {
  let side;
  const kodlar = {};
  const mahsup = {};
  before(async () => {
    const s = saat("2026-11-10");
    side = await boot({ now: s.now });
    const devreden = (await side.api.post("/api/companies", { name: "Devreden" })).data.company.id;
    const kdvliBelge = async (id, kind, gun) => {
      const p = islemler(side.api, id);
      const accountId = await p.cari("Örnek Cari", "both");
      await p.ok("fatura", side.api.post(p.w("invoices"), { kind, accountId, issueDate: gun, ...(kind === "purchase" ? { number: "A1" } : {}), lines: [{ name: "Hizmet", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }));
    };
    const bak = async (ad, id) => {
      const { result } = await previewOf(side.api, { company: id, cutoff: "2026-12-31" });
      kodlar[ad] = ["uyarir", "durdurur"].map(tur => result.onDenetim[tur].map(row => row.kod).filter(kod => /mahsub|mahsup/.test(kod)));
      const p = islemler(side.api, id);
      mahsup[ad] = (await p.ok("mahsup ön izleme", side.api.get(p.w("tax/vat-offset?month=2026-12")))).preview;
    };
    await kdvliBelge(devreden, "purchase", "2026-11-10");
    s.gun("2027-01-05");
    const p = islemler(side.api, devreden);
    await p.ok("Kasım mahsubu", side.api.post(p.w("tax/vat-offset"), { month: "2026-11" }));
    await bak("devreden", devreden);
    await bak("bos", "sirket-001");
    await kdvliBelge("sirket-001", "sale", "2026-12-10");
    await bak("hareketli", "sirket-001");
  });
  after(() => side?.server.close());

  it("KDV'si ve devreden KDV'si olmayan şirkette uyarı yok; mahsup penceresi de o ayı reddeder", () => {
    assert.match(mahsup.bos.blocks.join(" "), /mahsup edilecek tutar yok/);
    assert.deepEqual(kodlar.bos, [[], []]);
  });
  it("Kasım'dan devreden KDV varken Aralık hareketsiz de olsa uyarı durur; mahsup yapılabilir", () => {
    assert.equal(mahsup.devreden.allowed, true, JSON.stringify(mahsup.devreden.blocks));
    assert.deepEqual(kodlar.devreden, [["aralik-mahsubu"], []]);
  });
  it("Aralık'ta KDV hareketi varken devir durur (değişmedi)", () => {
    assert.equal(mahsup.hareketli.allowed, true, JSON.stringify(mahsup.hareketli.blocks));
    assert.deepEqual(kodlar.hareketli.map(liste => liste.length), [0, 1]);
  });
});

describe("D8 + G8 — geçen yılın belgesine iade", () => {
  const sonuc = {};
  before(async () => {
    for (const devirli of [false, true]) {
      const s = saat("2026-11-01");
      const side = await boot({ now: s.now });
      try {
        const company = (await side.api.post("/api/companies", { name: "İade Şirketi" })).data.company.id;
        const p = islemler(side.api, company);
        const [C, D] = [await p.cari("Örnek Cari"), await p.cari("Şüpheli Cari")];
        const f = await p.fatura(C, "2026-11-01", 8, acik, { fiyat: 100 });
        const d = await p.fatura(D, "2026-11-01", 3, acik, { fiyat: 100 });
        s.gun("2026-12-12");
        await p.supheli(D, 300, "2026-12-12");
        s.gun("2026-12-20");
        await p.degersiz(D, 200, "2026-12-20");
        s.gun("2027-01-05");
        if (devirli) await devret(side.api, company, "2026-12-31");
        else await p.kilit("2026-12-31");
        if (devirli) for (const x of [f, d]) x.arsiv = `arsiv:2026:${x.id}`;
        s.gun("2027-01-10");
        const iade = await p.iade(C, f, "2027-01-10", 3);
        const oku = async (iade, yil) => {
          const satir = (await p.ok("liste", side.api.get(p.w(`invoices?tab=returns&account=${C}`)))).invoices.find(row => row.id === iade);
          const { headers, rows } = await p.rapor("fatura-iade", `from=${yil}-01-01&to=${yil}-12-31`);
          return { liste: satir && [satir.originalNumber, satir.originalDate], rapor: rows.filter(row => row[headers.indexOf("Cari")] === "Örnek Cari").map(row => row[headers.indexOf("İade Edilen")]) };
        };
        const r = { no: f.no, ilk: await oku(iade, 2027) };
        const iadeIste = qty => side.api.post(p.w("invoices"), { kind: "sale_return", accountId: D, originalId: d.arsiv || d.id, issueDate: "2027-01-10", lines: [{ originLineId: d.line, name: "Hizmet", qty, unitPrice: 100, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true });
        const buyuk = await iadeIste(2);
        r.buyuk = [buyuk.status, buyuk.data.code, (await p.oku(D)).bakiye];
        r.ileti = String(buyuk.data.error || "");
        const kucuk = await iadeIste(1);
        r.kucuk = [kucuk.status, (await p.oku(D)).bakiye];
        await p.mutabakat(devirli ? "devirli" : "ikiz");
        s.gun("2028-01-05");
        if (devirli) await devret(side.api, company, "2027-12-31");
        s.gun("2028-01-10");
        r.ikinci = await oku(await p.iade(C, f, "2028-01-10", 2), 2028);
        sonuc[devirli ? "devirli" : "ikiz"] = r;
      } finally {
        await side.server.close();
      }
    }
  }, { timeout: 100_000 });

  for (const [an, ad] of [["ilk", "ilk devirden sonra"], ["ikinci", "ikinci devirden sonra"]]) {
    it(`(D8) listede ve raporda asıl faturanın numarası — ${ad}`, () => {
      for (const [dosya, r] of Object.entries(sonuc)) assert.deepEqual(r[an], { liste: [r.no, "2026-11-01"], rapor: [r.no] }, dosya);
    });
  }
  it("(G8) cariyi alacaklıya götüren iade ikisinde de reddedilir; bakiye değişmez", () => {
    for (const [ad, r] of Object.entries(sonuc)) assert.deepEqual(r.buyuk, [409, "doubtful-writeoff-balance", 10_000], ad);
    assert.match(sonuc.devirli.ileti, /20\.12\.2026 tarihli 200,00 TL Değersiz Alacak satırı devredilmiş yılda \(2026 arşivinde\).*Devri Yenile/s);
  });
  it("(G8) alacaklıya götürmeyen iade ikisinde de kabul edilir", () => {
    for (const [ad, r] of Object.entries(sonuc)) assert.deepEqual(r.kucuk, [200, 0], ad);
  });
});

// İletinin söylediği yol programla yürütülür: yanlış yıl (her zaman Değersiz'in yılı) ya da yanlış tutar (Değersiz'in tamamı) söyleyen ileti bu sınamalardan geçemez.
describe("G8 — ret iletisinin yolu gerçekten yapılabilir", () => {
  const hazirla = async (K, tahsilat = 0, adet = 3) => {
    const s = saat("2026-11-01");
    const side = await boot({ now: s.now });
    const company = (await side.api.post("/api/companies", { name: "Yol Şirketi" })).data.company.id;
    const p = islemler(side.api, company);
    const D = await p.cari("Şüpheli Cari");
    const f = await p.fatura(D, "2026-11-01", adet, acik, { fiyat: 100 });
    s.gun("2026-12-12");
    await p.supheli(D, 300, "2026-12-12");
    s.gun("2026-12-20");
    await p.degersiz(D, 200, "2026-12-20");
    for (const kesim of K) {
      if (kesim === "2027-12-31" && tahsilat) {
        s.gun("2027-05-05");
        await p.kayit(D, "in", tahsilat, "2027-05-05");
      }
      s.gun(`${Number(kesim.slice(0, 4)) + 1}-01-05`);
      await devret(side.api, company, kesim);
    }
    const gun = `${Number(K.at(-1).slice(0, 4)) + 1}-01-10`;
    s.gun(gun);
    const iade = async (qty, ek = "", tarih = gun) => {
      const url = p.w("invoices");
      const r = await side.api.post(ek ? `${url}${url.includes("?") ? "&" : "?"}${ek}` : url, { kind: "sale_return", accountId: D, originalId: `arsiv:${K[0].slice(0, 4)}:${f.id}`, issueDate: tarih, lines: [{ originLineId: f.line, name: "Hizmet", qty, unitPrice: 100, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true });
      return { durum: r.status, kod: r.data.code || "", ileti: String(r.data.error || ""), bakiye: (await p.oku(D)).bakiye };
    };
    return { side, company, p, D, gun, iade };
  };
  it("ikinci devirden sonra: Devri Yenile değil, Borç Yaz ile düzeltme kaydı; iade sonra kabul edilir", async () => {
    const { side, p, D, gun, iade } = await hazirla(["2026-12-31", "2027-12-31"]);
    try {
      const ret = await iade(2);
      assert.deepEqual([ret.durum, ret.kod, ret.bakiye], [409, "doubtful-writeoff-balance", 10_000]);
      assert.doesNotMatch(ret.ileti, /yılını açıp/);
      assert.match(ret.ileti, /2026 yılının devri artık yenilenemez \(son devir 2027 yılına ait\), düzeltme kaydı girin: önce cari kartında Borç Yaz ile 100,00 TL yazın, sonra iadeyi kaydedin\. Daha önce de düzeltme yazdıysanız .* Hiçbir şey kaydedilmedi\./);
      await p.kayit(D, "debt", 100, gun);
      const son = await iade(2);
      assert.deepEqual([son.durum, son.bakiye], [200, 0]);
      await p.mutabakat("düzeltme kaydından sonra");
    } finally {
      await side.server.close();
    }
  }, { timeout: 60_000 });
  it("eksi bakiye Değersiz tutarını aşıyorsa artan kısım Alacak Yaz ile geri verilir", async () => {
    const { side, p, D, gun, iade } = await hazirla(["2026-12-31", "2027-12-31"], 100);
    try {
      const ret = await iade(3);
      assert.match(ret.ileti, /Borç Yaz ile 300,00 TL yazın, sonra iadeyi kaydedin; ardından Alacak Yaz ile 100,00 TL yazıp çıkan soruyu onaylayın \(carinin 100,00 TL alacağı kalır\)/);
      await p.kayit(D, "debt", 300, gun);
      assert.equal((await iade(3)).durum, 200);
      await p.kayit(D, "credit", 100, gun, { writeOffOk: true });
      assert.equal((await p.oku(D)).bakiye, -10_000);
      await p.mutabakat("artan kısımdan sonra");
    } finally {
      await side.server.close();
    }
  }, { timeout: 60_000 });
  // Program hangi Borç Yaz'ın düzeltme olduğunu bilemez: iletideki kural (toplamın sınırı Değersiz tutarı, aşan kısım Alacak Yaz) elle izlenir. ÖNCEKİ HÂLİNDE KIRMIZI: kural iletide yok, müşterinin 100 alacağı kaybolur (bakiye 0).
  for (const [bolunus, tahsilat, borcu, alacagi] of [[[3], 100, 300, 100], [[2, 1], 100, 300, 100], [[1, 1, 1], 100, 300, 100], [[2, 1, 1], 200, 500, 300]]) {
    it(`iade ${bolunus.map(n => n * 100).join(" + ")}: iletiyi izleyen kullanıcı Değersiz'siz hesaba varır (${tahsilat} alacaklı)`, async () => {
      const { side, p, D, gun, iade } = await hazirla(["2026-12-31", "2027-12-31"], tahsilat, bolunus.reduce((a, b) => a + b));
      const kurus = metin => Math.round(Number(metin.replaceAll(".", "").replace(",", ".")) * 100);
      let [borc, alacak] = [0, 0];
      const alacakYaz = async tutar => {
        await p.kayit(D, "credit", tutar / 100, gun, { writeOffOk: true });
        alacak += tutar;
      };
      try {
        for (const qty of bolunus) {
          const ret = await iade(qty);
          assert.equal(ret.durum, 409);
          const yaz = kurus(/Borç Yaz ile ([\d.,]+) TL yazın/.exec(ret.ileti)[1]);
          await p.kayit(D, "debt", yaz / 100, gun);
          borc += yaz;
          assert.equal((await iade(qty)).durum, 200);
          const artan = /ardından Alacak Yaz ile ([\d.,]+) TL yazıp çıkan soruyu onaylayın/.exec(ret.ileti);
          if (artan) await alacakYaz(kurus(artan[1]));
          const kural = /Daha önce de düzeltme yazdıysanız Borç Yaz düzeltmelerinin toplamı Değersiz Alacak tutarını \(([\d.,]+) TL\) aşmaz: aşan kısmın henüz yazmadığınız bölümünü iadeden sonra Alacak Yaz ile yazın/.exec(ret.ileti);
          assert.ok(kural, ret.ileti);
          const kalan = borc - kurus(kural[1]) - alacak;
          if (borc > yaz && kalan > 0) await alacakYaz(kalan);
        }
        assert.deepEqual([(await p.oku(D)).bakiye, borc, alacak], [-tahsilat, borcu, alacagi].map(tutar => tutar * 100));
        await p.mutabakat(`iade ${bolunus.join(" + ")}`);
      } finally {
        await side.server.close();
      }
    }, { timeout: 60_000 });
  }
  it("son devrin arşivindeki satırda Devri Yenile o devrin yılıyla; önceki yılın satırı açık düzeltme oturumunda da yenilenemez", async () => {
    const { side, company, p, iade } = await hazirla(["2027-12-31"]);
    try {
      assert.match((await iade(2)).ileti, /2027 arşivinde.*Devri Yenile ile 2027 yılını açıp/s);
      await p.mutabakat("tek devir");
    } finally {
      await side.server.close();
    }
    const iki = await hazirla(["2026-12-31", "2027-12-31"]);
    try {
      const { data: job } = await iki.side.api.post("/api/admin/devir/yenile", { company: iki.company, year: "2027", yil: "2027", gerekce: "Aralık düzeltmesi", uyari: true });
      for (let i = 0; i < 200 && (await iki.side.api.get(`/api/admin/devir/yenile/${job.id}`)).data.state !== "oturum"; i += 1) await new Promise(tamam => setTimeout(tamam, 50));
      const ret = await iki.iade(2, `hofArchive=2027&yenile=${job.id}`, "2027-12-20");
      assert.equal(ret.durum, 409);
      assert.match(ret.ileti, /2026 yılının devri artık yenilenemez \(son devir 2027 yılına ait\)/);
    } finally {
      await iki.side.server.close();
    }
  }, { timeout: 100_000 });
});
