// 2.5.8 ET-64 (S-258-14 = A): 2.5.7'den önce iptal edilen / silinen yanlış alışın fiyatı ürün kartında kalmıştır. Program yöneticiye bir kez sorar; onaylanan fiyat duran belgelerin fiyatıdır, elle yazılmış sayılmaz.
// Veri eski sürümün GERÇEK koduyla yazılır (v2.5.6 etiketi). Beklenen fiyatlar elle: "yanlış belge hiç yazılmasa kart ne derdi".
// NASIL BOZULUR: iptal · Sil · giriş silinir · arada duran alış · kart sonradan elle düzeltilir ya da yanlış fiyat elle yeniden yazılır · Excel'den aynı fiyat gelir · fiyatsız kart · devredilmiş dosya
// (belge arşivde) · yeni sürümle devir · onaydan önce / sonra Devri Yenile · arşiv dosyası yok · yetkisiz kullanıcı · arşiv ve düzeltme oturumu · ekran açıkken kart değişir · "Böyle Kalsın".
// HANGİ YANLIŞ KOD GEÇERDİ? Bir önceki fiyatı öneren "arada 120" ürününde (100), elle yazılanı saymayan "yeniden 1.000" ürününde, Excel'i saymayan "Excel" ürününde, yalnız açık dosyaya bakan
// devredilmiş dosyada, ekranda görülmeyen fiyatı yazan "ekran açıkken" adımında kırmızı olur.
import assert from "node:assert/strict";
import { readFileSync, renameSync } from "node:fs";
import path from "node:path";
import { after, describe, it } from "node:test";
import vm from "node:vm";
import { archiveFileOf } from "../server/lib/devir/archives.mjs";
import { at } from "./fixtures/devir-d4b2-ortak.mjs";
import { liveOf } from "./fixtures/devir-d4c1-ortak.mjs";
import { oturum, read, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { ofis } from "./fixtures/alis-fiyati-257.mjs";
import { tagsAvailable } from "./guvenilirlik/surumler.mjs";

const URL_ = "/api/workspace/stock/price-review";
const ETIKET = "v2.5.6";
const skip = tagsAvailable([ETIKET]) ? false : `${ETIKET} etiketi yok`;
const acik = new Set();
after(async () => {
  for (const o of acik) await o.kapat().catch(() => null);
});
const ac = async secenek => {
  const o = await ofis(secenek);
  acik.add(o);
  return o;
};
const adres = o => (o.co ? at(URL_, o.co) : URL_);
const liste = async (o, url = adres(o)) => {
  const { status, data } = await o.api.get(url);
  assert.equal(status, 200);
  return data.items;
};
const ozet = items => items.map(item => [item.name, item.card, item.price, item.opening]);
const karar = async (o, items, sec) => {
  const { status, data } = await o.api.post(adres(o), { items: items.map(({ id, name, card, price }) => ({ id, card, price, fix: sec.includes(name) })) });
  assert.equal(status, 200, JSON.stringify(data));
  return [data.fixed, data.kept, data.skipped, ...(data.decided ? [`başkası ${data.decided}`] : [])];
};
const GUN = "2026-12-28";

describe("Eski sürümden kalan yanlış Alış Fiyatı", () => {
  it("devredilmemiş dosya: yalnız yanlış fiyat duran kartlar sorulur, yalnız seçilenler yazılır, iki kez sorulmaz", { skip }, async () => {
    let o = await ac({ surum: ETIKET, gun: "2026-12-05" });
    const u = {};
    const urun = async (ad, fiyat = 100) => {
      u[ad] = await o.urun(ad, fiyat);
      await o.giris(u[ad], fiyat, "2026-12-05", { qty: 20 });
      return u[ad];
    };
    for (const ad of ["İptal", "Silinen", "Giriş", "Arada 120", "Elle Düzeltilmiş", "Yeniden 1.000", "Hatasız", "Fiyatı Düzeltilen", "Çıkarılan Kalem", "Duran 1.000", "Sonra Değişen", "Ürünü Silinen", "Excel Arada"]) await urun(ad);
    await urun("Fiyatsız", "");
    await urun("Excel");
    o.gun(GUN);
    await o.iptal(await o.alis([[u.Excel, 1000]], GUN));
    await o.iptal(await o.alis([[u["Excel Arada"], 1000]], GUN));
    await o.excel([["Excel", 1000]]);
    // Yanlış alışın biri Excel'den önce, biri sonra: kartı Excel de onaylamış olabilir.
    await o.iptal(await o.alis([[u["Excel Arada"], 1000]], GUN));
    await o.iptal(await o.alis([[u["Ürünü Silinen"], 1000]], GUN));
    assert.equal((await o.api.del(`/api/workspace/stock/${u["Ürünü Silinen"]}?force=1`)).status, 200);
    for (const ad of ["İptal", "Elle Düzeltilmiş", "Yeniden 1.000", "Fiyatsız", "Sonra Değişen"]) await o.iptal(await o.alis([[u[ad], 1000]], GUN));
    await o.sil(await o.alis([[u.Silinen, 1000]], GUN));
    await o.girisSil(u.Giriş, await o.giris(u.Giriş, 1000, GUN));
    await o.alis([[u["Arada 120"], 120]], GUN);
    await o.iptal(await o.alis([[u["Arada 120"], 1000]], GUN));
    await o.elle(u["Elle Düzeltilmiş"], 100);
    for (const fiyat of [900, 1000]) await o.elle(u["Yeniden 1.000"], fiyat);
    await o.alis([[u["Duran 1.000"], 1000]], GUN);
    await o.duzenle(await o.alis([[u["Fiyatı Düzeltilen"], 1000]], GUN), [[u["Fiyatı Düzeltilen"], 110]]);
    await o.duzenle(await o.alis([[u["Çıkarılan Kalem"], 1000], [u.Hatasız, 100]], GUN), [[u.Hatasız, 100]]);
    await o.kapat();

    o = await ac({ onceki: o, gun: "2026-12-29" });
    const kartlar = async () => Object.fromEntries(await Promise.all(Object.keys(u).filter(ad => ad !== "Ürünü Silinen").map(async ad => [ad, await o.kart(u[ad])])));
    const once = await kartlar();
    const bekle = [["Arada 120", 1000, 120, false], ["Fiyatsız", 1000, 0, false], ["Giriş", 1000, 100, false], ["İptal", 1000, 100, false], ["Silinen", 1000, 100, false], ["Sonra Değişen", 1000, 100, false]];
    const items = await liste(o);
    // "Çıkarılan Kalem" (kart 1.000, doğrusu 100) listede yok: 2.5.6'nın Düzenle izi çıkan kalemin fiyatını yazmaz (BİLİNEN SINIR).
    assert.deepEqual(ozet(items), bekle);
    assert.deepEqual(await kartlar(), once, "onaysız hiçbir fiyat değişmez");
    const depocu = await o.depocu();
    assert.deepEqual([(await depocu.get(URL_)).status, (await depocu.post(URL_, { items: items.map(row => ({ ...row, fix: true })) })).status], [403, 403]);
    // Ekran açıkken kart değişir: dokunulmaz.
    await o.elle(u["Sonra Değişen"], 140);
    assert.deepEqual(await karar(o, items.filter(row => row.name === "İptal").map(row => ({ ...row, price: 90 })), ["İptal"]), [0, 0, 1], "listede olmayan fiyat yazılmaz");
    assert.deepEqual(await karar(o, items.filter(row => row.name === "İptal").map(row => ({ ...row, card: 999 })), ["İptal"]), [0, 0, 1], "ekranda görülenden başka fiyat taşıyan karta yazılmaz");
    for (const govde of [[null], [1]]) assert.equal((await o.api.post(URL_, { items: govde })).status, 400);
    const olaylar = [];
    const birak = o.srv.app.events.tap((ad, veri) => ad === "workspace.changed" && olaylar.push(veri.itemId));
    assert.deepEqual(await karar(o, items, ["İptal", "Arada 120", "Sonra Değişen"]), [2, 3, 1]);
    birak?.();
    assert.deepEqual(olaylar.sort(), [u.İptal, u["Arada 120"]].sort(), "düzelen ürün öbür ekranlara yayımlanır");
    // Aynı listeyi açık tutan ikinci yönetici: kartlar değişmedi, karar verildi. "Sonra Değişen"in kartı ise değişmiştir.
    assert.deepEqual(await karar(o, items, items.map(row => row.name)), [0, 0, 1, "başkası 5"]);
    assert.deepEqual(await kartlar(), { ...once, İptal: 100, "Arada 120": 120, "Sonra Değişen": 140 });
    assert.deepEqual(await liste(o), [], "Böyle Kalsın denen kart yeniden sorulmaz");
    const iz = o.srv.app.db.prepare("SELECT payload_json AS p FROM audit_events WHERE type = 'stock.item.updated' AND entity_id = ? ORDER BY rowid DESC LIMIT 1").get(u.İptal);
    assert.deepEqual([JSON.parse(iz.p).unitPrice, JSON.parse(iz.p).previous.unitPrice], [100, 1000], "işlem geçmişinde eski ve yeni fiyat");
    await o.kapat();

    // Yeniden açılışta da sorulmaz; araya yeni bir yanlış girip iptal edilince kart onaylanan fiyata döner, "Böyle Kalsın" denen karta sonra aynı yanlış yeniden girerse kart ona döner.
    o = await ac({ onceki: o, gun: "2026-12-30" });
    assert.deepEqual(await liste(o), []);
    await o.iptal(await o.alis([[u.İptal, 777]], "2026-12-30"));
    assert.equal(await o.kart(u.İptal), 100);
    const { status, data } = await o.api.post(URL_, { items: [] });
    assert.deepEqual([status, data.error], [400, "Kararı kaydedilecek ürün yok. Pencereyi kapatıp yeniden açın."]);
    await o.kapat();
  });

  it("devredilmiş dosya: belge arşivdedir; onaydan sonra Devri Yenile açılışı da düzeltir; arşivde, düzeltme oturumunda ve arşiv yokken sorulmaz", { skip }, async () => {
    let o = await ac({ surum: ETIKET, sirket: true, gun: "2026-12-05" });
    const u = {};
    for (const ad of ["Aralık", "Ocak", "Hatasız", "Ocakta Alınan", "İki Yanlış"]) {
      u[ad] = await o.urun(ad, 100);
      await o.giris(u[ad], 100, "2026-12-05", { qty: 20 });
    }
    o.gun(GUN);
    const yanlis = await o.alis([[u.Aralık, 1000]], GUN);
    for (const ad of ["Ocakta Alınan", "İki Yanlış"]) await o.iptal(await o.alis([[u[ad], 1000]], GUN));
    o.gun("2027-01-05");
    await o.iptal(yanlis);
    await o.devret();
    await o.iptal(await o.alis([[u["İki Yanlış"], 900]], "2027-01-05"));
    await o.iptal(await o.alis([[u.Ocak, 1000]], "2027-01-05"));
    await o.alis([[u["Ocakta Alınan"], 180]], "2027-01-05");
    await o.kapat();

    o = await ac({ onceki: o, gun: "2027-01-06" });
    const dosya = liveOf({ server: o.srv }, o.co);
    const arsiv = archiveFileOf(path.dirname(dosya), "2026");
    renameSync(arsiv, `${arsiv}.yok`);
    assert.deepEqual(await liste(o), [], "arşiv yokken doğru fiyat bilinmez");
    renameSync(`${arsiv}.yok`, arsiv);
    const items = await liste(o);
    // İki Yanlış: biri arşivde (açılış ondan 1.000), kartta duran yeni yılda düşmüştür.
    assert.deepEqual(ozet(items), [["Aralık", 1000, 100, true], ["İki Yanlış", 900, 100, false], ["Ocak", 1000, 100, false]]);
    assert.deepEqual(await liste(o, `${adres(o)}&hofArchive=2026`), [], "arşiv görünümünde sorulmaz");
    assert.deepEqual(await karar(o, items, ["Aralık", "Ocak", "İki Yanlış"]), [3, 0, 0]);
    const acilis = () => read(dosya, "SELECT ROUND(SUM(amount), 2) AS t FROM stock_moves WHERE devir_run <> '' AND item_id = ?", u.Aralık)[0].t;
    assert.deepEqual([await o.kart(u.Aralık), await o.kart(u.Ocak), await o.kart(u["Ocakta Alınan"]), acilis()], [100, 100, 180, 20000]);
    const is = await yenileBaslat(o.api, o.co);
    assert.deepEqual(await liste(o, oturum(URL_, o.co, is)), [], "düzeltme oturumunda sorulmaz");
    assert.equal((await o.api.post(`/api/admin/devir/yenile/${is.id}/vazgec`, {})).status, 200);
    assert.equal((await o.yenile(async () => {})).state, "done");
    assert.deepEqual([await o.kart(u.Aralık), acilis(), await liste(o)], [100, 2000, []]);
    await o.kapat();
  });

  for (const devreden of [ETIKET, "bu sürüm"]) it(`devreden ${devreden}: onaylanmadan Devri Yenile açılışı düzeltir, kart yine değişmez ve sorulur; araya Excel girerse sorulmaz`, { skip }, async () => {
    let o = await ac({ surum: ETIKET, sirket: true, gun: "2026-12-05" });
    const u = await o.urun("Halı", 100);
    await o.giris(u, 100, "2026-12-05", { qty: 20 });
    o.gun(GUN);
    await o.iptal(await o.alis([[u, 1000]], GUN));
    o.gun("2027-01-05");
    if (devreden === ETIKET) await o.devret();
    await o.kapat();
    o = await ac({ onceki: o, gun: "2027-01-05" });
    if (devreden !== ETIKET) await o.devret();
    const acilis = () => read(liveOf({ server: o.srv }, o.co), "SELECT ROUND(SUM(amount), 2) AS t FROM stock_moves WHERE devir_run <> ''")[0].t;
    const bak = async (asama, tutar) => assert.deepEqual([acilis(), await o.kart(u), ozet(await liste(o))], [tutar, 1000, [["Halı", 1000, 100, tutar === 20000]]], asama);
    await bak("devir", devreden === ETIKET ? 20000 : 2000);
    assert.equal((await o.yenile(async () => {})).state, "done");
    await bak("düzeltmesiz Devri Yenile", 2000);
    const items = await liste(o);
    // Karttakiyle aynı gelen fiyat izde yazmaz: 1.000'i Excel de onaylamış olabilir. Düzeltme oturumunda yüklenen Excel'in izi yalnız arşivdedir.
    if (devreden === ETIKET) assert.equal((await o.yenile(y => y.excel([["Halı", 1000]]))).state, "done");
    else await o.excel([["Halı", 1000]]);
    assert.deepEqual([await liste(o), await karar(o, items, ["Halı"]), await o.kart(u)], [[], [0, 0, 1], 1000]);
    await o.kapat();
  });

  // Onay, yanlış belge hiç yazılmamış gibi olmaktır: kilitlenip devredilen 31 Aralık'a Ocak'ın fiyatı taşınmaz, dayandığı alış iptal edilince kart ondan önceki fiyata döner.
  // HANGİ YANLIŞ KOD GEÇERDİ? Onayı elle yazılmış sayan kod Kilim'de (150) ve Halı'nın açılışında (3.000), elle yazılanı da saymayan kod Elle'nin açılışında (2.000) kırmızı olur.
  it("onaylanan fiyat elle yazılmış sayılmaz: kilit 31 Aralık'a taşımaz, dayandığı alış iptal edilince önceki fiyata döner", { skip }, async () => {
    let o = await ac({ surum: ETIKET, sirket: true, gun: "2026-12-05" });
    const [u, duran] = [{}, {}];
    for (const ad of ["Halı", "Kilim", "Elle"]) {
      u[ad] = await o.urun(ad, 100);
      await o.giris(u[ad], 100, "2026-12-05", { qty: 20 });
    }
    o.gun("2027-01-04");
    for (const ad of ["Halı", "Kilim", "Elle"]) {
      duran[ad] = await o.alis([[u[ad], 150]], "2027-01-04");
      await o.iptal(await o.alis([[u[ad], 1500]], "2027-01-04"));
    }
    await o.kapat();
    o = await ac({ onceki: o, gun: "2027-01-05" });
    const items = await liste(o);
    assert.deepEqual(ozet(items), [["Elle", 1500, 150, false], ["Halı", 1500, 150, false], ["Kilim", 1500, 150, false]]);
    assert.deepEqual(await karar(o, items, ["Halı", "Kilim"]), [2, 1, 0]);
    await o.elle(u.Elle, 150); // aynı fiyat pencereden değil karttan yazılırsa kullanıcının fiyatıdır: kilit onu taşır (S-256-2 = A)
    await o.iptal(duran.Kilim);
    assert.deepEqual([await o.kart(u.Halı), await o.kart(u.Kilim)], [150, 100]);
    await o.kilit("2026-12-31");
    await o.devret();
    const dosya = liveOf({ server: o.srv }, o.co);
    const acilis = () => Object.fromEntries(read(dosya, "SELECT i.name, ROUND(SUM(m.amount), 2) AS t FROM stock_moves m JOIN stock_items i ON i.id = m.item_id WHERE m.devir_run <> '' GROUP BY i.id").map(row => [row.name, row.t]));
    assert.deepEqual(acilis(), { Halı: 2000, Kilim: 2000, Elle: 3000 }, "açılış stoğu 31 Aralık'ın fiyatıyla");

    await o.kapat();
  });

  it("devredilmiş dosyada onaylanan ürüne Devri Yenile'de dokunulabilir: Bitir 'iki yerde değişti' demez, kart yeni yılın alışında kalır", { skip }, async () => {
    let o = await ac({ surum: ETIKET, sirket: true, gun: "2026-12-05" });
    const u = { Halı: await o.urun("Halı", 100), Kilim: await o.urun("Kilim", 100) };
    const giris = {};
    for (const ad of Object.keys(u)) giris[ad] = await o.giris(u[ad], 100, "2026-12-05", { qty: 20 });
    o.gun("2027-01-05");
    await o.devret();
    await o.alis([[u.Halı, 150]], "2027-01-05");
    for (const ad of Object.keys(u)) await o.iptal(await o.alis([[u[ad], 1700]], "2027-01-05"));
    await o.kapat();
    o = await ac({ onceki: o, gun: "2027-01-06" });
    const items = await liste(o);
    assert.deepEqual(ozet(items), [["Halı", 1700, 150, false], ["Kilim", 1700, 100, false]]);
    assert.deepEqual(await karar(o, items, ["Halı", "Kilim"]), [2, 0, 0]);
    const is = await o.yenile(async y => {
      for (const ad of Object.keys(u)) await y.girisDuzelt(u[ad], giris[ad], { unitPrice: "110" });
    });
    assert.deepEqual([is.state, (is.nedenler || []).map(row => row.kod)], ["done", []]);
    const acilis = ad => read(liveOf({ server: o.srv }, o.co), "SELECT ROUND(SUM(amount), 2) AS t FROM stock_moves WHERE devir_run <> '' AND item_id = ?", u[ad])[0].t;
    // Halı: Ocak'ın duran alışı 150. Kilim: Ocak'ta duran alış yok, kart 31 Aralık'ın düzeltilmiş fiyatına (110) gelir.
    assert.deepEqual([await o.kart(u.Halı), acilis("Halı"), await o.kart(u.Kilim), acilis("Kilim")], [150, 2200, 110, 2200]);
    await o.kapat();
  });

  // HANGİ YANLIŞ KOD GEÇERDİ? Geçmişi olmayan dosyada eski girişi atan kod Halı'da (100), her girişi karta yazmış sayan kod Depocu ürününde (500) kırmızı olur.
  it("2.5.1'den doğrudan geçiş, dosyada henüz fiyat geçmişi yok: eski faturasız girişin fiyatı okunur, kartı düzeltemeyen kullanıcının girişi okunmaz", { skip: tagsAvailable(["v2.5.1"]) ? false : "v2.5.1 etiketi yok" }, async () => {
    let o = await ac({ surum: "v2.5.1", gun: "2026-12-05" });
    const [u, duran] = [{}, {}];
    const depocu = await o.depocu();
    for (const ad of ["Halı", "Depocu", "Sonra İptal", "Depocu Sonra"]) {
      u[ad] = await o.urun(ad, 90);
      await o.alis([[u[ad], 100, 10]], "2026-12-05");
      if (ad.startsWith("Depocu")) await o.giris(u[ad], 500, "2026-12-05", { qty: 10, kim: depocu });
      else await o.giris(u[ad], 120, "2026-12-05", { qty: 10 });
      duran[ad] = await o.alis([[u[ad], 1000]], "2026-12-05");
      if (!ad.includes("Sonra")) await o.iptal(duran[ad]);
    }
    await o.kapat();
    o = await ac({ onceki: o, gun: "2026-12-29" });
    assert.deepEqual(ozet(await liste(o)), [["Depocu", 1000, 100, false], ["Halı", 1000, 120, false]]);
    await o.iptal(duran["Sonra İptal"]);
    assert.equal(await o.kart(u["Sonra İptal"]), 120, "aynı yanlış alış yeni sürümde iptal edilince");
    // Başka bir ürünün fiyatı değişince dosyada fiyat geçmişi başlar: depocunun girişi yine öneriye girmez (2.5.8'in ilk yazımında 500 öneriliyordu).
    assert.deepEqual(ozet(await liste(o)), [["Depocu", 1000, 100, false], ["Halı", 1000, 120, false]], "geçmiş başladıktan sonra da");
    await o.iptal(duran["Depocu Sonra"]);
    assert.equal(await o.kart(u["Depocu Sonra"]), 100, "yeni sürümdeki iptal de depocunun fiyatını karta yazmaz");
    await o.kapat();
  });

  // Gerçek pencere kodu, gerçek sunucuya karşı; pencerenin düğmeleri küçük bir sahte DOM'dadır (tarayıcıyla: test/e2e/senaryo-fiyat-sorusu-258.mjs).
  it("pencere: seçmeden Seçilenleri Düzelt kapalı; seçilen düzelir, seçilmeyen yeniden sorulmaz; yetkisizde, arşivde ve boş listede açılmaz", { skip }, async () => {
    let o = await ac({ surum: ETIKET, gun: "2026-12-05" });
    const u = {};
    for (const ad of ["Halı", "Kilim <b>"]) {
      u[ad] = await o.urun(ad, 100.5);
      await o.iptal(await o.alis([[u[ad], 1000]], "2026-12-05"));
    }
    await o.kapat();
    o = await ac({ onceki: o, gun: "2026-12-06" });
    const kaynak = readFileSync(new URL("../client/assets/hof-fiyat-sorusu.js", import.meta.url), "utf8");
    const ekran = async (ek = {}) => {
      const e = { pencere: null, bildirim: [], istek: 0, acik: ["başka pencere"] };
      const kutu = ozellik => ({ checked: false, disabled: false, textContent: "", dataset: {}, ...ozellik });
      const HOF = {
        esc: value => String(value).replaceAll("<", "&lt;"), can: () => true, user: {}, whenReady: () => {}, toastError: error => e.bildirim.push(`HATA ${error.message}`), toast: text => e.bildirim.push(text),
        api: async (url, { method = "GET", body } = {}) => {
          e.istek += 1;
          const { status, data } = await (method === "POST" ? o.api.post(url, body) : o.api.get(url));
          if (status !== 200) throw new Error(data.error);
          return data;
        },
        modal: ({ title, body }) => {
          const dinleyici = {};
          const dugum = { "[data-price-all]": kutu(), "[data-price-fix]": kutu({ disabled: /data-price-fix disabled/.test(body) }), "[data-price-why]": kutu() };
          const secimler = [...body.matchAll(/data-price-pick="([^"]+)"/g)].map(([, id]) => kutu({ dataset: { pricePick: id } }));
          const dialog = { querySelector: secici => dugum[secici], querySelectorAll: () => secimler, addEventListener: (ad, f) => (dinleyici[ad] = f) };
          e.pencere = { title, body, dugum, secimler, sec: hedef => dinleyici.change({ target: hedef }), bas: ad => dinleyici.click({ target: { closest: secici => secici === ad } }), kapandi: false };
          return { dialog, close: () => (e.pencere.kapandi = true) };
        },
        ...ek,
      };
      const ortam = { window: { HOF }, document: { querySelector: () => e.acik.shift() || null }, setTimeout: f => setImmediate(f), Set, Number };
      vm.runInNewContext(kaynak, ortam);
      await HOF.priceReview.ask();
      await new Promise(resolve => setTimeout(resolve, 50));
      return e;
    };
    for (const ek of [{ can: () => false }, { archiveYear: "2026" }, { renewSession: "oturum" }, { user: { license: { writable: false } } }]) assert.deepEqual([(await ekran(ek)).istek, (await ekran(ek)).pencere], [0, null]);
    const { pencere, bildirim } = await ekran();
    assert.equal(pencere.title, "Alış Fiyatı Yanlış Kalmış Ürünler");
    assert.deepEqual([...pencere.body.matchAll(/<th[^>]*>([^<]+)<\/th>/g)].map(row => row[1]), ["Ürün", "Karttaki Alış Fiyatı", "Doğru Görünen Alış Fiyatı"]);
    assert.deepEqual([...pencere.body.matchAll(/<\/td><td>(.*?)<\/td><td class="num">(.*?)<\/td><td class="num">(.*?)<\/td>/g)].map(row => row.slice(1)), [["Halı", "₺1.000,00", "₺100,50"], ["Kilim &lt;b>", "₺1.000,00", "₺100,50"]]);
    assert.ok(!pencere.body.includes("data-price-opening"), "devir cümlesi yalnız devredilmiş dosyada");
    const [fix, why, all] = ["[data-price-fix]", "[data-price-why]", "[data-price-all]"].map(ad => pencere.dugum[ad]);
    assert.deepEqual([fix.disabled, why.textContent, pencere.secimler.map(row => row.checked)], [true, "Düzeltmek için ürün seçin.", [false, false]]);
    await pencere.bas("[data-price-fix]");
    assert.equal(await o.kart(u.Halı), 1000, "seçmeden basılan düğme bir şey yazmaz");
    all.checked = true;
    pencere.sec(all);
    assert.deepEqual([fix.disabled, why.textContent], [false, "2 ürün düzeltilecek."]);
    pencere.secimler[1].checked = false;
    pencere.sec(pencere.secimler[1]);
    assert.deepEqual([all.checked, why.textContent], [false, "1 ürün düzeltilecek."]);
    await pencere.bas("[data-price-fix]");
    assert.deepEqual([pencere.kapandi, bildirim], [true, ["1 ürünün Alış Fiyatı düzeltildi. 1 ürünün fiyatı olduğu gibi kaldı."]]);
    assert.deepEqual([await o.kart(u.Halı), await o.kart(u["Kilim <b>"])], [100.5, 1000]);
    assert.deepEqual([(await ekran()).pencere, (await ekran()).istek], [null, 1], "ikinci girişte sorulmaz");
    // İki yönetici aynı pencereyi açmışken biri karar verir: öbürüne kartın değiştiği söylenmez.
    o.srv.app.db.prepare("DELETE FROM settings WHERE key = 'stock.priceKept'").run();
    const [bir, iki] = [await ekran(), await ekran()];
    await bir.pencere.bas("[data-price-keep]");
    iki.pencere.secimler[0].checked = true;
    await iki.pencere.bas("[data-price-fix]");
    assert.deepEqual([bir.bildirim, iki.bildirim], [["1 ürünün fiyatı olduğu gibi kaldı."], ["1 ürün için başka biri bu arada karar vermiş; onlara dokunulmadı."]]);
    assert.equal(await o.kart(u["Kilim <b>"]), 1000);
    await o.kapat();
  });
});
