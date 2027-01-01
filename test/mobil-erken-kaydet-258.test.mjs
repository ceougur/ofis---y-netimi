// 2.5.8 S-258-67 = A, 4. ve 7. satır — telefonda (4) hesap listesi gelmeden basılan Kaydet kaydeder, (7) ofis kapanınca açık şirket son özette yoksa özetteki şirket açılır.
// Kullanıcı (31.12.2026, AYNEN): "Telefon erken kaydet hatasınıda düzelt". client/mobil'in gerçek kodu gerçek sunucuya karşı koşar (fixtures/mobil-sahte-telefon.mjs).
// NASIL BOZULUR → HANGİ YANLIŞ KOD GEÇERDİ? (ders 59)
//   Kaydet'i liste gelene kadar kapatan ya da bekleten → liste hiç gelmiyor adımı · iki hesapta ilkini kendiliğinden seçen → "iki hesap" adımı (parayı görülmeyen hesaba yazardı)
//   listeyi hiç okumayan → aynı adımın seçici denetimi · Vazgeç'ten sonra gönderen → Vazgeç adımı · yalnız kartı düzelten → sayfa ve stok adımları
import assert from "node:assert/strict";
import { after, afterEach, before, describe, it } from "node:test";
import { createClock } from "../server/lib/clock.mjs";
import { boot, must } from "./banka-210-ortak.mjs";
import { ADMIN_PASSWORD, createUser } from "./helpers.mjs";
import { bekle, telefonAc } from "./fixtures/mobil-sahte-telefon.mjs";

const W = "/api/workspace";
const uyu = ms => new Promise(tamam => setTimeout(tamam, ms));
const tl = n => new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" }).format(n);

