// 2.5.8 iş 18/1 — telefonda bütün cariler ve bütün stok. Kullanıcı (AYNEN): "mobilde cari tıklanınca ekrana en fazla 50 cari yükleniyor, kalan cari gelmiyor. bunu düzeltelim
// 2.5.8 de." · S-258-2 = A: "Stok da düzeltilsin". client/mobil/app.js'in gerçek kodu gerçek sunucuya karşı koşar (tarayıcısız: fixtures/mobil-sahte-telefon.mjs).
// Beklenen liste her adımda MASAÜSTÜ ucundan okunur (adlar, sıra, bakiye / miktar); ekran ona eşit olmalı.
// NASIL BOZULUR → HANGİ YANLIŞ KOD GEÇERDİ? (ders 59)
//   yalnız cariyi düzelten → stok adımı · örtüşmesiz offset → yüklenen kısımdan silme bir cariyi atlar · yineleneni ayıklayan ama atlananı görmeyen → aynı adım
//   yalnız satır sayısına bakan → araya giren carinin yeri (sıra) · yalnız son satırlara bakan → yer değiştiren cari iki kez görünür · geç yanıtı yazan → bekletilen yanıt adımları
//   gelen aramayı yeniden süzen → telefonla bulunan cari "0 kayıt" · aramanın devamını aramasız isteyen → "örnek cari 1" devamı · hatada kilitlenen → düğme / Yeniden Dene adımları
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { ADMIN_PASSWORD } from "./helpers.mjs";
import { bekle, telefonAc } from "./fixtures/mobil-sahte-telefon.mjs";

const W = "/api/workspace";
const no = n => String(n).padStart(3, "0");
const tl = n => new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" }).format(n);
const uyu = ms => new Promise(tamam => setTimeout(tamam, ms));

