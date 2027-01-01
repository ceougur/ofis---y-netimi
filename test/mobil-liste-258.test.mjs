// 2.5.8 iş 18/1 — telefonda bütün cariler ve bütün stok. Kullanıcı (AYNEN): "mobilde cari tıklanınca ekrana en fazla 50 cari yükleniyor, kalan cari gelmiyor. bunu düzeltelim
// 2.5.8 de." · S-258-2 = A: "Stok da düzeltilsin". client/mobil/app.js'in gerçek kodu gerçek sunucuya karşı koşar (tarayıcısız: fixtures/mobil-sahte-telefon.mjs).
// Beklenen liste her adımda MASAÜSTÜ ucundan okunur (adlar, sıra, bakiye / miktar); ekran ona eşit olmalı.
// NASIL BOZULUR → HANGİ YANLIŞ KOD GEÇERDİ? (ders 59)
//   yalnız cariyi düzelten → stok adımı · örtüşmesiz offset → yüklenen kısımdan silme bir cariyi atlar · yineleneni ayıklayan ama atlananı görmeyen → aynı adım
//   yalnız satır sayısına bakan → araya giren carinin yeri (sıra) · yalnız son satırlara bakan → yer değiştiren cari iki kez görünür · geç yanıtı yazan → bekletilen yanıt adımları
//   devam isteği askıdayken Yeniden Dene'yi yutan → askı adımı · şirket istek sırasında değişince eski satırları bırakan → özette olmayan şirket adımları
//   baştan okurken odağı düşüren ya da başa atan → odak adımı · her değişiklikte sınırsız baştan okuyan → sürekli değişen ofis · metni kaçışsız yazan → HTML adımı
//   gelen aramayı yeniden süzen → telefonla bulunan cari "0 kayıt" · aramanın devamını aramasız isteyen → "örnek cari 1" devamı · hatada kilitlenen → düğme / Yeniden Dene adımları
import assert from "node:assert/strict";
import { after, afterEach, before, describe, it } from "node:test";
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
  afterEach(() => {
    tel.ag.kural = tel.ag.sonra = null;
    tel.$("toasts").innerHTML = "";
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
    // İlk aramanın yanıtı, yazmaya devam edilirken (ikinci arama daha istenmeden) gelir: "ali"nin sonucu "ali v"ninmiş gibi görünmez.
    const bekleyen = [];
    tel.ag.sonra = yol => (yol.includes("q=") ? new Promise(tamam => { bekleyen.push(tamam); }) : undefined);
    tel.yaz("örnek cari 19");
    await bekle("ilk aramanın yanıtı yolda", () => bekleyen.length === 1);
    tel.yaz("örnek cari 197");
    bekleyen[0]();
    await uyu(50);
    assert.deepEqual([tel.sayi(), tel.adlar().filter(ad => ad !== "Örnek Cari 197")], ["Aranıyor…", []]);
    await bekle("ikinci aramanın yanıtı yolda", () => bekleyen.length === 2);
    bekleyen[1]();
    await bekle("ikinci arama bitti", () => tel.sayi() === "1 kayıt");
    assert.deepEqual(tel.adlar(), ["Örnek Cari 197"]);
  });

  it("aranan metin ve cari adı HTML olarak yorumlanmaz; kutu yazılanı aynen tutar", async () => {
    const ad = '<b class="kacak">Tırnaklı</b> "A.Ş." & Ortakları';
    const cari = await cariAc(ad, "1");
    await tel.git("accounts");
    assert.equal(tel.adlar()[0], ad);
    await tel.ara('"><b class="kacak"');
    assert.deepEqual([tel.$("list-search").value, tel.sayi()], ['"><b class="kacak"', "0 kayıt"]);
    await tel.ara('<b class="kacak">');
    assert.deepEqual([tel.$("list-search").value, tel.adlar()], ['<b class="kacak">', [ad]]);
    assert.equal(tel.belge.querySelector("#content .kacak"), null);
    await cariCikar({ id: cari.id || cari.account.id });
  });

  it("dibi gözleyemeyen eski telefonda (IntersectionObserver yok) liste açılır, devamı düğmeyle gelir", async () => {
    const gozcu = globalThis.IntersectionObserver;
    globalThis.IntersectionObserver = undefined;
    try {
      await tel.git("accounts");
      assert.equal(tel.satirlar().length, 50);
      assert.equal(tel.dokun('[data-action="more"]'), true);
      await bekle("devam", () => tel.satirlar().length > 50);
      ayni((await cariler()).slice(0, 100), "iki sayfa");
    } finally {
      globalThis.IntersectionObserver = gozcu;
    }
  });

  it("baştan okumada odak satırında kalır; satır listeden çıktıysa en yakınındakine geçer (listenin başına düşmez)", async () => {
    await cariYukle(Array.from({ length: 400 }, (_, i) => [String(20000 + i), `Uzun Liste ${no(i + 1)}`, "1"]));
    await tel.git("accounts");
    await tel.devam();
    const satir = i => tel.belge.querySelectorAll(".list-item")[i];
    const odak = () => tel.belge.activeElement.dataset?.detail?.split(":")[1];
    const devam = async () => { const once = tel.liste().length; await tel.devam(); assert.ok(tel.liste().length - once > 1, "ön koşul: baştan okundu"); };
    const kalan = tel.satirlar()[60].id;
    satir(60).focus();
    let araya = await cariAc("Odak Bir", "11");
    await devam();
    assert.equal(odak(), kalan, "aynı satır");
    // Odaktaki satır komşularıyla birlikte listeden çıkar: en yakın kalan bir kez iki altındaki, bir kez üstündeki.
    for (const [cikan, yakin] of [[[0, -1, -2, 1], 2], [[0, 1], -1]]) {
      const once = tel.satirlar();
      const at = once.findIndex(o => o.id === odak());
      const hepsi = await cariler();
      for (const i of cikan) await cariCikar(hepsi.find(o => o.id === once[at + i].id));
      await devam();
      assert.equal(odak(), once[at + yakin].id, `en yakın satır (${yakin})`);
    }
    // Odak arama kutusundaysa orada kalır.
    tel.$("list-search").focus();
    araya = [araya, await cariAc("Odak İki", "12")];
    await tel.devam();
    assert.equal(tel.belge.activeElement.id, "list-search");
    for (const o of araya) await cariCikar({ id: o.id || o.account.id });
  });

  it("ofiste liste her istekte değişiyorsa telefon sonsuza dek okumaz: ileti verir, satırlar ve düğme durur; durulunca sürer", async () => {
    await tel.git("accounts");
    while (tel.satirlar().length < 150) await tel.devam(); // yüklenen kısım tek istekle okunamaz (en çok 100 satır)
    const once = tel.liste().length;
    const iletiler = () => tel.ileti().filter(m => m === "Kayıtlar şu anda değişiyor, listenin devamı okunamadı. Biraz sonra yeniden deneyin.").length;
    const acilan = [];
    tel.ag.kural = async () => { if (acilan.length < 40) acilan.push(await cariAc(`Sürekli ${no(acilan.length)}`, String(101 + 2 * acilan.length))); };
    tel.dibeIn();
    await bekle("ileti", () => iletiler() === 1);
    tel.ag.kural = null;
    assert.equal(tel.liste().length - once, 7, "bir devam isteği, üç kez baştan okuma");
    assert.deepEqual([tel.satirlar().length, tel.belge.querySelector('[data-action="more"]').disabled], [150, false]);
    tel.dokun('[data-action="more"]');
    await bekle("devam", () => tel.satirlar().length > 150);
    ayni((await cariler()).slice(0, tel.satirlar().length), "durulunca");
    for (const o of acilan) await cariCikar({ id: o.id || o.account.id });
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

  it("devam isteği askıdayken arama koparsa Yeniden Dene hemen çalışır; askıdaki istek sonradan gelse de düşse de sonuç bozulmaz", async () => {
    for (const son of ["gelir", "düşer"]) {
      await tel.git("accounts");
      tel.$("toasts").innerHTML = "";
      let bitir;
      tel.ag.sonra = yol => (yol.includes("offset=") ? new Promise((tamam, dus) => { bitir = son === "gelir" ? tamam : () => dus(Error("koptu")); }) : undefined);
      tel.dibeIn();
      await bekle("devam isteği yolda", () => bitir);
      tel.ag.kural = yol => { if (yol.includes("q=")) throw Error("koptu"); };
      tel.yaz("0532 111");
      await bekle("arama koptu", () => tel.dugme() === "Yeniden Dene");
      tel.ag.kural = null;
      const istek = tel.liste().length;
      tel.dokun('[data-action="more"]');
      assert.deepEqual([son, tel.liste().length - istek], [son, 1], "basış yutulmaz");
      await bekle("arama sonucu", () => tel.sayi() === "1 kayıt");
      bitir();
      await uyu(50);
      assert.deepEqual([tel.adlar(), tel.sayi(), tel.dugme(), tel.ileti().length], [["Aranan Kişi"], "1 kayıt", "", 1], `askıdaki istek ${son}`);
    }
  });

  it("çıkınca ve sayfa gelirken oturum düşünce: giriş ekranı, içerik boş, bekleyen arama istenmez, fazladan ileti yok", async () => {
    const giriste = () => bekle("giriş ekranı", () => !tel.$("login").classList.contains("hidden"));
    await tel.git("accounts");
    tel.yaz("örnek");
    tel.dokun('[data-action="logout"]');
    await giriste();
    const once = tel.liste().length;
    await uyu(450);
    assert.deepEqual([tel.liste().length - once, tel.icerik()], [0, ""], "çıkınca bekleyen arama istenmez");
    await tel.gir();
    await tel.git("accounts");
    ayni((await cariler()).slice(0, 50), "yeniden girince");
    tel.cerez.clear();
    tel.dibeIn();
    await giriste();
    await uyu(50);
    assert.deepEqual([tel.icerik(), tel.ileti()], ["", []]);
    await tel.gir();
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

  // Telefonun gerçek yolu: istek düşer → son özet kapıcıdan alınır, imzası denetlenir, açılır → liste özetten sürer.
  const sonOzet = async (company, sirketler) => {
    const oturum = await must("telefonun oturumu", api.get("/api/mobil/session"));
    return { uretim: "2026-12-31T06:00:00.000Z", oturum: { ...oturum, companies: oturum.companies.filter(c => c.id in sirketler), company }, sirketler };
  };

  it("kaydırırken ofis bilgisayarı kapanır: son özetin satırlarıyla sürer; özette olmayan kalan 'N / toplam' diye görünür; ofis açılınca liste canlı", async () => {
    await tel.sirket(ikinci);
    await tel.git("accounts");
    const hepsi = await cariler("", ikinci);
    await tel.ofisKapanir(await sonOzet(ikinci, { [ikinci]: { "/accounts": { accounts: hepsi.slice(0, 80), total: 100, offset: 0, limit: 80, hasMore: true } } }));
    await tel.devam();
    ayni(hepsi.slice(0, 80), "özetteki satırlar");
    assert.deepEqual([tel.sayi(), tel.dugme(), tel.dibeIn()], ["80 / 100 kayıt", "", false], "özet bitince düğme de istek de yok");
    assert.deepEqual([tel.$("offline-banner").classList.contains("hidden"), tel.$("company").value, tel.$("side-username").textContent !== "Kullanıcı"], [false, ikinci, true]);
    await tel.git("accounts");
    ayni(hepsi.slice(0, 50), "sayfa özetten yeniden açılır");
    await tel.ofisAcilir();
    await tel.git("accounts");
    ayni((await cariler("", ikinci)).slice(0, 50), "ofis açılınca canlı liste");
  });

  it("kaydırırken ya da ararken ofis kapanır ve seçili şirket son özette yoktur: eski şirketin satırları kalmaz, özetteki şirketin listesi baştan gelir", async () => {
    const ana = tel.$("company").querySelector("option").getAttribute("value");
    const ozette = (await cariler("", ana)).slice(0, 70);
    const veri = await sonOzet(ana, { [ana]: { "/accounts": { accounts: ozette, total: 70, offset: 0, limit: 70, hasMore: false } } });
    for (const [ne, yap] of [["kaydırma", () => tel.dibeIn()], ["arama", () => tel.yaz("sınır cari 1")]]) {
      await tel.sirket(ikinci);
      await tel.git("accounts");
      assert.match(tel.adlar()[0], /^Sınır Cari/, "ön koşul: ikinci şirketin listesi");
      await tel.ofisKapanir(veri);
      yap();
      await bekle(`${ne}: şirket değişti`, () => tel.$("company").value === ana);
      await bekle(`${ne}: özetteki şirketin listesi`, () => tel.adlar()[0] === ozette[0].name);
      ayni(ozette.slice(0, 50), ne);
      assert.deepEqual([tel.sayi(), tel.$("list-search").value], ["50 / 70 kayıt", ""]);
      await tel.devam();
      ayni(ozette, `${ne}: devamı`);
      await tel.ofisAcilir();
    }
  });
});

// 2.5.8 iş 18/3 — S-258-17 = A: "Kaldığı yere, aramasıyla dönsün."
// NASIL BOZULUR → HANGİ YANLIŞ KOD GEÇERDİ?
//   listeyi saklayıp bakiyeyi yenilemeyen → tahsilat adımı · yalnız görünen satırı yazan (aramasız listeyi unutan) → arama silinince eski bakiye
//   bakiyeyi yalnız kart açılınca yazan → yanıtı kopan / listeye dönüldükten sonra gelen kayıt · yeri kart içindeki ↻'de ezen → ↻ sonrası dönüş
//   saklanan listeyi başka şirkette / oturumda gösteren → şirket ve oturum adımı · canlı satırları son özetinkilerle karıştıran → çevrimdışı ve kaydırırken kapanan ofis adımları
//   işareti yalnız kart yanıtında kaldıran → kart ucu hatalıyken ↻ / arama / devam · her kaydırmada yeniden isteyen → "aynı anda bir kez" · yolda sayfa varken eski bakiyeyi bırakan → "—"
//   retten sonra satırı unutan → Yeniden Gönder adımı · her 404'ü silinmiş sayan → kapıcının 404'ü
describe("2.5.8 — karttan Listeye Dön: kaldığı yer, arama ve güncel bakiye", () => {
  let side;
  let api;
  let tel;
  let ikinci;
  const cariler = async (sorgu = "") => (await must("masaüstü cari listesi", api.get(`${W}/accounts?limit=5000${sorgu}`))).accounts;
  const urunler = async () => (await must("masaüstü stok listesi", api.get(`${W}/stock?limit=5000`))).items;
  const ayni = (beklenen, ne) => assert.deepEqual(tel.satirlar(), beklenen.map(o => ({ id: o.id, ad: o.name, tutar: "balance" in o ? tl(o.balance) : `${o.qty} ${o.unit}` })), ne);
  const kayitlar = () => tel.ileti().filter(m => /kaydedildi/.test(m)).length;
  /** Üç sayfa yükler (150 satır) ve 120. satırın hizasına iner. */
  const asagiIn = async () => {
    await tel.git("accounts");
    await tel.devam();
    await tel.devam();
    tel.pencere.scrollY = 8640;
  };

  before(async () => {
    side = await boot({});
    api = side.api;
    await must("Excel'den cari", api.post(`${W}/accounts/import`, { matrix: [["Cari No", "Ad Soyad / Unvan", "Bakiye"], ...Array.from({ length: 180 }, (_, i) => [String((i + 1) * 10), `Örnek Cari ${no(i + 1)}`, String(1000 + i)])], headerAt: 0, roles: { 0: "seq", 1: "name", 2: "balance" }, type: "customer", mode: "skip" }));
    for (let i = 1; i <= 60; i += 1) await must("ürün", api.post(`${W}/stock`, { name: `Örnek Ürün ${no(i)}`, unit: "Adet", unitPrice: "5", openingQty: String(i), openingPay: "none" }));
    ikinci = (await must("ikinci şirket", api.post("/api/companies", { name: "Mobil İkinci Şirket" }))).company.id;
    tel = await telefonAc(side.server.base, { password: ADMIN_PASSWORD });
  });
  afterEach(() => {
    tel.ag.kural = tel.ag.sonra = tel.ag.yanit = null;
    tel.$("toasts").innerHTML = ""; // ileti 5 sn sonra kendiliğinden silinir; kayitlar() sonraki testte eksilmesin
  });
  after(() => side.server.close());

  it("120. cariden dönüş: yüklü 150 satır, yer ve odak durur, liste yeniden istenmez; devamı kaydırınca gelir", async () => {
    const hepsi = await cariler();
    await asagiIn();
    const once = tel.liste().length;
    await tel.kart(hepsi[119].id);
    tel.pencere.scrollY = 0;
    await tel.yenile();
    await bekle("kart yenilendi", () => tel.kartTutari());
    tel.pencere.scrollY = 300; // kartın içinde kaydırma listenin yerini değiştirmez
    await tel.don();
    ayni(hepsi.slice(0, 150), "yüklü satırlar");
    assert.deepEqual([tel.pencere.scrollY, tel.sayi(), tel.dugme(), tel.liste().length - once], [8640, "150 / 180 kayıt", "Daha Fazla Göster · 30 cari daha", 0]);
    assert.equal(tel.belge.activeElement.dataset.detail, `accounts:${hepsi[119].id}`, "odak açılan satırda");
    await tel.sonunaKadar();
    ayni(hepsi, "dönüşten sonra listenin sonu");
  });

  it("kartta tahsilat: dönünce satırda yeni bakiye (= masaüstü), öbür satırlar ve yer aynı", async () => {
    await asagiIn();
    const hedef = (await cariler())[119];
    await tel.kart(hedef.id);
    const once = kayitlar();
    await tel.kaydet("Tahsilat Gir", { amount: "119,50" });
    await bekle("yeni bakiye kartta", () => kayitlar() > once && tel.kartTutari() === tl(hedef.balance - 119.5));
    const istek = tel.istekler.length;
    await tel.don();
    assert.equal(tel.istekler.length, istek, "bakiye kartın yanıtından yazıldı; dönüş istek göndermez");
    const hepsi = await cariler();
    assert.equal(hepsi[119].balance, hedef.balance - 119.5, "ön koşul: masaüstünde yeni bakiye");
    ayni(hepsi.slice(0, 150), "yeni bakiye");
    assert.equal(tel.pencere.scrollY, 8640);
  });

  it("arama: kutu, devamıyla gelen sonuçlar ve yer durur; arama silinince aramasız listede de yeni bakiye", async () => {
    await tel.git("accounts");
    await tel.ara("örnek cari 0");
    await tel.devam();
    const bulunan = await cariler(`&q=${encodeURIComponent("örnek cari 0")}`);
    assert.equal(bulunan.length, 99, "ön koşul");
    tel.pencere.scrollY = 1500;
    await tel.kart(bulunan[2].id);
    const once = kayitlar();
    await tel.kaydet("Tahsilat Gir", { amount: "2" });
    await bekle("tahsilat", () => kayitlar() > once && tel.kartTutari() === tl(bulunan[2].balance - 2));
    await tel.don();
    ayni(await cariler(`&q=${encodeURIComponent("örnek cari 0")}`), "arama sonucu");
    assert.deepEqual([tel.$("list-search").value, tel.sayi(), tel.pencere.scrollY], ["örnek cari 0", "99 kayıt", 1500]);
    tel.yaz("");
    ayni((await cariler()).slice(0, 50), "aramasız liste, yeni bakiyeyle");
    await tel.ara("");
  });

  it("stok: karttan Stok Girişi, dönünce yeni miktar", async () => {
    await tel.git("stock");
    await tel.devam();
    tel.pencere.scrollY = 900;
    const hedef = (await urunler())[54];
    await tel.kart(hedef.id);
    const once = kayitlar();
    await tel.kaydet("Stok Girişi", { qty: "7" });
    await bekle("stok girişi", () => kayitlar() > once && tel.kartTutari() === `${hedef.qty + 7} ${hedef.unit}`);
    await tel.don();
    ayni(await urunler(), "yeni miktar");
    assert.deepEqual([tel.sayi(), tel.pencere.scrollY], ["60 ürün", 900]);
  });

  it("kaydın yanıtı kopar ya da listeye dönüldükten sonra gelirse satır yine güncellenir; yazılan arama bozulmaz", async () => {
    await asagiIn();
    let hedef = (await cariler())[9];
    // Kayıt sunucuya yazıldı, yanıtı telefona ulaşmadı.
    await tel.kart(hedef.id);
    tel.ag.sonra = yol => { if (yol.includes("/tahsilat")) throw Error("koptu"); };
    await tel.kaydet("Tahsilat Gir", { amount: "1" });
    await bekle("belirsiz işlem", () => tel.belge.querySelector("[data-yz-resend]"));
    tel.ag.sonra = null;
    tel.dokun('[data-yz="close"]');
    await tel.don();
    await bekle("satır güncellendi", () => tel.satirlar()[9].tutar === tl(hedef.balance - 1));
    // Liste açıkken Yeniden Gönder: aynı kayıt, ikinci tahsilat yok.
    tel.dokun("[data-yz-resend]");
    await bekle("bekleyen bitti", () => !tel.belge.querySelector("[data-yz-resend]"));
    ayni((await cariler()).slice(0, 150), "yeniden gönderdikten sonra");
    // Yanıt beklenirken form kapatılıp listeye dönülür: kayıt sunucuya ulaşmış (yanıtı yolda) ya da daha ulaşmamış.
    for (const [sira, yol, once] of [[10, "sonra", 3], [11, "kural", 0]]) {
      hedef = (await cariler())[sira];
      await tel.kart(hedef.id);
      let birak;
      tel.ag[yol] = adres => (adres.includes("/tahsilat") ? new Promise(tamam => { birak = tamam; }) : undefined);
      await tel.kaydet("Tahsilat Gir", { amount: "3" });
      await bekle("yanıt yolda", () => birak);
      tel.dokun('[data-yz="close"]');
      await tel.don();
      assert.equal(tel.satirlar()[sira].tutar, "—", "satır okunana dek eski bakiye görünmez");
      await bekle("sunucudaki bakiye", () => tel.satirlar()[sira].tutar === tl(hedef.balance - once));
      tel.ag[yol] = null;
      tel.$("list-search").focus();
      birak();
      await bekle("satır güncellendi", () => tel.satirlar()[sira].tutar === tl(hedef.balance - 3));
      await bekle("tahsilat iletisi", () => /kaydedildi/.test(tel.ileti().at(-1)));
      ayni((await cariler()).slice(0, 150), "geç gelen yanıt");
      assert.equal(tel.belge.activeElement.id, "list-search", "yazılan kutu odakta kalır");
    }
  });

  const kartIstegi = id => tel.istekler.filter(yol => yol.endsWith(`/accounts/${id}`)).length;
  /** Kartı açar, tahsilat girer; `hat` kaydın ya da yanıtının yolunu bozar. Formu kapatır, kartta kalır. */
  const tahsilat = async (id, tutar, hat) => {
    await tel.kart(id);
    Object.assign(tel.ag, hat);
    await tel.kaydet("Tahsilat Gir", { amount: tutar });
  };

  it("iki caride art arda kayıt: ikisinin satırı da masaüstüyle aynı (ilkinin yanıtı ikinci kart açıkken gelir; ilkinin tazelemesi kopar)", async () => {
    await asagiIn();
    let [a, b] = (await cariler()).slice(20);
    let birak;
    await tahsilat(a.id, "100", { sonra: yol => (yol.includes("/tahsilat") ? new Promise(tamam => { birak = tamam; }) : undefined) });
    await bekle("yanıt yolda", () => birak);
    tel.dokun('[data-yz="close"]');
    tel.ag.kural = yol => { if (yol.includes(a.id)) throw Error("koptu"); };
    await tel.don();
    tel.ag.kural = tel.ag.sonra = null;
    await tel.kart(b.id);
    const once = kartIstegi(a.id);
    const ileti = kayitlar();
    birak();
    await bekle("ilk kaydın iletisi", () => kayitlar() > ileti);
    assert.equal(kartIstegi(a.id), once, "kart açıkken satır istenmez");
    await tel.kaydet("Tahsilat Gir", { amount: "50" });
    await bekle("ikinci kayıt", () => tel.kartTutari() === tl(b.balance - 50));
    await tel.don();
    await bekle("ilk carinin satırı", () => tel.satirlar()[20].tutar === tl(a.balance - 100));
    ayni((await cariler()).slice(0, 150), "iki kayıt");

    // İki carinin de yanıtı ve tazelemesi kopar; hat gelince ikisi de tazelenir.
    [a, b] = (await cariler()).slice(30);
    for (const o of [a, b]) {
      await tahsilat(o.id, "7", { sonra: yol => { if (yol.includes("/tahsilat")) throw Error("koptu"); } });
      await bekle("belirsiz işlem", () => tel.belge.querySelector(".yz-message.warn"));
      tel.dokun('[data-yz="close"]');
      tel.ag.sonra = null;
      tel.ag.kural = () => { throw Error("koptu"); };
      await tel.don();
      await uyu(30);
      tel.ag.kural = null;
    }
    assert.deepEqual(tel.satirlar().slice(30, 32).map(o => o.tutar), ["—", "—"]);
    await tel.kart(tel.satirlar()[0].id);
    await tel.don();
    await bekle("iki satır", () => !tel.satirlar().some(o => o.tutar === "—"));
    ayni((await cariler()).slice(0, 150), "hat gelince");
    while (tel.belge.querySelector("[data-yz-drop]")) tel.dokun("[data-yz-drop]");
  });

  it("kayıt tamam, kartın yeniden okunması kopar: satırda eski bakiye değil '—' durur; hat gelince ilk istekte (kaydırma, arama, ↻) doğrulanır", async () => {
    for (const [ne, istek] of [["kaydırma", () => tel.devam()], ["arama", () => tel.ara("örnek")], ["↻", () => tel.yenile()]]) {
      await tel.git("accounts");
      const hedef = (await cariler())[40];
      let kayit = false;
      await tahsilat(hedef.id, "10", { sonra: yol => { kayit ||= yol.includes("/tahsilat"); }, kural: () => { if (kayit) throw Error("koptu"); } });
      await bekle("kart okunamadı", () => tel.belge.querySelector("#content .error-box"));
      await tel.don();
      await uyu(30);
      const satir = () => tel.satirlar().find(o => o.id === hedef.id).tutar;
      assert.deepEqual([ne, satir()], [ne, "—"]);
      tel.ag.kural = tel.ag.sonra = null;
      await istek();
      await bekle(`${ne}: satır`, () => satir() !== "—");
      const hepsi = await cariler(ne === "arama" ? `&q=${encodeURIComponent("örnek")}` : "");
      assert.equal(satir(), tl(hedef.balance - 10), ne);
      ayni(hepsi.slice(0, tel.satirlar().length), ne);
    }
  });

  it("tazelenen satırın yanıtı yoldayken yeni kayıt girilirse eski yanıt son bakiye sayılmaz", async () => {
    await tel.git("accounts");
    const hedef = (await cariler())[6];
    let birak;
    await tahsilat(hedef.id, "1", { sonra: yol => { if (yol.includes("/tahsilat")) throw Error("koptu"); } });
    await bekle("belirsiz işlem", () => tel.belge.querySelector("[data-yz-resend]"));
    tel.dokun('[data-yz="close"]');
    tel.ag.sonra = yol => (yol.includes(`/accounts/${hedef.id}?`) && !birak ? new Promise(tamam => { birak = tamam; }) : undefined);
    await tel.don();
    await bekle("tazeleme yolda", () => birak);
    // Yeniden Gönder'in yanıtı gelir ama ardından gelen tazeleme kopar: yoldaki ilk yanıt işareti kaldırmaz.
    tel.ag.kural = yol => { if (yol.includes(`/accounts/${hedef.id}?`)) throw Error("koptu"); };
    tel.dokun("[data-yz-resend]");
    await bekle("yeniden gönderildi", () => !tel.belge.querySelector("[data-yz-resend]"));
    await uyu(30);
    birak();
    await uyu(30);
    assert.equal(tel.satirlar()[6].tutar, "—");
    tel.ag.kural = tel.ag.sonra = null;
    await tel.devam();
    await bekle("satır", () => tel.satirlar()[6].tutar === tl(hedef.balance - 1));
  });

  it("arama yanıtı yoldayken kayıt işlenir: kayıttan önce okunmuş arama sonucu son bakiye sayılmaz", async () => {
    await tel.git("accounts");
    const hedef = (await cariler())[7];
    const birak = {};
    await tahsilat(hedef.id, "4", { kural: yol => (yol.includes("/tahsilat") ? new Promise(tamam => { birak.kayit = tamam; }) : undefined) });
    await bekle("kayıt yolda", () => birak.kayit);
    tel.dokun('[data-yz="close"]');
    await tel.don();
    await bekle("satır okundu", () => tel.satirlar()[7].tutar === tl(hedef.balance));
    tel.ag.sonra = yol => (yol.includes("q=") ? new Promise(tamam => { birak.arama = tamam; }) : undefined);
    tel.yaz(hedef.name);
    await bekle("arama yanıtı yolda", () => birak.arama);
    const once = kayitlar();
    birak.kayit();
    await bekle("kaydın yanıtı", () => kayitlar() > once);
    await uyu(30);
    tel.ag.sonra = tel.ag.kural = null;
    birak.arama();
    await bekle("arama bitti", () => tel.sayi() === "1 kayıt");
    await bekle("yeni bakiye", () => tel.satirlar()[0].tutar === tl(hedef.balance - 4));
  });

  /** Satırların kaydı işlenir, hem yanıtı hem kartın yeniden okunması kopar: listeye dönülür, satırlar "—". */
  const isaretli = async (satirlar, tutar = "1") => {
    for (const o of satirlar) {
      await tahsilat(o.id, tutar, { sonra: yol => { if (yol.includes("/tahsilat")) throw Error("koptu"); } });
      await bekle("belirsiz işlem", () => tel.belge.querySelector(".yz-message.warn"));
      tel.dokun('[data-yz="close"]');
      tel.ag.sonra = null;
      tel.ag.kural = () => { throw Error("koptu"); };
      await tel.don();
      await uyu(30);
      tel.ag.kural = null;
    }
    while (tel.belge.querySelector("[data-yz-drop]")) tel.dokun("[data-yz-drop]");
    assert.deepEqual(satirlar.map(o => tutarOf(o.id)), satirlar.map(() => "—"), "ön koşul");
  };
  const tutarOf = id => tel.satirlar().find(o => o.id === id)?.tutar;
  const sunucuHatasi = [500, { ok: false, error: "Sunucu hatası" }];

  it("kart ucu hata verse de listeyi yeniden okuyan istek (↻, arama, devam sayfası) satırın yeni bakiyesini gösterir", async () => {
    await tel.git("accounts");
    await tel.devam();
    let a = (await cariler())[40];
    const b = (await cariler())[60];
    await isaretli([a, b]);
    tel.ag.yanit = yol => (yol.includes(a.id) || yol.includes(b.id) ? sunucuHatasi : null);
    await tel.yenile();
    assert.equal(tutarOf(a.id), tl(a.balance - 1), "↻");
    await tel.devam();
    assert.equal(tutarOf(b.id), tl(b.balance - 1), "devam sayfası");
    ayni((await cariler()).slice(0, 100), "bütün satırlar");
    tel.ag.yanit = null;

    a = (await cariler())[4];
    await isaretli([a]);
    tel.ag.yanit = yol => (yol.includes(a.id) ? sunucuHatasi : null);
    await tel.ara("örnek cari 0");
    assert.equal(tutarOf(a.id), tl(a.balance - 1), "arama");
    tel.yaz("");
    ayni((await cariler()).slice(0, 50), "arama silinince aramasız satırda da");
    await tel.ara("");
  });

  it("işaretli satır aynı anda bir kez istenir: yanıtı beklenirken kaydırma ve arama yeni kart isteği açmaz; askıda kalan istek dönüşü kilitlemez", async () => {
    await tel.git("accounts");
    const satirlar = (await cariler()).slice(20, 23);
    await isaretli(satirlar);
    const kartlar = () => satirlar.reduce((n, o) => n + kartIstegi(o.id), 0);
    const askida = [];
    tel.ag.kural = yol => (satirlar.some(o => yol.includes(o.id)) ? new Promise(tamam => askida.push(tamam)) : undefined);
    const once = kartlar();
    for (let i = 0; i < 2; i += 1) await tel.devam();
    assert.equal(kartlar() - once, 3, "iki sayfa kaydırma: satır başına bir istek");
    await tel.ara("örnek cari 17");
    assert.equal(kartlar() - once, 3, "arama");
    // Yanıt başka liste ekrandayken geldi: o listeye yazılmaz, satır yeniden istenir.
    tel.ag.kural = null;
    for (const birak of askida.splice(0)) birak();
    await bekle("yeniden istendi", () => kartlar() - once === 6);
    await uyu(30);
    tel.yaz("");
    ayni((await cariler()).slice(0, 50), "aramasız satırlar");
    await tel.ara("");

    await isaretli(satirlar.slice(0, 1));
    tel.ag.kural = yol => (yol.includes(satirlar[0].id) ? new Promise(() => {}) : undefined);
    await tel.devam();
    tel.ag.kural = null;
    await tel.kart(tel.satirlar()[0].id);
    await tel.don();
    await bekle("askıdaki istek beklenmez", () => tutarOf(satirlar[0].id) === tl(satirlar[0].balance - 2));
  });

  it("satırın kartı ya da liste yeniden okunurken Yeniden Gönder kaydı işler: kayıttan önce okunmuş yanıt son bakiye sayılmaz, satır kendiliğinden yeniden okunur", async () => {
    for (const [ne, yolda] of [["kart", id => `/accounts/${id}?`], ["liste", () => "q="]]) {
      await tel.git("accounts");
      const hedef = (await cariler())[16];
      await tahsilat(hedef.id, "5", { kural: () => { throw Error("koptu"); } });
      await bekle("belirsiz işlem", () => tel.belge.querySelector("[data-yz-resend]"));
      tel.dokun('[data-yz="close"]');
      await tel.don();
      await uyu(30);
      tel.ag.kural = null;
      let birak;
      tel.ag.yanit = yol => (ne === "liste" && yol.includes(hedef.id) && !yol.includes("/tahsilat") ? sunucuHatasi : null);
      tel.ag.sonra = yol => (yol.includes(yolda(hedef.id)) && !birak ? new Promise(tamam => { birak = tamam; }) : undefined);
      if (ne === "kart") await tel.devam();
      else tel.yaz(hedef.name);
      await bekle("yanıt yolda", () => birak);
      const once = kayitlar();
      tel.dokun("[data-yz-resend]");
      await bekle("kayıt işlendi", () => kayitlar() > once);
      await uyu(30);
      assert.deepEqual([ne, tutarOf(hedef.id)], [ne, "—"]);
      tel.ag.yanit = null;
      birak();
      await bekle(`${ne}: yeni bakiye`, () => tutarOf(hedef.id) === tl(hedef.balance - 5));
      tel.$("toasts").innerHTML = "";
    }
    await tel.ara("");
  });

  it("devam sayfası yoldayken kaydın yanıtı gelir: satırda eski bakiye değil '—', sayfa gelince yeni bakiye", async () => {
    await tel.git("accounts");
    const hedef = (await cariler())[12];
    const birak = {};
    await tahsilat(hedef.id, "100", { kural: yol => (yol.includes("/tahsilat") ? new Promise(tamam => { birak.kayit = tamam; }) : yol.includes("offset=") ? new Promise(tamam => { birak.sayfa = tamam; }) : undefined) });
    await bekle("kayıt yolda", () => birak.kayit);
    tel.dokun('[data-yz="close"]');
    await tel.don();
    await bekle("satır okundu", () => tutarOf(hedef.id) === tl(hedef.balance));
    tel.dibeIn();
    await bekle("sayfa yolda", () => birak.sayfa);
    const once = kayitlar();
    birak.kayit();
    await bekle("kaydın yanıtı", () => kayitlar() > once);
    assert.equal(tutarOf(hedef.id), "—");
    birak.sayfa();
    await bekle("yeni bakiye", () => tutarOf(hedef.id) === tl(hedef.balance - 100));
    ayni((await cariler()).slice(0, 100), "sayfa gelince");
  });

  it("Yeniden Gönder reddedilir ya da soru sorarsa satır yeniden okunur, '—' kalmaz", async () => {
    for (const [ne, code] of [["ret", "period-locked"], ["soru", "bank-similar"]]) {
      await tel.git("accounts");
      const hedef = (await cariler())[14];
      await tahsilat(hedef.id, "5", { kural: () => { throw Error("koptu"); } });
      await bekle("belirsiz işlem", () => tel.belge.querySelector("[data-yz-resend]"));
      tel.dokun('[data-yz="close"]');
      await tel.don();
      await uyu(30);
      assert.deepEqual([ne, tutarOf(hedef.id)], [ne, "—"]);
      tel.ag.kural = null;
      tel.ag.yanit = yol => (yol.includes("/tahsilat") ? [409, { ok: false, code, error: "Kaydedilmedi." }] : null);
      tel.dokun("[data-yz-resend]");
      await bekle(`${ne}: satır`, () => tutarOf(hedef.id) === tl(hedef.balance));
      assert.equal(tel.belge.querySelector("[data-yz-resend]"), null, "bekleyenlerden çıkar");
      tel.ag.yanit = null;
    }
  });

  it("kapıcının 404'ü (ofis kayıtlı değil) kaydı silinmiş saydırmaz: satır, sayı ve işaret durur", async () => {
    await tel.git("accounts");
    const [a, b] = (await cariler()).slice(2);
    await isaretli([b]);
    tel.ag.yanit = yol => (/\/accounts\/[^?]/.test(yol) ? [404, { ok: false, code: "kapi-ofis-yok", error: "Bu ofis kapıcıda kayıtlı değil." }] : null);
    await tel.kart(a.id);
    await tel.don();
    await uyu(30);
    assert.deepEqual([tel.satirlar().length, tel.sayi(), tutarOf(a.id), tutarOf(b.id)], [50, "50 / 180 kayıt", tl(a.balance), "—"]);
    tel.ag.yanit = null;
    await tel.yenile();
    ayni((await cariler()).slice(0, 50), "ofis yanıt verince");
  });

  it("kaydırırken ofis kapanır: yüklü satırlar da son özetten okunur (iki zamanın bakiyesi bir listede durmaz), yer ve odak durur, kaydırma özetten sürer", async () => {
    const oturum = await must("oturum", api.get("/api/mobil/session"));
    const ana = tel.$("company").value;
    const ince = (await cariler()).map(o => ({ id: o.id, name: o.name, refNo: o.refNo, balance: o.balance - 0.25 }));
    const veri = { uretim: "2026-12-31T06:00:00.000Z", oturum: { ...oturum, company: ana }, sirketler: { [ana]: { "/accounts": { accounts: ince, total: ince.length, hasMore: false } } } };
    const kapandi = () => bekle("özete geçildi", () => !tel.$("offline-banner").classList.contains("hidden") && !tel.belge.querySelector('[data-action="more"]')?.disabled);
    for (const [ne, bas, odak] of [
      ["satır odakta", () => { tel.belge.querySelectorAll(".list-item")[30].focus(); tel.dibeIn(); }, 30],
      ["düğmeyle", () => tel.dokun('[data-action="more"]'), 50],
    ]) {
      await tel.git("accounts");
      tel.pencere.scrollY = 2500;
      await tel.ofisKapanir(veri);
      bas();
      await kapandi();
      ayni(ince.slice(0, 100), ne);
      assert.deepEqual([tel.pencere.scrollY, tel.sayi(), tel.belge.activeElement.dataset.detail], [2500, "100 / 180 kayıt", `accounts:${ince[odak].id}`], ne);
      await tel.devam();
      ayni(ince.slice(0, 150), `${ne}: devamı`);
      await tel.ofisAcilir();
    }
    // Arama sürerken kapanır: arama silinince saklı canlı satırlar özetin satırlarına karışmaz.
    await tel.git("accounts");
    const canli = new Set((await cariler()).map(o => tl(o.balance)));
    for (const [ne, bas] of [["arama", () => tel.ara("örnek cari 17")], ["aramanın devamı", async () => { tel.dibeIn(); await kapandi(); }]]) {
      if (ne === "aramanın devamı") await tel.ara("örnek cari 0");
      await tel.ofisKapanir(veri);
      await bas();
      tel.yaz("");
      assert.deepEqual([ne, tel.satirlar().filter(o => canli.has(o.tutar))], [ne, []]);
      await tel.ara("");
      ayni(ince.slice(0, 50), "aramasız liste özetten");
      await tel.ofisAcilir();
      await tel.git("accounts");
    }
  });

  it("sayfa değişince işaret kalmaz (liste zaten baştan okunur); tazelenirken silinen carinin satırı çıkar", async () => {
    const acilan = await must("cari", api.post(`${W}/accounts`, { name: "Kartı Kopan", type: "customer", refNo: "3", openingBalance: "20" }));
    const id = acilan.id || acilan.account.id;
    const kopar = async () => {
      let kayit = false;
      await tahsilat(id, "1", { sonra: yol => { kayit ||= yol.includes("/tahsilat"); }, kural: () => { if (kayit) throw Error("koptu"); } });
      await bekle("kart okunamadı", () => tel.belge.querySelector("#content .error-box"));
    };
    await tel.git("accounts");
    await kopar();
    tel.ag.kural = tel.ag.sonra = null;
    const istek = kartIstegi(id);
    await tel.git("stock");
    await tel.git("accounts");
    await uyu(30);
    assert.deepEqual([kartIstegi(id) - istek, tel.satirlar()[0].tutar], [0, tl((await cariler())[0].balance)]);
    await kopar();
    await tel.don();
    const once = tel.satirlar();
    assert.deepEqual([once[0].id, once[0].tutar], [id, "—"]);
    // Masaüstünde cari silinir (hareketli carinin silinmesi başka testlerin işi: burada satırın akıbeti).
    side.server.app.store.run("UPDATE accounts SET deleted_at = '2026-12-31T06:00:00.000Z' WHERE id = ?", id);
    tel.ag.kural = tel.ag.sonra = null;
    await tel.kart(once[1].id);
    await tel.don();
    tel.belge.querySelector(".list-item").focus();
    await bekle("satır çıktı", () => tel.satirlar()[0].id !== id);
    ayni((await cariler()).slice(0, 49), "silinen satır yok");
    assert.equal(tel.sayi(), "49 / 180 kayıt");
    assert.equal(tel.belge.activeElement.dataset.detail, `accounts:${once[1].id}`, "odak en yakın satırda");
    await tel.sonunaKadar();
    ayni(await cariler(), "listenin sonu");
  });

  it("masaüstünde adı ve numarası değişen cari: kart yeni adı gösterir, dönünce satır da", async () => {
    await tel.git("accounts");
    const hedef = (await cariler())[2];
    await must("ad", api.put(`${W}/accounts/${hedef.id}`, { name: "Yeni Unvan", refNo: "31" }));
    await tel.kart(hedef.id);
    await tel.don();
    ayni((await cariler()).slice(0, 50), "yeni ad");
    assert.match(tel.belge.querySelectorAll(".list-item")[2].textContent, /Yeni Unvan31/);
    await must("ad geri", api.put(`${W}/accounts/${hedef.id}`, { name: hedef.name, refNo: hedef.refNo }));
  });

  it("açılamayan kart (silinmiş cari) ve yanıtı beklenen arama: dönüşte liste ve arama sürer", async () => {
    const silinen = await must("cari", api.post(`${W}/accounts`, { name: "Silinecek Cari", type: "customer", refNo: "5" }));
    await tel.git("accounts");
    await tel.devam();
    tel.pencere.scrollY = 700;
    await must("silme", api.del(`${W}/accounts/${silinen.id || silinen.account?.id}`));
    const id = tel.satirlar()[0].id;
    await tel.kart(id);
    assert.ok(tel.belge.querySelector("#content .error-box"), "ön koşul: kart açılamadı");
    await tel.don();
    assert.deepEqual([tel.satirlar().length, tel.pencere.scrollY, tel.sayi()], [99, 700, "99 / 180 kayıt"]);
    ayni((await cariler()).slice(0, 99), "silinen carinin satırı yok");
    assert.equal(tel.belge.activeElement.dataset.detail, `accounts:${tel.satirlar()[0].id}`, "odak en yakın satırda");
    // Aramadan açılan kart silinmişse aramasız listede de satırı kalmaz.
    const ikincisi = await must("cari", api.post(`${W}/accounts`, { name: "Silinecek İkinci", type: "customer", refNo: "5" }));
    await tel.git("accounts");
    await tel.ara("silinecek ikinci");
    await must("silme", api.del(`${W}/accounts/${ikincisi.id || ikincisi.account?.id}`));
    await tel.kart(tel.satirlar()[0].id);
    await tel.don();
    assert.deepEqual([tel.satirlar().length, tel.sayi(), /Kayıt bulunamadı\./.test(tel.icerik())], [0, "0 kayıt", true]);
    tel.yaz("");
    ayni((await cariler()).slice(0, 49), "aramasız liste");
    await tel.git("accounts");
    await tel.devam();
    tel.yaz("örnek cari 09");
    await tel.kart(tel.satirlar()[0]?.id ?? assert.fail("süzülen satır yok"));
    await tel.don();
    await bekle("arama tamamlandı", () => tel.sayi() !== "Aranıyor…");
    ayni(await cariler(`&q=${encodeURIComponent("örnek cari 09")}`), "yarım kalan arama tamamlanır");
  });

  it("sayfa gelirken kart açılırsa dönüşte devam kilitli kalmaz", async () => {
    await tel.git("accounts");
    let birak;
    tel.ag.sonra = yol => (yol.includes("offset=") ? new Promise(tamam => { birak = tamam; }) : undefined);
    tel.dibeIn();
    await bekle("devam isteği yolda", () => birak);
    await tel.kart(tel.satirlar()[3].id);
    await tel.don();
    tel.ag.sonra = null;
    await tel.devam();
    birak();
    await uyu(50);
    ayni((await cariler()).slice(0, 100), "sonraki sayfa bir kez");
  });

  it("↻ ve alt menü baştan açar; şirket değişince ve oturum düşünce eski liste geri gelmez", async () => {
    await asagiIn();
    await tel.yenile();
    ayni((await cariler()).slice(0, 50), "↻");
    await tel.ara("örnek cari 0");
    await tel.kart(tel.satirlar()[1].id);
    await tel.git("accounts");
    ayni((await cariler()).slice(0, 50), "alt menü");
    assert.equal(tel.$("list-search").value, "");

    await tel.kart(tel.satirlar()[1].id);
    await tel.sirket(ikinci);
    await tel.git("accounts");
    assert.deepEqual([tel.adlar(), tel.sayi()], [[], "0 kayıt"], "öbür şirket");
    await tel.sirket(tel.$("company").querySelector("option").getAttribute("value"));

    await asagiIn();
    await tel.kart(tel.satirlar()[1].id);
    tel.cerez.clear();
    tel.dokun('.topbar [data-action="refresh"]');
    await bekle("giriş ekranı", () => !tel.$("login").classList.contains("hidden"));
    assert.equal(tel.icerik(), "", "çıkınca bilgi ekranda kalmaz");
    await tel.gir();
    await tel.git("accounts");
    ayni((await cariler()).slice(0, 50), "yeniden girince baştan");
  });

  it("satır tazelenirken ofis kapanır: liste son özetten okunur, yazılan arama ve odak durur; şirket özette yoksa eski şirketin satırları kalmaz", async () => {
    const ozet = await import("../client/mobil/ozet.js");
    const oturum = await must("oturum", api.get("/api/mobil/session"));
    const ana = tel.$("company").value;
    const ince = (await cariler()).map(o => ({ id: o.id, name: o.name, refNo: o.refNo, balance: o.balance - 0.25 }));
    await must("öbür şirkette cari", api.post(`${W}/accounts?hofCompany=${ikinci}`, { name: "İkinci Şirketin Carisi", type: "customer" }));
    const obur = (await must("öbür liste", api.get(`${W}/accounts?hofCompany=${ikinci}`))).accounts;
    const veri = sirketler => ({ uretim: "2026-12-31T06:00:00.000Z", oturum: { ...oturum, companies: oturum.companies.filter(c => c.id in sirketler), company: Object.keys(sirketler)[0] }, sirketler });
    /** Tazelemesi yolda olan bir satırla listeye döner; dönüş: ofis kapanır, tazeleme düşer. */
    const tazelenirken = async sira => {
      await tel.git("accounts");
      await tel.devam();
      tel.pencere.scrollY = 500;
      await tahsilat(ince[sira].id, "1", { sonra: yol => { if (yol.includes("/tahsilat")) throw Error("koptu"); } });
      await bekle("belirsiz işlem", () => tel.belge.querySelector(".yz-message.warn"));
      tel.dokun('[data-yz="close"]');
      let dusur;
      tel.ag.sonra = yol => (yol.includes(`/accounts/${ince[sira].id}?`) ? new Promise((_, dus) => { dusur = () => dus(Error("koptu")); }) : undefined);
      await tel.don();
      await bekle("tazeleme yolda", () => dusur);
      return async sirketler => { await tel.ofisKapanir(veri(sirketler)); tel.ag.sonra = null; dusur(); await bekle("özete geçildi", () => ozet.aktif()); await uyu(20); };
    };
    let kapan = await tazelenirken(4);
    tel.yaz("örnek cari 00");
    tel.belge.activeElement.selectionStart = 5;
    await kapan({ [ana]: { "/accounts": { accounts: ince, total: ince.length, hasMore: false } } });
    assert.deepEqual([tel.belge.activeElement.id, tel.belge.activeElement.selectionStart, tel.$("list-search").value], ["list-search", 5, "örnek cari 00"]);
    ayni(ince.filter(o => o.name.startsWith("Örnek Cari 00")), "özetten arama; tazelenemeyen satırda da özetin bakiyesi");
    await tel.ofisAcilir();

    kapan = await tazelenirken(20);
    await kapan({ [ikinci]: { "/accounts": { accounts: obur, total: obur.length, hasMore: false } } });
    assert.equal(tel.$("company").value, ikinci, "ön koşul: seçili şirket özette yok");
    ayni(obur, "özetteki şirketin listesi");
    await tel.ofisAcilir();
    await tel.sirket(ana);

    // Kart açıkken ofis kapanır, şirket özette yoktur: dönüşte arama da yer de baştan.
    await tel.git("accounts");
    await tel.ara("örnek cari 00");
    tel.pencere.scrollY = 300;
    await tel.kart(ince[4].id);
    ozet.enter(veri({ [ikinci]: { "/accounts": { accounts: obur, total: obur.length, hasMore: false } } }));
    await tel.don();
    ayni(obur, "kart açıkken");
    assert.equal(tel.$("list-search").value, "");
    ozet.leave();
    await tel.yenile();
    await tel.sirket(ana);

    // Özette cari bölümü yoktur (yetki): eski satırlar geri çizilmez, nedeni yazar.
    await tel.git("accounts");
    await tel.kart(ince[4].id);
    ozet.enter(veri({ [ana]: {} }));
    tel.dokun('[data-action="back"]');
    await uyu(30);
    assert.deepEqual([tel.satirlar(), tel.belge.querySelector("#content .error-box")?.textContent], [[], "Yetki Yok"]);
    ozet.leave();
    while (tel.belge.querySelector("[data-yz-drop]")) tel.dokun("[data-yz-drop]");
  });

  it("Genel Bakış, ofis kapalı: 'bütün cariler ve ürünler' yalnız özette hepsi varken yazılır (eski sürümün özeti, dar liste, ayrıntısız kırpma, yetkisiz bölüm yazmaz)", async () => {
    const ozet = await import("../client/mobil/ozet.js");
    const oturum = await must("oturum", api.get("/api/mobil/session"));
    const c = tel.$("company").value;
    const cari = { accounts: (await cariler()).map(({ id, name, refNo, balance }) => ({ id, name, refNo, balance })), hasMore: false };
    cari.total = cari.accounts.length;
    const stok = { items: await urunler(), hasMore: false };
    stok.total = stok.items.length;
    const dar = (bolum, anahtar) => ({ ...bolum, [anahtar]: bolum[anahtar].slice(0, 40), hasMore: true });
    try {
      for (const [ne, bolum, ek, yazar] of [
        ["tam özet", { "/accounts": cari, "/stock": stok }, {}, true],
        ["eski sürümün özeti (500 satır)", { "/accounts": dar(cari, "accounts"), "/stock": stok }, {}, false],
        ["dar ürün listesi", { "/accounts": cari, "/stock": dar(stok, "items") }, {}, false],
        ["ayrıntısız kırpma", { "/accounts": cari, "/stock": stok }, { kirpildi: true }, false],
        ["stok yetkisi yok", { "/accounts": cari }, {}, false],
        ["cari yetkisi yok", { "/stock": stok }, {}, false],
      ]) {
        ozet.enter({ uretim: "2026-12-31T06:00:00.000Z", oturum: { ...oturum, company: c }, sirketler: { [c]: bolum }, ...ek });
        await tel.git("home");
        const not = tel.belge.querySelector("[data-home-note]").textContent;
        assert.match(not, /^Sunucu kapalıyken bilgiler salt okunurdur\./, ne);
        assert.deepEqual([ne, / Bütün cariler ve ürünler listelenir; hareketler ilk 50 cari ve ilk 30 üründe görünür\.$/.test(not), /[Bb]ütün/.test(not)], [ne, yazar, yazar]);
      }
    } finally {
      ozet.leave();
    }
  });

  it("kart açıkken ofis kapanır: dönüşte aynı uzunlukta son özetin satırları, arama ve yer durur; ayrıntısı özette olmayan karttan da dönülür", async () => {
    const hepsi = await cariler();
    const ozette = hepsi.map(o => ({ id: o.id, name: o.name, refNo: o.refNo, balance: o.balance - 0.25 }));
    const ozet = await import("../client/mobil/ozet.js");
    const oturum = await must("oturum", api.get("/api/mobil/session"));
    const sirket = tel.$("company").value;
    const gec = () => ozet.enter({ uretim: "2026-12-31T06:00:00.000Z", oturum: { ...oturum, company: sirket }, sirketler: { [sirket]: { "/accounts": { accounts: ozette, total: 180, hasMore: false }, [`/accounts/${hepsi[119].id}`]: { account: ozette[119], ledger: [] } } } });
    try {
      await asagiIn();
      await tel.kart(hepsi[119].id);
      gec();
      await tel.don();
      ayni(ozette.slice(0, 150), "iki zamanın bakiyesi karışmaz");
      assert.deepEqual([tel.pencere.scrollY, tel.sayi()], [8640, "150 / 180 kayıt"]);
      const once = tel.istekler.length;
      await tel.kart(hepsi[100].id);
      assert.match(tel.icerik(), /ayrıntısı son özette yok/);
      await tel.don();
      ayni(ozette.slice(0, 150), "ayrıntısız karttan dönüş");
      await tel.kart(hepsi[119].id);
      assert.equal(tel.kartTutari(), tl(ozette[119].balance));
      await tel.don();
      assert.deepEqual([tel.pencere.scrollY, tel.istekler.length - once], [8640, 0]);
      ozet.leave();

      await tel.git("accounts");
      await tel.ara("örnek cari 0");
      await tel.kart(hepsi[4].id);
      gec();
      await tel.don();
      ayni(ozette.slice(0, 50), "arama özette de sürer");
      assert.deepEqual([tel.$("list-search").value, tel.sayi()], ["örnek cari 0", "50 / 99 kayıt"]);
    } finally {
      ozet.leave();
    }
  });
});