describe("2.5.8 — telefonda erken Kaydet ve son özette olmayan şirket", () => {
  let side;
  let api;
  let tel;
  let ayse;
  let boya;
  let birak = () => {};
  const hareketler = id => side.store.all("SELECT kind, amount, method, fin_ref AS hesap FROM account_entries WHERE account_id = ? AND kind IN ('in', 'out') ORDER BY rowid", id).map(o => ({ ...o }));
  const bakiye = async () => (await must("liste", api.get(`${W}/accounts?limit=50`))).accounts.find(o => o.id === ayse).balance;
  const hesapAc = (bankName, name) => must(name, api.post(`${W}/bank/accounts`, { bankName, name, kind: "demand", opening: { date: "2026-10-01", amount: "1000", confirmed: true } }));
  /** Karttaki düğmeyle formu açar; hesap listesi askıdadır (birak() ile gelir). */
  const formAc = async dugme => {
    tel.ag.kural = yol => (yol.includes("/bank/choices") ? new Promise(tamam => { birak = tamam; }) : undefined);
    tel.dokun(await bekle(`${dugme} düğmesi`, () => tel.belge.querySelectorAll("[data-yazma]").find(o => o.textContent === dugme)));
    return bekle("form", () => tel.belge.querySelector(".yz-sheet"));
  };
  /** Kaydet'e basar. Tarayıcı formu kendisi gönderirse (olayı kimse durdurmazsa) sayfa yenilenir, yazılan kaybolur. */
  const bas = (form, alanlar = {}) => {
    for (const [ad, deger] of Object.entries(alanlar)) form.elements[ad].value = deger;
    let durduruldu = false;
    form.olay("submit", { preventDefault() { durduruldu = true; } });
    assert.ok(durduruldu, "Kaydet'e basınca tarayıcı sayfayı yeniler, yazılan kaybolur");
  };
  const ileti = form => form.querySelector("[data-yz-message]").textContent;
  // Sahte DOM öğesi assert'e verilmez: düşünce bütün belgeyi yazmaya çalışır, bellek dolar.
  const acikForm = () => Boolean(tel.belge.querySelector(".yz-sheet"));
  const kapandi = () => bekle("form kapandı", () => !acikForm(), 3000);

  before(async () => {
    side = await boot({ now: createClock({ time: "2026-10-12T10:00:00+03:00", fixed: true }) });
    api = side.api;
    const cari = await must("cari", api.post(`${W}/accounts`, { name: "Ayşe Demir", type: "customer" }));
    ayse = cari.account?.id || cari.id;
    await must("borç", api.post(`${W}/accounts/${ayse}/entries`, { kind: "debt", amount: "1000", description: "Borç" }));
    const urun = await must("ürün", api.post(`${W}/stock`, { name: "Boya", unit: "Adet", unitPrice: "100", openingQty: "10", openingPay: "none" }));
    boya = urun.item?.id || urun.id;
    tel = await telefonAc(side.server.base, { password: ADMIN_PASSWORD });
  });
  afterEach(() => {
    birak();
    birak = () => {};
    tel.ag.kural = tel.ag.yanit = null;
    while (acikForm()) tel.belge.querySelector(".yz-backdrop").remove(); // düşen adımın formu sonrakini etkilemez
    tel.$("toasts").innerHTML = "";
  });
  after(() => side.server.close());

  it("nakit: hesap listesi hiç gelmese de 250 tahsilat bir kez yazılır, pencere bildirimle kapanır", async () => {
    await tel.git("accounts");
    await tel.kart(ayse);
    bas(await formAc("Tahsilat Gir"), { amount: "250" });
    await kapandi();
    assert.deepEqual([hareketler(ayse), await bakiye()], [[{ kind: "in", amount: 250, method: "cash", hesap: "" }], 750]);
    assert.match(tel.ileti().join(" "), /Tahsilat kaydedildi/);
    await bekle("kart yeni bakiyeyle", () => tel.kartTutari() === tl(750));
  });

  it("havale, tek hesap: liste gelmeden basılınca program o hesaba yazar", async () => {
    const { id } = await hesapAc("Ziraat Bankası", "Ana TL Hesabı");
    const once = hareketler(ayse).length;
    bas(await formAc("Tahsilat Gir"), { amount: "100", method: "bank" });
    await kapandi();
    assert.deepEqual(hareketler(ayse).slice(once), [{ kind: "in", amount: 100, method: "bank", hesap: id }]);
  });

  it("havale, iki hesap: hangi hesap olduğu sorulur, hiçbirine kendiliğinden yazılmaz; liste gelince seçilen hesaba yazılır", async () => {
    const { id } = await hesapAc("Garanti BBVA", "İkinci TL Hesabı");
    const once = hareketler(ayse).length;
    const form = await formAc("Tahsilat Gir");
    bas(form, { amount: "50", method: "bank" });
    await bekle("soru", () => ileti(form), 3000);
    assert.match(ileti(form), /^Banka Hesabı seçin: havale\/EFT hangi hesaba girdi/);
    assert.equal(hareketler(ayse).length, once, "seçilmeden kayıt yok");
    const secici = form.querySelector('[data-yz-pick="bank"]');
    assert.equal(secici.classList.contains("hidden"), true, "liste gelmedi");
    birak();
    await bekle("seçici açıldı", () => !secici.classList.contains("hidden"), 3000);
    bas(form, { bankAccountId: id });
    await kapandi();
    assert.deepEqual(hareketler(ayse).slice(once), [{ kind: "in", amount: 50, method: "bank", hesap: id }]);
  });

  it("Vazgeç'ten sonra liste gelirse kayıt yazılmaz; liste alınamazsa (sunucu hatası) nakit yine yazılır", async () => {
    const once = hareketler(ayse).length;
    const form = await formAc("Tahsilat Gir");
    form.elements.amount.value = "70";
    tel.dokun('[data-yz="close"]');
    birak();
    await uyu(50);
    assert.deepEqual([hareketler(ayse).length, acikForm()], [once, false]);
    tel.ag.kural = null;
    tel.ag.yanit = yol => (yol.includes("/bank/choices") ? [500, { ok: false, error: "Hata" }] : null);
    await tel.kaydet("Tahsilat Gir", { amount: "80" });
    await kapandi();
    assert.deepEqual(hareketler(ayse).slice(once), [{ kind: "in", amount: 80, method: "cash", hesap: "" }]);
  });

  it("ödeme ve stok girişi de liste beklemeden yazılır", async () => {
    const once = hareketler(ayse).length;
    bas(await formAc("Ödeme Gir"), { amount: "30" });
    await kapandi();
    assert.deepEqual(hareketler(ayse).slice(once), [{ kind: "out", amount: 30, method: "cash", hesap: "" }]);
    await tel.git("stock");
    await tel.kart(boya);
    bas(await formAc("Stok Girişi"), { qty: "5" });
    await kapandi();
    assert.equal((await must("stok", api.get(`${W}/stock?limit=50`))).items.find(o => o.id === boya).qty, 15);
  });

  // S-258-85/1 = A: ofis kapalıyken kayıt girilmez (2.4.7). Hangi yanlış kod geçerdi?: düğmeyi ↻'den sonra hep gizleyen kod; son satır (ofis açılınca geri gelir) onu düşürür.
  it("ofis kapalıyken ↻: kartta Tahsilat Gir çıkmaz; ofis açılınca geri gelir", async () => {
    const dugmeler = async () => {
      await tel.git("accounts");
      await tel.kart(ayse);
      await uyu(80);
      return tel.belge.querySelectorAll("[data-yazma]").map(o => o.textContent);
    };
    const canli = await dugmeler();
    assert.ok(canli.includes("Tahsilat Gir"), "ön koşul: ofis açıkken düğme var");
    const [oturum, kart, liste] = await Promise.all([must("oturum", api.get("/api/mobil/session")), must("kart", api.get(`/api/mobil/accounts/${ayse}`)), must("liste", api.get(`${W}/accounts?limit=500`))]);
    await tel.ofisKapanir({ uretim: "2026-10-12T06:00:00.000Z", oturum, sirketler: { [oturum.company]: { "/accounts": liste, "/stock": { items: [], total: 0, hasMore: false }, [`/accounts/${ayse}`]: kart } } });
    assert.deepEqual(await dugmeler(), [], "ofis kapandı");
    await tel.yenile();
    await bekle("↻'den sonra yine son özet", () => !tel.$("offline-banner").classList.contains("hidden"));
    assert.deepEqual(await dugmeler(), [], "↻'den sonra");
    await tel.ofisAcilir();
    assert.deepEqual(await dugmeler(), canli, "ofis açıldı");
  });

  // S-258-85/2 = A. Hangi yanlış kod geçerdi?: düğmeyi herkesten gizleyen kod; son adım (işlemi giren geri gelince gönderir, tek kayıt) onu düşürür.
  it("ortak telefon: yanıtı kopan tahsilatı başka kullanıcı yeniden gönderemez, \"Bu işlemi … girdi\" yazar; giren kişi gönderince ikinci kayıt açılmaz", async () => {
    await createUser(side.server, api.client, { username: "ali", role: "admin" });
    const gir = async (username, password) => {
      tel.dokun('[data-action="logout"]');
      await bekle("giriş ekranı", () => !tel.$("login").classList.contains("hidden"));
      const cikista = Boolean(tel.belge.querySelector("[data-yz-resend]"));
      tel.$("username").value = username;
      tel.$("password").value = password;
      tel.$("login-form").olay("submit");
      await bekle("Genel Bakış", () => tel.belge.querySelector(".summary-grid") && !tel.$("app").classList.contains("hidden"));
      return cikista;
    };
    const serit = () => tel.belge.querySelector("#yz-pending")?.textContent || "";
    const kacKayit = () => hareketler(ayse).filter(o => o.kind === "in" && o.amount === 333).length;
    await tel.git("accounts");
    await tel.kart(ayse);
    tel.ag.sonra = yol => { if (yol.includes("/tahsilat")) throw Error("koptu"); };
    await tel.kaydet("Tahsilat Gir", { amount: "333" });
    await bekle("sonucu belirsiz", () => serit().includes("Sonucu Belirsiz"));
    tel.ag.sonra = null;
    tel.belge.querySelector(".yz-backdrop")?.remove();
    assert.equal(kacKayit(), 1, "ön koşul: kayıt ofise ulaştı, yanıtı koptu");
    const ad = tel.$("side-username").textContent;
    assert.ok(tel.belge.querySelector("[data-yz-resend]"), "giren kişide düğme var");
    assert.equal(await gir("ali", "Personel-2026!"), false, "çıkışta düğme kalmaz");
    assert.ok(!tel.belge.querySelector("[data-yz-resend]") && serit().includes(`Bu işlemi ${ad} girdi`), serit());
    await gir("admin", ADMIN_PASSWORD);
    tel.dokun("[data-yz-resend]");
    await bekle("işlem bekleyenlerden çıktı", () => !serit());
    assert.match(tel.ileti().join(" "), /zaten kaydedilmişti/);
    assert.equal(kacKayit(), 1, "tek kayıt");
  });

  it("açık şirket son özette yok: karta dokununca ya da sayfa açılırken ofis kapanırsa özetteki şirketin sayfası açılır, \"Kayıt açılıyor…\" yazısında kalmaz", async () => {
    const ikinci = (await must("ikinci şirket", api.post("/api/companies", { name: "Mobil İkinci Şirket" }))).company.id;
    const obur = [];
    for (const ad of ["İkinci Şirketin Carisi", "İkinci Şirketin Öbür Carisi"]) obur.push(await must(ad, api.post(`${W}/accounts?hofCompany=${ikinci}`, { name: ad, type: "customer" })));
    await tel.yenile();
    const ana = tel.$("company").value;
    assert.notEqual(ana, ikinci, "ön koşul: telefon birinci şirkette");
    const oturum = await must("oturum", api.get("/api/mobil/session"));
    const cariler = [{ id: ayse, name: "Ayşe Demir", refNo: "", balance: 480 }];
    const urunler = [{ id: boya, name: "Boya", code: "", category: "", qty: 15, unit: "Adet" }];
    const veri = {
      uretim: "2026-10-12T06:00:00.000Z",
      oturum: { ...oturum, companies: oturum.companies.filter(c => c.id === ana), company: ana },
      sirketler: { [ana]: { "/accounts": { accounts: cariler, total: 1, hasMore: false }, "/stock": { items: urunler, total: 1, hasMore: false } } },
    };
    const ozetteki = { accounts: ["Ayşe Demir", tl(480)], stock: ["Boya", "15 Adet"] };
    for (const [ne, sayfa, dokun] of [
      ["karta dokununca", "accounts", () => tel.dokun(tel.belge.querySelectorAll(".list-item").find(o => o.dataset.detail.endsWith(`:${obur[0].account?.id || obur[0].id}`)))],
      ["sayfa açılırken", "accounts", () => tel.dokun('.bottom-nav [data-nav="accounts"]')],
      ["stok sayfası açılırken", "stock", () => tel.dokun('.bottom-nav [data-nav="stock"]')],
    ]) {
      await tel.sirket(ikinci);
      if (ne === "karta dokununca") {
        await tel.git("accounts");
        assert.equal(tel.satirlar().length, 2, "ön koşul: ikinci şirketin listesi açık");
      }
      await tel.ofisKapanir(veri);
      dokun();
      await bekle(`${ne}: liste`, () => tel.satirlar().length === 1, 3000).catch(() => null);
      const [satir] = tel.satirlar();
      assert.deepEqual([ne, satir?.ad, satir?.tutar.trim(), tel.$("company").value, /Kayıt açılıyor|Bilgiler yükleniyor/.test(tel.icerik())], [ne, ...ozetteki[sayfa], ana, false]);
      await tel.ofisAcilir();
    }
  });
});