describe("2.5.8 — telefonda cari ve stok listesinin tamamı", () => {
  let side;
  let api;
  let tel;
  let ikinci;
  const ek = company => (company ? `&hofCompany=${company}` : "");
  const cariler = async (sorgu = "", company = "") => (await must("masaüstü cari listesi", api.get(`${W}/accounts?limit=5000${sorgu}${ek(company)}`))).accounts;
  const urunler = async (sorgu = "") => (await must("masaüstü stok listesi", api.get(`${W}/stock?limit=5000${sorgu}`))).items;
  const cariYukle = (satirlar, company = "") => must("Excel'den cari", api.post(`${W}/accounts/import?x=1${ek(company)}`, { matrix: [["Cari No", "Ad Soyad / Unvan", "Bakiye"], ...satirlar], headerAt: 0, roles: { 0: "seq", 1: "name", 2: "balance" }, type: "customer", mode: "skip" }));
  const cariAc = (ad, refNo, diger = {}) => must(ad, api.post(`${W}/accounts`, { name: ad, type: "customer", refNo, ...diger }));
  // Listeden çıkış: hareketsiz cari silinir, hareketi olan (bakiyeli) cari Pasife Al ile çıkar.
  const cariCikar = o => (o.balance ? must("Pasife Al", api.put(`${W}/accounts/${o.id}`, { status: "passive" })) : must("cari silme", api.del(`${W}/accounts/${o.id}`)));
  // Ekran = masaüstünün ilk N satırı: kimlik, ad, bakiye / miktar, sırayla.
  const ayni = (beklenen, ne) => assert.deepEqual(tel.satirlar(), beklenen.map(o => ({ id: o.id, ad: o.name, tutar: "balance" in o ? tl(o.balance) : `${o.qty} ${o.unit}` })), ne);

  before(async () => {
    side = await boot({});
    api = side.api;
    await cariYukle(Array.from({ length: 230 }, (_, i) => [String((i + 1) * 10), `Örnek Cari ${no(i + 1)}`, String(1000 + i)]));
    await cariAc("Telefonlu Cari", "2305", { phone: "0500 111 22 33" });
    for (let i = 1; i <= 60; i += 1) await must("ürün", api.post(`${W}/stock`, { name: `Örnek Ürün ${no(i)}`, unit: "Adet", unitPrice: "5", openingQty: String(i), openingPay: "none", ...(i === 57 ? { minQty: "100" } : {}) }));
    ikinci = (await must("ikinci şirket", api.post("/api/companies", { name: "Mobil İkinci Şirket" }))).company.id;
    tel = await telefonAc(side.server.base, { password: ADMIN_PASSWORD });
  });
  after(() => side.server.close());

  it("cari: dibe indikçe 50'şer gelir, sonunda hepsi masaüstüyle aynı sırada; sayı ve düğme ne kaldığını yazar", async () => {
    const hepsi = await cariler();
    assert.equal(hepsi.length, 231);
    await tel.git("accounts");
    ayni(hepsi.slice(0, 50), "ilk sayfa");
    assert.deepEqual([tel.sayi(), tel.dugme()], ["50 / 231 kayıt", "Daha Fazla Göster · 181 cari daha"]);
    await tel.devam();
    ayni(hepsi.slice(0, 100), "ikinci sayfa");
    assert.deepEqual([tel.sayi(), tel.dugme()], ["100 / 231 kayıt", "Daha Fazla Göster · 131 cari daha"]);
    await tel.sonunaKadar();
    ayni(hepsi, "listenin sonu");
    assert.deepEqual([tel.sayi(), tel.dugme(), tel.dibeIn()], ["231 kayıt", "", false], "bitince düğme de istek de yok");
    assert.equal(new Set(tel.liste()).size, tel.liste().length, "aynı sayfa iki kez istenmez");
  });

  it("stok: 60 ürünün 60'ı gelir (kritik ürün masaüstündeki gibi başta)", async () => {
    const hepsi = await urunler();
    assert.equal(hepsi[0].name, "Örnek Ürün 057", "ön koşul: kritik ürün başta");
    await tel.git("stock");
    ayni(hepsi.slice(0, 50), "ilk sayfa");
    assert.deepEqual([tel.sayi(), tel.dugme()], ["50 / 60 ürün", "Daha Fazla Göster · 10 ürün daha"]);
    assert.equal(tel.dokun('[data-action="more"]'), true, "düğme de çalışır");
    await bekle("kalan ürünler", () => tel.satirlar().length > 50);
    ayni(hepsi, "listenin sonu");
    assert.deepEqual([tel.sayi(), tel.dugme()], ["60 ürün", ""]);
    assert.equal(tel.belge.activeElement.dataset.detail, `stock:${hepsi[50].id}`, "düğmeye basan (klavye / ekran okuyucu) ilk yeni satırdan sürer");
    // Yüklenen kısımdaki ürün kritiğe düşüp başa geçer: sonraki sayfada satırlar kayar.
    await tel.git("stock");
    const sonraki = hepsi[55];
    await must("kritik seviye", api.put(`${W}/stock/${sonraki.id}`, { ...sonraki, minQty: "1000" }));
    const yeni = await urunler();
    assert.equal(yeni.findIndex(o => o.id === sonraki.id) < 2, true, "ön koşul: ürün başa geçti");
    await tel.devam();
    ayni(yeni, "başa geçen ürün bir kez ve yerinde");
  });

  it("sayfalar arasında cari girer, silinir, pasife alınır, yer değiştirir: satır atlanmaz, yinelenmez, sıra masaüstününki", async () => {
    await tel.git("accounts");
    const araya = await cariAc("Araya Giren", "15");
    await tel.devam();
    let hepsi = await cariler();
    assert.equal(hepsi[1].id, araya.id, "ön koşul: yeni cari 2. sırada");
    ayni(hepsi.slice(0, tel.satirlar().length), "araya giren cari yerinde");
    assert.equal(tel.sayi(), `${tel.satirlar().length} / 232 kayıt`);
    // Yüklenen kısımdan silme ve pasife alma: örtüşmesiz offset burada üç cari atlardı.
    for (const o of [hepsi[1], hepsi[20], hepsi[21]]) await cariCikar(o);
    await tel.devam();
    hepsi = await cariler();
    ayni(hepsi.slice(0, tel.satirlar().length), "silinenler gitti, atlanan yok");
    // Yer değiştirme: baştaki cari ileri taşınır, yerine yenisi girer → son satırlar kaymaz ama taşınan cari ikinci kez gelirdi.
    await tel.yenile();
    const tasinan = hepsi[4];
    await must("cari no değişir", api.put(`${W}/accounts/${tasinan.id}`, { refNo: "605" }));
    const basa = await cariAc("Başa Giren", "5");
    await tel.devam();
    hepsi = await cariler();
    assert.deepEqual([hepsi[0].id, hepsi.findIndex(o => o.id === tasinan.id) > 50], [basa.id, true], "ön koşul");
    ayni(hepsi.slice(0, tel.satirlar().length), "taşınan cari bir kez");
    await tel.sonunaKadar();
    ayni(hepsi, "listenin sonu");
    // Dipte yalnız silinmiş satırlar kaldıysa liste kısalır.
    await tel.yenile();
    while (tel.satirlar().length < 200) await tel.devam();
    for (const o of hepsi.slice(210)) await cariCikar(o);
    for (const o of hepsi.slice(0, 40)) await cariCikar(o);
    tel.dibeIn();
    await bekle("liste kısaldı", () => tel.satirlar().length < 200);
    hepsi = await cariler();
    ayni(hepsi, "kalan cariler");
    assert.deepEqual([tel.sayi(), tel.dugme()], [`${hepsi.length} kayıt`, ""]);
  });

  it("arama bütün carilerde ve masaüstüyle aynı kuralla: telefonla bulunur, devamı da gelir, silinince liste döner; ↻ aramayı korur", async () => {
    await cariAc("Aranan Kişi", "9000", { phone: "0532 111 22 33", address: "Kordon Caddesi 7" });
    await tel.git("accounts");
    const ilk = tel.satirlar();
    for (const [metin, ad] of [["0532 111", "Aranan Kişi"], ["kordon", "Aranan Kişi"], ["9000", "Aranan Kişi"]]) {
      await tel.ara(metin);
      assert.deepEqual([metin, tel.adlar(), tel.sayi()], [metin, [ad], "1 kayıt"]);
      assert.deepEqual([tel.$("list-search").value, tel.belge.activeElement.id], [metin, "list-search"], "kutu ve imleç yerinde");
    }
    await tel.ara("örnek cari 1");
    const bulunan = await cariler(`&q=${encodeURIComponent("örnek cari 1")}`);
    assert.ok(bulunan.length > 50, "ön koşul: aramanın da devamı var");
    ayni(bulunan.slice(0, 50), "aramanın ilk sayfası");
    assert.equal(tel.sayi(), `50 / ${bulunan.length} kayıt`);
    await tel.sonunaKadar();
    ayni(bulunan, "aramanın tamamı");
    await tel.yenile();
    ayni(bulunan.slice(0, 50), "↻ aynı aramayı yeniler");
    assert.equal(tel.$("list-search").value, "örnek cari 1");
    tel.yaz("");
    assert.deepEqual(tel.satirlar(), ilk, "arama silinince liste beklemeden döner");
    await tel.ara("");
    ayni((await cariler()).slice(0, 50), "aramasız liste");
    await tel.ara("bulunmayan ad");
    assert.deepEqual([tel.sayi(), /Kayıt bulunamadı\./.test(tel.icerik())], ["0 kayıt", true]);
  });

  it("yazarken: ekrandaki satırlar hemen süzülür, 'bulunamadı' denmez; hızlı yazmada yalnız son aramanın yanıtı görünür", async () => {
    await tel.git("accounts");
    await tel.devam();
    const hedef = tel.adlar()[80];
    tel.yaz(hedef);
    assert.deepEqual([tel.adlar(), tel.sayi()], [[hedef], "Aranıyor…"], "kaydırarak gelen satır da");
    await tel.ara("0532 111");
    tel.yaz(hedef);
    assert.deepEqual([tel.adlar(), tel.sayi()], [[hedef], "Aranıyor…"], "araya başka arama girse de");
    tel.yaz("0532 111");
    assert.deepEqual([tel.adlar(), /bulunamadı/.test(tel.icerik())], [[], false], "sunucu yanıtlamadan 'bulunamadı' denmez");
    // İlk aramanın yanıtı bekletilir; ikinci arama önce biter, sonra ilk yanıt ulaşır.
    let birak;
    tel.ag.sonra = yol => (yol.includes("aranan") ? new Promise(tamam => { birak = tamam; }) : undefined);
    tel.yaz("aranan");
    await bekle("ilk aramanın yanıtı yolda", () => birak);
    await tel.ara("örnek cari 199");
    birak();
    tel.ag.sonra = null;
    await uyu(50);
    assert.deepEqual([tel.adlar(), tel.sayi(), tel.$("list-search").value], [["Örnek Cari 199"], "1 kayıt", "örnek cari 199"]);
  });

  it("sayfa gelirken arama yazılır, sayfa / şirket değişir, kart açılır: geç gelen satırlar yazılmaz, yeni ekran çalışır", async () => {
    const bekletilen = async () => {
      let birak;
      await tel.git("accounts");
      tel.ag.sonra = yol => (yol.includes("offset=") ? new Promise(tamam => { birak = tamam; }) : undefined);
      tel.dibeIn();
      await bekle("devam isteği yolda", () => birak);
      return async () => { tel.ag.sonra = null; birak(); await uyu(50); };
    };
    let birak = await bekletilen();
    await tel.ara("örnek cari 1");
    const arama = tel.satirlar();
    await birak();
    assert.deepEqual([tel.satirlar(), tel.satirlar().length], [arama, 50], "arama sonucuna listenin devamı karışmaz");
    await tel.devam();
    ayni((await cariler(`&q=${encodeURIComponent("örnek cari 1")}`)).slice(0, 100), "aramanın devamı kilitli kalmaz");

    birak = await bekletilen();
    await tel.git("stock");
    await birak();
    ayni((await urunler()).slice(0, 50), "stok ekranına cari yazılmaz");

    birak = await bekletilen();
    await tel.sirket(ikinci);
    await birak();
    assert.ok(tel.belge.querySelector(".summary-grid"), "Genel Bakış durur");
    await tel.git("accounts");
    assert.deepEqual([tel.adlar(), tel.sayi()], [[], "0 kayıt"], "öbür şirketin listesi boş");
    await tel.sirket(tel.$("company").querySelector("option").getAttribute("value"));

    birak = await bekletilen();
    const satir = tel.belge.querySelector(".list-item");
    tel.dokun(satir);
    await bekle("cari kartı", () => tel.belge.querySelector("[data-detail-balance]"));
    await birak();
    assert.ok(tel.belge.querySelector("[data-detail-balance]") && !tel.satirlar().length, "kart açık kalır");
    tel.dokun('[data-action="back"]');
    await tel.bitti();
    await tel.devam();
    ayni((await cariler()).slice(0, 100), "dönüşte liste sürer");
    assert.deepEqual(tel.ileti(), [], "hata iletisi yok");
  });

  it("arama yazıp hemen satıra dokunulunca kart açılır (bekleyen arama kartı düşürmez)", async () => {
    await tel.git("accounts");
    tel.yaz(tel.adlar()[3]);
    const once = tel.liste().length;
    tel.dokun(".list-item");
    await bekle("cari kartı", () => tel.belge.querySelector("[data-detail-balance]"));
    await uyu(450);
    assert.ok(tel.belge.querySelector("[data-detail-balance]"));
    assert.equal(tel.liste().length, once, "bırakılan arama istenmez");
  });

  it("aynı anda kaydırma ve iki dokunuş: tek istek", async () => {
    await tel.git("accounts");
    const once = tel.liste().length;
    const dugme = tel.belge.querySelector('[data-action="more"]');
    dugme.olay("click");
    dugme.olay("click");
    tel.dibeIn();
    assert.equal(dugme.disabled, true, "yüklenirken düğme kapalı görünür");
    await bekle("devam", () => tel.satirlar().length > 50);
    await uyu(50);
    assert.deepEqual([tel.liste().length - once, tel.satirlar().length], [1, 100]);
  });

  it("bağlantı koparsa: satırlar kalır, ileti çıkar, kendi kendine yinelemez, düğmeyle sürer; arama koparsa Yeniden Dene", async () => {
    const iletiler = () => tel.ileti().filter(m => m.includes("bağlantı kurulamadı")).length;
    await tel.git("accounts");
    tel.ag.kural = yol => { if (yol.includes("offset=")) throw Error("koptu"); };
    const once = tel.liste().length;
    tel.dibeIn();
    await bekle("ileti", () => iletiler() === 1);
    await uyu(50);
    assert.deepEqual([tel.satirlar().length, tel.liste().length - once], [50, 1]);
    tel.ag.kural = null;
    assert.equal(tel.dokun('[data-action="more"]'), true, "düğme yeniden açık");
    await bekle("devam", () => tel.satirlar().length === 100);

    tel.ag.kural = yol => { if (yol.includes("q=")) throw Error("koptu"); };
    tel.yaz("0532 111");
    await bekle("ikinci ileti", () => iletiler() === 2);
    assert.deepEqual([tel.sayi(), tel.dugme(), /Arama tamamlanamadı\./.test(tel.icerik()), /bulunamadı/.test(tel.icerik())], ["", "Yeniden Dene", true, false]);
    assert.equal(tel.dibeIn(), false, "başarısız arama kaydırmayla kendiliğinden yinelenmez");
    tel.ag.kural = null;
    tel.dokun('[data-action="more"]');
    await bekle("arama sonucu", () => tel.adlar()[0] === "Aranan Kişi");
    assert.deepEqual([tel.adlar(), tel.sayi(), tel.dugme()], [["Aranan Kişi"], "1 kayıt", ""]);
  });

  it("tam 0, 50, 51 ve 100 cari: gereksiz istek ve düğme yok, eksik satır yok", async () => {
    let acilan = 0;
    for (const adet of [0, 50, 51, 100]) {
      if (adet) await cariYukle(Array.from({ length: adet - acilan }, (_, i) => [String((acilan + i + 1) * 10), `Sınır Cari ${no(acilan + i + 1)}`, "1"]), ikinci);
      acilan = adet;
      await tel.sirket(ikinci);
      await tel.git("accounts");
      const once = tel.liste().length;
      assert.equal(tel.dugme(), adet > 50 ? `Daha Fazla Göster · ${adet - 50} cari daha` : "", `${adet} cari`);
      await tel.sonunaKadar();
      ayni(await cariler("", ikinci), `${adet} cari`);
      assert.deepEqual([adet, tel.sayi(), tel.dugme(), tel.liste().length - once], [adet, `${adet} kayıt`, "", adet > 50 ? 1 : 0]);
    }
  });

  it("kaydırırken ofis bilgisayarı kapanır: son özetin satırlarıyla sürer; özette olmayan kalan 'N / toplam' diye görünür", async () => {
    await tel.sirket(ikinci);
    await tel.git("accounts");
    const hepsi = await cariler("", ikinci);
    const ozet = await import("../client/mobil/ozet.js");
    const oturum = (await must("oturum", api.get("/api/auth/me")));
    ozet.enter({ uretim: "2026-12-31T06:00:00.000Z", oturum: { user: oturum.user, companies: oturum.companies, company: ikinci }, sirketler: { [ikinci]: { "/accounts": { accounts: hepsi.slice(0, 80), total: 100, offset: 0, limit: 80, hasMore: true } } } });
    await tel.devam();
    ayni(hepsi.slice(0, 80), "özetteki satırlar");
    assert.deepEqual([tel.sayi(), tel.dugme(), tel.dibeIn()], ["80 / 100 kayıt", "", false], "özet bitince düğme de istek de yok");
    ozet.leave();
  });
});
